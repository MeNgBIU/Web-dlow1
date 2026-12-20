// Lightweight Charts 5.4.0 engine with the V4 drawing layer (ported from the published bundle).
// Drawings are anchored to {t: time, p: price} (lib/drawings.ts). Their place is calculated for the candles on screen, so zoom,
// resize and another timeframe keep them aligned.
import {
  AreaSeries,
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  HistogramSeries,
  LineSeries,
  LineStyle,
  TickMarkType,
  createChart,
  type IChartApi,
  type ISeriesApi,
  type SeriesType,
  type Time,
} from "lightweight-charts";
import { arcs, beside, breadth, cut, diagonal, inChannel, inOval, ovalOf, steep, wayOf } from "./align";
import { alpha, contrast, hex } from "./color";
import type { Paint } from "./chartLook";
import { clip, timeAxis, type TimeAxis } from "./chartTime";
import { fmt, inkOn, type Bar } from "./data";
import { CAN, cleanLooks, FILL, fontOf, labelOf, labelPlace, LINE, reach, type Dash, type XY } from "./drawingStyle";
import { carry, Drawings, handlesOf, newId, shownOn, type Drawing, type Point } from "./drawings";
import { lengthOf, STUDIES, type Machine, type StudyId } from "./indicators";
import type { ChartTheme } from "./themes";

export type ChartOptions = { style: "candle" | "line" | "area"; zone: number; volume: boolean; lengths?: Partial<Record<StudyId, number>> } & Partial<Record<StudyId, boolean>>;
/** What only the native chart needs. */
export type EngineExtras = {
  credit?: boolean; // the website has the notice and the link to TradingView on its Credits page and in Chart settings, so the logo on the chart is not needed
  onEdge?: () => void; // the person is near the oldest candle
  onValues?: (values: Partial<Record<StudyId, (number | null)[]>>) => void; // indicator values under the pointer, or the newest
  view?: View | null;
  drawings?: Drawings; // the drawings of this symbol, the same for all its timeframes. Without it they are temporary
  tf?: string; // written down with a new drawing
  shutAtWeekends?: boolean; // what to expect of this symbol when no weekend is among the loaded candles
  align?: boolean; // angle alignment is on
  onSettings?: () => void; // a drawing was clicked twice
};
/** The part of the chart on screen, counted from the newest candle. */
export type View = { from: number; to: number };
export type ToolState = {
  tool: string;
  color: string;
  hidden: boolean;
  locked: boolean;
  magnet: boolean;
  align: boolean; // angle alignment, until it is switched off
  held: boolean; // the same for as long as Shift is down
  widening: boolean; // the first line of a channel is there, its width is not
  selected: number;
  drawing: Drawing | null; // the selected one
  unseen: number; // drawings that were hidden one by one
  canUndo: boolean;
  canRedo: boolean;
};
export const FIB_LEVELS = [0, 0.236, 0.382, 0.5, 0.618, 0.705, 0.79, 1];
export const DEFAULT_TOOLS: ToolState = {
  tool: "cross",
  color: "#2166ee",
  hidden: false,
  locked: false,
  magnet: false,
  align: false,
  held: false,
  widening: false,
  selected: -1,
  drawing: null,
  unseen: 0,
  canUndo: false,
  canRedo: false,
};

const SINGLE = ["level", "vline"]; // drawings with one point
const dist = (a: XY, b: XY) => Math.hypot(a.x - b.x, a.y - b.y);
function nearSegment(p: XY, a: XY, b: XY) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const k = Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
  return dist(p, { x: a.x + k * dx, y: a.y + k * dy });
}
const DASH: Record<Dash, (w: number) => number[]> = { solid: () => [], dashed: (w) => [4 + 2 * w, 3 + 2 * w], dotted: (w) => [0.1, 1.5 + 2 * w] };

const CROSS: Record<Dash, LineStyle> = { solid: LineStyle.Solid, dashed: LineStyle.LargeDashed, dotted: LineStyle.Dotted };
const NONE = "rgba(0, 0, 0, 0)";
/** The six colours of the candles, as the library wants them. */
const candles = (c: Paint) => ({
  upColor: c.body.on ? c.body.up : NONE,
  downColor: c.body.on ? c.body.down : NONE,
  borderVisible: c.border.on,
  borderUpColor: c.border.up,
  borderDownColor: c.border.down,
  wickVisible: c.wick.on,
  wickUpColor: c.wick.up,
  wickDownColor: c.wick.down,
});

