// Rules of the native chart: candles, boundaries, indicators, tickets, WebSocket frames. FIXTURE ONLY, no market prices.
import assert from "node:assert/strict";
import { guestsAllowed } from "../lib/server/market/access.ts";
import { randomBytes } from "node:crypto";
import { test } from "node:test";
import type { Bar } from "../lib/data.ts";
import { warningOf } from "../lib/feedWarning.ts";
import { settingsOf, STUDIES, studyOf, type Settings, type StudyId } from "../lib/indicators.ts";
import { KEEP, MAIN_TIMEFRAMES, onBoundary, ordered, STEP, TIMEFRAMES, Series, sound, usuallyShut, type Row } from "../lib/market/candles.ts";
import { closesIn, join, stateOf } from "../lib/marketFeed.ts";
import { frame } from "../lib/server/market/ws.ts";
import { makeTicket, readTicket } from "../lib/server/market/tickets.ts";

const at = (s: string) => Date.parse(s + "Z") / 1e3;
const row = (time: number, close = 10, volume = 1): Row => [time, 10, Math.max(11, close), Math.min(9, close), close, volume];

test("bars open only on MT5's own boundaries of the server clock", () => {
  assert.ok(onBoundary("M1", at("2026-12-18T10:07:00")));
  assert.ok(!onBoundary("M5", at("2026-12-18T10:07:00")));
  assert.ok(onBoundary("H4", at("2026-12-18T20:00:00")));
  assert.ok(!onBoundary("H4", at("2026-12-18T21:00:00")));
  assert.ok(onBoundary("D1", at("2026-12-18T00:00:00")));
  assert.ok(onBoundary("W1", at("2026-12-13T00:00:00")), "a Sunday");
  assert.ok(!onBoundary("W1", at("2026-12-14T00:00:00")), "a Monday");
  assert.ok(onBoundary("MN1", at("2026-12-01T00:00:00")));
  assert.ok(!onBoundary("MN1", at("2026-12-02T00:00:00")));
});

test("all 21 timeframes of MT5, each with its own length and boundary", () => {
  assert.equal(TIMEFRAMES.length, 21);
  assert.deepEqual(Object.keys(STEP), [...TIMEFRAMES]);
  const midnight = at("2026-12-18T00:00:00");
  for (const tf of TIMEFRAMES.slice(0, 18)) {
    const step = Number(tf.slice(1)) * (tf[0] === "H" ? 3600 : 60);
    assert.equal(STEP[tf], step, tf);
    assert.equal(86400 % step, 0, tf + " starts again at midnight of the server clock");
    assert.ok(onBoundary(tf, midnight) && onBoundary(tf, midnight + step) && !onBoundary(tf, midnight + step + 60 * (step > 60 ? 1 : 0.5)), tf);
    assert.equal(closesIn(tf, midnight, 7200, (midnight - 7200 + step - 5) * 1e3), 5, tf);
  }
  assert.ok(onBoundary("H3", at("2026-12-18T21:00:00")) && !onBoundary("H3", at("2026-12-18T22:00:00")));
  assert.deepEqual(ordered(["H4", "M2", "X1", "M2", null, "MN1"]), ["M2", "H4", "MN1"]);
  assert.deepEqual(ordered(MAIN_TIMEFRAMES), MAIN_TIMEFRAMES);
});

test("a bar that no broker can have sent is refused", () => {
  const t = at("2026-12-18T10:00:00");
  assert.ok(sound("H1", [t, 10, 12, 9, 11, 5]));
  for (const bad of [[t + 60, 10, 12, 9, 11, 5], [t, 10, 9, 8, 11, 5], [t, 10, 12, 10.5, 11, 5], [t, 0, 12, 0, 11, 5], [t, 10, 12, 9, NaN, 5], [t, 10, 12, 9, 11, -1], [t, 10, 12, 9, 11], "x"]) assert.ok(!sound("H1", bad), JSON.stringify(bad));
});

