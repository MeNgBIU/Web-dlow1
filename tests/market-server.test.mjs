// The market data server with a FIXTURE bridge and real WebSocket connections. No market prices, no broker.
// Run: npm run test:market
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import http from "node:http";
import { connect } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { bars, FixtureBridge, GOLD, opening, SECRET, serverNow, SOURCE, STEPS } from "./market-fixture.mjs";

const dir = mkdtempSync(path.join(tmpdir(), "atc-market-"));
process.env.ATC_MARKET_DIR = dir;
const { Hub } = await import("../lib/server/market/hub.ts");
const { guestId, makeTicket, readTicket, ticketKey } = await import("../lib/server/market/tickets.ts");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let hub, server, port, bridge;
const T0 = Math.floor(serverNow() / 3600) * 3600 + 1830; // a fixed moment inside an hour

async function start(o = {}) {
  hub = new Hub({ dir, fixture: true, perUser: 3, ...o });
  server = await hub.listen(0);
  port = server.address().port;
}
const stop = () => {
  hub.stop();
  server.closeAllConnections();
  return new Promise((r) => server.close(r));
};
/** A viewer that keeps every message. */
async function viewer(user = "user-a", ticket = makeTicket(ticketKey(), user)) {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`);
  const v = { ws, got: [], closed: 0, say: (m) => ws.send(JSON.stringify(m)) };
  ws.onmessage = (e) => v.got.push(JSON.parse(e.data));
  ws.onclose = (e) => (v.closed = e.code);
  await new Promise((ok, no) => ((ws.onopen = ok), (ws.onerror = no)));
  if (ticket !== null) v.say({ op: "auth", ticket });
  v.next = async (test) => {
    for (let i = 0; i < 200; i++, await sleep(10)) {
      const n = v.got.findIndex(test);
      if (n >= 0) return v.got.splice(0, n + 1).at(-1);
    }
    throw Error("no such message; got " + JSON.stringify(v.got).slice(0, 400));
  };
  return v;
}
const until = async (f) => {
  for (let i = 0; i < 300 && !f(); i++) await sleep(10);
  assert.ok(f());
};

before(async () => {
  writeFileSync(path.join(dir, "bridge.secret"), SECRET);
  await start();
  bridge = new FixtureBridge(`http://127.0.0.1:${port}/ingest`);
});
after(async () => {
  await stop();
  rmSync(dir, { recursive: true, force: true });
});

test("only a correctly signed, fresh, never repeated message is accepted", async () => {
  const body = { v: 1, session: bridge.session, seq: 0 };
  assert.equal((await bridge.post(body, { secret: "cd".repeat(32) })).status, 401);
  assert.deepEqual((await bridge.post(body, { stamp: Math.floor(Date.now() / 1e3) - 500 })).body.error, "clock");
  const nonce = "12".repeat(16);
  assert.equal((await bridge.post(body, { nonce })).status, 200);
  assert.equal((await bridge.post(body, { nonce })).status, 401, "the same message again");
  assert.equal((await fetch(`http://127.0.0.1:${port}/ingest`)).status, 404);
  assert.deepEqual(await (await fetch(`http://127.0.0.1:${port}/health`)).json(), { ok: true }, "health says nothing else");
});

test("a real-money account, and fixture data on a real site, are refused", async () => {
  assert.deepEqual((await new FixtureBridge(bridge.url).hello([GOLD], { ...SOURCE, type: "real" })).body, { error: "demo-only" });
  hub.o.fixture = false;
  assert.deepEqual((await new FixtureBridge(bridge.url).hello()).body, { error: "fixture-refused" });
  hub.o.fixture = true;
});

test("the server asks for the history it does not have, then is complete", async () => {
  const old = new FixtureBridge(bridge.url);
  assert.deepEqual((await old.hello([GOLD], SOURCE, null)).body.want.map((w) => w[1]), ["M1", "M5", "M15", "M30", "H1", "H4", "D1", "W1", "MN1"], "a bridge before 1.1 is only asked for what it knows");
  assert.equal(hub.status().timeframes.length, 9);
  const first = await bridge.hello();
  assert.deepEqual(first.body.want.map((w) => w[1]), Object.keys(STEPS), "all 21 timeframes of MT5");
  assert.deepEqual(hub.status().timeframes, Object.keys(STEPS));
  assert.deepEqual(first.body.want[0], ["XAUUSD", "M1", 0]);
  const last = await bridge.fillAll(first, T0);
  assert.deepEqual(last.body.want, []);
});

