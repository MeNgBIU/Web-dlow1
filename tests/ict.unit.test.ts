// "Dlow ICT Liquidity & FVG": every rule checked on small candle sets whose answers were worked out by hand (written beside each test).
// Invented candles only; nothing here is market data.
import assert from "node:assert/strict";
import { test } from "node:test";
import { calcIct, cleanIct, ICT_DEFAULTS, ictMachine, ictVisible, type Gap, type IctResult, type IctSettings, type Level } from "../lib/ict.ts";

const TICK = 0.01;
const T0 = 1_790_000_000;
/** Candles one minute apart from [open, high, low, close]. */
const bars = (rows: number[][]) => rows.map(([open, high, low, close], i) => ({ time: T0 + i * 60, open, high, low, close, volume: 1 }));
const t = (i: number) => T0 + i * 60;
/** A candle with only its high and low mattering: open and close in the middle. */
const hl = (high: number, low: number) => [(high + low) / 2, high, low, (high + low) / 2];
const with_ = (s: Partial<IctSettings>) => ({ ...ICT_DEFAULTS, ...s });
const levels = (rows: number[][], s: Partial<IctSettings> = {}) => calcIct(bars(rows), with_(s), TICK).levels;
const gaps = (rows: number[][], s: Partial<IctSettings> = {}) => calcIct(bars(rows), with_({ bsl: false, ssl: false, ...s }), TICK);

// Highs 1..5, 10, then 5..1: with 5 and 5 candles the swing high is candle 5 (high 10), confirmed by candle 10.
const PEAK = [1, 2, 3, 4, 5, 10, 5, 4, 3, 2, 1].map((h) => hl(h, h - 0.5));

test("a swing high becomes BSL only when its last right-hand candle has closed", () => {
  assert.deepEqual(levels(PEAK.slice(0, 10), { ssl: false }), [], "one right-hand candle is still missing");
  assert.deepEqual(levels(PEAK, { ssl: false }), [{ id: `bsl:${t(5)}`, side: "bsl", price: 10, pivot: t(5), confirmed: t(10), consumed: null, count: 1 }]);
});

test("a swing low becomes SSL the same way", () => {
  const rows = [10, 9, 8, 7, 6, 1, 6, 7, 8, 9, 10].map((l) => hl(l + 0.5, l));
  assert.deepEqual(levels(rows.slice(0, 10), { bsl: false }), []);
  assert.deepEqual(levels(rows, { bsl: false }), [{ id: `ssl:${t(5)}`, side: "ssl", price: 1, pivot: t(5), confirmed: t(10), consumed: null, count: 1 }]);
});

test("left and right lengths are settings; of two equal neighbours the first is the swing", () => {
  // Highs 1, 2, 10, 10, 3, 2, 1 with 2 and 2: candle 2 is higher than both on its left, and no candle on its right is higher.
  // Candle 3 has an equal one on its left, so it is not a swing.
  const rows = [1, 2, 10, 10, 3, 2, 1].map((h) => hl(h, h - 0.5));
  const found = levels(rows, { left: 2, right: 2, ssl: false });
  assert.deepEqual(found.map((l) => [l.pivot, l.price, l.confirmed]), [[t(2), 10, t(4)]]);
  assert.deepEqual(levels(rows, { left: 5, right: 5, ssl: false }), [], "not enough candles for 5 and 5");
});

test("a level is consumed by a later candle that reaches it; strict mode needs a candle beyond it", () => {
  const touch = [...PEAK, hl(9, 8), hl(10, 9)]; // candle 12 reaches exactly 10
  assert.deepEqual(levels(touch, { ssl: false }).map((l) => l.consumed), [t(12)]);
  assert.deepEqual(levels(touch, { ssl: false, consume: "breach" }).map((l) => l.consumed), [null], "reaching is not going beyond");
  assert.deepEqual(levels([...touch, hl(10.01, 9)], { ssl: false, consume: "breach" }).map((l) => l.consumed), [t(13)]);
});

