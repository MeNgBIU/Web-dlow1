// The browser's side of the stream (lib/marketFeed.ts) against the real market data server: several charts on one connection, the same with
// a server from before that, and what happens after a break. FIXTURE candles, no broker, and a few stand-ins for what only a browser has.
// Run: npm run test:market
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, afterEach, before, test } from "node:test";
import { bars, FixtureBridge, GOLD, SECRET, serverNow, STEPS } from "./market-fixture.mjs";

const dir = mkdtempSync(path.join(tmpdir(), "atc-feed-"));
process.env.ATC_MARKET_DIR = dir;
const { Hub } = await import("../lib/server/market/hub.ts");
const { makeTicket, ticketKey } = await import("../lib/server/market/tickets.ts");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, what = f) => {
  for (let i = 0; i < 500 && !f(); i++) await sleep(10);
  assert.ok(f(), String(what));
};
const EUR = { ...GOLD, symbol: "EURUSD", broker: "EURUSD.x" };
const T0 = Math.floor(serverNow() / 3600) * 3600 + 1830;
let hub, server, port, bridge, moment;

// ---------- what the browser has ----------
let old = false; // the server is one from before this version
const sockets = [];
const said = [];
const Real = globalThis.WebSocket;
globalThis.WebSocket = class extends Real {
  constructor() {
    super(`ws://127.0.0.1:${port}/ws`);
    sockets.push(this);
  }
  send(text) {
    const m = JSON.parse(text);
    if (m.op !== "ping") said.push(m.op === "auth" ? { op: "auth" } : m);
    // An old server knows neither `unsub` nor several charts: it does not read what it does not know.
    if (old && m.op === "unsub") return;
    if (old) text = JSON.stringify(m.op === "sub" ? { op: m.op, symbol: m.symbol, tf: m.tf } : m.op === "older" ? { op: m.op, before: m.before } : m);
    super.send(text);
  }
  set onmessage(f) {
    super.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (old && m.op === "status") delete m.status.channels;
      f({ data: JSON.stringify(m) });
    };
  }
};
globalThis.location = { protocol: "http:", host: "test" };
globalThis.window = new EventTarget();
globalThis.document = Object.assign(new EventTarget(), { hidden: false });
globalThis.requestAnimationFrame = (f) => setTimeout(f, 16);
globalThis.cancelAnimationFrame = clearTimeout;
let state = "";
const network = globalThis.fetch;
globalThis.fetch = async (url, o) => {
  if (url !== "/api/market/ticket") return network(url, o); // the bridge of the fixture
  return state ? Response.json({ state }, { status: 403 }) : Response.json({ ticket: makeTicket(ticketKey(), "user-a") });
};
const { MarketFeed } = await import("../lib/marketFeed.ts");

async function start(p = 0) {
  hub = new Hub({ dir, fixture: true });
  server = await hub.listen(p);
  port = server.address().port;
}
const stop = () => {
  hub.stop();
  server.closeAllConnections();
  return new Promise((r) => server.close(r));
};
const history = async () => {
  bridge = new FixtureBridge(`http://127.0.0.1:${port}/ingest`);
  await bridge.fillAll(await bridge.hello([GOLD, EUR]), moment, 2600);
};
before(async () => {
  writeFileSync(path.join(dir, "bridge.secret"), SECRET);
  moment = T0;
  await start();
  await history();
});
after(async () => {
  await stop();
  rmSync(dir, { recursive: true, force: true });
});
const open = []; // of the test that runs
/** A page with a feed; `see` opens a chart and keeps what it was given. */
function page() {
  sockets.length = said.length = 0;
  const feed = new MarketFeed();
  open.push(feed.start());
  return {
    feed,
    see(symbol, tf) {
      const c = { got: [], now: null };
      c.close = feed.watch(symbol, tf, (x) => (c.got.push(x), (c.now = x)));
      return c;
    },
  };
}
afterEach(() => {
  for (const close of open.splice(0)) close();
  old = false;
  state = "";
});
const rowsOf = (c) => c.bars.map((b) => [b.time, b.open, b.high, b.low, b.close, b.volume]);