test("the running bar is updated in place and a new one is added once", () => {
  const s = new Series();
  s.fill([row(60), row(120)]);
  assert.equal(s.live([row(60), row(120, 10.5, 2)]), "update");
  assert.equal(s.live([row(60), row(120, 10.5, 2)]), "same");
  assert.equal(s.live([row(120, 10.7, 9), row(180)]), "roll");
  assert.deepEqual(s.rows.map((r) => [r[0], r[4]]), [[60, 10], [120, 10.7], [180, 10]], "the closed bar has its last price");
  assert.equal(s.live([row(60), row(120)]), "old", "a late message changes nothing");
  assert.equal(s.rows.length, 3);
});

test("a missed bar is noticed, nothing is invented, and history closes the gap", () => {
  const s = new Series();
  s.fill([row(60), row(120)]);
  s.synced = true;
  assert.equal(s.live([row(240), row(300)]), "gap");
  assert.equal(s.synced, false);
  assert.equal(s.rows.at(-1)![0], 120, "the gap stays a gap");
  assert.deepEqual(s.fill([row(120, 10.2), row(180), row(240), row(300)]).map((r) => r[0]), [120, 180, 240, 300]);
  assert.deepEqual(s.rows.map((r) => r[0]), [60, 120, 180, 240, 300]);
  assert.deepEqual(s.fill([row(300)]), [], "the same bar again is no change");
});

test("history is limited and is given in pages without overlap", () => {
  const s = new Series();
  s.fill(Array.from({ length: KEEP + 500 }, (_, i) => row(60 * (i + 1))));
  assert.equal(s.rows.length, KEEP);
  const a = s.tail(1500);
  const b = s.tail(1500, a.rows[0][0]);
  assert.equal(a.more, true);
  assert.equal(b.rows.at(-1)![0], a.rows[0][0] - 60);
  assert.equal(s.tail(1500, s.rows[0][0]).rows.length, 0);
});

test("the market counts as shut only when the broker's own last four weeks show it", () => {
  const sunday = at("2026-12-20T10:00:00");
  const hours: Row[] = [];
  for (let t = sunday - 5 * 604800; t < sunday - 36 * 3600; t += 3600) if (![0, 6].includes(new Date(t * 1e3).getUTCDay())) hours.push(row(t));
  assert.equal(usuallyShut(hours, sunday + 900), true);
  assert.equal(usuallyShut(hours, at("2026-12-18T10:30:00")), false, "Friday is normally open: a quiet Friday is not a closed market");
  assert.equal(usuallyShut(hours.slice(-200), sunday), false, "too little history proves nothing");
  assert.equal(usuallyShut([], sunday), false);
});

test("the browser joins older and newer pages without holes or doubles", () => {
  const b = (time: number): Bar => ({ time, open: 1, high: 1, low: 1, close: 1, volume: 1 });
  const times = (x: Bar[]) => x.map((y) => y.time);
  assert.deepEqual(times(join([b(3), b(4)], [b(1), b(2), b(3)], true)), [1, 2, 3, 4]);
  assert.deepEqual(times(join([b(1), b(2), b(3)], [b(2), b(3), b(4)], false)), [1, 2, 3, 4], "reconnect keeps the older page");
  assert.deepEqual(times(join([b(1), b(2)], [b(8), b(9)], false)), [8, 9], "no touching point: the old part is dropped, not glued on");
});

test("nothing is called live when the browser has lost the server", () => {
  const status: any = { states: { XAUUSD: "live" }, link: "ok", symbols: [] };
  assert.equal(stateOf({ link: "on", status, lag: 1 }, "XAUUSD"), "live");
  assert.equal(stateOf({ link: "offline", status, lag: null }, "XAUUSD"), "disconnected");
  assert.equal(stateOf({ link: "connecting", status: null, lag: null }, "XAUUSD"), "connecting");
});

test("time left of the running candle, also for months", () => {
  const t = at("2026-12-18T10:00:00");
  assert.equal(closesIn("H1", t, 7200, (t - 7200 + 600) * 1e3), 3000);
  assert.equal(closesIn("MN1", at("2026-12-01T00:00:00"), 0, at("2026-12-31T23:59:00") * 1e3), 60);
  assert.equal(closesIn("H1", t, null), null, "unknown server clock");
  assert.equal(closesIn("H1", t, 0, (t + 7000) * 1e3), null, "already over");
});