test("sell-side liquidity is taken the same way, by a low that reaches it or goes below it", () => {
  // The swing low is candle 5 (low 1), confirmed by candle 10; candle 12 reaches exactly 1, candle 13 goes below it.
  const valley = [10, 9, 8, 7, 6, 1, 6, 7, 8, 9, 10].map((l) => hl(l + 0.5, l));
  const touch = [...valley, hl(3, 2), hl(2, 1)];
  assert.deepEqual(levels(touch, { bsl: false }).map((l) => l.consumed), [t(12)]);
  assert.deepEqual(levels(touch, { bsl: false, consume: "breach" }).map((l) => l.consumed), [null], "reaching is not going below");
  assert.deepEqual(levels([...touch, hl(1.5, 0.99)], { bsl: false, consume: "breach" }).map((l) => l.consumed), [t(13)]);
});

test("no look-ahead: nothing is consumed before it was confirmed, and earlier candles never show a later level", () => {
  // The last right-hand candle equals the swing (allowed on the right). It confirms the level; it must not consume it.
  const rows = [1, 2, 3, 4, 5, 10, 5, 4, 3, 2, 10].map((h) => hl(h, h - 0.5));
  assert.deepEqual(levels(rows, { ssl: false }).map((l) => [l.price, l.consumed]), [[10, null]]);
  // A replay up to each candle: the level exists from the confirming candle on, never before.
  for (let n = 1; n <= PEAK.length; n++) assert.equal(levels(PEAK.slice(0, n), { ssl: false }).length, n >= 11 ? 1 : 0, "after " + n + " candles");
});

test("equal highs: swings within the tolerance become one level at the higher price; off, only exact equals are merged", () => {
  // Two peaks: 10 (candle 5) and 10.02 (candle 11), each with 5 lower candles on both sides; the second is confirmed by candle 16.
  const second = [1, 2, 3, 4, 5, 10.02, 5, 4, 3, 2, 1].map((h) => hl(h, h - 0.5));
  // The second peak reaches 10.02, beyond 10, so in touch mode it consumes the first. In strict mode with a tolerance it merges:
  const rows = [...PEAK.slice(0, 6), ...second];
  const merged = levels(rows, { ssl: false, equal: true, tol: 3, consume: "breach" });
  assert.equal(merged.length, 2, "candle 11 goes beyond 10 (strict), so the first level is consumed and the second stands alone");
  // Now the first peak at 10.02 and the second at 10: the second does not reach the first, both are active and 2 ticks apart.
  const low2 = [1, 2, 3, 4, 5, 10, 5, 4, 3, 2, 1].map((h) => hl(h, h - 0.5));
  const rows2 = [...[1, 2, 3, 4, 5, 10.02, 5, 4, 3, 2, 1].map((h) => hl(h, h - 0.5)), ...low2.slice(1)];
  assert.deepEqual(levels(rows2, { ssl: false, equal: true, tol: 3 }).map((l) => [l.id, l.price, l.count, l.confirmed]), [[`bsl:${t(5)}`, 10.02, 2, t(10)]]);
  assert.deepEqual(levels(rows2, { ssl: false, equal: true, tol: 1 }).map((l) => [l.price, l.count]), [[10.02, 1], [10, 1]], "2 ticks apart is more than 1 tick");
  assert.deepEqual(levels(rows2, { ssl: false }).map((l) => l.price), [10.02, 10], "equal detection off");
  // Exactly the same price twice is one level even with the detection off (in strict mode the second peak does not consume the first).
  const same = [...PEAK, ...PEAK.slice(1)];
  assert.deepEqual(levels(same, { ssl: false, consume: "breach" }).map((l) => [l.price, l.count]), [[10, 2]]);
});

test("equal lows with a tolerance in ATR", () => {
  // Every candle is 0.5 high, so the true range and ATR are 0.5. A tolerance of 0.1 ATR is 0.05.
  const valley = (low: number) => [10, 9, 8, 7, 6, low, 6, 7, 8, 9, 10].map((l) => hl(l + 0.5, l));
  const rows = [...valley(1), ...valley(1.04).slice(1)];
  const found = levels(rows, { bsl: false, equal: true, tolUnit: "atr", tol: 0.1 });
  assert.deepEqual(found.map((l) => [l.price, l.count]), [[1, 2]], "1.04 is within 0.05 of 1: one level at the lower price");
});

