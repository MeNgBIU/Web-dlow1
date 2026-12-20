// Private load measurement of the market data stream on this PC. FIXTURE prices, simulated viewers, nothing public.
// It measures this computer only. It says nothing about the internet, a phone, or how many people production can serve.
//   node tests/market-load.mjs                       viewers connect straight to the market data server
//   node tests/market-load.mjs --site                through the website (needs a build with ATC_MARKET_PORT=3121)
//   node tests/market-load.mjs --site --guests       guests without an account, 20 behind each address, tickets from the website
//   node tests/market-load.mjs --viewers 100,500 --seconds 20 --rate 5
import { execFileSync, fork, spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { cpus, tmpdir } from "node:os";
import path from "node:path";
import { FixtureBridge, SECRET, serverNow } from "./market-fixture.mjs";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const arg = (name, fallback) => (process.argv.includes("--" + name) ? process.argv[process.argv.indexOf("--" + name) + 1] : fallback);

if (process.argv[2] === "viewers") {
  // A child process that holds a part of the viewers.
  process.once("message", async ({ url, tickets, rows }) => {
    const late = [];
    const first = []; // from opening the connection to the candles
    let [messages, bytes, closed, open] = [0, 0, 0, 0];
    let counting = false;
    const all = [];
    for (let i = 0; i < tickets.length; i += 25) {
      // Connected in small groups, as people would arrive, so the start itself is not the test.
      await Promise.all(
        tickets.slice(i, i + 25).map(
          (ticket, n) =>
            new Promise((ok) => {
              const ws = new WebSocket(url);
              all.push(ws);
              const from = performance.now();
              const give = setTimeout(ok, 10e3);
              ws.onopen = () => {
                ws.send(JSON.stringify({ op: "auth", ticket }));
                ws.send(JSON.stringify({ op: "sub", symbol: "XAUUSD", tf: ["M1", "M1", "M5", "H1"][(i + n) % 4] }));
              };
              ws.onmessage = (e) => {
                const m = JSON.parse(e.data);
                if (m.op === "history") {
                  open++;
                  first.push(performance.now() - from);
                  clearTimeout(give);
                  ok();
                  if (m.rows.length < rows) closed++;
                } else if (m.op === "bar" && counting) {
                  late.push(Date.now() + 7200e3 - m.tick[0]);
                  messages++;
                  bytes += e.data.length;
                }
              };
              ws.onclose = () => counting && closed++;
            }),
        ),
      );
    }
    process.send({ ready: open, first });
    process.on("message", (m) => {
      if (m === "start") counting = true;
      if (m === "stop") {
        counting = false;
        process.send({ late, messages, bytes, closed });
        for (const ws of all) ws.close();
        setTimeout(() => process.exit(0), 500);
      }
    });
  });
} else {
  const ROOT = path.resolve(import.meta.dirname, "..");
  const site = process.argv.includes("--site");
  const guests = process.argv.includes("--guests");
  if (guests && !site) throw Error("--guests needs --site: the website gives guests their tickets.");
  const seconds = Number(arg("seconds", 20));
  const rate = Number(arg("rate", 5));
  const steps = String(arg("viewers", "100,250,500,1000")).split(",").map(Number);
  const port = site ? readFileSync(path.join(ROOT, ".next/routes-manifest.json"), "utf8").match(/127\.0\.0\.1:(\d+)\/:path/)[1] : "3122";
  if (port === "3020") throw Error("Build with ATC_MARKET_PORT=3121 first: 3020 may be the real market data server.");
  const dir = mkdtempSync(path.join(tmpdir(), "atc-market-load-"));
  process.env.ATC_MARKET_DIR = dir;
  writeFileSync(path.join(dir, "bridge.secret"), SECRET);
  const env = { ...process.env, ATC_MARKET_PORT: port, ATC_MARKET_ALLOW_FIXTURE: "1", ATC_MARKET_PER_USER: "5000", ATC_DB_FILE: path.join(dir, "site.db"), ATC_LOCAL_AUTH: "1", ATC_MARKET_PUBLIC: guests ? "test" : "", ATC_ECON_OFFLINE: "1" };
  const server = spawn(process.execPath, ["scripts/market-server.mjs"], { cwd: ROOT, env, stdio: "ignore" });
  const web = site && spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", "3123", "-H", "127.0.0.1"], { cwd: ROOT, env, stdio: "ignore" });
  const base = site ? "http://127.0.0.1:3123/market" : "http://127.0.0.1:" + port;
  for (let i = 0; i < 200 && !(await fetch(base + "/health").then((r) => r.ok, () => false)); i++) await sleep(100);
  const { makeTicket, ticketKey } = await import("../lib/server/market/tickets.ts");
  const bridge = new FixtureBridge(`http://127.0.0.1:${port}/ingest`);
  await bridge.fillAll(await bridge.hello(), serverNow(), 1500);
  /** CPU seconds and memory of a process, from Windows itself. */
  const load = (p) => {
    const [cpu, ram] = execFileSync("powershell", ["-NoProfile", "-Command", `$p = Get-Process -Id ${p.pid}; '{0} {1}' -f $p.CPU.ToString([Globalization.CultureInfo]::InvariantCulture), $p.WorkingSet64`], { encoding: "utf8" }).trim().split(" ");
    return { cpu: Number(cpu), ram: Number(ram) / 1048576, at: performance.now() };
  };
  console.log(`${cpus()[0].model.trim()}, ${cpus().length} threads. ${site ? "Through the website" : "Straight to the market data server"}. ${rate} prices a second, ${seconds} s each. FIXTURE data.`);
  for (const count of steps) {
    const parts = 4;
    const children = Array.from({ length: parts }, () => fork(import.meta.filename, ["viewers"], { stdio: "inherit" }));
    // Guests ask the website, 20 behind each of many addresses. The address header is what the proxy in front of the site sends.
    const ticketOf = async (n) =>
      !guests
        ? makeTicket(ticketKey(), "load-test")
        : (await (await fetch(base.replace("/market", "/api/market/ticket"), { method: "POST", headers: { "X-Angkor": "market", "X-Forwarded-For": `10.${count % 251}.${Math.floor(n / 20) >> 8}.${Math.floor(n / 20) & 255}` } })).json()).ticket;
    const asked = performance.now();
    const all = [];
    while (all.length < count) all.push(...(await Promise.all(Array.from({ length: Math.min(50, count - all.length) }, (_, i) => ticketOf(all.length + i)))));
    const tickets = performance.now() - asked;
    if (all.some((x) => !x)) throw Error("the website refused a ticket");
    const answer = (c) => new Promise((r) => c.once("message", r));
    const ready = children.map(answer);
    children.forEach((c, i) => c.send({ url: base.replace("http", "ws") + "/ws", rows: 1500, tickets: all.filter((_, n) => n % parts === i) }));
    const there = await Promise.all(ready);
    const open = there.reduce((n, r) => n + r.ready, 0);
    const first = Float64Array.from(there.flatMap((r) => r.first)).sort();
    const gone = children.map((c) => new Promise((r) => c.once("exit", r)));
    children.forEach((c) => c.send("start"));
    const before = [server, web].filter(Boolean).map(load);
    const prices = seconds * rate;
    const start = performance.now();
    for (let i = 0; i < prices; i++) {
      await bridge.price(serverNow());
      await sleep(Math.max(0, start + ((i + 1) * 1000) / rate - performance.now()));
    }
    const used = [server, web].filter(Boolean).map((p, i) => {
      const now = load(p);
      return { cpu: ((now.cpu - before[i].cpu) / ((now.at - before[i].at) / 1000)) * 100, ram: now.ram };
    });
    await sleep(300);
    const results = children.map(answer);
    children.forEach((c) => c.send("stop"));
    const r = await Promise.all(results);
    const late = Float64Array.from(r.flatMap((x) => x.late)).sort();
    const q = (f) => Math.round(late[Math.min(late.length - 1, Math.floor(late.length * f))]);
    const total = r.reduce((n, x) => n + x.messages, 0);
    console.log(
      JSON.stringify({
        [guests ? "guests" : "viewers"]: count,
        connected: open,
        ...(guests ? { "ms for a ticket": Math.round((tickets / count) * 10) / 10 } : {}),
        "first candles ms p50": Math.round(first[first.length >> 1]),
        "first candles ms p95": Math.round(first[Math.floor(first.length * 0.95)]),
        delivered: total,
        expected: open * prices,
        lost: r.reduce((n, x) => n + x.closed, 0),
        "ms p50": q(0.5),
        "ms p95": q(0.95),
        "ms p99": q(0.99),
        "ms max": q(1),
        "messages/s": Math.round(total / seconds),
        "Mbit/s out": Math.round((r.reduce((n, x) => n + x.bytes, 0) * 8) / seconds / 1e5) / 10,
        "server CPU % of one core": Math.round(used[0].cpu * 10) / 10,
        "server MB": Math.round(used[0].ram),
        ...(web ? { "website CPU % of one core": Math.round(used[1].cpu * 10) / 10, "website MB": Math.round(used[1].ram) } : {}),
      }),
    );
    await Promise.all(gone);
  }
  const ended = [server, web].filter(Boolean).map((p) => new Promise((r) => p.once("exit", r)));
  web && web.kill();
  server.kill();
  await Promise.all(ended);
  rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
}
