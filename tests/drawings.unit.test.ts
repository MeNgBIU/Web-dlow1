// Drawings belong to a person, a price source and a symbol, never to a timeframe. Invented candles and prices only.
import assert from "node:assert/strict";
import { test } from "node:test";
import { clip, timeAxis } from "../lib/chartTime.ts";
import { Drawings, keyOf, newId, type Drawing, type Scope } from "../lib/drawings.ts";
import { STEP, TIMEFRAMES, type Tf } from "../lib/market/candles.ts";

const at = (s: string) => Date.parse(s + "Z") / 1e3;
const weekend = (t: number) => [0, 6].includes(new Date(t * 1e3).getUTCDay());
/** The opening time of the candle that holds a moment. */
function opening(tf: Tf, t: number) {
  const d = new Date(t * 1e3);
  if (tf === "MN1") return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) / 1e3;
  return tf === "W1" ? Math.floor((t - 259200) / 604800) * 604800 + 259200 : Math.floor(t / STEP[tf]) * STEP[tf];
}
/** Candles like those of gold: no weekend, and no hour from 00:00 to 01:00. */
function candles(tf: Tf, from: number, to: number) {
  const out: { time: number }[] = [];
  for (let t = opening(tf, to); t >= from; t = opening(tf, t - 1)) if (STEP[tf] > 86400 || (!weekend(t) && (STEP[tf] >= 14400 || t % 86400 >= 3600))) out.push({ time: t });
  return out.reverse();
}
const NOW = at("2026-12-17T15:25:00"); // a Thursday

class Box {
  items = new Map<string, string>();
  full = false;
  getItem(k: string) {
    return this.items.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    if (this.full) throw Error("QuotaExceededError");
    this.items.set(k, v);
  }
}
const GOLD: Scope = { workspace: "ana", source: "Native:Lirunex-Demo", symbol: "XAUUSD.std" };
const OLD = { source: "Native:Lirunex-Demo", frames: [...TIMEFRAMES] };
const line = (p = 100, more = {}): Drawing => ({ id: newId(), type: "trend", color: "#099575", points: [{ t: at("2026-12-16T10:00:00"), p }, { t: at("2026-12-17T09:00:00"), p: p + 7.123456 }], tf: "H1", ...more });
const onto = (b: Box, s: Scope = GOLD, old?: typeof OLD) => new Drawings(s, b, old);

test("a moment has its own place on all 21 timeframes, and the place leads back to it", () => {
  const moments = [at("2026-12-11T22:00:00"), at("2026-12-16T10:00:00"), at("2026-12-17T09:00:00")];
  for (const tf of TIMEFRAMES) {
    const bars = candles(tf, NOW - Math.max(14 * 86400, STEP[tf] * 60), NOW);
    const axis = timeAxis(bars, STEP[tf]);
    const places = moments.map(axis.place);
    for (const [i, t] of moments.entries()) {
      const n = bars.findLastIndex((b) => b.time <= t);
      if (bars[n].time === t) assert.equal(places[i], n, tf + ": exactly on its candle");
      else assert.ok(places[i] > n && places[i] < n + 1, tf + ": between the candles around it");
      assert.ok(Math.abs(axis.moment(places[i]) - t) <= 1, tf);
      assert.equal(axis.estimated(t), false);
    }
    assert.ok(places[0] < places[1] && places[1] < places[2], tf + ": in order");
  }
});

test("missing candles, the weekend, the running candle and the empty part on the right", () => {
  const h1 = candles("H1", at("2026-12-10T00:00:00"), NOW).filter((b) => b.time !== at("2026-12-16T10:00:00"));
  const axis = timeAxis(h1, 3600);
  const n = h1.findIndex((b) => b.time === at("2026-12-16T09:00:00"));
  assert.equal(axis.place(at("2026-12-16T10:00:00")), n + 0.5, "a missing candle: half way between its neighbours");
  const friday = h1.findIndex((b) => b.time === at("2026-12-11T23:00:00"));
  const sunday = axis.place(at("2026-12-13T12:00:00"));
  assert.ok(sunday > friday && sunday < friday + 1, "a moment at the weekend lies between Friday and Monday");
  const last = h1.length - 1;
  assert.equal(axis.place(h1[last].time + 1800), last + 0.5);
  assert.equal(axis.place(h1[last].time + 5 * 3600), last + 5);
  assert.equal(axis.moment(last + 5), h1[last].time + 5 * 3600);
});

test("before the loaded candles: close to the place that the real candles give", () => {
  // The same line, seen with all candles and with the newest ones only. What counts is the price where it enters the loaded part.
  for (const [tf, loaded, weeks] of [["M1", 6000, 3], ["M5", 6000, 8], ["M15", 1500, 8], ["H1", 1500, 30], ["H4", 1500, 100]] as [Tf, number, number][]) {
    const from = NOW - weeks * 7 * 86400;
    const all = candles(tf, from, NOW);
    const [whole, part] = [timeAxis(all, STEP[tf]), timeAxis(all.slice(-loaded), STEP[tf])];
    const start = all[0].time;
    const real = whole.place(start) - (all.length - loaded);
    assert.ok(part.estimated(start));
    const off = Math.abs(part.place(start) - real) / Math.abs(real);
    assert.ok(off < 0.06, `${tf}: ${(off * 100).toFixed(1)} % away`);
    assert.ok(Math.abs(part.moment(part.place(start)) - start) <= 60, tf + ": and back to the same moment");
    assert.equal(part.place(all.at(-loaded)!.time), 0, "nothing jumps where the loaded part begins");
  }
});

