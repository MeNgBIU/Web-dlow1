// The chart workspace: what is saved, what each screen shows of it, and what the charts do together.
import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_LOOK } from "../lib/chartLook.ts";
import { apart, arrange, choose, CHOICES, cleanDesk, grow, LAYOUTS, put, together, type Desk, type Layout } from "../lib/desk.ts";
import { DEFAULT_PREFS } from "../lib/toolPrefs.ts";

const ict = { ...DEFAULT_PREFS.ict, on: true };
const desk = (over: object = {}) => cleanDesk({ charts: [{ sym: "EURUSD", tf: "M15", opts: { ema: true } }], ...over });
const big = (layout: Layout, from = desk()) => choose(from, "desktop", layout, DEFAULT_LOOK, ict);

test("nothing saved, or something broken, is one chart as usual", () => {
  const usual = cleanDesk(null);
  assert.equal(usual.layout, "1");
  assert.equal(usual.charts.length, 1);
  assert.deepEqual([usual.charts[0].sym, usual.charts[0].tf, usual.active], ["XAUUSD", "H1", 0]);
  for (const bad of [undefined, 5, "x", [], { layout: "__proto__", charts: "x", active: 9, sync: 1 }, { layout: "constructor", charts: [{ sym: "toString", tf: "M7", opts: { style: "x", zone: 3, lengths: { ema: 1e9 } } }], replay: { speed: 7, step: "x" } }]) assert.deepEqual(cleanDesk(bad), usual, JSON.stringify(bad));
});

test("what is saved comes back the same, and a second reading changes nothing", () => {
  let d = put(big("6"), 3, { sym: "USDJPY", tf: "M1", opts: { style: "line", zone: 0, volume: false, rsi: true, lengths: { rsi: 21 } } as any }); // as an older version saved it
  d = { ...d, active: 3, sync: { symbol: false, tf: true, cross: false, time: true, drawings: false }, replay: { sync: false, speed: 10, step: "M5" } };
  const once = cleanDesk(JSON.parse(JSON.stringify(d)));
  assert.equal(JSON.stringify(cleanDesk(JSON.parse(JSON.stringify(once)))), JSON.stringify(once));
  assert.deepEqual([once.layout, once.active, once.charts.length, once.sync, once.replay], [d.layout, 3, 6, d.sync, d.replay]);
  assert.deepEqual([once.charts[3].sym, once.charts[3].tf, once.charts[3].opts.style, once.charts[3].opts.rsi, once.charts[3].opts.lengths], ["USDJPY", "M1", "line", true, { rsi: 21 }]);
  assert.ok(once.charts[1].ict!.on && once.charts[1].look, "a chart that was added has its own indicator and colours");
  assert.equal(once.charts[0].look, undefined, "the first one has those of the person");
  assert.ok(JSON.stringify(once).length < 6e4, "small enough to be sent when the page closes");
});

test("nothing that does not belong there is kept", () => {
  const d = cleanDesk({ v: 1, password: "x", charts: [{ sym: "XAUUSD", tf: "H1", account: "1", opts: { token: "x" } }, { sym: "XAUUSD", tf: "M5", ict: { on: true, evil: 1 } }], sync: { evil: true } });
  assert.doesNotMatch(JSON.stringify(d), /password|account|token|evil/);
});

test("more charts: each new one is like the one in use, on another timeframe; none is lost when there are fewer again", () => {
  const six = big("6");
  assert.equal(six.charts.length, 6);
  assert.ok(six.charts.every((c) => c.sym === "EURUSD" && c.opts.ema));
  assert.equal(new Set(six.charts.map((c) => c.tf)).size, 6);
  const own = put(six, 4, { sym: "GBPUSD" });
  const back = big("6", big("1", own));
  assert.deepEqual(back.charts, own.charts);
  assert.equal(grow(own, 2, DEFAULT_LOOK, ict), own);
});

test("each screen shows what it has room for, always with the chart in use, and never changes the layout of another", () => {
  for (const layout of Object.keys(LAYOUTS) as Layout[]) for (const screen of ["phone", "tablet", "desktop"] as const) for (let active = 0; active < 6; active++) {
    const d = { ...big("6"), layout, active };
    const { layout: now, shown } = arrange(d, screen);
    assert.ok(CHOICES[screen].includes(now), screen + " " + now);
    assert.ok(shown.includes(active));
    assert.equal(new Set(shown).size, LAYOUTS[now].spots.length);
  }
  const phone = choose(big("6"), "phone", "2r", DEFAULT_LOOK, ict);
  assert.deepEqual([phone.layout, phone.phone], ["6", 2]);
  assert.deepEqual([arrange(phone, "phone").layout, arrange(phone, "phone", true).layout, arrange(phone, "desktop").layout], ["2r", "2c", "6"]);
  assert.deepEqual(arrange(big("6"), "phone"), { layout: "1", shown: [0] }, "one chart, until the person wants two");
});

test("the places of a layout cover its grid once", () => {
  for (const { cols, rows, spots } of Object.values(LAYOUTS)) {
    const seen = new Set<string>();
    for (const [c, r, w, h] of spots) for (let x = c; x < c + w; x++) for (let y = r; y < r + h; y++) seen.add([x, y].join());
    assert.equal(seen.size, cols * rows);
    assert.equal(spots.reduce((n, [, , w, h]) => n + w * h, 0), cols * rows);
  }
});

test("charts are independent, or go together in what the person chose", () => {
  const four = big("4");
  const one = put(four, 1, { sym: "USDJPY", tf: "W1", opts: { ...four.charts[1].opts, sma: true } });
  assert.deepEqual(one.charts.map((c) => c.sym), ["EURUSD", "USDJPY", "EURUSD", "EURUSD"]);
  assert.deepEqual(one.charts.map((c) => c.opts.sma), [false, true, false, false]);
  for (const i of [0, 2, 3]) assert.equal(one.charts[i], four.charts[i], "a chart that did not change is the same object, so it is not made anew");
  const sym = together({ ...one, active: 1 }, "symbol", true);
  assert.ok(sym.charts.every((c) => c.sym === "USDJPY"));
  assert.equal(new Set(sym.charts.map((c) => c.tf)).size, 4, "the timeframes stay");
  assert.ok(put(sym, 3, { sym: "XAUUSD" }).charts.every((c) => c.sym === "XAUUSD"));
  const tf = together({ ...one, active: 1 }, "tf", true);
  assert.ok(tf.charts.every((c) => c.tf === "W1"));
  assert.deepEqual(tf.charts.map((c) => c.sym), one.charts.map((c) => c.sym));
  assert.equal(put(four, 0, { sym: "EURUSD" }), four, "no change is no change");
});

test("drawings that are not shared have a place of their own for each chart; the first chart keeps the old ones", () => {
  const off = together(big("4"), "drawings", false);
  assert.deepEqual([0, 1, 2].map((i) => apart("XAUUSD.x", i, off)), ["XAUUSD.x", "XAUUSD.x#2", "XAUUSD.x#3"]);
  assert.ok([0, 1, 2].every((i) => apart("XAUUSD.x", i, big("4") as Desk) === "XAUUSD.x"));
});