/** Coordinate conversion, hit testing and painting for drawings. */
function geometry(
  chart: IChartApi,
  series: ISeriesApi<SeriesType>,
  bars: () => Bar[],
  axis: () => TimeAxis,
  digits: number,
  theme: () => ChartTheme,
  when: (time: number) => string,
) {
  const ts = chart.timeScale();
  /** The library answers 0 for a place between two candles, where most drawings of another timeframe are. Its places are evenly spread. */
  function across(place: number) {
    const n = Math.floor(place);
    const x = ts.logicalToCoordinate(n as any);
    if (x === null) return -1e4;
    return place === n ? x : x + (place - n) * (Number(ts.logicalToCoordinate((n + 1) as any)) - x);
  }
  function screen(pt: Point): XY {
    return { x: across(axis().place(pt.t)), y: series.priceToCoordinate(pt.p) ?? -1e4 };
  }
  /** The same drawing, moved by whole candles of this timeframe. A moment or price that does not change stays exactly as it is. */
  function shift(points: Point[], from: XY, to: XY): Point[] {
    const n = Math.round((to.x - from.x) / (Number(ts.logicalToCoordinate(1 as any)) - Number(ts.logicalToCoordinate(0 as any)) || 1));
    const up = Number(series.coordinateToPrice(to.y) ?? 0) - Number(series.coordinateToPrice(from.y) ?? 0);
    return points.map((q) => ({ t: n ? axis().moment(axis().place(q.t) + n) : q.t, p: q.p + up }));
  }
  function price({ x, y }: XY, magnet = false): Point {
    let l = Number(ts.coordinateToLogical(x) ?? 0);
    let p = Number(series.coordinateToPrice(y) ?? 0);
    if (magnet) {
      l = Math.round(l);
      const bar = bars()[l];
      if (bar) p = [bar.high, bar.low, bar.open, bar.close].sort((u, v) => Math.abs(u - p) - Math.abs(v - p))[0];
    }
    return { t: axis().moment(l), p };
  }
  /**
   * The pointer held to a step of 45 degrees, as seen on the screen, from a fixed anchor. A level line takes the anchor's own price and an
   * upright one its own moment, so both are exact. On a diagonal the end stands on a candle and the price is calculated for that candle.
   */
  function align(anchor: Point, p: XY, free: Point, type: string): Point {
    const a = screen(anchor);
    const box = type === "rect" || type === "ellipse";
    const to = wayOf(a, p);
    if (!box && !to.y) return { t: free.t, p: anchor.p };
    if (!box && !to.x) return { t: anchor.t, p: free.p };
    const { way, far } = diagonal(a, p, box);
    const x = a.x + way.x * far;
    const l = Number(ts.coordinateToLogical(x) ?? 0);
    const near = [l - 1, l, l + 1].filter((n) => (across(n) - a.x) * way.x > 0.5);
    const place = near.length ? near.reduce((u, v) => (Math.abs(across(v) - x) < Math.abs(across(u) - x) ? v : u)) : l + way.x;
    return { t: axis().moment(place), p: Number(series.coordinateToPrice(a.y + way.y * Math.abs(across(place) - a.x)) ?? anchor.p) };
  }
  /** Where the second line of a channel starts when it goes through the pointer. */
  function width([a, b]: Point[], p: XY): Point {
    const [A, B] = [screen(a), screen(b)];
    const c = beside(A, B, p);
    return steep(A, B) ? { t: price(c).t, p: a.p } : { t: a.t, p: Number(series.coordinateToPrice(c.y) ?? a.p) };
  }
  const wide = ([a, b, c]: Point[]) => breadth(screen(a), screen(b), screen(c));
  /** A channel whose first line was turned along its width would have none left. Then the same width is put on the other side. */
  function keepWide(next: Point[], was: Point[]): Point[] {
    const old = wide(was);
    if (old < 1 || wide(next) >= 1) return next;
    const [a, b] = next.map(screen);
    return [next[0], next[1], width(next, steep(a, b) ? { x: a.x + old, y: a.y } : { x: a.x, y: a.y - old })];
  }
  /** The two ends as they are painted: a line may go on to the edge of the chart. */
  function ends(d: Drawing, a: XY, z: XY): [XY, XY] {
    if (d.type === "ray") return [a, reach(a, z, true, true)[1]];
    return CAN[d.type]?.extend ? reach(a, z, !!d.style?.left, !!d.style?.right) : [a, z];
  }
  /** The sides of a box or of the Fibonacci levels. */
  function sides(d: Drawing, a: XY, z: XY): [number, number] {
    return [d.style?.left ? -20 : Math.min(a.x, z.x), d.style?.right ? ts.width() + 20 : Math.max(a.x, z.x)];
  }
  const labels = new Map<string, XY & { angle: number; w: number; h: number }>(); // where the texts were painted last
  /** `more`: a finger is less exact than a mouse. */
  function hit(pt: XY, list: Drawing[], more = 0) {
    for (let i = list.length - 1; i >= 0; i--) {
      const d = list[i];
      const s = d.points.map(screen);
      const a = s[0];
      const z = d.type === "channel" ? s[1] : s.at(-1)!;
      const end = handlesOf(d).find((n) => dist(s[n], pt) < 10 + more);
      if (end !== undefined) return { i, h: end };
      const near = 7 + more;
      const [x0, x1] = sides(d, a, z);
      const inBox = pt.x >= x0 - 6 && pt.x <= x1 + 6 && pt.y >= Math.min(a.y, z.y) - 6 && pt.y <= Math.max(a.y, z.y) + 6;
      const text = labels.get(d.id);
      const [from, to] = ends(d, a, z);
      if (
        (text && inside(pt, text, 4 + more)) ||
        (["rect", "measure"].includes(d.type) && inBox) ||
        (["ellipse", "circle"].includes(d.type) && inOval(pt, ovalOf(d.type, a, z), 6 + more)) ||
        (d.type === "channel" && inChannel(pt, from, to, s[2], a, near)) ||
        (d.type === "fib" && inBox && FIB_LEVELS.some((f) => Math.abs(a.y + (z.y - a.y) * f - pt.y) < near)) ||
        (d.type === "level" && Math.abs(pt.y - a.y) < near + 1) ||
        (d.type === "vline" && Math.abs(pt.x - a.x) < near + 1) ||
        (s.length === 2 && d.type !== "ellipse" && nearSegment(pt, from, to) < near) ||
        (s.length > 2 && s.some((q, n) => n > 0 && nearSegment(pt, s[n - 1], q) < near))
      )
        return { i, h: -1 };
    }
    return null;
  }
  const inside = (p: XY, b: XY & { angle: number; w: number; h: number }, more: number) => {
    const [dx, dy, cos, sin] = [p.x - b.x, p.y - b.y, Math.cos(b.angle), Math.sin(b.angle)];
    return Math.abs(dx * cos + dy * sin) <= b.w / 2 + more && Math.abs(dy * cos - dx * sin) <= b.h / 2 + more;
  };
  /** The person's own words, as plain text. A thin edge in the colour of the background keeps them readable over candles. */
  function write(ctx: CanvasRenderingContext2D, d: Drawing, a: XY, z: XY, ink: string, height: number) {
    const l = labelOf(d.type, d.label);
    const lines = d.text!.split("\n");
    ctx.font = fontOf(d.type, d.label ?? {});
    const size = { w: Math.max(...lines.map((x) => ctx.measureText(x).width)), h: lines.length * l.size * 1.25 };
    if (d.type === "circle") {
      const o = ovalOf(d.type, a, z);
      [a, z] = [{ x: o.x - o.rx, y: o.y - o.ry }, { x: o.x + o.rx, y: o.y + o.ry }];
    } else if (d.type === "channel") {
      // Above the upper line, below the lower one, or in the middle between them.
      const c = screen(d.points[2]);
      const o = { x: c.x - a.x, y: c.y - a.y };
      const k = l.v === "middle" ? 0.5 : (l.v === "top") === (o.y < 0 || (!o.y && o.x < 0)) ? 1 : 0;
      [a, z] = [a, z].map((q) => ({ x: q.x + k * o.x, y: q.y + k * o.y }));
    }
    const at = labelPlace(d.type, d.label, a, z, size, { w: ts.width(), h: height }, d.style);
    const far = size.w + size.h;
    if (at.x < -far || at.x > ts.width() + far || at.y < -far || at.y > height + far) return;
    labels.set(d.id, { ...at, ...size });
    const th = theme();
    ctx.translate(at.x, at.y);
    ctx.rotate(at.angle);
    if (l.v === "middle" && ["trend", "ray", "arrow", "level"].includes(d.type)) {
      ctx.fillStyle = th.canvas; // a gap in the line, or it would strike the words through
      ctx.fillRect(-size.w / 2 - 4, -size.h / 2, size.w + 8, size.h);
    }
    const color = l.color && contrast(l.color, th.canvas) < 1.5 ? th.text : (l.color ?? ink);
    ctx.setLineDash([]);
    ctx.lineWidth = 3;
    ctx.strokeStyle = alpha(th.canvas, 0.85);
    ctx.fillStyle = color;
    const left = { left: -size.w / 2, center: 0, right: size.w / 2 }[l.h];
    ctx.textAlign = l.h;
    for (const paint of ["strokeText", "fillText"] as const) lines.forEach((x, n) => ctx[paint](x, left, -size.h / 2 + l.size * (0.925 + n * 1.25)));
  }
  function draw(ctx: CanvasRenderingContext2D, d: Drawing, selected: boolean, height: number, faint = false) {
    const s = d.points.map(screen);
    const a = s[0];
    const z = d.type === "channel" ? (s[1] ?? a) : s.at(-1)!;
    const h = z.y - a.y;
    const th = theme();
    const look = d.style ?? {};
    const color = hex(d.color) ?? d.color;
    const ink = hex(color) && contrast(color, th.canvas) < 1.2 ? th.text : color; // black on a dark chart, white on a light one
    const wide = look.width ?? LINE;
    const dash = DASH[look.dash ?? "solid"](wide);
    ctx.save();
    ctx.globalAlpha = (look.opacity ?? 1) * (faint ? 0.35 : 1);
    ctx.font = '500 13px "Inter Variable","Noto Sans Khmer Variable",sans-serif';
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.lineWidth = wide;
    ctx.setLineDash(dash);
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    // Only the part on screen is given to the canvas: an end can be millions of pixels away on a small timeframe.
    const [right, bottom] = [ts.width() + 20, height + 20];
    const line = (...ends: [number, number, number, number]) => {
      const seen = clip(...ends, -20, -20, right, bottom);
      if (!seen) return;
      ctx.beginPath();
      ctx.moveTo(seen[0], seen[1]);
      ctx.lineTo(seen[2], seen[3]);
      ctx.stroke();
    };
    const within = (v: number, max: number) => Math.min(max, Math.max(-20, v));
    const [from, to] = ends(d, a, z);
    switch (d.type) {
      case "level":
        line(0, a.y, ts.width(), a.y);
        ctx.fillText(fmt(d.points[0].p, digits), ts.width() - 80, a.y - 6);
        break;
      case "vline":
        line(a.x, 0, a.x, height);
        ctx.fillText(when(d.points[0].t), a.x + 6, height - 8);
        break;
      case "rect":
      case "measure": {
        // A measure has its label only while a part of it is on screen.
        let [x, x2] = [a.x, z.x];
        if (look.left || look.right) [x, x2] = sides(d, a, z);
        if (Math.max(x, x2) < 0 || Math.min(x, x2) > ts.width() || Math.max(a.y, z.y) < 0 || Math.min(a.y, z.y) > height) break;
        ctx.fillStyle = alpha(look.fill ?? ink, look.fillOpacity ?? FILL);
        const y = within(a.y, bottom);
        const box = [within(x, right), y, within(x2, right) - within(x, right), within(z.y, bottom) - y] as const;
        ctx.fillRect(...box);
        ctx.strokeRect(...box);
        if (d.type === "measure") {
          const diff = d.points.at(-1)!.p - d.points[0].p;
          const label =
            fmt(diff, digits) +
            " (" +
            fmt((100 * diff) / d.points[0].p) +
            "%)  ·  " +
            (d.points.some((q) => axis().estimated(q.t)) ? "≈ " : "") +
            Math.abs(Math.round(axis().place(d.points.at(-1)!.t) - axis().place(d.points[0].t))) +
            " bars";
          const lw = ctx.measureText(label).width;
          const x = Math.max(4, Math.min(ts.width() - lw - 12, Math.min(a.x, z.x)));
          const y = Math.max(26, Math.min(a.y, z.y) - 6);
          ctx.fillStyle = ink;
          ctx.fillRect(x, y - 22, lw + 12, 23);
          ctx.fillStyle = inkOn(hex(ink) ?? "#808080");
          ctx.fillText(label, x + 6, y - 6);
        }
        break;
      }
      case "ellipse":
      case "circle": {
        const o = ovalOf(d.type, a, z);
        if (o.x + o.rx < 0 || o.x - o.rx > ts.width() || o.y + o.ry < 0 || o.y - o.ry > height) break;
        ctx.fillStyle = alpha(look.fill ?? ink, look.fillOpacity ?? FILL);
        ctx.beginPath();
        if (Math.max(o.rx, o.ry) < 5e3) {
          ctx.ellipse(o.x, o.y, o.rx, o.ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          // Far bigger than the screen: only the part that can be seen.
          const edges = arcs(o, -20, right);
          [...edges[0], ...[...edges[1]].reverse()].forEach((q, i) => ctx[i ? "lineTo" : "moveTo"](q.x, within(q.y, bottom)));
          ctx.fill();
          for (const e of edges) for (let i = 1; i < e.length; i++) line(e[i - 1].x, e[i - 1].y, e[i].x, e[i].y);
        }
        if (selected && d.type === "ellipse") {
          ctx.save();
          ctx.globalAlpha *= 0.5;
          ctx.lineWidth = 1;
          ctx.setLineDash([3, 4]);
          for (const [x1, y1, x2, y2] of [[a.x, a.y, z.x, a.y], [z.x, a.y, z.x, z.y], [z.x, z.y, a.x, z.y], [a.x, z.y, a.x, a.y]]) line(x1, y1, x2, y2);
          ctx.restore();
        }
        break;
      }
      case "channel": {
        line(from.x, from.y, to.x, to.y);
        if (!s[2]) break;
        const o = { x: s[2].x - a.x, y: s[2].y - a.y };
        const second = [from, to].map((q) => ({ x: q.x + o.x, y: q.y + o.y }));
        const area = cut([from, to, second[1], second[0]], { x: -20, y: -20 }, { x: right, y: bottom });
        ctx.fillStyle = alpha(look.fill ?? ink, look.fillOpacity ?? FILL);
        ctx.beginPath();
        area.forEach((q, i) => ctx[i ? "lineTo" : "moveTo"](q.x, q.y));
        ctx.fill();
        line(second[0].x, second[0].y, second[1].x, second[1].y);
        break;
      }
      case "text":
        break;
      case "fib": {
        ctx.setLineDash([4, 4]);
        line(a.x, a.y, z.x, z.y);
        ctx.setLineDash(dash);
        ctx.lineWidth = look.width ?? 1;
        const [x0, x1] = sides(d, a, z);
        FIB_LEVELS.forEach((f, n) => {
          const y = a.y + h * f;
          ctx.strokeStyle = ctx.fillStyle = (
            th.dark
              ? ["#929caf", "#e46778", "#d0a955", "#83b9ff", "#21c09c", "#53d9ce", "#c699fc", "#929caf"]
              : ["#52647d", "#c63855", "#986b20", "#205ad5", "#007363", "#007d86", "#733cb2", "#52647d"]
          )[n];
          line(x0, y, x1, y);
          ctx.fillText(+(100 * f).toFixed(1) + "%", Math.max(0, Math.min(a.x, z.x)) + 3, y - 4);
        });
        break;
      }
      case "trend":
      case "ray":
      case "arrow":
        line(from.x, from.y, to.x, to.y);
        if (d.type === "arrow" && s.length > 1 && dist(a, z) > 1) {
          const [size, way] = [7 + 2.5 * wide, Math.atan2(h, z.x - a.x)];
          ctx.setLineDash([]);
          for (const turn of [2.65, -2.65]) line(z.x, z.y, z.x + size * Math.cos(way + turn), z.y + size * Math.sin(way + turn));
        }
        break;
      default:
        ctx.beginPath();
        for (let i = 1, end: XY | null = null; i < s.length; i++) {
          const seen = clip(s[i - 1].x, s[i - 1].y, s[i].x, s[i].y, -20, -20, right, bottom);
          if (!seen) continue;
          if (end?.x !== seen[0] || end?.y !== seen[1]) ctx.moveTo(seen[0], seen[1]);
          ctx.lineTo(seen[2], seen[3]);
          end = { x: seen[2], y: seen[3] };
        }
        ctx.stroke();
    }
    labels.delete(d.id);
    if (d.text && CAN[d.type]?.text) {
      ctx.save();
      write(ctx, d, a, z, ink, height);
      ctx.restore();
    }
    if (selected) {
      ctx.globalAlpha = 1;
      ctx.setLineDash([]);
      for (const q of handlesOf(d).map((n) => s[n])) {
        ctx.beginPath();
        if (d.locked) ctx.rect(q.x - 3, q.y - 3, 6, 6);
        else ctx.arc(q.x, q.y, 4, 0, Math.PI * 2);
        ctx.fillStyle = th.canvas;
        ctx.fill();
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  return { price, align, width, wide, keepWide, screen, shift, hit, draw };
}

export type Engine = {
  update: (bars: Bar[], reset?: boolean) => void;
  action: (name: string, value?: string) => void;
  fit: (bars?: number) => void;
  /** New colours for the same chart: the candles, the view and the price stream are not touched. */
  recolor: (paint: Paint) => void;
  /** Shows a drawing as it would look, without saving it. null: as it is saved. */
  preview: (d: Drawing | null) => void;
  /** Saves a changed drawing, as one step of undo. */
  put: (d: Drawing) => void;
  /** The half of the chart that has most of a drawing, so its settings can open on the other one. */
  middle: (d: Drawing) => "left" | "right";
  /** Shows every drawing that was hidden one by one. */
  unhide: () => void;
  view: () => View | null;
  /** The website now knows whose drawings these are. What was drawn until then is added to them. */
  attach: (drawings: Drawings) => void;
  dispose: () => void;
};

/**
 * Create the chart. `key` is "<feed>:<symbol>:<tf>", the name of a saved picture. Drawings belong to the symbol: `extras.drawings`.
 */
export function createEngine(
  el: HTMLElement,
  key: string,
  digits: number,
  step: number,
  initial: Bar[],
  opts: ChartOptions,
  onTools: (s: ToolState) => void,
  onHover: (b: Bar | null) => void,
  askText: (done: (text: string) => void) => void,
  onStorageFail: () => void,
  look: Paint,
  extras: EngineExtras = {},
): Engine {
  let th = look.theme;
  let trial: Drawing | null = null; // a drawing as the settings would have it, not saved
  let tap = { id: "", at: 0 }; // the drawing that was clicked last
  let twice = false;
  let bars = initial;
  let axis = timeAxis(bars, step, extras.shutAtWeekends);
  let kept = extras.drawings ?? new Drawings();
  let state: ToolState = { ...DEFAULT_TOOLS, color: th.accent, ...kept.tools, align: !!extras.align };
  let picked: string | null = null; // the id of the selected drawing
  let draft: Drawing | null = null;
  let drag: { h: number; origin: XY; orig: Drawing } | null = null;
  let reach: ReturnType<typeof setTimeout> | undefined;
  let down: XY | null = null;
  let last: XY | null = null; // where the pointer was in a drawing that is not finished
  let widening = false;
  let clickMode = false;
  let request = () => {};
  let moved = false;
  let pointer = -1;
  const local = (t: number | Time) => new Date((Number(t) + opts.zone * 3600) * 1e3);
  const dayMonth = (d: Date) => d.getUTCDate() + " " + d.toLocaleString("en", { month: "short", timeZone: "UTC" });
  const hhmm = (d: Date) => d.toISOString().slice(11, 16);

  const chart = createChart(el, {
    autoSize: true,
    layout: {
      background: { color: th.canvas, type: ColorType.Solid },
      textColor: look.time,
      fontFamily: '"Inter Variable", sans-serif',
      fontSize: 12,
      attributionLogo: !extras.credit,
      panes: { separatorColor: th.grid, separatorHoverColor: th.accent + "33" },
    },
    grid: { horzLines: look.horz, vertLines: look.vert },
    localization: {
      locale: "en-US",
      priceFormatter: (p: number) => fmt(p, digits),
      timeFormatter: (t: Time) => dayMonth(local(t)) + " " + hhmm(local(t)),
    },
    rightPriceScale: {
      borderColor: th.grid,
      textColor: look.price,
      scaleMargins: { top: el.clientWidth < 530 ? 0.186 : 0.144, bottom: opts.volume ? 0.205 : 0.1 },
      minimumWidth: 76,
      autoScale: true,
    },
    timeScale: {
      timeVisible: step < 86400,
      secondsVisible: false,
      borderColor: th.grid,
      barSpacing: 7,
      rightOffset: 6,
      minimumHeight: 33,
      minBarSpacing: 1.3,
      tickMarkFormatter: (t: Time, type: TickMarkType) => {
        const d = local(t);
        return type === TickMarkType.Month || type === TickMarkType.Year
          ? d.toLocaleString("en", { month: "short", timeZone: "UTC", year: type === TickMarkType.Year ? "2-digit" : undefined })
          : step >= 86400 || type === TickMarkType.DayOfMonth
            ? dayMonth(d)
            : hhmm(d);
      },
    },
    crosshair: {
      mode: CrosshairMode.Normal,
      vertLine: { color: look.cross, style: CROSS[look.crossStyle], labelBackgroundColor: "#323a47" },
      horzLine: { color: look.cross, style: CROSS[look.crossStyle], labelBackgroundColor: "#323a47" },
    },
  });
  const common = {
    priceLineStyle: LineStyle.Dashed,
    priceLineWidth: 1 as const,
    priceFormat: { type: "price" as const, precision: digits, minMove: 10 ** -digits },
  };
  /** The label of the last price has the colour of the candle's body. Without a body it takes the border or the wick. */
  function priceColor(b = bars.at(-1)!) {
    if (look.body.on) return "";
    const c = look.border.on ? look.border : look.wick;
    return b.close >= b.open ? c.up : c.down;
  }
  const main: ISeriesApi<SeriesType> =
    opts.style === "line"
      ? chart.addSeries(LineSeries, { ...common, color: th.accent, lineWidth: 2 })
      : opts.style === "area"
        ? chart.addSeries(AreaSeries, { ...common, topColor: th.accent + "44", bottomColor: th.accent + "00", lineColor: th.accent, lineWidth: 2 })
        : chart.addSeries(CandlestickSeries, {
            ...common,
            ...candles(look),
            priceLineColor: priceColor(),
          });
  const volume = chart.addSeries(HistogramSeries, {
    priceLineVisible: false,
    lastValueVisible: false,
    priceScaleId: "vol",
    priceFormat: { type: "volume" },
    visible: opts.volume,
  });
  volume.priceScale().applyOptions({ scaleMargins: { top: 0.85, bottom: 0 } });
  const paint = (color: string) => th[color as "sma"];
  let panes = 0;
  const studies = STUDIES.filter((x) => opts[x.id]).map((study) => {
    const pane = study.pane === "own" ? ++panes : 0;
    const precision = study.id === "rsi" ? 2 : digits;
    const lines = study.lines.map((l) =>
      chart.addSeries(
        l.kind === "histogram" ? HistogramSeries : LineSeries,
        {
          color: paint(l.color),
          priceLineVisible: false,
          lastValueVisible: false,
          crosshairMarkerVisible: false,
          ...(l.kind === "histogram" ? {} : { lineWidth: (study.id === "bb" ? 1 : 2) as 1 | 2 }),
          priceFormat: { type: "price" as const, precision, minMove: 10 ** -precision },
        },
        pane,
      ),
    );
    const guides = (study.guides ?? []).map((price) => lines[0].createPriceLine({ price, color: th.cross, lineWidth: 1, lineStyle: LineStyle.Dotted, axisLabelVisible: true, title: "" }));
    if (pane) lines[0].priceScale().applyOptions({ scaleMargins: { top: 0.16, bottom: 0.1 } });
    return { study, lines, guides, machine: null as unknown as Machine, now: [] as (number | null)[] };
  });
  if (panes) chart.panes().forEach((p, i) => p.setStretchFactor(i ? 1 : 3.2));
  const studyPoint = (n: number, value: number, time: number, kind?: string): any =>
    kind === "histogram" ? { time, value, color: (value >= 0 ? th.up : th.down) + "99" } : { time, value };
  const studyValues = (pick: (x: (typeof studies)[number]) => (number | null)[]) => extras.onValues?.(Object.fromEntries(studies.map((x) => [x.study.id, pick(x)])));
  let hovering = false;
  function studyAll(next: Bar[]) {
    for (const x of studies) {
      x.machine = x.study.make(lengthOf(x.study, opts.lengths));
      const out = next.map((b, i) => (i < next.length - 1 ? x.machine.push(b) : x.machine.peek(b)));
      x.lines.forEach((l, n) => l.setData(out.flatMap((v, i) => (v[n] === null ? [] : [studyPoint(n, v[n]!, next[i].time, x.study.lines[n].kind)]))));
      x.now = out.at(-1)!;
    }
    if (!hovering) studyValues((x) => x.now);
  }
  /** Only the running candle, and the one that has just closed. */
  function studyTail(next: Bar[], rolled: boolean) {
    for (const x of studies) {
      const put = (b: Bar, v: (number | null)[]) => x.lines.forEach((l, n) => v[n] !== null && l.update(studyPoint(n, v[n]!, b.time, x.study.lines[n].kind)));
      if (rolled) put(next.at(-2)!, x.machine.push(next.at(-2)!));
      put(next.at(-1)!, (x.now = x.machine.peek(next.at(-1)!)));
    }
    if (!hovering) studyValues((x) => x.now);
  }
  const point = (b: Bar): any => (opts.style === "candle" ? { ...b, time: b.time } : { time: b.time, value: b.close });
  const vol = (b: Bar): any => ({ time: b.time, value: b.volume, color: (b.close >= b.open ? th.up : th.down) + (th.dark ? "80" : "58") });
  const ts = chart.timeScale();

  /** Incremental update: only the last one or two bars change on a tick, so the viewport is kept. */
  function update(next: Bar[], reset = false) {
    if (!next.length) return;
    const prevLast = bars.at(-1)!;
    const last = next.at(-1)!;
    const rolled = !reset && next.length >= 2 && next.at(-2)!.time === prevLast.time;
    const before = reset && bars !== next ? ts.getVisibleLogicalRange() : null;
    const old = bars;
    if (!reset && (last.time === prevLast.time || rolled)) {
      for (const b of rolled ? next.slice(-2) : [last]) {
        main.update(point(b));
        volume.update(vol(b));
      }
      studyTail(next, rolled);
    } else {
      main.setData(next.map(point));
      volume.setData(next.map(vol));
      studyAll(next);
      if (before) {
        // Older candles were added on the left, or missed ones on the right: the same candles stay in the same place.
        const edge = before.to >= old.length - 1;
        const shift = edge ? next.length - old.length : next.findIndex((b) => b.time >= prevLast.time) - (old.length - 1);
        ts.setVisibleLogicalRange({ from: before.from + shift, to: before.to + shift });
      }
    }
    bars = next;
    if (opts.style === "candle" && main.options().priceLineColor !== priceColor()) main.applyOptions({ priceLineColor: priceColor() });
    axis = timeAxis(bars, step, extras.shutAtWeekends);
    if (reset) early();
  }
  /**
   * A drawing that begins before the oldest loaded candle and reaches into the loaded ones needs the candles between. They are
   * asked for page by page, slowly enough for the server's limit when a person clicks through the timeframes; it keeps 6,000.
   */
  function early() {
    clearTimeout(reach);
    const from = bars[0].time;
    if (!extras.onEdge || state.hidden || !kept.list.some((d) => d.type !== "level" && shownOn(d, extras.tf) && d.points.some((q) => q.t < from) && d.points.some((q) => q.t >= from))) return;
    reach = setTimeout(extras.onEdge, 400);
  }
  update(bars, true);

  function fit(count?: number) {
    chart.priceScale("right").applyOptions({ autoScale: true });
    const auto = Math.max(42, Math.min(133, Math.round((el.clientWidth - 76) / 7.75)));
    const n = Math.min(bars.length, count || auto);
    ts.setVisibleLogicalRange({ from: bars.length - n, to: bars.length - 1 + Math.max(3, n * 0.06) });
  }
  fit();
  if (extras.view) ts.setVisibleLogicalRange({ from: bars.length + extras.view.from, to: bars.length + extras.view.to });
  if (extras.onEdge) ts.subscribeVisibleLogicalRangeChange((r) => r && r.from < 60 && extras.onEdge!());

  const geo = geometry(chart, main, () => bars, () => axis, digits, () => th, (t) => dayMonth(local(t)) + (step < 86400 ? " " + hhmm(local(t)) : ""));
  const views = [
    {
      zOrder: () => "top" as const,
      renderer: () => ({
        draw: (target: any) =>
          target.useMediaCoordinateSpace(({ context, mediaSize }: { context: CanvasRenderingContext2D; mediaSize: { height: number } }) => {
            if (state.hidden) return;
            for (const d of kept.list) {
              const seen = shownOn(d, extras.tf);
              // A hidden one stays faintly visible until something else is selected, so it can be shown again at once.
              if (seen || picked === d.id) geo.draw(context, drag?.orig.id === d.id && draft ? draft : trial?.id === d.id ? trial : d, picked === d.id, mediaSize.height, !seen);
            }
            if (draft && !drag) geo.draw(context, draft, true, mediaSize.height);
          }),
      }),
    },
  ];
  main.attachPrimitive({
    attached: (p: any) => {
      request = p.requestUpdate;
    },
    paneViews: () => views,
  } as any);
  chart.subscribeCrosshairMove((e) => {
    const i = Number(e.logical);
    hovering = !!(e.point && bars[i]);
    onHover(hovering ? bars[i] : null);
    studyValues((x) => (hovering ? x.lines.map((l) => (e.seriesData.get(l) as any)?.value ?? null) : x.now));
  });

  function emit(patch: Partial<Omit<ToolState, "selected">> = {}, select = picked) {
    const selected = kept.list.findIndex((d) => d.id === select);
    const unseen = kept.list.filter((d) => d.hidden).length;
    picked = selected < 0 ? null : select;
    state = { ...state, ...patch, selected, drawing: kept.list[selected] ?? null, unseen, widening, canUndo: kept.canUndo, canRedo: kept.canRedo };
    const { locked, hidden, magnet, color } = state;
    kept.tools = { locked, hidden, magnet, ...(color !== th.accent && { color }) }; // for the next timeframe
    onTools(state);
    request();
  }
  const commit = (next: Drawing[], select: string | null = null) => saved(kept.change(next), select);
  function saved(ok: boolean, select: string | null = null) {
    if (!ok) onStorageFail();
    emit({}, select);
    early();
  }
  const listen = () => (kept.onChange = () => emit()); // also an edit in another tab
  function reset() {
    down = null;
    last = null;
    widening = false;
    drag = null;
    draft = null;
    clickMode = false;
    moved = false;
    pointer = -1;
  }
  function action(name: string, value?: string) {
    if (name === "align") {
      // Only what is drawn or edited now follows it. Saved drawings stay where they are, and a drawing that was begun goes on.
      emit({ align: !state.align });
      return again();
    }
    reset();
    if (name === "undo") {
      if (kept.canUndo) saved(kept.undo());
    } else if (name === "redo") {
      if (kept.canRedo) saved(kept.redo());
    } else if (name === "clear" && !state.locked) commit([]);
    else if (name === "delete" && !state.locked && picked && !state.drawing?.locked) commit(kept.list.filter((d) => d.id !== picked));
    else if (name === "color") {
      if (picked && !state.locked)
        commit(
          kept.list.map((d) => (d.id === picked ? { ...d, color: value! } : d)),
          picked,
        );
      emit({ color: value });
    } else if (name === "magnet") emit({ magnet: !state.magnet });
    else if (name === "locked" || name === "hidden") emit({ [name]: !state[name], tool: "cross" }, null), early();
    else if (name === "tool") emit({ tool: value, hidden: value === "cross" ? state.hidden : false }, null);
    else if (name === "fit") fit();
    else if (name === "snapshot") {
      const canvas = chart.takeScreenshot(true);
      const ctx = canvas.getContext("2d")!;
      ctx.font = "bold " + 16 * devicePixelRatio + "px Inter, sans-serif";
      ctx.fillStyle = th.text;
      ctx.fillText(key.replaceAll(":", " · "), 16 * devicePixelRatio, 32 * devicePixelRatio);
      const a = document.createElement("a");
      a.download = key.replaceAll(":", "-") + ".png";
      a.href = canvas.toDataURL();
      a.click();
    }
    request();
  }
  const pos = (e: PointerEvent): XY => {
    const r = el.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const stop = (e: Event) => {
    e.preventDefault();
    e.stopPropagation();
  };
  /** The drawing under the pointer that can be selected. */
  function under(p: XY, e: PointerEvent) {
    if (state.locked || state.hidden) return null;
    const list = kept.list.filter((d) => shownOn(d, extras.tf) || d.id === picked);
    const h = geo.hit(p, list, e.pointerType === "touch" ? 7 : 0);
    return h && { d: list[h.i], h: h.h };
  }
  const aligned = (type: string) => !!CAN[type]?.align && (state.align || state.held);
  /** The end of a drawing at the pointer. `from` is the anchor that stays. The magnet works on its own; where both want something else, the angle is kept. */
  const aim = (p: XY, from: Point, type: string) => (aligned(type) ? geo.align(from, p, geo.price(p, state.magnet), type) : geo.price(p, state.magnet));
  const through = (p: XY) => (state.magnet ? geo.screen(geo.price(p, true)) : p);
  /** The unfinished drawing goes to the pointer. */
  function follow(p: XY) {
    if (!draft) return;
    last = p;
    const type = draft.type;
    if (drag) {
      const { h, origin, orig } = drag;
      const all = geo.shift(orig.points, origin, p);
      if (h === -1) draft.points = all;
      else if (type === "channel" && h === 2) draft.points = [orig.points[0], orig.points[1], geo.width(orig.points, through(p))];
      else {
        const was = orig.points[h];
        const at = geo.price(p, state.magnet);
        const next = aligned(type)
          ? aim(p, orig.points[type === "channel" ? 1 - h : orig.points.length - 1 - h], type)
          : // An end that is only moved up or down keeps its exact moment, also between two candles of this timeframe.
            { t: all[h].t === was.t && !state.magnet ? was.t : at.t, p: p.y === origin.y ? was.p : at.p };
        draft.points = orig.points.map((q, i) => (i === h ? next : q));
        if (type === "channel") {
          if (h === 0) draft.points[2] = carry(orig.points, next);
          draft.points = geo.keepWide(draft.points, orig.points);
        }
      }
    } else if (type === "brush") {
      if (draft.points.length < 2e3) draft.points.push(geo.price(p, state.magnet));
    } else if (SINGLE.includes(type)) draft.points[0] = geo.price(p, state.magnet);
    else if (widening) draft.points[2] = geo.width(draft.points, through(p));
    else draft.points[1] = aim(p, draft.points[0], type);
    request();
  }
  /** The alignment changed while the pointer stands still. */
  function again() {
    if (draft && last && draft.type !== "brush" && (!drag || moved)) follow(last);
  }
  /** Shift is the same as the button, for as long as it is down. */
  function hold(on: boolean) {
    if (on === state.held) return;
    emit({ held: on });
    again();
  }
  function onDown(e: PointerEvent) {
    if (e.button !== 0 || !e.isPrimary || pointer !== -1) return;
    const p = pos(e);
    if (p.x > ts.width() || p.y > chart.panes()[0].getHeight()) return; // drawings belong to the price pane
    if (state.tool === "cross") {
      const h = under(p, e);
      const d = h && h.d;
      twice = !!d && !d.locked && d.id === tap.id && e.timeStamp - tap.at < 450;
      const again = !!d && d.id === tap.id && e.timeStamp - tap.at < 450;
      tap = { id: again ? "" : (d?.id ?? ""), at: e.timeStamp };
      emit({}, d && d.id);
      if (!d) return;
      if (d.locked) {
        if (again) stop(e), setTimeout(() => extras.onSettings?.()); // it cannot be moved, so the chart under it can
        return;
      }
      drag = { h: h!.h, origin: p, orig: d };
      draft = { ...drag.orig };
      if (draft.type === "brush") drag.h = -1;
    } else {
      tap = { id: "", at: 0 }; // a click on a drawing before this one is not the first of two
      const at = geo.price(p, state.magnet);
      if (state.tool === "text") {
        stop(e);
        const color = state.color;
        action("tool", "cross");
        askText((text) => {
          if (text) commit([...kept.list, { id: newId(), type: "text", points: [at], text, color, tf: extras.tf }]);
        });
        return;
      }
      if (draft) {
        clickMode = true;
        follow(p);
      } else draft = { id: newId(), type: state.tool, points: [at], color: state.color, tf: extras.tf };
    }
    down = p;
    pointer = e.pointerId;
    el.setPointerCapture(e.pointerId);
    stop(e);
    request();
  }
  function onMove(e: PointerEvent) {
    const p = pos(e);
    if (!draft) {
      if (e.pointerType === "mouse" && state.tool === "cross")
        el.classList.toggle("target", !!under(p, e));
      return;
    }
    if (pointer !== -1 && e.pointerId !== pointer) return;
    hold(e.shiftKey);
    if (down && Math.hypot(p.x - down.x, p.y - down.y) > 4) moved = true;
    if (drag && !moved) return stop(e); // a click selects, also when the hand trembles a little
    follow(p);
    if (pointer !== -1) stop(e);
  }
  function onUp(e: PointerEvent) {
    if (!draft || pointer !== e.pointerId) return;
    stop(e);
    if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    pointer = -1;
    if (drag) {
      const d = draft;
      const open = twice && !moved;
      twice = false;
      if (moved) tap = { id: "", at: 0 };
      reset();
      commit(
        kept.list.map((x) => (x.id === d.id ? d : x)),
        d.id,
      );
      if (open) extras.onSettings?.();
      return;
    }
    // A plain click starts a two-click drawing; the second click finishes it.
    if (!clickMode && !moved && ![...SINGLE, "brush"].includes(draft.type)) {
      down = null;
      return;
    }
    if (draft.type !== "brush" && !SINGLE.includes(draft.type)) follow(pos(e));
    if (draft.type === "channel" && (!widening || geo.wide(draft.points) < 4)) {
      // The first line is there. The next press, click or tap says how wide the channel is.
      const [a, b] = draft.points.map(geo.screen);
      down = null;
      moved = clickMode = false;
      if (dist(a, b) < 4) draft.points.length = 1;
      else if (!widening) {
        widening = true;
        draft.points[2] = draft.points[0];
        emit();
      }
      return;
    }
    const done = draft;
    reset();
    if (done.type !== "brush" || done.points.length > 1) commit([...kept.list, done], done.id);
    emit({ tool: "cross" });
  }
  const cancel = () => {
    reset();
    emit({ tool: "cross" }, null);
  };
  const onKeyUp = (e: KeyboardEvent) => e.key === "Shift" && hold(false);
  const onBlur = () => hold(false);
  const onPress = (e: PointerEvent) => hold(e.shiftKey); // anywhere on the page: the end of Shift can be missed
  const onKey = (e: KeyboardEvent) => {
    if (document.querySelector("dialog[open]") || /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement)?.tagName)) return;
    if (e.key === "Shift") hold(true);
    if (e.key === "Escape") cancel();
    if (e.key === "Delete" || e.key === "Backspace") action("delete");
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
      e.preventDefault();
      action(e.shiftKey ? "redo" : "undo");
    }
  };
  el.addEventListener("pointerdown", onDown, true);
  el.addEventListener("pointermove", onMove, true);
  el.addEventListener("pointerup", onUp, true);
  el.addEventListener("pointercancel", cancel, true);
  // While drawing, keep the chart from panning (also stops accidental drawing during touch pan).
  const guard = (e: Event) => {
    if (pointer !== -1 || state.tool !== "cross") stop(e);
  };
  el.addEventListener("mousedown", guard, true);
  el.addEventListener("touchstart", guard, { capture: true, passive: false });
  window.addEventListener("keydown", onKey);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);
  window.addEventListener("pointerdown", onPress, true);
  listen();
  emit();

  /** Text of the price scale in the other panes too. */
  const scales = () => chart.panes().forEach((_, i) => chart.priceScale("right", i).applyOptions({ textColor: look.price, borderColor: th.grid }));
  if (panes) scales();
  function recolor(next: Paint) {
    if (next === look) return;
    const was = th;
    const keepAccent = state.color === th.accent;
    look = next;
    th = next.theme;
    const line = { color: look.cross, style: CROSS[look.crossStyle] };
    chart.applyOptions({
      layout: { background: { type: ColorType.Solid, color: th.canvas }, textColor: look.time },
      grid: { horzLines: look.horz, vertLines: look.vert },
      timeScale: { borderColor: th.grid },
      crosshair: { vertLine: line, horzLine: line },
    });
    scales();
    if (opts.style === "candle") main.applyOptions({ ...candles(look), priceLineColor: priceColor() });
    if (JSON.stringify(was) === JSON.stringify(th)) return request(); // only lines, scales or candles: the indicators stay
    if (opts.style === "area") main.applyOptions({ topColor: th.accent + "44", bottomColor: th.accent + "00", lineColor: th.accent } as any);
    if (opts.style === "line") main.applyOptions({ color: th.accent } as any);
    chart.applyOptions({ layout: { panes: { separatorColor: th.grid, separatorHoverColor: th.accent + "33" } } });
    for (const x of studies) {
      x.lines.forEach((l, n) => l.applyOptions({ color: paint(x.study.lines[n].color) }));
      x.guides.forEach((g) => g.applyOptions({ color: th.cross }));
    }
    studyAll(bars);
    volume.setData(bars.map(vol));
    emit(keepAccent ? { color: th.accent } : {});
  }
  return {
    update,
    action,
    fit,
    recolor,
    preview: (d) => {
      trial = d;
      request();
    },
    put: (d) => {
      trial = null;
      commit(
        kept.list.map((x) => (x.id === d.id ? cleanLooks(d) : x)),
        d.id,
      );
    },
    middle: (d) => {
      const x = [d.points[0], d.type === "channel" ? d.points[1] : d.points.at(-1)!].map((q) => Math.min(ts.width(), Math.max(0, geo.screen(q).x)));
      return (x[0] + x[1]) / 2 > ts.width() / 2 ? "right" : "left";
    },
    unhide: () => commit(kept.list.map(({ hidden, ...d }) => d), picked),
    view: () => {
      const r = ts.getVisibleLogicalRange();
      return r && { from: r.from - bars.length, to: r.to - bars.length };
    },
    attach: (drawings) => {
      const mine = kept.list;
      kept.onChange = () => {};
      kept = drawings;
      listen();
      if (mine.length) saved(kept.change([...kept.list, ...mine]), picked);
      else emit();
      early();
    },
    dispose: () => {
      clearTimeout(reach);
      kept.onChange = () => {};
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("pointerdown", onPress, true);
      el.removeEventListener("pointerdown", onDown, true);
      el.removeEventListener("pointermove", onMove, true);
      el.removeEventListener("pointerup", onUp, true);
      el.removeEventListener("pointercancel", cancel, true);
      el.removeEventListener("mousedown", guard, true);
      el.removeEventListener("touchstart", guard, true);
      chart.remove();
    },
  };
}
