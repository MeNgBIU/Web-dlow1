// What the browser test and the benchmark of the chart workspace share: the built website, the market data server and the bridge program with
// an invented MT5, all with a temporary database. FIXTURE ONLY: these are not real prices. The build fixes the port of the market data
// server, so one that is in use (3020) is never touched: build with ATC_MARKET_PORT=3121 first.
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { chrome, launch, sleep } from "./browser.mjs";
import { SECRET } from "./market-fixture.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const feedPort = JSON.stringify(JSON.parse(readFileSync(path.join(ROOT, ".next/routes-manifest.json"), "utf8"))).match(/127\.0\.0\.1:(\d+)\/:path/)?.[1];
export const skip = !chrome ? "Chrome or Edge is not installed (set ATC_CHROME)" : feedPort === "3020" ? "build with ATC_MARKET_PORT=3121 first" : false;
const PORT = Number(process.env.ATC_TEST_PORT ?? 3111);
export const BASE = "http://127.0.0.1:" + PORT;
export const OPEN = "http://127.0.0.1:" + (PORT + 1); // the same build, with guests let in

export async function start() {
  const dir = mkdtempSync(path.join(tmpdir(), "atc-desk-ui-"));
  const market = path.join(dir, "market");
  let logs = "";
  const run = (cmd, args, env = {}) => {
    const p = spawn(cmd, args, { cwd: ROOT, env: { ...process.env, ATC_MARKET_DIR: market, ATC_MARKET_PORT: feedPort, ATC_MARKET_ALLOW_FIXTURE: "1", ...env }, stdio: ["ignore", "pipe", "pipe"] });
    for (const s of [p.stdout, p.stderr]) s.on("data", (d) => (logs += d));
    return p;
  };
  const end = (p) => new Promise((r) => (p.exitCode !== null ? r() : (p.once("exit", r), p.kill())));
  const wait = async (f, what) => {
    for (const stop = Date.now() + 60e3; ; await sleep(150)) {
      if (await (async () => f())().catch(() => false)) return;
      if (Date.now() > stop) throw Error(what + "\n" + logs.slice(-3000));
    }
  };
  mkdirSync(market, { recursive: true });
  writeFileSync(path.join(market, "bridge.secret"), SECRET);
  const next = (port, env) => run(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", port, "-H", "127.0.0.1"], { ATC_ACCOUNTS: "1", ATC_ECON_OFFLINE: "1", ATC_TEST_MODE: "1", ...env });
  const server = run(process.execPath, ["scripts/market-server.mjs"]);
  const all = [
    run(path.join(ROOT, "mt5-connector/.venv/Scripts/python.exe"), ["market-data/tests/fake_mt5.py", feedPort, path.join(market, "bridge.secret")], { PYTHONPATH: path.join(ROOT, "market-data"), PYTHONUNBUFFERED: "1" }),
    next(String(PORT), { ATC_DB_FILE: path.join(dir, "site.db"), ATC_MEDIA_DIR: path.join(dir, "media"), ATC_SESSION_SECRET: "x".repeat(40), ATC_LOCAL_AUTH: "1" }),
    next(String(PORT + 1), { ATC_DB_FILE: path.join(dir, "open.db"), ATC_MEDIA_DIR: path.join(dir, "media2"), ATC_SESSION_SECRET: "y".repeat(40), ATC_LOCAL_AUTH: "0", ATC_MARKET_PUBLIC: "test" }),
    server,
  ];
  let browser;
  const close = async () => {
    await browser?.close();
    for (const p of all) await end(p);
    for (let i = 0; i < 20; i++) {
      try {
        return rmSync(dir, { recursive: true, force: true });
      } catch {
        await sleep(250);
      }
    }
  };
  const status = () => JSON.parse(readFileSync(path.join(market, "status.json"), "utf8"));
  try {
    await wait(async () => (await fetch(BASE + "/market/health")).ok && (await fetch(OPEN + "/market/health")).ok, "the website does not reach the market data server");
    await wait(() => Object.values(status().bars).length === 42 && Object.values(status().bars).every((n) => n > 300), "history is not complete");
    const r = await fetch(BASE + "/signin-with-chatgpt", { method: "POST", redirect: "manual", headers: { Origin: BASE, "Content-Type": "application/x-www-form-urlencoded" }, body: "as=owner" });
    const owner = r.headers.get("set-cookie").split(";")[0];
    browser = await launch();
    /** Nothing of an earlier test stays in the account: no drawings, no workspace. */
    const clean = () => {
      const db = new DatabaseSync(path.join(dir, "site.db"));
      for (const sql of ["DELETE FROM chart_drawings", "DELETE FROM user_settings"])
        try {
          db.exec(sql);
        } catch {} // made with the first request
      db.close();
    };
    /** What an older version of the website had stored for the owner, exactly as it wrote it. */
    const older = (key, value) => {
      const db = new DatabaseSync(path.join(dir, "site.db"));
      const { changes } = db.prepare("UPDATE user_settings SET value = ? WHERE key = ?").run(JSON.stringify(value), key);
      db.close();
      if (changes !== 1) throw Error(key + " is not stored yet");
    };
    const stored = (key) => {
      const db = new DatabaseSync(path.join(dir, "site.db"));
      const row = db.prepare("SELECT value FROM user_settings WHERE key = ?").get(key);
      db.close();
      return row?.value;
    };
    return { browser, owner, clean, older, stored, close, feed: server.pid };
  } catch (e) {
    await close();
    throw e;
  }
}

const SPY = `(() => { const W = WebSocket; window.wire = { sockets: [], sent: [], got: 0, bytes: 0 };
  window.WebSocket = class extends W { constructor(...a) { super(...a); wire.sockets.push(this); this.addEventListener("message", (e) => { wire.got++; wire.bytes += e.data.length; }); } send(m) { const x = JSON.parse(m); if (x.op !== "auth" && x.op !== "ping") wire.sent.push(x); super.send(m); } }; })()`;
export const READY = `!!document.querySelector(".native .plot canvas") && !!document.querySelector(".native .ohlc") && !document.querySelector(".native .loading")`;
export const COUNTS = { 1: 1, "2c": 2, "2r": 2, 3: 3, 4: 4, 6: 6 };
/** A page that counts what its connections send and get. */
export async function chart(s, { guest = false, ...o } = {}) {
  const p = await s.browser.page(guest ? OPEN : BASE, { cookie: guest ? "" : s.owner, hash: null, ...o });
  await p.s("Page.addScriptToEvaluateOnNewDocument", { source: SPY });
  await p.open("/#chart");
  await p.until(READY, 30e3);
  return p;
}
export async function choose(p, layout) {
  await p.click(".layoutbtn");
  await p.click(`dialog [data-layout="${layout}"]`);
  await p.until(`document.querySelectorAll(".cell").length === ${COUNTS[layout]} && [...document.querySelectorAll(".cell")].every((c) => c.querySelector(".plot canvas") && c.querySelector(".ohlc")) && !document.querySelector("dialog[open], .native .loading")`, 30e3);
}
export const when = (s) => new Date(s * 1e3).toISOString().slice(0, 16);
/** A date-time field takes its value like this from a person's keyboard, in every language of the browser. */
export const fill = (p, selector, value) => p.ev(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(e, ${JSON.stringify(value)}); e.dispatchEvent(new Event("input", { bubbles: true })); })()`);
/** Starts a replay at a moment of the server's clock. */
export async function begin(p, at) {
  await p.click(".replaybtn");
  await fill(p, ".replayrow .moment input", when(at));
  await p.click(".replayrow .moment .primary");
  await p.until(`!!document.querySelector(".replayclock")`, 30e3);
}
export const option = (p, name, value) => p.ev(`(() => { const s = document.querySelector('.replay select[aria-label="${name}"]'); s.value = "${value}"; s.dispatchEvent(new Event("change", { bubbles: true })); })()`);
export const serverNow = () => Math.floor(Date.now() / 1e3) + 7200; // the fixture's clock is two hours ahead