test("a viewer needs a ticket, and a ticket works once", async () => {
  const none = await viewer("", null);
  none.say({ op: "sub", symbol: "XAUUSD", tf: "M1" });
  await until(() => none.closed === 4001);
  const t = makeTicket(ticketKey(), "user-once");
  const a = await viewer("", t);
  await a.next((m) => m.op === "status");
  const b = await viewer("", t);
  await until(() => b.closed === 4001);
  a.ws.close();
});

test("history first, then only the running bar; a new bar brings the final values of the one before", async () => {
  const v = await viewer();
  const status = (await v.next((m) => m.op === "status")).status;
  assert.equal(status.source.fixture, true);
  assert.deepEqual(status.symbols, [GOLD]);
  v.say({ op: "sub", symbol: "XAUUSD", tf: "M1" });
  const h = await v.next((m) => m.op === "history");
  assert.deepEqual(h.rows, bars("M1", 400, T0), "exactly the bars the bridge sent");
  assert.equal(h.synced, true);

  await bridge.price(T0 + 5);
  const u = await v.next((m) => m.op === "bar");
  assert.deepEqual(u.rows, bars("M1", 1, T0 + 5));
  assert.equal(u.tick[0], (T0 + 5) * 1e3);

  const minute = opening("M1", T0) + 60;
  await bridge.price(minute + 2);
  const r = await v.next((m) => m.op === "bar" && m.rows.length === 2);
  assert.deepEqual(r.rows, bars("M1", 2, minute + 2));
  v.ws.close();
});

test("all viewers of a chart get the same stream; another timeframe is kept apart", async () => {
  const [a, b, c] = [await viewer("u1"), await viewer("u2"), await viewer("u3")];
  for (const [v, tf] of [[a, "M5"], [b, "M5"], [c, "H1"]]) {
    v.say({ op: "sub", symbol: "XAUUSD", tf });
    await v.next((m) => m.op === "history" && m.tf === tf);
  }
  const posts = hub.stats.posts;
  await bridge.price(T0 + 80);
  const [x, y, z] = [await a.next((m) => m.op === "bar"), await b.next((m) => m.op === "bar"), await c.next((m) => m.op === "bar")];
  assert.deepEqual(x, y);
  assert.equal(z.tf, "H1");
  assert.equal(hub.stats.posts, posts + 1, "one message from the bridge fed all three");
  for (const v of [a, b, c]) v.ws.close();
});

test("every timeframe: exact history, a running bar, a new bar, and only one subscription at a time", async () => {
  const v = await viewer("switcher");
  let t = T0 + 81; // the test before this one ended at T0 + 80
  for (const tf of Object.keys(STEPS)) {
    v.say({ op: "sub", symbol: "XAUUSD", tf });
    const h = await v.next((m) => m.op === "history" && m.tf === tf);
    assert.equal(h.synced, true, tf);
    assert.deepEqual(h.rows.slice(0, -1), bars(tf, h.rows.length, T0 + 80).slice(0, -1), tf + ": exactly the broker's closed bars");
    assert.deepEqual([...hub.channels.keys()], ["XAUUSD|" + tf], "the chart before this one is no longer sent");
    const r = await bridge.price((t += 2));
    assert.deepEqual(r.body.watch, [["XAUUSD", tf]], "the bridge hears which chart is open");
    const live = await v.next((m) => m.op === "bar");
    assert.equal(live.tf, tf);
    assert.deepEqual(live.rows, bars(tf, 1, t), tf);
  }
  v.ws.close();
  await until(() => hub.channels.size === 0);
  // The next bar of every timeframe opens on MT5's boundary and the one before it keeps its final values.
  for (const [tf, step] of Object.entries(STEPS)) {
    const s = new (await import("../lib/market/candles.ts")).Series();
    s.rows = bars(tf, 3, T0);
    const next = tf === "MN1" ? opening(tf, opening(tf, T0) + 32 * 86400) : opening(tf, T0) + step;
    assert.equal(s.live(bars(tf, 2, next + 1)), "roll", tf);
    assert.deepEqual(s.rows.slice(-2), bars(tf, 2, next + 1), tf);
  }
});