test("six charts, one connection; each gets its own candles and prices", async () => {
  const p = page();
  const want = [["XAUUSD", "M1"], ["XAUUSD", "M5"], ["XAUUSD", "M15"], ["XAUUSD", "H1"], ["EURUSD", "M1"], ["EURUSD", "H4"]];
  const all = want.map(([s, tf]) => p.see(s, tf));
  await until(() => all.every((c) => c.now?.synced), "all six have their candles");
  all.forEach((c, i) => assert.deepEqual(rowsOf(c.now), bars(want[i][1], 2600, moment).slice(-1500), want[i].join()));
  assert.equal(sockets.length, 1);
  assert.deepEqual(p.feed.load, { lines: 1, channels: 6 });
  await until(() => hub.stats.viewers === 1);
  moment += 5;
  await bridge.price(moment);
  await until(() => all.slice(0, 4).every((c) => c.got.length > 1));
  all.slice(0, 4).forEach((c, i) => assert.deepEqual(rowsOf(c.now).at(-1), bars(want[i][1], 1, moment)[0]));
  assert.equal(all[4].got.filter((x) => !x.reset).length, 0, "a price of gold is nothing for the euro");
  assert.equal(p.feed.quotes.XAUUSD[0], moment * 1e3);
});

test("two charts of the same symbol and timeframe share one stream", async () => {
  const p = page();
  const [a, b] = [p.see("XAUUSD", "M5"), p.see("XAUUSD", "M5")];
  await until(() => a.now && b.now);
  assert.equal(a.now.bars, b.now.bars, "one copy of the candles");
  assert.equal(said.filter((m) => m.op === "sub").length, 1);
  const c = p.see("XAUUSD", "M5");
  assert.ok(c.now.reset && c.now.bars.length, "and a third one has them at once");
  a.close();
  b.close();
  await sleep(1800);
  assert.equal(p.feed.load.channels, 1, "one is still looking");
  c.close();
  await until(() => !p.feed.load.channels);
  await until(() => said.some((m) => m.op === "unsub"));
  moment += 1;
  const messages = p.feed.stats.messages;
  await bridge.price(moment);
  await sleep(200);
  assert.equal(p.feed.stats.messages, messages, "nothing is sent for a chart that nobody sees");
});

test("a chart that is made anew goes on with the same stream; one that comes back has its candles at once and gets the newest", async () => {
  const p = page();
  const a = p.see("XAUUSD", "M1");
  await until(() => a.now);
  a.close();
  const b = p.see("XAUUSD", "M1");
  assert.ok(b.now, "another setting of the chart");
  await sleep(1800);
  assert.equal(said.filter((m) => m.op === "sub").length, 1, "nothing was loaded again");
  b.close();
  await until(() => !p.feed.load.channels);
  moment += 60;
  await bridge.price(moment);
  const c = p.see("XAUUSD", "M1");
  assert.ok(c.now.bars.length >= 1500);
  await until(() => c.now.bars.at(-1).time === bars("M1", 1, moment)[0][0], "the candle of the meantime");
  assert.ok(c.now.bars.every((x, i, l) => !i || x.time - l[i - 1].time === 60), "without a hole");
});

test("older candles: page by page, for the chart that asked, with none twice", async () => {
  const p = page();
  const [a, b] = [p.see("XAUUSD", "M1"), p.see("XAUUSD", "M5")];
  await until(() => a.now && b.now);
  assert.ok(a.now.more);
  assert.ok(p.feed.older("XAUUSD", "M1"));
  assert.equal(p.feed.older("XAUUSD", "M1"), false, "once is enough");
  await until(() => a.now.bars.length >= 2600);
  assert.equal(a.now.more, false);
  assert.equal(b.now.bars.length, 1500);
  assert.ok(a.now.bars.every((x, i, l) => !i || x.time > l[i - 1].time));
  assert.equal(p.feed.older("XAUUSD", "M1"), false, "the server has no more");
});

