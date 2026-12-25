// How "Dlow ICT Liquidity & FVG" is painted, on a recording canvas with invented levels and gaps (no browser, no market data).
import assert from "node:assert/strict";
import { test } from "node:test";
import { ICT_DEFAULTS, type Gap, type IctResult, type IctSettings, type Level } from "../lib/ict.ts";
import { paintGaps, paintLevels, type PaintView } from "../lib/ictPaint.ts";

const T0 = 1_790_000_000;
const STEP = 60;
const bar = (i: number) => T0 + i * STEP;
// 10 px per bar from bar 0 at x = 0; 10 px per price unit, price 100 at y = 0.
const view = (over: Partial<PaintView> = {}): PaintView => ({ w: 800, h: 600, at: (t, p) => ({ x: ((t - T0) / STEP) * 10, y: (100 - p) * 10 }), lastTime: bar(40), step: STEP, digits: 2, ...over });

type Call = { op: string; args: number[]; text?: string; font: string; fill: string; stroke: string; width: number; dash: number[]; base: string; alpha: number };
function recorder() {
  const calls: Call[] = [];
  const ctx: any = {
    font: "",
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    globalAlpha: 1,
    textAlign: "left",
    textBaseline: "alphabetic",
    dash: [] as number[],
    path: [] as number[][],
    save() {},
    restore() {},
    setLineDash(d: number[]) { this.dash = d; },
    getLineDash() { return this.dash; },
    beginPath() { this.path = []; },
    moveTo(x: number, y: number) { this.path.push([x, y]); },
    lineTo(x: number, y: number) { this.path.push([x, y]); },
    // Every letter as wide as 0.6 of the font size.
    measureText(s: string) { return { width: s.length * 0.6 * Number(/(\d+)px/.exec(this.font)?.[1] ?? 10) }; },
  };
  const note = (op: string, args: number[], text?: string) =>
    calls.push({ op, args, text, font: ctx.font, fill: ctx.fillStyle, stroke: ctx.strokeStyle, width: ctx.lineWidth, dash: ctx.dash, base: ctx.textBaseline, alpha: ctx.globalAlpha });
  ctx.fillRect = (...a: number[]) => note("fillRect", a);
  ctx.strokeRect = (...a: number[]) => note("strokeRect", a);
  ctx.stroke = () => note("stroke", ctx.path.flat());
  ctx.fillText = (s: string, x: number, y: number) => note("fillText", [x, y], s);
  return { ctx: ctx as CanvasRenderingContext2D, calls };
}
const gap = (way: "bull" | "bear", start: number, bottom: number, top: number, mitigated: number | null = null): Gap => ({
  id: `fvg:${way}:${bar(start + 1)}`, way, top, bottom, mid: (top + bottom) / 2, start: bar(start), created: bar(start + 1), confirmed: bar(start + 2), mitigated, jumped: false, touched: mitigated, atr: 1,
});
const level = (side: "bsl" | "ssl", pivot: number, price: number, consumed: number | null = null): Level => ({ id: `${side}:${bar(pivot)}`, side, price, pivot: bar(pivot), confirmed: bar(pivot + 5), consumed, count: 1 });
const RESULT: IctResult = {
  levels: [level("bsl", 5, 90), level("ssl", 8, 60)],
  gaps: [gap("bull", 10, 70, 74), gap("bear", 20, 80, 80.5), gap("bull", 12, 65, 68, bar(30))], // tall, thin, filled
  filtered: { small: 0, weak: 0 },
  last: bar(39),
};
const paint = (s: Partial<IctSettings> = {}, v = view()) => {
  const { ctx, calls } = recorder();
  const all = { ...ICT_DEFAULTS, ...s };
  paintGaps(ctx, RESULT, all, v);
  paintLevels(ctx, RESULT, all, v);
  return calls;
};

