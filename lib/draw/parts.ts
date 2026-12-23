// What a drawing looks like, as a short list of simple parts in pixels: lines, paths, boxes, ovals and words. The canvas paints this list
// and the pointer is tested against the same list, so what can be seen is what can be taken. Nothing here changes a drawing: time and
// price are the only things that are kept, and the parts are calculated from them again for each view.
import { inOval, ovalOf, type Oval } from "../align.ts";
import { alpha, contrast, hex } from "../color.ts";
import { fmt, inkOn, type Bar } from "../data.ts";
import { CAN, FILL, fontOf, labelOf, labelPlace, LINE, reach, wideOf, type Dash, type XY } from "../drawingStyle.ts";
import type { Drawing } from "../drawings.ts";
import { extensionPrice, levelColor, levelPrice, levelsOf, regression, riskOf, vwap } from "./levels.ts";
import { least, PENS } from "./tools.ts";

type Stroke = { color?: string; width?: number; dash?: Dash | number[]; alpha?: number };
export type Part =
  | ({ k: "line"; a: XY; b: XY; quiet?: true } & Stroke) // quiet: only to be seen, it cannot be taken
  | ({ k: "path"; pts: XY[]; shut?: boolean; fill?: string; line?: boolean; quiet?: true } & Stroke)
  | ({ k: "box"; a: XY; b: XY; fill?: string; line?: boolean; quiet?: true } & Stroke)
  | ({ k: "oval"; o: Oval; fill?: string; ring?: true } & Stroke)
  /** Words of the program. `x`, `y`: the left end of the first base line, or the middle when `mid` is set. With `bg` they have a box, with `edge` a small one with a thin border. */
  | { k: "word"; text: string; x: number; y: number; color?: string; bg?: string; edge?: string; mid?: true; size?: number; bold?: true; alpha?: number }
  /** The person's own words. */
  | { k: "label"; at: XY & { angle: number }; w: number; h: number; lines: string[]; size: number; font: string; color: string; side: "left" | "center" | "right"; gap: boolean; bg?: string; alpha: number };
type Word = Extract<Part, { k: "word" }>;

/** What the parts need to know of the chart. `x` and `y` give the place of a moment and a price on the screen. */
export type Env = {
  w: number;
  h: number;
  digits: number;
  point: number;
  dark: boolean;
  canvas: string;
  ink: string; // the colour of text
  up: string;
  down: string;
  x: (t: number) => number;
  y: (p: number) => number;
  /** The place of a moment counted in candles, where a place is on the screen, and whether it is only an estimate. */
  place: (t: number) => number;
  at: (place: number) => number;
  guess: (t: number) => boolean;
  when: (t: number) => string;
  bars: Bar[];
  measure: (text: string, font: string) => number;
};

export const FONT = '500 13px "Inter Variable","Noto Sans Khmer Variable",sans-serif';
export const fontAt = (size = 13, bold = false) => FONT.replace("500 13px", (bold ? 700 : 500) + " " + size + "px");
const add = (a: XY, b: XY): XY => ({ x: a.x + b.x, y: a.y + b.y });
const sub = (a: XY, b: XY): XY => ({ x: a.x - b.x, y: a.y - b.y });
const half = (a: XY, b: XY): XY => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const dist = (a: XY, b: XY) => Math.hypot(a.x - b.x, a.y - b.y);

/** The ink of a drawing: its own colour, unless it could not be seen on this background. */
export const inkOf = (d: Drawing, e: Env) => {
  const color = hex(d.color) ?? d.color;
  return hex(color) && contrast(color, e.canvas) < 1.2 ? e.ink : color;
};
const onInk = (ink: string) => inkOn(hex(ink) ?? "#808080");
const head = (from: XY, to: XY, wide: number): Part[] => {
  if (dist(from, to) <= 1) return [];
  const [size, way] = [7 + 2.5 * wide, Math.atan2(to.y - from.y, to.x - from.x)];
  return [2.65, -2.65].map((turn) => ({ k: "line", a: to, b: { x: to.x + size * Math.cos(way + turn), y: to.y + size * Math.sin(way + turn) }, dash: "solid" }));
};
const line = (a: XY, b: XY, more: Stroke & { quiet?: true } = {}): Part => ({ k: "line", a, b, ...more });
const time = (seconds: number) => {
  const m = Math.round(Math.abs(seconds) / 60);
  const [d, h] = [Math.floor(m / 1440), Math.floor((m % 1440) / 60)];
  return [d && d + "d", h && h + "h", m % 60 && (m % 60) + "m"].filter(Boolean).slice(0, 2).join(" ") || "0m";
};
const change = (d: number, from: number, e: Env) => `${fmt(d, e.digits)} (${fmt(from ? (100 * d) / from : 0)}%)`;
const count = (a: number, b: number, e: Env) => (e.guess(a) || e.guess(b) ? "≈ " : "") + Math.abs(Math.round(e.place(b) - e.place(a)));