test("bars missed during an outage come from history before the stream goes on", async () => {
  const v = await viewer();
  v.say({ op: "sub", symbol: "XAUUSD", tf: "M1" });
  await v.next((m) => m.op === "history");
  const later = T0 + 1200; // twenty minutes later
  const r = await bridge.price(later);
  assert.equal(r.body.want[0][1], "M1", "the watched chart first");
  assert.ok(!v.got.some((m) => m.op === "bar"), "nothing is drawn across the gap");
  await bridge.fillAll(r, later);
  const h = await v.next((m) => m.op === "history");
  assert.deepEqual(h.rows.slice(-25), bars("M1", 25, later));
  assert.ok(h.rows.every((b, i) => !i || b[0] - h.rows[i - 1][0] === 60), "no hole");
  v.ws.close();
});

test("damaged bars and a late message change nothing", async () => {
  const before = hub.page("XAUUSD", "M1").rows;
  const bad = hub.stats.bad;
  const [p, c] = bars("M1", 2, T0 + 1200);
  await bridge.send({ prices: { XAUUSD: { tick: [1, 5, 4], moved: true, bars: { M1: [p, [c[0], 1, 0.5, 2, 1, 1]] } }, NOTOURS: { tick: [1, 1, 1] } } });
  assert.equal(hub.stats.bad, bad + 2);
  assert.equal((await bridge.post({ v: 1, session: bridge.session, seq: 1, connected: true })).status, 409);
  assert.deepEqual(hub.page("XAUUSD", "M1").rows, before);
});

test("live, quiet, stale and disconnected are told apart", async () => {
  await bridge.price(T0 + 1201);
  assert.equal(hub.status().states.XAUUSD, "live");
  await bridge.price(T0 + 1202, "XAUUSD", false);
  hub.priced.XAUUSD -= 91e3;
  assert.equal(hub.status().states.XAUUSD, "quiet", "no new price is not called closed");
  await bridge.send({ connected: false, problem: "not-connected" });
  assert.deepEqual([hub.status().states.XAUUSD, hub.status().problem], ["stale", "not-connected"]);
  await bridge.send();
  hub.seen -= 11e3;
  assert.equal(hub.status().states.XAUUSD, "stale");
  hub.seen -= 60e3;
  assert.equal(hub.status().states.XAUUSD, "disconnected");
});

test("Market closed needs the server clock and four weeks of the broker's own hours", async () => {
  const real = Date.now;
  const sunday = Date.parse("2026-12-20T10:00:00Z");
  Date.now = () => sunday;
  try {
    const series = hub.of("XAUUSD", "H1");
    const kept = series.rows;
    series.rows = bars("H1", 900, sunday / 1e3 - 40 * 3600, false);
    [hub.seen, hub.priced.XAUUSD, hub.connected, hub.problem, hub.offset] = [sunday, sunday - 4e7, true, "", 7200];
    assert.equal(hub.status().states.XAUUSD, "closed");
    hub.offset = null;
    assert.equal(hub.status().states.XAUUSD, "quiet", "without a measured clock it is not claimed");
    [series.rows, hub.offset] = [kept, 7200];
  } finally {
    Date.now = real;
  }
});

test("one person cannot open endless charts", async () => {
  const list = [];
  for (let i = 0; i < 3; i++) list.push(await viewer("greedy"));
  const extra = await viewer("greedy");
  await until(() => extra.closed === 4002);
  for (const v of list) v.ws.close();
  await until(() => hub.stats.viewers === 0);
});

const free = () => until(() => hub.stats.viewers === 0 && hub.pending.size === 0);