test("no weekend among the loaded candles: gold is expected to rest, a market that is open every day is not", () => {
  const bars = candles("M1", at("2026-12-15T02:00:00"), NOW);
  const t = at("2026-12-10T12:00:00");
  assert.ok(timeAxis(bars, 60, true).place(t) > timeAxis(bars, 60, false).place(t) + 2000);
  const coin = Array.from({ length: 500 }, (_, i) => ({ time: at("2026-12-01T00:00:00") + i * 3600 }));
  assert.equal(timeAxis(coin, 3600, true).place(coin[0].time - 240 * 3600), -240, "its own weekend candles count, not the expectation");
});

test("only the visible part of a line is drawn, on the same line", () => {
  const [x1, y1, x2, y2] = clip(-3e6, -3e5, 700, 70, -20, -20, 1000, 600)!;
  assert.ok(Math.abs(x1 + 20) < 1e-6 || Math.abs(y1 + 20) < 1e-6);
  assert.deepEqual([x2, y2], [700, 70]);
  assert.ok(Math.abs((y2 - y1) / (x2 - x1) - (70 + 3e5) / (700 + 3e6)) < 1e-9);
  assert.equal(clip(-500, 10, -40, 90, -20, -20, 1000, 600), null);
  assert.equal(clip(5, 700, 900, 700, -20, -20, 1000, 600), null);
});

test("kept for the symbol: no timeframe in the key, the same object everywhere, exact after a reload", () => {
  const box = new Box();
  const a = onto(box);
  const made = [line(), line(2650.123456789, { type: "rect" })];
  assert.equal(a.change(made), true);
  assert.deepEqual([...box.items.keys()], ["atc:drawings:v2:ana:Native:Lirunex-Demo:XAUUSD.std"]);
  assert.deepEqual(onto(box).list, made);
  assert.doesNotMatch([...box.items.values()].join(), /password|login|token/i);
});

test("each kind of edit changes one object; undo and redo go through all of them", () => {
  const box = new Box();
  const d = onto(box);
  const [a, b, c] = [line(1), line(2), line(3)];
  for (const n of [1, 2, 3]) d.change([a, b, c].slice(0, n));
  const moved = { ...b, points: b.points.map((q) => ({ ...q, p: q.p + 5 })) };
  d.change([a, moved, c]);
  const red = { ...moved, color: "#ec4759" };
  d.change([a, red, c]);
  d.change([a, c]);
  d.change([]);
  assert.deepEqual(onto(box).list, []);
  const states = [[a, c], [a, red, c], [a, moved, c], [a, b, c], [a, b], [a], []];
  for (const s of states) assert.ok(d.undo() && JSON.stringify(d.list) === JSON.stringify(s));
  assert.equal(d.canUndo, false);
  for (const s of [...states.slice(0, -1).reverse(), []]) assert.ok(d.redo() && JSON.stringify(onto(box).list) === JSON.stringify(s));
  assert.equal(d.canRedo, false);
  d.change([a]);
  d.change([{ ...a }]);
  d.undo();
  assert.deepEqual(d.list, [], "a click without a change is not a step of undo");
});

test("two tabs on different timeframes: neither loses the other's work", () => {
  const box = new Box();
  const h1 = onto(box);
  const [a, b, c] = [line(1), line(2), line(3)];
  h1.change([a]);
  const m5 = onto(box);
  m5.change([a, b]);
  h1.change([...h1.list, c]); // has not heard of b yet
  assert.deepEqual(new Set(onto(box).list.map((d) => d.id)), new Set([a.id, b.id, c.id]));
  h1.undo();
  assert.deepEqual(h1.list.map((d) => d.id), [a.id, b.id], "undo takes back only its own step");
  m5.change(m5.list.filter((d) => d.id !== a.id));
  let told = 0;
  h1.onChange = () => told++;
  h1.reload();
  assert.deepEqual([h1.list.map((d) => d.id), told], [[b.id], 1]);
  h1.reload();
  const stale = onto(box);
  m5.change([]);
  stale.change([{ ...b, color: "#000000" }]);
  assert.deepEqual(onto(box).list, [], "an edit does not bring back what was deleted elsewhere");
});

test("apart: another symbol, another source, another person, a guest", () => {
  const box = new Box();
  onto(box).change([line()]);
  for (const other of [{ symbol: "EURUSD.std" }, { symbol: "XAUUSD.stdDec" }, { source: "Native:FIXTURE:Lirunex-Demo" }, { source: "Demo" }, { workspace: "dara" }, { workspace: "guest" }]) {
    const scope = { ...GOLD, ...other };
    assert.notEqual(keyOf(scope), keyOf(GOLD));
    assert.deepEqual(onto(box, scope).list, []);
  }
});