/** The two ends as they are painted: a line may go on to the edge of the chart. */
function ends(d: Drawing, a: XY, z: XY): [XY, XY] {
  if (d.type === "ray") return [a, reach(a, z, true, true)[1]];
  if (d.type === "extended") return reach(a, z, true, true);
  return CAN[d.type]?.extend ? reach(a, z, !!d.style?.left, !!d.style?.right) : [a, z];
}
const sides = (d: Drawing, a: XY, z: XY, e: Env): [number, number] => [d.style?.left ? -20 : Math.min(a.x, z.x), d.style?.right ? e.w + 20 : Math.max(a.x, z.x)];
/** The four corners of a rectangle that may stand at any angle: one side from a to b, and as wide as c is away from it. */
export function turned(a: XY, b: XY, c: XY): XY[] {
  const long = dist(a, b) || 1;
  const n = { x: -(b.y - a.y) / long, y: (b.x - a.x) / long };
  const k = (c.x - a.x) * n.x + (c.y - a.y) * n.y;
  const o = { x: n.x * k, y: n.y * k };
  return [a, b, add(b, o), add(a, o)];
}

type Shape = (d: Drawing, s: XY[], e: Env, ink: string) => Part[];
const fillOf = (d: Drawing, ink: string, opacity = FILL) => alpha(d.style?.fill ?? ink, d.style?.fillOpacity ?? opacity);
const steepness = (a: XY, z: XY) => (Math.atan2(a.y - z.y, z.x - a.x) * 180) / Math.PI;

const straight: Shape = (d, s, e, ink) => {
  const [a, z] = s;
  const [from, to] = ends(d, a, z);
  const wide = wideOf(d.type, d.style);
  const out = [line(from, to)];
  if (d.type === "arrow" || d.style?.end) out.push(...head(a, z, wide));
  if (d.style?.start) out.push(...head(z, a, wide));
  if (d.style?.stats ?? d.type === "info") {
    const [p, q] = d.points;
    out.push({ k: "word", text: `${change(q.p - p.p, p.p, e)}\n${count(p.t, q.t, e)} bars, ${time(q.t - p.t)}\n${fmt(steepness(a, z), 1)}°`, x: z.x + 12, y: z.y, bg: ink, color: onInk(ink), size: 12 });
  }
  return out;
};
const angle: Shape = (d, s, e, ink) => {
  const [a, z] = s;
  const deg = steepness(a, z);
  const r = Math.min(46, Math.max(18, dist(a, z) * 0.5));
  const arc = Array.from({ length: 17 }, (_, i) => (-deg * Math.PI * i) / 16 / 180).map((w) => ({ x: a.x + r * Math.cos(w), y: a.y + r * Math.sin(w) }));
  return [
    ...straight(d, s, e, ink),
    line(a, { x: a.x + r + 14, y: a.y }, { dash: [4, 4], width: 1, quiet: true }),
    { k: "path", pts: arc, line: true, width: 1, dash: "solid", quiet: true },
    { k: "word", text: fmt(deg, 1) + "°", x: a.x + r + 18, y: a.y + (deg >= 0 ? -6 : 16), color: ink },
  ];
};
const channel: Shape = (d, s, _, ink) => {
  const [a, z, c] = s;
  const [from, to] = ends(d, a, z);
  const o = sub(c, a);
  const second = [add(from, o), add(to, o)];
  const out: Part[] = [line(from, to), { k: "path", pts: [from, to, second[1], second[0]], shut: true, fill: fillOf(d, ink) }, line(second[0], second[1])];
  if (d.style?.mid) out.push(line(half(from, second[0]), half(to, second[1]), { dash: "dashed", width: 1 }));
  return out;
};
const pair = (d: Drawing, ink: string, a: XY, b: XY, p: XY, q: XY): Part[] => [line(a, b), { k: "path", pts: [a, b, p, q], shut: true, fill: fillOf(d, ink) }, line(p, q)];
const flat: Shape = (d, [a, b, c], _, ink) => pair(d, ink, a, b, { x: b.x, y: c.y }, { x: a.x, y: c.y });
/** The second line has the slope of the first one, mirrored. */
const disjoint: Shape = (d, [a, b, c], e, ink) => pair(d, ink, a, b, { x: b.x, y: c.y }, { x: a.x, y: e.y(d.points[2].p + (d.points[1].p - d.points[0].p)) });