test("guests: the same stream as a member, many behind one address, and never all the places", async () => {
  const key = ticketKey();
  const name = guestId(key, "203.0.113.7");
  assert.equal(readTicket(key, makeTicket(key, name)), name);
  assert.ok(!name.includes("203.0.113.7") && name !== guestId(key, "203.0.113.8"), "the address cannot be read from the name");
  const kept = { ...hub.o };
  Object.assign(hub.o, { perAddress: 4, maxGuests: 5, maxViewers: 7 });
  const [guest, member] = [await viewer(name), await viewer("user-m")];
  for (const v of [guest, member]) v.say({ op: "sub", symbol: "XAUUSD", tf: "M1" });
  const [a, b] = [await guest.next((m) => m.op === "history"), await member.next((m) => m.op === "history")];
  assert.deepEqual(a, b);
  await bridge.price(hub.page("XAUUSD", "M1").rows.at(-1)[0] + 30);
  assert.deepEqual(await guest.next((m) => m.op === "bar"), await member.next((m) => m.op === "bar"));
  const all = [guest, member];
  for (let i = 0; i < 3; i++) all.push(await viewer(name));
  await until(() => hub.stats.guests === 4);
  const fifth = await viewer(name);
  await until(() => fifth.closed === 4002);
  all.push(await viewer(guestId(key, "203.0.113.8")));
  await until(() => hub.stats.guests === 5);
  const full = await viewer(guestId(key, "203.0.113.9"));
  await until(() => full.closed === 4002);
  all.push(await viewer("user-n")); // a member still gets in
  await until(() => hub.stats.viewers === 7);
  for (const v of all) v.ws.close();
  await free();
  hub.o = kept;
});

test("what a viewer is sent holds prices and nothing about an account", async () => {
  const v = await viewer(guestId(ticketKey(), "203.0.113.7"));
  const { status } = await v.next((m) => m.op === "status");
  assert.deepEqual(Object.keys(status).sort(), ["channels", "link", "now", "offset", "priced", "problem", "quotes", "rtt", "seen", "source", "states", "symbols", "timeframes"]);
  assert.deepEqual(Object.keys(status.source).sort(), ["broker", "fixture", "server", "type"]);
  v.say({ op: "sub", symbol: "XAUUSD", tf: "H1" });
  const h = await v.next((m) => m.op === "history");
  assert.ok(h.rows.length <= 1500 && h.rows.every((r) => r.length === 6));
  assert.doesNotMatch(JSON.stringify([status, h]), /login|balance|equity|profit|password|guest:|user-/i);
  v.ws.close();
  await free();
});

test("an unknown symbol or timeframe brings no answer, and a chart that asks without end is closed", async () => {
  const v = await viewer("hasty");
  for (const m of [{ symbol: "EURUSD", tf: "H1" }, { symbol: "XAUUSD", tf: "M7" }, { symbol: "__proto__", tf: "H1" }, { symbol: "XAUUSD", tf: "constructor" }, {}]) v.say({ op: "sub", ...m });
  v.say({ op: "older", before: 1 });
  v.say({ op: "ping", t: 1 });
  await v.next((m) => m.op === "pong");
  assert.equal(v.got.filter((m) => m.op === "history").length, 0);
  for (let i = 0; i < 50; i++) v.say({ op: "sub", symbol: "XAUUSD", tf: i % 2 ? "M1" : "H1" });
  await until(() => v.closed === 4002);
  assert.ok(hub.stats.limited > 0);
  const chatter = await viewer("chatter");
  for (let i = 0; i < 80; i++) chatter.say({ op: "ping", t: i });
  await until(() => chatter.closed === 4002);
  await free();
});

test("connections without a ticket are few for one address, and unsigned bridge messages are not read", async () => {
  const knock = (address) =>
    new Promise((done) => {
      const s = connect(port, "127.0.0.1", () => s.write(`GET /ws HTTP/1.1\r\nHost: x\r\nX-Forwarded-For: 10.0.0.1, ${address}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: ${Buffer.alloc(16).toString("base64")}\r\n\r\n`));
      s.once("data", (d) => done([Number(d.toString("latin1").slice(9, 12)), s]));
      s.on("error", () => {});
    });
  const first = await Promise.all(Array.from({ length: 20 }, () => knock("198.51.100.1")));
  assert.ok(first.every(([code]) => code === 101));
  assert.equal((await knock("198.51.100.1"))[0], 503);
  const [other, s] = await knock("198.51.100.2");
  assert.equal(other, 101, "another address is not affected");
  for (const [, x] of [...first, [0, s]]) x.destroy();
  await free();
  const r = await fetch(`http://127.0.0.1:${port}/ingest`, { method: "POST", body: "{}" });
  assert.equal(r.status, 401);
});

