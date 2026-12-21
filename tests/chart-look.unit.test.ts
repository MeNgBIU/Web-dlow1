// How drawings and the chart look: saved values, colours and the place of a text. Nothing here reads a price.
import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanLook, DEFAULT_LOOK, paintOf, PARTS, type Look } from "../lib/chartLook.ts";
import { alpha, contrast, hex, isDark, mix } from "../lib/color.ts";
import { CAN, cleanLooks, labelPlace, reach } from "../lib/drawingStyle.ts";
import { Drawings, keyOf, shownOn, type Drawing, type Scope } from "../lib/drawings.ts";
import { THEMES } from "../lib/themes.ts";

class Box {
  items = new Map<string, string>();
  getItem(k: string) {
    return this.items.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.items.set(k, v);
  }
}
const GOLD: Scope = { workspace: "ana", source: "Native:Lirunex-Demo", symbol: "XAUUSD.std" };
const line: Drawing = { id: "a", type: "trend", color: "#099575", points: [{ t: 1765800000, p: 4300.123456 }, { t: 1765843200, p: 4310.5 }], tf: "H1" };
const FULL: Drawing = {
  ...line,
  text: "Order Block\nជាភាសាខ្មែរ",
  style: { width: 4, dash: "dotted", opacity: 0.5, fill: "#ff0000", fillOpacity: 0.25, left: true, right: false },
  label: { color: "#112233", size: 22, bold: true, italic: true, h: "right", v: "bottom", out: true, turn: false },
  locked: true,
  hidden: true,
  off: ["M1", "H4"],
};

test("colours: read, written, mixed and compared", () => {
  assert.deepEqual([hex("2166EE"), hex("#fff"), hex(" #0a0B10 "), hex("red"), hex("#12"), hex(null), hex("#12345678")], ["#2166ee", "#ffffff", "#0a0b10", null, null, null, null]);
  assert.deepEqual([alpha("#2166ee", 0), alpha("#2166ee", 1), alpha("#2166ee", 30 / 255), alpha("#2166ee", 9)], ["#2166ee00", "#2166eeff", "#2166ee1e", "#2166eeff"]);
  assert.equal(mix("#000000", "#ffffff", 0.5), "#808080");
  assert.ok(Math.abs(contrast("#000000", "#ffffff") - 21) < 0.01 && contrast("#123456", "#123456") === 1);
  assert.deepEqual(["#000000", "#111c30", "#ffffff", "#ffe680"].map(isDark), [true, true, false, false]);
});

test("every setting of a drawing is kept exactly, for the symbol and not for a timeframe", () => {
  const box = new Box();
  const a = new Drawings(GOLD, box);
  a.change([line]);
  a.change([FULL]);
  const again = new Drawings(GOLD, box);
  assert.deepEqual(again.list, [FULL]);
  assert.equal(JSON.parse(box.getItem(again.key)!).v, 4);
  assert.equal([...box.items.keys()].filter((k) => k.startsWith("atc:drawings")).length, 1);
  a.undo();
  assert.deepEqual(new Drawings(GOLD, box).list, [line], "one step back takes the settings away");
});

test("records of version 2 are read as they are, and nothing is set aside", () => {
  const box = new Box();
  const old = { v: 2, source: GOLD.source, symbol: GOLD.symbol, drawings: [line, { id: "b", type: "text", color: "#fff", text: "Note", points: [line.points[0]] }], imported: { H1: ["old-H1-x-1"] } };
  const raw = JSON.stringify(old);
  box.setItem(keyOf(GOLD), raw);
  const d = new Drawings(GOLD, box);
  assert.deepEqual(d.list, old.drawings);
  assert.equal(box.getItem(keyOf(GOLD)), raw, "reading changes nothing");
  d.change([...d.list, { ...line, id: "c", type: "arrow" }]);
  const file = JSON.parse(box.getItem(keyOf(GOLD))!);
  assert.deepEqual([file.v, file.drawings.slice(0, 2), file.imported], [4, old.drawings, old.imported]);
  assert.equal(box.getItem(keyOf(GOLD) + ":damaged"), null);
});