/** The line through the closing prices between two moments, from the first loaded candle between them to the last one. */
function fitted(d: Drawing, e: Env) {
  const [p, q] = [e.place(d.points[0].t), e.place(d.points[1].t)];
  const [i, j] = [Math.max(0, Math.ceil(Math.min(p, q) - 1e-6)), Math.min(e.bars.length - 1, Math.floor(Math.max(p, q) + 1e-6))];
  const fit = j - i >= 1 ? regression(e.bars.slice(i, j + 1).map((b) => b.close)) : null;
  return fit && { ...fit, i, j };
}
const regress: Shape = (d, s, e, ink) => {
  const fit = fitted(d, e);
  const y = e.y(d.points[0].p);
  if (!fit) return [line({ x: s[0].x, y }, { x: s[1].x, y }, { dash: "dotted" })];
  const row = (k: number) => reach({ x: e.at(fit.i), y: e.y(fit.from + k * fit.dev) }, { x: e.at(fit.j), y: e.y(fit.to + k * fit.dev) }, !!d.style?.left, !!d.style?.right);
  const [low, mid, high] = [row(-2), row(0), row(2)];
  const out: Part[] = [{ k: "path", pts: [...high, low[1], low[0]], shut: true, fill: fillOf(d, ink) }, line(...high), line(...low), line(...mid, { dash: "dashed", width: 1 })];
  // Its oldest candles are not loaded, so the line is that of the loaded ones.
  if (d.points.some((q) => e.guess(q.t))) out.push({ k: "word", text: "≈", x: high[0].x + 4, y: high[0].y - 6 });
  return out;
};
const pitchfork: Shape = (d, [a, b, c], _, ink) => {
  const way = sub(half(b, c), a);
  const go = (p: XY) => reach(p, add(p, way), way.x < 0, way.x >= 0)[1];
  const [tb, tc] = [go(b), go(c)];
  return [{ k: "path", pts: [b, tb, tc, c], shut: true, fill: fillOf(d, ink, 0.08) }, line(b, c, { width: 1 }), line(a, go(a)), line(b, tb), line(c, tc)];
};

const named = (d: Drawing, v: number, price: number | null, e: Env, text?: string) => {
  const l = d.levels ?? {};
  const ratio = l.ratio ?? "percent";
  return [text, ratio === "percent" ? +(100 * v).toFixed(2) + "%" : ratio === "ratio" ? String(+v.toFixed(4)) : "", l.price && price !== null ? "(" + fmt(price, e.digits) + ")" : ""].filter(Boolean).join(" ");
};
/** The levels that are switched on, each with its own look. */
const shown = (d: Drawing, e: Env) =>
  levelsOf(d.type, d.levels)
    .map((l, i) => ({ ...l, color: l.color ?? levelColor(i, e.dark), dash: l.dash ?? d.style?.dash, alpha: l.opacity, width: d.style?.width ?? 1 }))
    .filter((l) => l.on !== false);
const strokeOf = ({ color, dash, alpha, width }: Stroke): Stroke => ({ color, dash, alpha, width });

/** Level lines of prices, with the colour of the space between two of them. */
function rows(d: Drawing, e: Env, x0: number, x1: number, price: (v: number) => number): Part[] {
  const l = d.levels ?? {};
  const list = shown(d, e).map((x) => {
    const p = price(x.v);
    return { ...x, p, y: e.y(p) };
  });
  const out: Part[] = [];
  if (l.fill) {
    const up = [...list].sort((a, b) => a.v - b.v);
    for (let i = 1; i < up.length; i++) out.push({ k: "box", a: { x: x0, y: up[i - 1].y }, b: { x: x1, y: up[i].y }, fill: alpha(up[i].color, l.fillOpacity ?? 0.1), quiet: true });
  }
  const size = l.size ?? 13;
  const [from, to] = [Math.max(0, x0), Math.min(e.w, x1)];
  for (const x of list) {
    const text = named(d, x.v, x.p, e, x.text);
    out.push(line({ x: x0, y: x.y }, { x: x1, y: x.y }, strokeOf(x)));
    if (!text) continue;
    const w = l.side && l.side !== "left" ? e.measure(text, fontAt(size)) : 0;
    out.push({ k: "word", text, x: l.side === "right" ? to - w - 3 : l.side === "center" ? (from + to - w) / 2 : from + 3, y: x.y - 4, color: x.color, size, alpha: x.alpha });
  }
  return out;
}
const guide = { dash: [4, 4], width: LINE };
const fib: Shape = (d, [a, z], e) => {
  const [p, q] = d.points.map((x) => x.p);
  return [line(a, z, guide), ...rows(d, e, ...sides(d, a, z, e), (v) => (d.levels?.back ? levelPrice(q, p, v, d.levels.log) : levelPrice(p, q, v, d.levels?.log)))];
};
const fibext: Shape = (d, [a, b, c], e) => {
  const [p, q, r] = d.points.map((x) => x.p);
  const [x0, x1] = [d.style?.left ? -20 : Math.min(b.x, c.x), d.style?.right ? e.w + 20 : Math.max(b.x, c.x) + Math.abs(b.x - a.x)];
  return [line(a, b, guide), line(b, c, guide), ...rows(d, e, x0, x1, (v) => (d.levels?.back ? extensionPrice(q, p, r, v, d.levels.log) : extensionPrice(p, q, r, v, d.levels?.log)))];
};
const fibchannel: Shape = (d, [a, b, c], e) => {
  const o = sub(c, a);
  const l = d.levels ?? {};
  const list = shown(d, e).map((x) => {
    const k = l.back ? 1 - x.v : x.v;
    const from = add(a, { x: o.x * k, y: o.y * k });
    return { ...x, from, ends: ends(d, from, add(b, { x: o.x * k, y: o.y * k })) };
  });
  const out: Part[] = [];
  if (l.fill) list.forEach((x, i) => i && out.push({ k: "path", pts: [...list[i - 1].ends, x.ends[1], x.ends[0]], shut: true, fill: alpha(x.color, l.fillOpacity ?? 0.1), quiet: true }));
  for (const x of list) {
    const text = named(d, x.v, null, e, x.text);
    const end = l.side === "right" ? add(x.from, sub(b, a)) : x.from;
    out.push(line(...x.ends, strokeOf(x)));
    if (text) out.push({ k: "word", text, x: end.x + 3, y: end.y - 4, color: x.color, size: l.size, alpha: x.alpha });
  }
  return out;
};
const fibtime: Shape = (d, s, e) => {
  const [p, q] = d.points.map((x) => e.place(x.t));
  const out: Part[] = [line(s[0], s[1], guide)];
  for (const l of shown(d, e)) {
    const x = e.at(p + (d.levels?.back ? -1 : 1) * l.v * (q - p));
    if (x < -20 || x > e.w + 20) continue;
    out.push(line({ x, y: 0 }, { x, y: e.h }, strokeOf(l)), { k: "word", text: l.text || String(l.v), x: x + 4, y: e.h - 8, color: l.color, size: d.levels?.size, alpha: l.alpha });
  }
  return out;
};
/** Lines from the first anchor through places above or below the second one. */
const fan = (d: Drawing, [a, b]: XY[], list: ({ y: number; name: string } & Stroke)[]): Part[] =>
  list.flatMap((l) => {
    const out: Part[] = [line(a, reach(a, { x: b.x, y: l.y }, true, true)[1], strokeOf(l))];
    if (l.name) out.push({ k: "word", text: l.name, x: b.x + 5, y: l.y - 4, color: l.color, size: d.levels?.size, alpha: l.alpha });
    return out;
  });