test("a visit ends when its person does not show a new ticket", async () => {
  const v = await viewer("leaver");
  await v.next((m) => m.op === "status");
  const me = [...hub.viewers.values()][0];
  me.until = Date.now() - 1;
  hub.pings();
  await v.next((m) => m.op === "renew");
  v.say({ op: "auth", ticket: makeTicket(ticketKey(), "leaver") });
  await until(() => me.until > Date.now());
  me.until = Date.now() - 61e3;
  hub.pings();
  await until(() => v.closed === 4001);
});

test("broken and oversized frames close only that connection", async () => {
  const raw = (bytes) =>
    new Promise((done) => {
      const s = connect(port, "127.0.0.1", () => s.write(`GET /ws HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: ${Buffer.alloc(16).toString("base64")}\r\n\r\n`));
      let sent = false;
      let all = Buffer.alloc(0);
      s.on("data", (d) => {
        all = Buffer.concat([all, d]);
        if (!sent) s.write(Buffer.from(bytes));
        sent = true;
      });
      s.on("close", () => done(all.toString("latin1")));
      s.on("error", () => done(all.toString("latin1")));
    });
  assert.match(await raw([0x81, 2, 1, 2]), /101 Switching/, "a frame without a mask");
  await raw([0x81, 0xfe, 0xff, 0xff, 0, 0, 0, 0]);
  await raw([0x82, 0x80, 0, 0, 0, 0]);
  const plain = await new Promise((r) => http.get(`http://127.0.0.1:${port}/ws`, (x) => r(x.statusCode)));
  assert.equal(plain, 404);
  assert.equal((await bridge.send()).status, 200);
});

test("the comparison with an MT5 export finds equal candles, and one that differs", async () => {
  hub.flush();
  const rows = hub.page("XAUUSD", "H1").rows.slice(0, -1);
  const line = (r) => [new Date(r[0] * 1e3).toISOString().slice(0, 10).replaceAll("-", "."), new Date(r[0] * 1e3).toISOString().slice(11, 19), ...r.slice(1), 0, 20].join("\t");
  const file = path.join(dir, "export.csv");
  const compare = () => spawnSync(process.execPath, ["--no-warnings", path.resolve(import.meta.dirname, "../scripts/market-compare.mjs"), file, "XAUUSD", "H1"], { encoding: "utf8" });
  const write = (list) => writeFileSync(file, Buffer.from("\uFEFF" + ["<DATE>\t<TIME>\t<OPEN>\t<HIGH>\t<LOW>\t<CLOSE>\t<TICKVOL>\t<VOL>\t<SPREAD>", ...list.map(line)].join("\r\n"), "utf16le"));
  write(rows);
  const same = compare();
  assert.equal(same.status, 0, same.stdout + same.stderr);
  assert.match(same.stdout, /FIXTURE/);
  write(rows.map((r, i) => (i === 50 ? [r[0], r[1], r[2] + 0.01, r[3], r[4], r[5]] : r)));
  assert.match(compare().stdout, /Different prices: 1[^]*NOT equal/);
});

test("after a restart the last verified candles are there and are not called live", async () => {
  const before = hub.page("XAUUSD", "D1").rows;
  await stop();
  await start();
  assert.deepEqual(hub.page("XAUUSD", "D1").rows, before);
  assert.equal(hub.status().timeframes.length, 21);
  for (const tf of Object.keys(STEPS)) assert.ok(hub.page("XAUUSD", tf).rows.length >= 300, tf + " was kept");
  hub.seen -= 61e3;
  assert.equal(hub.status().states.XAUUSD, "disconnected");
  bridge.url = `http://127.0.0.1:${port}/ingest`;
  assert.deepEqual((await bridge.send()).body, { hello: true }, "the bridge is asked to introduce itself again");
  assert.equal(JSON.parse(readFileSync(path.join(dir, "status.json"), "utf8")).source.server, "Fixture-Demo");
});

test("another broker server starts from nothing, and a second bridge replaces the first", async () => {
  await bridge.hello();
  assert.ok(hub.page("XAUUSD", "M1").rows.length);
  const other = new FixtureBridge(bridge.url);
  await other.hello([GOLD], { ...SOURCE, server: "Other-Demo" });
  assert.equal(hub.page("XAUUSD", "M1").rows.length, 0, "two sources are never mixed");
  assert.deepEqual((await bridge.send()).body, { error: "replaced" });
});