test("a wrong setting is left out; the drawing, its moments and its prices stay", () => {
  const bad: any = { ...line, text: 7, style: { width: "wide", dash: "wavy", opacity: 9, fill: "url(x)", fillOpacity: -1, left: 1 }, label: { color: "<b>", size: 1e9, h: "up" }, locked: "yes", hidden: 1, off: "M1" };
  assert.deepEqual(cleanLooks(bad), { ...line, style: { opacity: 1, fillOpacity: 0 }, label: { size: 48 } });
  assert.equal(cleanLooks({ ...line, text: "x".repeat(999) }).text!.length, 300);
  assert.deepEqual(cleanLooks({ ...line, style: {}, label: {}, off: [], locked: false }), line);
  const words = "<img src=x onerror=alert(1)>";
  assert.equal(cleanLooks({ ...line, text: words }).text, words, "kept as plain words; the chart paints them, it does not read them as HTML");
});

test("visibility: hidden, or not on some timeframes", () => {
  assert.deepEqual([shownOn(line, "M1"), shownOn({ ...line, off: ["M1"] }, "M1"), shownOn({ ...line, off: ["M1"] }, "H1"), shownOn({ ...line, hidden: true }, "H1")], [true, false, true, false]);
});

test("a line goes on to the side of the screen that was chosen, also when it was drawn backwards", () => {
  const [a, z] = [{ x: 100, y: 100 }, { x: 200, y: 50 }];
  assert.deepEqual(reach(a, z, false, false), [a, z]);
  for (const [from, to] of [[a, z], [z, a]]) {
    const right = reach(from, to, false, true);
    const left = reach(from, to, true, false);
    assert.ok(Math.max(...right.map((q) => q.x)) > 8e4 && Math.min(...right.map((q) => q.x)) === 100);
    assert.ok(Math.min(...left.map((q) => q.x)) < -8e4 && Math.max(...left.map((q) => q.x)) === 200);
    for (const q of [...right, ...left]) assert.ok(Math.abs(q.y - (150 - q.x / 2)) < 1e-6, "on the same line");
  }
  assert.deepEqual(reach(a, a, true, true), [a, a]);
});

test("the text of a trend line lies along, above, on or below it, and follows it", () => {
  const view = { w: 1000, h: 600 };
  const size = { w: 60, h: 16 };
  const [a, z] = [{ x: 100, y: 300 }, { x: 500, y: 100 }];
  const at = (label: object, p = a, q = z) => labelPlace("trend", label, p, q, size, view);
  const off = (o: { x: number; y: number }) => o.y - (350 - o.x / 2); // under the line: positive
  const [top, middle, bottom] = ["top", "middle", "bottom"].map((v) => at({ v }));
  assert.ok(off(top) < -8 && Math.abs(off(middle)) < 1e-9 && off(bottom) > 8);
  assert.ok(Math.abs(top.angle - Math.atan2(-200, 400)) < 1e-9 && at({ turn: false }).angle === 0);
  assert.ok(at({ h: "left" }).x < top.x && top.x < at({ h: "right" }).x);
  assert.deepEqual(at({}, z, a), at({}), "drawn from right to left: the text is not upside down");
  const moved = at({}, { x: 130, y: 320 }, { x: 530, y: 120 });
  assert.ok(Math.abs(moved.x - top.x - 30) < 1e-9 && Math.abs(moved.y - top.y - 20) < 1e-9);
  assert.deepEqual([a, z], [{ x: 100, y: 300 }, { x: 500, y: 100 }], "the anchors are untouched");
});

test("the text of a rectangle: nine places in it, and beside it", () => {
  const view = { w: 1000, h: 600 };
  const size = { w: 60, h: 16 };
  const [a, z] = [{ x: 600, y: 400 }, { x: 200, y: 200 }]; // drawn from the lower right corner
  const inside = (l: object, style = {}) => {
    const p = labelPlace("rect", l, a, z, size, view, style);
    return { p, in: p.x - 30 >= 200 && p.x + 30 <= 600 && p.y - 8 >= 200 && p.y + 8 <= 400 };
  };
  const places = new Set<string>();
  for (const h of ["left", "center", "right"])
    for (const v of ["top", "middle", "bottom"]) {
      const r = inside({ h, v });
      assert.ok(r.in, h + " " + v);
      places.add(r.p.x + "," + r.p.y);
      assert.ok(!inside({ h, v, out: true }).in, "beside: " + h + " " + v);
    }
  assert.equal(places.size, 9);
  assert.equal(inside({ turn: true }).p.angle, -Math.PI / 2);
  assert.ok(inside({ h: "right" }, { right: true }).p.x > 900, "at the end of an extended box");
});