const fibfan: Shape = (d, s, e) => {
  const [p, q] = d.points.map((x) => x.p);
  const list = shown(d, e).map((l) => {
    const price = levelPrice(p, q, d.levels?.back ? 1 - l.v : l.v, d.levels?.log);
    return { ...l, y: e.y(price), name: named(d, l.v, price, e, l.text) };
  });
  return [line(s[0], s[1], guide), ...fan(d, s, list)];
};
export const GANN: [string, number][] = [["1x8", 1 / 8], ["1x4", 1 / 4], ["1x3", 1 / 3], ["1x2", 1 / 2], ["1x1", 1], ["2x1", 2], ["3x1", 3], ["4x1", 4], ["8x1", 8]];
const gannfan: Shape = (d, s, e) => fan(d, s, GANN.map(([name, k], i) => ({ y: s[0].y + (s[1].y - s[0].y) * k, name, color: levelColor(i, e.dark), dash: d.style?.dash, width: d.style?.width ?? 1 })));
const fibcircles: Shape = (d, s, e) => {
  const r = dist(s[0], s[1]);
  const out: Part[] = [line(s[0], s[1], guide)];
  for (const l of shown(d, e)) {
    if (l.v <= 0) continue;
    const text = named(d, l.v, null, e, l.text);
    out.push({ k: "oval", o: { ...s[0], rx: r * l.v, ry: r * l.v }, ring: true, ...strokeOf(l) });
    if (text) out.push({ k: "word", text, x: s[0].x + 3, y: s[0].y + r * l.v - 4, color: l.color, size: d.levels?.size, alpha: l.alpha });
  }
  return out;
};
const gannbox: Shape = (d, [a, z], e) => {
  const [p, q] = d.points.map((x) => x.p);
  return shown(d, e).flatMap((l) => {
    const k = d.levels?.back ? 1 - l.v : l.v;
    const [y, x] = [e.y(levelPrice(p, q, k, d.levels?.log)), a.x + (z.x - a.x) * k];
    const name = named(d, l.v, null, e, l.text);
    const out: Part[] = [line({ x: a.x, y }, { x: z.x, y }, strokeOf(l)), line({ x, y: a.y }, { x, y: z.y }, strokeOf(l))];
    if (name) out.push({ k: "word", text: name, x: Math.max(a.x, z.x) + 4, y: y + 4, color: l.color, size: d.levels?.size ?? 12, alpha: l.alpha });
    return out;
  });
};