test("several prices between two pictures of the screen are shown once, with the newest", async () => {
  const p = page();
  const a = p.see("XAUUSD", "M1");
  await until(() => a.now);
  const real = globalThis.requestAnimationFrame;
  const frames = [];
  globalThis.requestAnimationFrame = (f) => frames.push(f);
  const n = a.got.length;
  for (let i = 0; i < 5; i++) await bridge.price((moment += 1));
  await until(() => p.feed.quotes.XAUUSD[0] === moment * 1e3);
  assert.deepEqual([a.got.length - n, frames.length], [0, 1]);
  frames[0]();
  globalThis.requestAnimationFrame = real;
  assert.equal(a.got.length - n, 1);
  assert.deepEqual(rowsOf(a.now).at(-1), bars("M1", 1, moment)[0]);
});

test("a market data server from before this version: every chart still gets its candles, on connections of their own", async () => {
  old = true;
  const p = page();
  const [a, b, c] = [p.see("XAUUSD", "M1"), p.see("XAUUSD", "M5"), p.see("XAUUSD", "H1")];
  await until(() => a.now && b.now && c.now);
  assert.deepEqual(p.feed.load, { lines: 3, channels: 3 });
  moment += 2;
  const n = [a, b, c].map((x) => x.got.length);
  await bridge.price(moment);
  await until(() => [a, b, c].every((x, i) => x.got.length > n[i]));
  assert.ok(p.feed.older("XAUUSD", "M5"));
  await until(() => b.now.bars.length > 1500);
  b.close();
  c.close();
  await until(() => p.feed.load.lines === 1);
  a.close();
  const d = p.see("XAUUSD", "M15");
  await until(() => d.now);
  assert.equal(p.feed.load.lines, 1, "one chart after another needs one connection, as before");
});

test("quick changes stay below the server's limit: the connection is never closed for asking too fast", async () => {
  const p = page();
  const all = Object.keys(STEPS);
  let last;
  for (let round = 0; round < 3; round++)
    for (const tf of all) {
      last?.close();
      last = p.see("XAUUSD", tf);
      await sleep(5);
    }
  await until(() => last.now?.synced);
  assert.equal(last.now.tf, "MN1");
  await sleep(300);
  assert.equal(sockets.length, 1);
  assert.equal(sockets[0].readyState, 1);
});

test("the server goes away and comes back: all charts go on, without a hole", async () => {
  const p = page();
  const [a, b] = [p.see("XAUUSD", "M1"), p.see("XAUUSD", "M5")];
  await until(() => a.now && b.now && p.feed.feed.link === "on");
  const links = [];
  p.feed.onFeed((f) => links.at(-1) !== f.link && links.push(f.link));
  const at = port;
  await stop();
  await until(() => p.feed.feed.link === "offline");
  assert.ok(a.now.bars.length, "the last candles stay");
  moment += 180;
  await start(at);
  await history();
  await until(() => a.now.bars.at(-1).time === bars("M1", 1, moment)[0][0] && b.now.bars.at(-1).time === bars("M5", 1, moment)[0][0]);
  assert.ok(a.now.bars.every((x, i, l) => !i || x.time - l[i - 1].time === 60));
  assert.deepEqual(links, ["on", "offline", "on"]);
  assert.deepEqual(p.feed.load, { lines: 1, channels: 2 });
});

test("who may not watch gets a reason and no candles", async () => {
  state = "denied";
  const p = page();
  const a = p.see("XAUUSD", "M1");
  await until(() => p.feed.feed.link === "denied");
  assert.deepEqual([a.now, sockets.length], [null, 0]);
});