test("a bullish gap: the third low above the first high; the zone keeps the exact edges", () => {
  const r = gaps([[9.5, 10, 9, 9.8], [9.8, 11, 9.7, 10.9], [10.9, 11.5, 10.5, 11.2]]);
  assert.deepEqual(r.gaps, [{ id: `fvg:bull:${t(1)}`, way: "bull", top: 10.5, bottom: 10, mid: 10.25, start: t(0), created: t(1), confirmed: t(2), mitigated: null, jumped: false, touched: null, atr: r.gaps[0]?.atr }]);
  assert.ok(Math.abs(r.gaps[0].atr - 1.1) < 1e-9, "the ATR when it was confirmed: the mean of the true ranges 1, 1.3 and 1");
});

test("a bearish gap: the third high below the first low", () => {
  const r = gaps([[11, 11.5, 10.5, 10.6], [10.6, 10.7, 9.5, 9.6], [9.6, 10, 9, 9.2]]);
  assert.deepEqual(r.gaps.map((g) => [g.way, g.bottom, g.top, g.mid]), [["bear", 10, 10.5, 10.25]]);
});

test("no gap when the candles touch or overlap, and none before the third candle has closed", () => {
  assert.deepEqual(gaps([[9.5, 10, 9, 9.8], [9.8, 11, 9.7, 10.9], [10.9, 11.5, 10, 11.2]]).gaps, [], "third low equals first high: zero size");
  assert.deepEqual(gaps([[9.5, 10, 9, 9.8], [9.8, 11, 9.7, 10.9], [10.9, 11.5, 9.9, 11.2]]).gaps, [], "overlap");
  assert.deepEqual(gaps([[9.5, 10, 9, 9.8], [9.8, 11, 9.7, 10.9]]).gaps, [], "two candles");
});

test("minimum size in ticks: a smaller gap is left out and counted, never hidden without a trace", () => {
  const rows = [[9.5, 10, 9, 9.8], [9.8, 11, 9.7, 10.9], [10.9, 11.5, 10.5, 11.2]]; // 0.50 = 50 ticks
  assert.equal(gaps(rows, { minUnit: "ticks", min: 50 }).gaps.length, 1, "exactly the minimum is kept");
  const r = gaps(rows, { minUnit: "ticks", min: 51 });
  assert.deepEqual([r.gaps.length, r.filtered.small], [0, 1]);
});

test("displacement filter: the middle body must be at least so many ATR; off by default", () => {
  // Ranges 1, 1.3, 1 (true ranges 1, 1.3, 1): ATR after three candles = (1 + 1.3 + 1) / 3 = 1.1. Middle body 1.1.
  const rows = [[9.5, 10, 9, 9.8], [9.8, 11, 9.7, 10.9], [10.9, 11.5, 10.5, 11.2]];
  assert.equal(gaps(rows).gaps.length, 1);
  assert.equal(gaps(rows, { disp: true, dispAtr: 1 }).gaps.length, 1, "1.1 >= 1 × 1.1");
  assert.deepEqual(gaps(rows, { disp: true, dispAtr: 1.5 }).filtered, { small: 0, weak: 1 });
});

test("the four ways a bullish gap [10, 10.5] is mitigated, each only by a later candle", () => {
  const base = [[9.5, 10, 9, 9.8], [9.8, 11, 9.7, 10.9], [10.9, 11.5, 10.6, 11.2]]; // bottom 10, top 10.6, mid 10.3
  const after = [
    [11.2, 11.4, 10.6, 11], // 3: low 10.6 = top → first touch
    [11, 11.1, 10.3, 10.5], // 4: low 10.3 = middle → 50%
    [10.5, 10.6, 10, 10.2], // 5: low 10 = bottom → full fill, but closes above it
    [10.2, 10.3, 9.8, 9.9], // 6: closes below the bottom → close through
  ];
  const when = (mitigation: IctSettings["mitigation"]) => gaps([...base, ...after], { mitigation }).gaps[0].mitigated;
  assert.deepEqual([when("touch"), when("half"), when("full"), when("close")], [t(3), t(4), t(5), t(6)]);
  assert.equal(gaps([...base, ...after]).gaps[0].mitigated, t(5), "full fill is the usual way");
});