const rect: Shape = (d, [a, z], e, ink) => {
  const [x, x2] = d.style?.left || d.style?.right ? sides(d, a, z, e) : [a.x, z.x];
  const out: Part[] = [{ k: "box", a: { x, y: a.y }, b: { x: x2, y: z.y }, fill: fillOf(d, ink), line: true }];
  if (d.style?.mid) out.push(line({ x, y: (a.y + z.y) / 2 }, { x: x2, y: (a.y + z.y) / 2 }, { dash: "dashed", width: 1 }));
  return out;
};
const measured: Shape = (d, [a, z], e, ink) => {
  const [p, q] = d.points;
  const out: Part[] = [{ k: "box", a, b: z, fill: fillOf(d, ink), line: d.type === "measure" }];
  const m = half(a, z);
  const bars = count(p.t, q.t, e) + " bars";
  let text = change(q.p - p.p, p.p, e) + "  ·  " + bars;
  if (d.type === "prange") {
    out.push(line(a, { x: z.x, y: a.y }), line({ x: a.x, y: z.y }, z), line({ x: m.x, y: a.y }, { x: m.x, y: z.y }), ...head({ x: m.x, y: a.y }, { x: m.x, y: z.y }, LINE));
    text = change(q.p - p.p, p.p, e) + "  ·  " + fmt(Math.round(Math.abs(q.p - p.p) / e.point), 0) + " points";
  } else if (d.type === "drange") {
    out.push(line(a, { x: a.x, y: z.y }), line({ x: z.x, y: a.y }, z), line({ x: a.x, y: m.y }, { x: z.x, y: m.y }), ...head({ x: a.x, y: m.y }, { x: z.x, y: m.y }, LINE));
    text = bars + "  ·  " + time(q.t - p.t);
  }
  // The label is there only while a part of the measure is on screen, and stays on it.
  if (Math.max(a.x, z.x) < 0 || Math.min(a.x, z.x) > e.w || Math.max(a.y, z.y) < 0 || Math.min(a.y, z.y) > e.h) return out;
  const x = Math.max(4, Math.min(e.w - e.measure(text, FONT) - 12, Math.min(a.x, z.x)));
  out.push({ k: "word", text, x: x + 6, y: Math.max(26, Math.min(a.y, z.y) - 6) - 6, bg: ink, color: onInk(ink) });
  return out;
};
/** The labels of a position stand beside its right edge: this far from it, from each other, and from the edge of the chart. */
const TAG = { away: 8, gap: 2, rim: 2, size: 12, bg: "#ffffff", gain: "#0b7a4b", loss: "#c62828", entry: "#1d4ed8" };
/** Each label at the height of its line, moved only as far as needed: none covers another one and none is cut off by the chart. */
function aside(tags: { text: string; y: number; at: number; color: string }[], left: number, right: number, e: Env): Part[] {
  const seen = left > e.w || right < 0 ? [] : tags.filter((x) => x.at >= 0 && x.at <= e.h); // no label without its line
  const words = seen.map((x): Word => ({ k: "word", text: x.text, x: 0, y: x.y, mid: true, bg: TAG.bg, edge: x.color, color: x.color, size: TAG.size }));
  if (!words.length) return [];
  const boxes = words.map((x) => wordBox(x, e));
  const [high, step] = [boxes[0].h, boxes[0].h + TAG.gap];
  // Without room beside the edge they go inside it, clear of the round handles on both sides; a position too narrow for that only gives way.
  const wide = Math.max(...boxes.map((b) => b.w));
  const [last, inner] = [e.w - TAG.rim - wide, right - TAG.away - wide];
  const start = right + TAG.away <= last ? right + TAG.away : Math.max(TAG.rim, inner >= left + TAG.away ? Math.min(inner, last) : last);
  words.forEach((x, i) => (x.x = start + boxes[i].w / 2));
  for (let i = words.length - 1, max = e.h - TAG.rim - high / 2; i >= 0; i--, max = words[i + 1].y - step) words[i].y = Math.min(words[i].y, max);
  for (let i = 0, min = TAG.rim + high / 2; i < words.length; min = words[i].y + step, i++) words[i].y = Math.max(words[i].y, min);
  return words;
}
/** Where an imagined trade would begin, win and lose. An analysis only: nothing is sent to a broker, and no money is calculated. */
const position: Shape = (d, s, e, ink) => {
  const [entry, target, stop] = d.points.map((q) => q.p);
  const [left, right, y] = [Math.min(s[0].x, s[1].x), Math.max(s[0].x, s[1].x), s[0].y];
  const [gain, loss] = [d.style?.gain ?? e.up, d.style?.loss ?? e.down];
  const r = riskOf(entry, target, stop, e.point);
  const zone = (p: number, color: string): Part => ({ k: "box", a: { x: left, y }, b: { x: right, y: e.y(p) }, fill: alpha(color, d.style?.fillOpacity ?? 0.16) });
  const edge = (p: number, color?: string) => line({ x: left, y: e.y(p) }, { x: right, y: e.y(p) }, { color });
  const shape = [zone(target, gain), zone(stop, loss), edge(target, gain), edge(stop, loss), edge(entry)];
  if (d.tags === false) return shape; // a click on it hides the labels; the zones and the lines always stay
  const high = TAG.size * 1.3 + 4 + TAG.gap;
  const outer = [{ text: `TP ${fmt(target, e.digits)}`, at: e.y(target), color: TAG.gain }, { text: `SL ${fmt(stop, e.digits)}`, at: e.y(stop), color: TAG.loss }].sort((a, b) => a.at - b.at);
  return [
    ...shape,
    ...aside(
      [
        { ...outer[0], y: Math.min(outer[0].at, y - high) },
        { text: `Entry ${fmt(entry, e.digits)}`, y, at: y, color: TAG.entry },
        { text: `R/R ${r.ratio === null ? "—" : fmt(r.ratio)}`, y: y + high, at: y, color: TAG.entry },
        { ...outer[1], y: Math.max(outer[1].at, y + 2 * high) },
      ],
      left,
      right,
      e,
    ),
  ];
};
const project: Shape = (d, s, e, ink) => {
  const [a, b, c] = d.points;
  const p = c.p + (b.p - a.p);
  const z = { x: e.at(e.place(c.t) + e.place(b.t) - e.place(a.t)), y: e.y(p) };
  return [line(s[0], s[1]), line(s[1], s[2]), line(s[2], z, { dash: "dashed" }), ...head(s[2], z, LINE), { k: "word", text: `${fmt(p, e.digits)}  ·  ${change(p - c.p, c.p, e)}`, x: z.x + 12, y: z.y + 5, bg: ink, color: onInk(ink) }];
};
const curve: Shape = (_, [a, b, c]) => {
  const k = { x: 2 * c.x - (a.x + b.x) / 2, y: 2 * c.y - (a.y + b.y) / 2 }; // so that the curve goes through the third anchor
  const at = (t: number, n: "x" | "y") => (1 - t) ** 2 * a[n] + 2 * t * (1 - t) * k[n] + t * t * b[n];
  return [{ k: "path", line: true, pts: Array.from({ length: 41 }, (_, i) => ({ x: at(i / 40, "x"), y: at(i / 40, "y") })) }];
};
const waves = (names: string[]): Shape => (_, s, __, ink) => [
  { k: "path", pts: s, line: true },
  ...s.map((q, i): Part => ({ k: "word", text: names[i], x: q.x, y: q.y + (q.y <= (s[i ? i - 1 : 1] ?? q).y ? -15 : 15), mid: true, color: ink, bold: true, size: 14 })),
];
const average: Shape = (d, s, e, ink) => {
  const start = Math.max(0, Math.ceil(e.place(d.points[0].t) - 1e-6));
  const list = vwap(e.bars, start);
  if (!list.length) return [line({ x: s[0].x, y: 0 }, { x: s[0].x, y: e.h }, { dash: "dotted" })];
  const [x0, dx] = [e.at(start), e.at(start + 1) - e.at(start)];
  const from = Math.min(list.length - 1, Math.max(0, Math.floor((-20 - x0) / dx)));
  const pts = list.slice(from, Math.max(from + 1, Math.ceil((e.w + 20 - x0) / dx) + 1)).map((p, i) => ({ x: x0 + (from + i) * dx, y: e.y(p) }));
  return [{ k: "path", pts, line: true }, { k: "word", text: (e.guess(d.points[0].t) ? "≈ " : "") + "VWAP " + fmt(list.at(-1)!, e.digits), x: Math.max(4, pts[0].x + 6), y: pts[0].y - 8, color: ink }];
};
const dot = (at: XY, ink: string): Part => ({ k: "oval", o: { ...at, rx: 3, ry: 3 }, fill: ink });
const poly = (at: XY, list: number[][], ink: string): Part => ({ k: "path", pts: list.map(([x, y]) => add(at, { x, y })), shut: true, line: true, fill: ink, width: 1.5, dash: "solid" });
const POINTER = [[0, 0], [9, 11], [4, 11], [4, 23], [-4, 23], [-4, 11], [-9, 11]];
const priceWord = (d: Drawing, s: XY[], e: Env): Part => ({ k: "word", text: fmt(d.points[0].p, e.digits), x: e.w - 80, y: s[0].y - 6 });
const timeWord = (d: Drawing, s: XY[], e: Env): Part => ({ k: "word", text: e.when(d.points[0].t), x: s[0].x + 6, y: e.h - 8 });
const across = (s: XY[], e: Env) => line({ x: 0, y: s[0].y }, { x: e.w, y: s[0].y });
const upright = (s: XY[], e: Env) => line({ x: s[0].x, y: 0 }, { x: s[0].x, y: e.h });