test("open gaps end 5 bars past the latest candle, where the open liquidity lines end; a filled one where it was filled", () => {
  const c = paint();
  const fills = c.filter((x) => x.op === "fillRect");
  const end = (40 + 5) * 10; // bar 40 is the latest; 10 px a bar
  assert.deepEqual(fills.map((f) => [f.args[0], f.args[0] + f.args[2]]), [[100, end], [200, end], [120, 300]], "from candle 1 to the end");
  assert.deepEqual(fills.map((f) => [f.args[1], f.args[3]]), [[260, 40], [195, 5], [320, 30]], "the exact prices of each gap");
  const lines = c.filter((x) => x.op === "stroke" && ["#16a34a", "#dc2626"].includes(x.stroke));
  assert.deepEqual(lines.map((l) => l.args[2]), [end, end], "the liquidity lines end at the same place");
  // As many bars as set; none, or with the extension off, at the latest candle.
  assert.equal(paint({ extendBars: 2 }).find((x) => x.op === "fillRect")!.args[2], (42 * 10) - 100);
  assert.equal(paint({ extendBars: 0 }).find((x) => x.op === "fillRect")!.args[2], 400 - 100);
  assert.equal(paint({ extendZones: false }).find((x) => x.op === "fillRect")!.args[2], 400 - 100);
  // Never to the edge of the chart by themselves: a narrow chart cuts the box at its edge, it does not reach further.
  assert.ok(paint({}, view({ w: 300 })).filter((x) => x.op === "fillRect").every((f) => f.args[0] + f.args[2] <= 302));
});

test("green and red gaps at 12% with a 1 px solid border; a filled one fainter", () => {
  const c = paint({ border: true });
  const fills = c.filter((x) => x.op === "fillRect").map((f) => f.fill);
  assert.deepEqual(fills, ["#16a34a1f", "#dc26261f", "#16a34a0f"], "12% (0x1f of 0xff); filled at half of it");
  const borders = c.filter((x) => x.op === "strokeRect");
  assert.deepEqual(borders.map((b) => [b.stroke, b.width, b.dash, b.alpha]), [["#16a34a", 1, [], 1], ["#dc2626", 1, [], 1], ["#16a34a", 1, [], 0.5]]);
  assert.equal(paint().filter((x) => x.op === "strokeRect").length, 0, "no border unless it is turned on");
  assert.deepEqual(paint({ bullColor: "#123456", opacity: 0.3 }).find((x) => x.op === "fillRect")!.fill, "#1234564d", "colour and opacity are settings");
});

test('"FVG": 500 11 px, right-aligned 5 px inside the box, in the middle of its height, in its colour; only where it fits', () => {
  const words = paint().filter((x) => x.op === "fillText" && x.text === "FVG");
  assert.equal(words.length, 1, "the thin gap and the filled one have none");
  const [w] = words;
  const width = 3 * 0.6 * 11;
  assert.deepEqual([w.font.replace(/ Inter.*/, ""), w.base, w.fill], ["500 11px", "middle", "#16a34a"]);
  assert.equal(w.args[0] + width, 450 - 5, "its right side 5 px inside the right side of the box");
  assert.equal(w.args[1], (260 + 300) / 2, "the middle of the box");
  assert.equal(paint({ labels: false }).filter((x) => x.text === "FVG").length, 0);
  assert.equal(paint({ fvgLabelSize: 14 }).find((x) => x.text === "FVG")!.font.replace(/ Inter.*/, ""), "500 14px");
  // A box only a little wider than the word: left out.
  const narrow = paint({ extendBars: 0 }, view({ lastTime: bar(12) })).filter((x) => x.text === "FVG");
  assert.equal(narrow.length, 0);
});

test("Buyside and Sell Side keep their look", () => {
  const c = paint();
  const words = c.filter((x) => x.op === "fillText" && x.text !== "FVG");
  assert.deepEqual(words.map((w) => [w.text, w.font.replace(/ Inter.*/, ""), w.fill, w.base]), [["Buyside", "600 12px", "#16a34a", "bottom"], ["Sell Side", "600 12px", "#dc2626", "top"]]);
  // A 1 px line lies on the half pixel (100.5, 400.5) to stay sharp; the words are 5 px from it.
  assert.deepEqual(words.map((w) => w.args[1]), [100.5 - 5, 400.5 + 5], "5 px above and below the line");
  assert.deepEqual(words.map((w) => w.args[0] + w.text!.length * 0.6 * 12), [450, 450], "right-aligned at the end of the line");
});