test("the four ways for a bearish gap [10, 10.5]", () => {
  const base = [[11, 11.5, 10.5, 10.6], [10.6, 10.7, 9.5, 9.6], [9.6, 10, 9, 9.2]]; // bottom 10, top 10.5, mid 10.25
  const after = [
    [9.2, 10, 9.1, 9.5], // 3: high 10 = bottom → first touch
    [9.5, 10.25, 9.4, 10], // 4: high = middle → 50%
    [10, 10.5, 9.9, 10.2], // 5: high = top → full
    [10.2, 10.7, 10.1, 10.6], // 6: closes above the top → close through
  ];
  const when = (mitigation: IctSettings["mitigation"]) => gaps([...base, ...after], { mitigation }).gaps[0].mitigated;
  assert.deepEqual([when("touch"), when("half"), when("full"), when("close")], [t(3), t(4), t(5), t(6)]);
});

test("a candle that opens beyond the whole gap mitigates it, and says that nothing traded inside", () => {
  const base = [[9.5, 10, 9, 9.8], [9.8, 11, 9.7, 10.9], [10.9, 11.5, 10.5, 11.2]];
  const [g] = gaps([...base, [9.5, 9.8, 9.2, 9.4]]).gaps;
  assert.deepEqual([g.mitigated, g.jumped], [t(3), true]);
  const [h] = gaps([...base, [10.6, 10.7, 9.9, 10]]).gaps;
  assert.deepEqual([h.mitigated, h.jumped], [t(3), false]);
});

test("the same candle twice, or the same history read again, makes no duplicate; candle by candle equals all at once", () => {
  const rows = bars([...PEAK, [9.5, 10, 9, 9.8], [9.8, 11, 9.7, 10.9], [10.9, 11.5, 10.5, 11.2]]);
  const m = ictMachine(ICT_DEFAULTS, TICK);
  for (const b of rows) {
    m.push(b);
    m.push(b);
  }
  m.push(rows[3]); // an older candle
  const once = calcIct(rows, ICT_DEFAULTS, TICK);
  assert.deepEqual(m.result(), once);
  assert.equal(new Set([...once.levels, ...once.gaps].map((x) => x.id)).size, once.levels.length + once.gaps.length, "every id is unique");
  assert.deepEqual(calcIct(rows, ICT_DEFAULTS, TICK), once, "read again: the same");
});

test("the limits: oldest active levels and gaps go first; history is bounded; only the lookback is read", () => {
  // Three separate peaks 10, 11, 12 rising, in strict mode so none consumes another... a rising peak goes beyond the last: use falling peaks.
  const peak = (h: number) => [1, 2, 3, 4, 5, h, 5, 4, 3, 2, 1].map((x) => hl(x, x - 0.5));
  const rows = [...peak(12), ...peak(11).slice(1), ...peak(10).slice(1)];
  assert.deepEqual(levels(rows, { ssl: false }).map((l) => l.price), [12, 11, 10]);
  assert.deepEqual(levels(rows, { ssl: false, maxLevels: 2 }).map((l) => l.price), [11, 10], "the oldest active level is dropped");
  // Consume all three with one high candle; keep a history of one.
  const all = [...rows, hl(13, 9)];
  assert.deepEqual(levels(all, { ssl: false }).map((l) => [l.price, l.consumed]), [[12, t(31)], [11, t(31)], [10, t(31)]]);
  assert.deepEqual(levels(all, { ssl: false, maxHistory: 1 }).map((l) => l.price), [10]);
  // A lookback of 100 candles over 300: the first peak lies before it.
  const long = [...peak(12), ...Array.from({ length: 289 }, () => hl(3, 2.5))];
  assert.equal(levels(long, { ssl: false, lookback: 100 }).length, 0);
  assert.equal(levels(long, { ssl: false, lookback: 5000 }).length, 1);
});