const SHAPES: Record<string, Shape> = {
  trend: straight, ray: straight, extended: straight, arrow: straight, info: straight, angle,
  level: (d, s, e) => [across(s, e), priceWord(d, s, e)],
  hray: (d, s, e) => [line(s[0], { x: Math.max(e.w + 20, s[0].x), y: s[0].y }), priceWord(d, s, e)],
  vline: (d, s, e) => [upright(s, e), timeWord(d, s, e)],
  crossline: (d, s, e) => [across(s, e), upright(s, e), priceWord(d, s, e), timeWord(d, s, e)],
  channel, regression: regress, flat, disjoint, pitchfork,
  fib, fibext, fibchannel, fibtime, fibfan, fibcircles, gannbox, gannfan,
  rect,
  rotrect: (d, s, _, ink) => [{ k: "path", pts: turned(s[0], s[1], s[2]), shut: true, line: true, fill: fillOf(d, ink) }],
  triangle: (d, s, _, ink) => [{ k: "path", pts: s, shut: true, line: true, fill: fillOf(d, ink) }],
  ellipse: (d, s, _, ink) => [{ k: "oval", o: ovalOf(d.type, s[0], s[1]), fill: fillOf(d, ink) }],
  circle: (d, s, _, ink) => [{ k: "oval", o: ovalOf(d.type, s[0], s[1]), fill: fillOf(d, ink) }],
  polyline: (d, s, _, ink) => [{ k: "path", pts: s, shut: !!d.style?.shut, line: true, ...(d.style?.shut && { fill: fillOf(d, ink) }) }],
  path: (d, s) => [{ k: "path", pts: s, line: true }, ...head(s.at(-2)!, s.at(-1)!, wideOf(d.type, d.style))],
  curve,
  brush: (_, s) => [{ k: "path", pts: s, line: true }],
  marker: (_, s) => [{ k: "path", pts: s, line: true }],
  measure: measured, prange: measured, drange: measured, project, long: position, short: position,
  text: () => [], pinned: () => [], note: () => [],
  pnote: (d, s, e, ink) => [line(s[0], s[1]), dot(s[0], ink), { k: "word", text: fmt(d.points[0].p, e.digits), ...s[1], mid: true, bg: ink, color: onInk(ink) }],
  callout: (_, s, __, ink) => [line(s[1], s[0]), dot(s[0], ink)],
  ptag: (d, s, e, ink) => [poly(s[0], [[0, 0], [8, -12], [20, -12]], ink), { k: "word", text: fmt(d.points[0].p, e.digits), x: s[0].x + 12, y: s[0].y - 15, bg: ink, color: onInk(ink) }],
  flag: (_, s, __, ink) => [line(s[0], add(s[0], { x: 0, y: -26 })), poly(s[0], [[0, -26], [16, -21], [0, -15]], ink)],
  up: (_, s, __, ink) => [poly(s[0], POINTER, ink)],
  down: (_, s, __, ink) => [poly(s[0], POINTER.map(([x, y]) => [x, -y]), ink)],
  vwap: average,
  impulse: waves(["0", "1", "2", "3", "4", "5"]),
  abc: waves(["0", "A", "B", "C"]),
};
export const DRAWN = Object.keys(SHAPES);
/** Drawings whose look depends on the candles, not only on their anchors. */
export const ON_BARS = ["regression", "vwap"];
/** Drawings that stay close to their anchors. They are not worked out at all while they are far from the screen. */
const NEAR = ["trend", "arrow", "info", "angle", "flat", "fib", "gannbox", "rect", "ellipse", "triangle", "polyline", "path", "brush", "marker", "measure", "prange", "drange", "text", "note", "pnote", "callout", "ptag", "flag", "up", "down", "impulse", "abc"];