// ---------- indicators: the incremental machines against plain textbook sums ----------
const closes = Array.from({ length: 120 }, (_, i) => 100 + 8 * Math.sin(i / 6) + 3 * Math.cos(i / 2.3) + i * 0.03);
const bars: Bar[] = closes.map((c, i) => ({ time: i + 1, open: closes[i - 1] ?? c, close: c, high: Math.max(c, closes[i - 1] ?? c) + 0.4, low: Math.min(c, closes[i - 1] ?? c) - 0.6, volume: 1 }));
const make = (id: StudyId, set?: Settings) => studyOf(id).make!(settingsOf(studyOf(id), set));
const run = (id: StudyId, length?: number, set?: Settings) => {
  const m = make(id, { ...(length && { length }), ...set });
  return bars.map((b) => m.push(b));
};
const near = (a: number | null, b: number) => assert.ok(a !== null && Math.abs(a - b) < 1e-9, `${a} is not ${b}`);
const avg = (l: number[]) => l.reduce((x, y) => x + y, 0) / l.length;
const emaOf = (l: number[], n: number) => l.slice(n).reduce((v, x) => v + ((x - v) * 2) / (n + 1), avg(l.slice(0, n)));
const wilder = (l: number[], n: number) => l.slice(n).reduce((v, x) => (v * (n - 1) + x) / n, avg(l.slice(0, n)));

test("SMA, EMA and Bollinger Bands", () => {
  near(run("sma", 50).at(-1)![0], avg(closes.slice(-50)));
  assert.equal(run("sma", 50)[48][0], null, "no value before there are enough candles");
  near(run("sma", 50)[49][0], avg(closes.slice(0, 50)));
  near(run("ema", 20).at(-1)![0], emaOf(closes, 20));
  const last = closes.slice(-20);
  const d = Math.sqrt(avg(last.map((x) => (x - avg(last)) ** 2)));
  const [m, u, l] = run("bb", 20).at(-1)!;
  near(m, avg(last));
  near(u, avg(last) + 2 * d);
  near(l, avg(last) - 2 * d);
});

test("RSI and ATR with Wilder's smoothing", () => {
  const diff = closes.slice(1).map((c, i) => c - closes[i]);
  near(run("rsi", 14).at(-1)![0], 100 - 100 / (1 + wilder(diff.map((x) => Math.max(x, 0)), 14) / wilder(diff.map((x) => Math.max(-x, 0)), 14)));
  assert.equal(run("rsi", 14)[13][0], null);
  assert.notEqual(run("rsi", 14)[14][0], null);
  const flat = make("rsi", { length: 2 });
  const same = { time: 1, open: 5, high: 5, low: 5, close: 5, volume: 1 };
  assert.deepEqual([1, 2, 3, 4].map(() => flat.push(same)[0]), [null, null, 50, 50], "a price that never moves is neutral");
  near(run("atr", 14).at(-1)![0], wilder(bars.map((b, i) => (i ? Math.max(b.high, closes[i - 1]) - Math.min(b.low, closes[i - 1]) : b.high - b.low)), 14));
});

test("MACD 12, 26, 9", () => {
  const line = closes.map((_, i) => (i < 25 ? null : emaOf(closes.slice(0, i + 1), 12) - emaOf(closes.slice(0, i + 1), 26))).filter((v) => v !== null) as number[];
  const [h, m, s] = run("macd").at(-1)!;
  near(m, line.at(-1)!);
  near(s, emaOf(line, 9));
  near(h, line.at(-1)! - emaOf(line, 9));
});

test("looking at the running candle does not change the indicator", () => {
  for (const { id } of STUDIES.filter((s) => s.make)) {
    const [a, b] = [make(id), make(id)];
    for (const x of bars) {
      a.peek({ ...x, close: x.close + 5, high: x.high + 5 });
      assert.deepEqual(a.peek(x), b.push(x), id);
      a.push(x);
    }
  }
});