test("stored settings: numbers are bounded, choices and colours checked, unknown keys dropped", () => {
  const s = cleanIct({ left: 0, right: 999, lookback: 1e9, mitigation: "magic", bslColor: "red", sslColor: "#ABCDEF", opacity: 3, frames: ["H1", "x", "H1", "M5"], extra: 1, labels: "yes" });
  assert.deepEqual([s.left, s.right, s.lookback, s.mitigation, s.bslColor, s.sslColor, s.opacity, s.frames, s.labels], [1, 50, 20000, "full", ICT_DEFAULTS.bslColor, "#abcdef", 1, ["H1", "M5"], true]);
  assert.equal("extra" in s, false);
  assert.deepEqual(cleanIct(null), ICT_DEFAULTS);
  assert.deepEqual(cleanIct(ICT_DEFAULTS), ICT_DEFAULTS);
  assert.deepEqual([cleanIct({ extendBars: -3 }).extendBars, cleanIct({ extendBars: 9999 }).extendBars, cleanIct({ extendBars: 7.6 }).extendBars], [0, 500, 8]);
});

test("settings saved before take the new look of the lines and gaps, unless the person chose their own", () => {
  const OLD = { v: 1, bslColor: "#e0606e", sslColor: "#14a38b", dash: "dashed", labelSize: 10, bullColor: "#14a38b", bearColor: "#e0606e", opacity: 0.15 };
  const s = cleanIct(OLD);
  assert.deepEqual([s.v, s.bslColor, s.sslColor, s.dash, s.labelSize, s.extendBars], [4, "#16a34a", "#dc2626", "solid", 12, 5]);
  assert.deepEqual([s.bullColor, s.bearColor, s.opacity, s.border, s.fvgLabelSize], ["#16a34a", "#dc2626", 0.12, false, 11], "the gaps take the new look");
  // Version 2 already had the new lines: only the gaps change, and a gap colour of the person's own stays.
  const two = cleanIct({ v: 2, bslColor: "#e0606e", bullColor: "#14a38b", bearColor: "#654321", opacity: 0.15, border: false });
  assert.deepEqual([two.bslColor, two.bullColor, two.bearColor, two.opacity, two.border], ["#e0606e", "#16a34a", "#654321", 0.12, false]);
  // Version 3 painted borders and the history: a look still at those defaults becomes the clean chart; one chosen stays.
  const three = cleanIct({ v: 3, border: true, history: true, hideConsumed: false, hideMitigated: false });
  assert.deepEqual([three.border, three.history, three.hideConsumed, three.hideMitigated, three.hideTouched, three.showBsl, three.showBull], [false, false, true, true, true, 3, 2]);
  const kept = cleanIct({ v: 3, border: false, history: true, hideConsumed: true, hideMitigated: false });
  assert.deepEqual([kept.border, kept.history, kept.hideConsumed, kept.hideMitigated], [false, false, true, true]);
  assert.equal(cleanIct({ ...ICT_DEFAULTS, border: true, history: true }).border, true, "chosen under version 4: kept");
  const own = cleanIct({ ...OLD, bslColor: "#123456", dash: "dotted", labelSize: 14 });
  assert.deepEqual([own.bslColor, own.sslColor, own.dash, own.labelSize], ["#123456", "#dc2626", "dotted", 14]);
  // Chosen under version 2, the old values stay too.
  assert.deepEqual(cleanIct({ ...ICT_DEFAULTS, dash: "dashed", sslColor: "#14a38b" }).dash, "dashed");
  assert.equal(cleanIct({ ...ICT_DEFAULTS, dash: "dashed", sslColor: "#14a38b" }).sslColor, "#14a38b");
});