/** The person's own words: where they stand, how large they are and in what colour. */
function words(d: Drawing, s: XY[], e: Env, ink: string): Part[] {
  const l = labelOf(d.type, d.label);
  const lines = d.text!.split("\n");
  const font = fontOf(d.type, d.label ?? {});
  const size = { w: Math.max(...lines.map((x) => e.measure(x, font))), h: lines.length * l.size * 1.25 };
  let [a, z] = [s[0], s[1] ?? s[0]];
  if (d.type === "circle") {
    const o = ovalOf(d.type, a, z);
    [a, z] = [{ x: o.x - o.rx, y: o.y - o.ry }, { x: o.x + o.rx, y: o.y + o.ry }];
  } else if (d.type === "triangle" || d.type === "rotrect") {
    const c = d.type === "rotrect" ? turned(s[0], s[1], s[2]) : s;
    const [x, y] = [c.map((q) => q.x), c.map((q) => q.y)];
    [a, z] = [{ x: Math.min(...x), y: Math.min(...y) }, { x: Math.max(...x), y: Math.max(...y) }];
  } else if (d.type === "channel") {
    // Above the upper line, below the lower one, or in the middle between them.
    const o = sub(s[2], a);
    const k = l.v === "middle" ? 0.5 : (l.v === "top") === (o.y < 0 || (!o.y && o.x < 0)) ? 1 : 0;
    [a, z] = [a, z].map((q) => ({ x: q.x + k * o.x, y: q.y + k * o.y }));
  }
  const beside: Record<string, XY> = { callout: z, pnote: add(z, { x: 0, y: 18 + size.h / 2 }), flag: add(a, { x: 0, y: -34 - size.h / 2 }), up: add(a, { x: 0, y: 30 + size.h / 2 }), down: add(a, { x: 0, y: -30 - size.h / 2 }) };
  const at = beside[d.type] ? { ...beside[d.type], angle: 0 } : labelPlace(d.type, d.label, a, z, size, { w: e.w, h: e.h }, d.style);
  const far = size.w + size.h;
  if (at.x < -far || at.x > e.w + far || at.y < -far || at.y > e.h + far) return [];
  const bg = l.bg ?? (d.type === "note" || d.type === "callout" ? (hex(ink) ?? undefined) : undefined);
  const color = l.color ?? (bg ? inkOn(bg) : ink);
  const lost = hex(color) && contrast(color, bg && l.bgOpacity > 0.5 ? bg : e.canvas) < 1.5; // it could not be read there
  const gap = !bg && l.v === "middle" && ["trend", "ray", "extended", "arrow", "info", "angle", "level", "hray"].includes(d.type);
  return [{ k: "label", at, ...size, lines, size: l.size, font, side: l.h, color: lost ? (bg ? inkOn(bg) : e.ink) : color, gap, ...(bg && { bg: alpha(bg, l.bgOpacity) }), alpha: l.opacity }];
}