test("each tool has only the settings that fit it", () => {
  for (const k of ["channel", "rect", "ellipse", "circle", "measure", "triangle", "rotrect", "long"]) assert.ok(CAN[k].fill, k);
  for (const k of ["trend", "ray", "level", "fib", "text", "brush", "vwap"]) assert.ok(!CAN[k].fill, k);
  for (const k of ["trend", "channel", "rect", "fib"]) assert.ok(CAN[k].extend, k);
  for (const k of ["ray", "arrow", "extended", "level", "ellipse", "text"]) assert.ok(!CAN[k].extend, k);
  assert.deepEqual([CAN.level.time, CAN.vline.price, CAN.brush.text, CAN.brush.time], [undefined, undefined, undefined, undefined]);
});

test("the chart's look: damaged or missing values become the usual ones; the old grid choice is kept", () => {
  assert.deepEqual(cleanLook(null), DEFAULT_LOOK);
  for (const bad of [7, "x", [], { theme: "pink", custom: { canvas: "red", other: "#ffffff" }, cross: 3, body: null, wick: { on: "no", up: "#12" } }]) assert.deepEqual(cleanLook(bad), DEFAULT_LOOK);
  assert.deepEqual([cleanLook(null, false).vert, cleanLook(null, false).horz, cleanLook({ vert: true }, false).vert], [false, false, true]);
  const look: Look = { v: 1, theme: "custom", custom: { canvas: "#101010", cross: "#ff0000" }, vert: false, horz: true, cross: "dotted", body: { on: false }, border: { on: true, up: "#00ff00", down: "#ff0000" }, wick: { on: true, up: "#0000ff" } };
  assert.deepEqual(cleanLook(JSON.parse(JSON.stringify(look))), look);
  assert.equal(cleanLook({ body: { on: false }, border: { on: false }, wick: { on: false } }).body.on, true, "never a chart without candles");
});

test("six colours of the candles, each on its own; without one the theme's", () => {
  const usual = paintOf(DEFAULT_LOOK, THEMES.light);
  assert.deepEqual([usual.body, usual.border.on, usual.wick], [{ on: true, up: THEMES.light.up, down: THEMES.light.down }, false, { on: true, up: THEMES.light.up, down: THEMES.light.down }]);
  assert.equal(usual.theme, THEMES.light, "nothing changed: exactly the look from before");
  const six = ["#000001", "#000002", "#000003", "#000004", "#000005", "#000006"];
  const p = paintOf({ ...DEFAULT_LOOK, body: { on: true, up: six[0], down: six[1] }, border: { on: true, up: six[2], down: six[3] }, wick: { on: true, up: six[4], down: six[5] } }, THEMES.midnight);
  assert.deepEqual([p.body.up, p.body.down, p.border.up, p.border.down, p.wick.up, p.wick.down], six);
  assert.deepEqual(p.theme, THEMES.midnight, "the candles change nothing else");
});

test("light, dark and custom: texts and lines can be read on every background", () => {
  assert.equal(paintOf({ ...DEFAULT_LOOK, theme: "dark" }, THEMES.light).theme, THEMES.midnight);
  assert.equal(paintOf({ ...DEFAULT_LOOK, theme: "dark" }, THEMES.emerald).theme, THEMES.emerald);
  assert.equal(paintOf({ ...DEFAULT_LOOK, theme: "light" }, THEMES.midnight).theme, THEMES.light);
  for (let i = 0; i < 4096; i += 7) {
    const canvas = hex(i.toString(16).padStart(3, "0"))!;
    for (const site of Object.values(THEMES)) {
      const p = paintOf({ ...DEFAULT_LOOK, theme: "custom", custom: { canvas } }, site);
      assert.equal(p.theme.canvas, canvas);
      assert.ok(contrast(p.theme.text, canvas) >= 4.5 && contrast(p.price, canvas) >= 4.5 && contrast(p.time, canvas) >= 4.5 && contrast(p.cross, canvas) >= 2.5, canvas + " on " + site.name);
    }
  }
  const own = Object.fromEntries(PARTS.map((k, i) => [k, "#00000" + i]));
  const p = paintOf({ ...DEFAULT_LOOK, theme: "custom", custom: own }, THEMES.light);
  assert.deepEqual([p.theme.canvas, p.vert.color, p.horz.color, p.price, p.time, p.cross], Object.values(own));
  assert.equal(paintOf({ ...DEFAULT_LOOK, theme: "dark", custom: own }, THEMES.light).price, THEMES.midnight.axis, "one's own colours rest while a ready theme is in use");
});