// ---------- what is shown: the clean chart (version 4) ----------
test("the first touch is written down apart from the filling: entered is not filled", () => {
  const rows = [[9.5, 10, 9, 9.8], [9.8, 11, 9.7, 10.9], [10.9, 11.5, 10.5, 11.2], [11.2, 11.4, 10.8, 11], [11, 11.1, 10.3, 10.6], [10.6, 10.7, 9.9, 10]];
  const at = (n: number) => calcIct(bars(rows.slice(0, n)), ICT_DEFAULTS, TICK).gaps[0];
  assert.deepEqual([at(3).touched, at(3).mitigated], [null, null], "just formed");
  assert.deepEqual([at(4).touched, at(4).mitigated], [null, null], "the next candle stays above the gap");
  assert.deepEqual([at(5).touched, at(5).mitigated], [t(4), null], "the low 10.3 entered the gap (10 to 10.5) without filling it");
  assert.deepEqual([at(6).touched, at(6).mitigated], [t(4), t(5)], "filled by the low 9.9; the first touch stays where it was");
  // With "first touch" as the mitigation, both are the same candle, as before.
  const touch = calcIct(bars(rows.slice(0, 5)), with_({ mitigation: "touch" }), TICK).gaps[0];
  assert.deepEqual([touch.touched, touch.mitigated], [t(4), t(4)]);
});

const lv = (side: "bsl" | "ssl", price: number, at: number, consumed: number | null = null): Level => ({ id: `${side}:${t(at)}`, side, price, pivot: t(at), confirmed: t(at + 5), consumed, count: 1 });
const gp = (way: "bull" | "bear", bottom: number, top: number, at: number, more: Partial<Gap> = {}): Gap => ({
  id: `fvg:${way}:${t(at)}`, way, top, bottom, mid: (top + bottom) / 2, start: t(at - 1), created: t(at), confirmed: t(at + 1), mitigated: null, jumped: false, touched: null, atr: 2, ...more,
});
const R = (levels: Level[], gaps: Gap[]): IctResult => ({ levels, gaps, filtered: { small: 0, weak: 0 }, last: t(100) });
const ids = (r: IctResult) => [...r.levels.map((l) => l.id), ...r.gaps.map((g) => g.id)];

test("shown: 3 Buyside and 3 Sell Side lines, the nearest to the price; taken ones only with the history", () => {
  const bsl = [101, 102, 103, 104, 105].map((p, i) => lv("bsl", p, i + 1));
  const ssl = [99, 98, 97, 96].map((p, i) => lv("ssl", p, i + 10));
  const taken = [lv("bsl", 100.5, 30, t(40)), lv("ssl", 99.5, 31, t(41))];
  const r = R([...taken, ...bsl, ...ssl], []);
  const v = ictVisible(r, ICT_DEFAULTS, 100, TICK);
  assert.deepEqual(v.levels.map((l) => l.price), [101, 102, 103, 99, 98, 97]);
  assert.deepEqual(ictVisible(r, with_({ history: true, hideConsumed: false }), 100, TICK).levels.map((l) => l.price), [100.5, 101, 102, 103, 99.5, 99, 98, 97]);
  assert.deepEqual(ictVisible(r, with_({ showBsl: 1, showSsl: 0 }), 100, TICK).levels.map((l) => l.price), [101]);
  assert.deepEqual(ictVisible(r, with_({ bsl: false }), 100, TICK).levels.map((l) => l.side), ["ssl", "ssl", "ssl"]);
  // Price moved up to 104.2: the nearest Buyside lines are other ones now.
  assert.deepEqual(ictVisible(r, ICT_DEFAULTS, 104.2, TICK).levels.filter((l) => l.side === "bsl").map((l) => l.price), [104, 105, 103]);
  // Two lines at one price: one is shown, and the next one takes the free place.
  const twice = R([lv("bsl", 101, 1), lv("bsl", 101, 2), lv("bsl", 102, 3), lv("bsl", 103, 4)], []);
  assert.deepEqual(ictVisible(twice, ICT_DEFAULTS, 100, TICK).levels.map((l) => l.id), [`bsl:${t(2)}`, `bsl:${t(3)}`, `bsl:${t(4)}`], "the newer of the two, then the next");
});