test("settings of an indicator: another price, other lengths and deviations, and nothing senseless", () => {
  const highs = bars.map((b) => b.high);
  near(run("sma", 10, { source: "high" }).at(-1)![0], avg(highs.slice(-10)));
  near(run("ema", 9, { source: "hlc3" }).at(-1)![0], emaOf(bars.map((b) => (b.high + b.low + b.close) / 3), 9));
  const last = closes.slice(-20);
  near(run("bb", 20, { dev: 2.5 }).at(-1)![1], avg(last) + 2.5 * Math.sqrt(avg(last.map((x) => (x - avg(last)) ** 2))));
  const line = closes.map((_, i) => (i < 12 ? null : emaOf(closes.slice(0, i + 1), 5) - emaOf(closes.slice(0, i + 1), 13))).filter((v) => v !== null) as number[];
  near(run("macd", undefined, { fast: 5, slow: 13, signal: 4 }).at(-1)![2], emaOf(line, 4));
  assert.equal(settingsOf(studyOf("sma"), { length: 9 }).length, 9);
  for (const length of [1, 401, 2.5, "9", null, NaN]) assert.equal(settingsOf(studyOf("sma"), { length }).length, 50, "a senseless length is not used: " + length);
  assert.equal(settingsOf(studyOf("sma"), { source: "constructor" }).source, "close");
});

test("a ticket is for one person, for a minute, and cannot be changed", () => {
  const key = randomBytes(32);
  const t = makeTicket(key, "user-1", 1e12);
  assert.equal(readTicket(key, t, 1e12 + 1000), "user-1");
  assert.equal(readTicket(key, t, 1e12 + 61e3), "", "too old");
  assert.equal(readTicket(randomBytes(32), t, 1e12), "", "another key");
  assert.equal(readTicket(key, Buffer.from(JSON.stringify(["user-2", 1e12 + 6e4, "x"])).toString("base64url") + "." + t.split(".")[1], 1e12), "");
  for (const bad of ["", ".", "a.b", null, {}, "x".repeat(700)]) assert.equal(readTicket(key, bad), "");
});

test("frames have the length field of RFC 6455", () => {
  assert.deepEqual([...frame("Hi")], [0x81, 2, 72, 105]);
  assert.deepEqual([...frame("x".repeat(200)).subarray(0, 4)], [0x81, 126, 0, 200]);
  const big = frame("x".repeat(70000));
  assert.equal(big[1], 127);
  assert.equal(Number(big.readBigUInt64BE(2)), 70000);
});

test("the chart warns about old, cut off, missing and late prices, and about nothing else", () => {
  const feed = (rtt: number | null, lag: number | null, link = "on") => ({ link, lag, status: { rtt } }) as never;
  for (const s of ["stale", "disconnected", "empty"] as const) assert.deepEqual(warningOf(feed(200, 5), s), { kind: s });
  for (const s of ["live", "quiet", "closed", "connecting"] as const) assert.equal(warningOf(feed(200, 5), s), null, s);
  assert.deepEqual(warningOf(feed(2500, 1700), "live"), { kind: "delayed", seconds: 4 });
  assert.equal(warningOf(feed(null, null), "live"), null);
  assert.equal(warningOf(feed(null, null, "denied"), "disconnected"), null, "that has its own notice");
});

test("guests: off by default, 'test' only on private addresses, 'confirmed' anywhere", () => {
  const at = (mode: string, origin?: string) => guestsAllowed({ ATC_MARKET_PUBLIC: mode, ATC_MT5_PUBLIC_ORIGIN: origin });
  assert.equal(guestsAllowed({}), false);
  for (const mode of ["1", "true", "public", "Confirmed"]) assert.equal(at(mode), false, mode);
  for (const origin of [undefined, "", "http://localhost:3000", "http://127.0.0.1:3010", "https://pc.example-net.ts.net"]) assert.equal(at("test", origin), true, String(origin));
  for (const origin of ["https://dlow.example", "https://ts.net.evil.example", "https://evil.example/a.ts.net", "http://localhost.evil.example", "https://pc.ts.net.evil.example"]) assert.equal(at("test", origin), false, origin);
  assert.equal(at("confirmed", "https://dlow.example"), true);
});