/** Everything that is painted for a drawing. `s`: its anchors on the screen. */
export function partsOf(d: Drawing, s: XY[], e: Env): Part[] {
  if (s.length < least(d.type)) return s.length > 1 ? [{ k: "path", pts: s, line: true }] : [];
  if (NEAR.includes(d.type) && !d.style?.left && !d.style?.right) {
    const m = 700; // room for words beside a drawing
    if (s.every((q) => q.x < -m) || s.every((q) => q.x > e.w + m) || s.every((q) => q.y < -m) || s.every((q) => q.y > e.h + m)) return [];
  }
  const ink = inkOf(d, e);
  const out = SHAPES[d.type]?.(d, s, e, ink) ?? [];
  if (d.text && CAN[d.type]?.text) out.push(...words(d, s, e, ink));
  return out;
}

/** The places that can be taken, on the screen. Most are the anchors themselves. */
export function gripsOf(d: Drawing, s: XY[], e: Env): XY[] {
  if (PENS.includes(d.type)) return s.length > 1 ? [s[0], s.at(-1)!] : s;
  // Entry, target and stop on the left, and the end in time on the right.
  if ((d.type === "long" || d.type === "short") && s.length === 3) return [s[0], { x: s[0].x, y: s[1].y }, { x: s[0].x, y: s[2].y }, { x: s[1].x, y: s[0].y }];
  if (d.type === "regression" && s.length === 2) {
    const fit = fitted(d, e);
    const back = s[0].x > s[1].x;
    return s.map((q, n) => ({ x: q.x, y: fit ? e.y((n === 1) !== back ? fit.to : fit.from) : e.y(d.points[0].p) }));
  }
  return s;
}

export function nearSegment(p: XY, a: XY, b: XY) {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const k = Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
  return dist(p, { x: a.x + k * dx, y: a.y + k * dy });
}
function inside(p: XY, pts: XY[]) {
  let is = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) if (pts[i].y > p.y !== pts[j].y > p.y && p.x < ((pts[j].x - pts[i].x) * (p.y - pts[i].y)) / (pts[j].y - pts[i].y) + pts[i].x) is = !is;
  return is;
}
/** The lines of some words and the box behind them, from its upper left corner. */
export function wordBox(p: Word, e: Env) {
  const lines = p.text.split("\n");
  const size = p.size ?? 13;
  const [px, py] = p.edge ? [5, 2] : [6, 3];
  const [w, h] = [Math.max(...lines.map((x) => e.measure(x, fontAt(size, p.bold)))) + 2 * px, lines.length * size * 1.3 + 2 * py];
  return { lines, size, w, h, px, py, ...(p.mid ? { x: p.x - w / 2, y: p.y - h / 2 } : { x: p.x - 6, y: p.y - size * 0.95 - 4 }) };
}

/** Whether a part is at the pointer. `near`: how many pixels away still count, more for a finger than for a mouse. */
export function hitPart(p: XY, part: Part, near: number, e: Env): boolean {
  switch (part.k) {
    case "line":
      return !part.quiet && nearSegment(p, part.a, part.b) < near;
    case "path":
      if (part.quiet) return false;
      if (part.fill && part.pts.length > 2 && inside(p, part.pts)) return true;
      for (let i = part.shut ? 0 : 1; i < part.pts.length; i++) if (nearSegment(p, part.pts.at(i - 1)!, part.pts[i]) < near) return true;
      return false;
    case "box": {
      const more = near - 1;
      return !part.quiet && p.x >= Math.min(part.a.x, part.b.x) - more && p.x <= Math.max(part.a.x, part.b.x) + more && p.y >= Math.min(part.a.y, part.b.y) - more && p.y <= Math.max(part.a.y, part.b.y) + more;
    }
    case "oval":
      return part.ring ? Math.abs(dist(p, part.o) - part.o.rx) < near : inOval(p, part.o, near - 1);
    case "word": {
      if (!part.bg) return false;
      const b = wordBox(part, e);
      return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
    }
    case "label": {
      const [dx, dy, cos, sin, more] = [p.x - part.at.x, p.y - part.at.y, Math.cos(part.at.angle), Math.sin(part.at.angle), near - 3];
      return Math.abs(dx * cos + dy * sin) <= part.w / 2 + more && Math.abs(dy * cos - dx * sin) <= part.h / 2 + more;
    }
  }
}