test("shown: 2 open gaps in each direction, nearest the price; touched, small and filled ones left out unless asked", () => {
  const gaps = [
    gp("bull", 95, 96, 1), gp("bull", 97, 98, 2), gp("bull", 98.5, 99.5, 3, { touched: t(20) }), gp("bull", 93, 94, 4),
    gp("bull", 99, 99.1, 5), // 0.1: smaller than 0.15 ATR (0.3)
    gp("bear", 101, 102, 6), gp("bear", 103, 104, 7), gp("bear", 105, 106, 8), gp("bear", 100.5, 101, 9, { mitigated: t(30), touched: t(30) }),
  ];
  const r = R([], gaps);
  const v = (s: Partial<IctSettings>, price = 100) => ictVisible(r, with_(s), price, TICK).gaps.map((g) => g.id.split(":")[1] + " " + g.bottom);
  assert.deepEqual(v({}), ["bull 97", "bull 95", "bear 101", "bear 103"]);
  assert.deepEqual(v({ hideTouched: false }), ["bull 98.5", "bull 97", "bear 101", "bear 103"], "a touched gap that is not filled, when asked");
  assert.deepEqual(v({ viewMinUnit: "off", hideTouched: false, showBull: 3 }), ["bull 98.5", "bull 99", "bull 97", "bear 101", "bear 103"], "the size filter off");
  assert.deepEqual(v({ viewMinUnit: "ticks", viewMin: 50, hideTouched: false, showBull: 9 }).filter((x) => x.startsWith("bull")), ["bull 98.5", "bull 97", "bull 95", "bull 93"], "50 ticks = 0.5");
  assert.deepEqual(v({ viewMin: 0.5, showBull: 9 }).filter((x) => x.startsWith("bull")), ["bull 97", "bull 95", "bull 93"], "0.5 ATR = 1: gaps of 1 stay");
  assert.deepEqual(v({ viewMin: 0.6, showBull: 9 }).filter((x) => x.startsWith("bull")), [], "0.6 ATR = 1.2: none is so big");
  assert.deepEqual(v({ history: true, hideMitigated: false }).filter((x) => x.startsWith("bear")), ["bear 100.5", "bear 101", "bear 103"], "a filled gap with the history");
  assert.deepEqual(v({ bear: false }), ["bull 97", "bull 95"]);
  // Price inside a gap: it is the nearest.
  assert.deepEqual(v({}, 95.5), ["bull 95", "bull 93", "bear 101", "bear 103"]);
});

test("shown: the same candles and price always give the same picture, and the result itself never changes", () => {
  const bars2 = bars(Array.from({ length: 400 }, (_, i) => { const m = 100 + 6 * Math.sin(i / 9) + 2 * Math.sin(i / 2.3); return [m, m + 0.8 + (i % 3) * 0.3, m - 0.7 - (i % 4) * 0.2, m + 0.1]; }));
  const r = calcIct(bars2, ICT_DEFAULTS, TICK);
  const copy = JSON.stringify(r);
  const a = ictVisible(r, ICT_DEFAULTS, 100.3, TICK);
  const b = ictVisible(JSON.parse(copy), ICT_DEFAULTS, 100.3, TICK);
  assert.deepEqual(ids(a), ids(b));
  assert.equal(JSON.stringify(r), copy, "nothing in the result was changed or removed");
  assert.ok(a.levels.filter((l) => l.side === "bsl").length <= 3 && a.levels.filter((l) => l.side === "ssl").length <= 3);
  assert.ok(a.gaps.filter((g) => g.way === "bull").length <= 2 && a.gaps.filter((g) => g.way === "bear").length <= 2);
  assert.ok(a.levels.every((l) => l.consumed === null) && a.gaps.every((g) => g.mitigated === null && g.touched === null));
  // Turning a filter off again brings everything back: nothing was lost.
  const all = ictVisible(r, with_({ showBsl: 100, showSsl: 100, showBull: 100, showBear: 100, hideTouched: false, viewMinUnit: "off", history: true, hideConsumed: false, hideMitigated: false }), 100.3, TICK);
  assert.deepEqual(new Set(ids(all)), new Set(ids(r)));
});