test("storage that is full or missing: the drawings stay on the chart and the person is told", () => {
  const box = new Box();
  const d = onto(box);
  const [a, b] = [line(1), line(2)];
  d.change([a]);
  box.full = true;
  assert.equal(d.change([a, b]), false);
  assert.deepEqual(d.list, [a, b]);
  assert.equal(d.undo(), false);
  assert.equal(d.redo(), false);
  box.full = false;
  assert.equal(d.change([a, b, line(3)]), true);
  assert.equal(onto(box).list.length, 3, "nothing was lost");
  assert.equal(new Drawings(GOLD, null).change([a]), false);
  assert.equal(new Drawings().change([a]), true, "the owner is not known yet: no warning");
});

test("a damaged record is set aside, never written over", () => {
  for (const raw of ["{not json", '{"v":9,"drawings":{}}', JSON.stringify({ v: 2, drawings: [line(), { id: "x", type: "trend", color: "#000", points: [{ t: null, p: 1 }] }] })]) {
    const box = new Box();
    box.setItem(keyOf(GOLD), raw);
    const d = onto(box);
    assert.equal(box.getItem(keyOf(GOLD)), raw, "only reading changes nothing");
    d.change([...d.list, line()]);
    assert.equal(box.getItem(keyOf(GOLD) + ":damaged"), raw);
    assert.equal(onto(box).list.length, d.list.length);
  }
});

const v1 = (d: Drawing) => ({ type: d.type, points: d.points, color: d.color, ...(d.text && { text: d.text }) });
const key1 = (tf: string, symbol = "XAUUSD.std") => `atc:Native:Lirunex-Demo:${symbol}:${tf}`;

test("migration: every old drawing once, exact, twins kept, old records untouched", () => {
  const box = new Box();
  const same = v1(line(5));
  const text = v1(line(6, { type: "text", text: "Note" }));
  const odd = { t: 1765800123.75, p: 4321.987654321 };
  box.setItem(key1("H1"), JSON.stringify([same, same, text]));
  box.setItem(key1("M5"), JSON.stringify([same, { type: "level", points: [odd], color: "#fff" }]));
  box.setItem(key1("H1", "EURUSD.std"), JSON.stringify([v1(line(1.1))]));
  const before = [...box.items];
  const d = onto(box, GOLD, OLD);
  assert.deepEqual(d.list.map(({ id, tf, ...x }) => [tf, x]), [["M5", same], ["M5", { type: "level", points: [odd], color: "#fff" }], ["H1", same], ["H1", same], ["H1", text]]);
  assert.equal(new Set(d.list.map((x) => x.id)).size, 5);
  for (const [k, v] of before) assert.equal(box.getItem(k), v);
  assert.equal(d.canUndo, false, "undo does not take the old drawings away");
  for (let i = 0; i < 3; i++) assert.equal(onto(box, GOLD, OLD).list.length, 5, "not a second time");
  d.change(d.list.slice(1).map((x, i) => (i ? x : { ...x, color: "#111111" })));
  assert.deepEqual(onto(box, GOLD, OLD).list, d.list, "what was deleted or changed stays that way");
  box.setItem(key1("H1"), JSON.stringify([same, same, text, v1(line(9))])); // an old tab was still open
  assert.equal(onto(box, GOLD, OLD).list.length, 5, "only the new one is added");
});

test("migration: new drawings that are there already stay; what cannot be converted is counted and left alone", () => {
  const box = new Box();
  const mine = line(1);
  onto(box).change([mine]);
  const bad = JSON.stringify([v1(line(2)), { type: "trend", color: "#fff", points: [{ t: "x", p: 1 }, { t: 1, p: 1 }] }, { type: "future-tool", color: "#fff", points: [{ t: 1, p: 1 }] }]);
  box.setItem(key1("H4"), bad);
  box.setItem(key1("D1"), "[broken");
  const d = onto(box, GOLD, OLD);
  assert.deepEqual([d.list.length, d.refused], [2, 3]);
  assert.deepEqual(d.list[0], mine);
  assert.deepEqual([box.getItem(key1("H4")), box.getItem(key1("D1"))], [bad, "[broken"]);
});

test("migration: the old records go to one person only, also for another symbol", () => {
  const box = new Box();
  box.setItem(key1("H1"), JSON.stringify([v1(line(5))]));
  box.setItem(key1("H1", "EURUSD.std"), JSON.stringify([v1(line(1))]));
  assert.equal(onto(box, GOLD, OLD).list.length, 1);
  for (const s of ["XAUUSD.std", "EURUSD.std"]) assert.equal(onto(box, { ...GOLD, workspace: "guest", symbol: s }, OLD).list.length, 0);
  assert.equal(onto(box, { ...GOLD, symbol: "EURUSD.std" }, OLD).list.length, 1);
});
