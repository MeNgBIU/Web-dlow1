// Between the screen and the anchors: which moment and price a point of the screen has, the magnet, the 45 degrees, and moving drawings.
// The result is always a time and a price. Pixels are never kept.
import type { IChartApi, ISeriesApi, SeriesType } from "lightweight-charts";
import { beside, breadth, diagonal, steep, wayOf } from "../align.ts";
import type { TimeAxis } from "../chartTime.ts";
import { fmt, type Bar } from "../data.ts";
import type { XY } from "../drawingStyle.ts";
import { carry, type Drawing, type Point } from "../drawings.ts";
import type { ChartTheme } from "../themes.ts";
import type { Pull } from "../toolPrefs.ts";
import type { Env } from "./parts.ts";
import { toolOf, WIDE } from "./tools.ts";

type Chart = {
  chart: IChartApi;
  series: ISeriesApi<SeriesType>;
  bars: () => Bar[];
  axis: () => TimeAxis;
  digits: number;
  point: number;
  theme: () => ChartTheme;
  log: () => boolean;
  when: (time: number) => string;
};
const WEAK = 14; // pixels from a candle's open, high, low or close at which the weak magnet takes hold

export function placing({ chart, series, bars, axis, digits, point, theme, log, when }: Chart) {
  const ts = chart.timeScale();
  /** The library answers 0 for a place between two candles, where most drawings of another timeframe are. Its places are evenly spread. */
  function across(place: number) {
    const n = Math.floor(place);
    const x = ts.logicalToCoordinate(n as any);
    if (x === null) return -1e4;
    return place === n ? x : x + (place - n) * (Number(ts.logicalToCoordinate((n + 1) as any)) - x);
  }
  const down = (p: number) => series.priceToCoordinate(p) ?? (log() && p <= 0 ? 1e6 : -1e4);
  const value = (y: number) => Number(series.coordinateToPrice(y) ?? 0);
  const screen = (pt: Point): XY => ({ x: across(axis().place(pt.t)), y: down(pt.p) });
  const spacing = () => Number(ts.logicalToCoordinate(1 as any)) - Number(ts.logicalToCoordinate(0 as any)) || 1;
  const size = () => ({ w: ts.width(), h: chart.panes()[0].getHeight() });
  /** Where the anchors of a drawing are. A pinned text stands at its part of the screen. */
  const anchors = (d: Drawing): XY[] => (d.spot ? [{ x: d.spot.x * size().w, y: d.spot.y * size().h }] : d.points.map(screen));

  /** The same points, so many candles of this timeframe later and so much higher. A moment or price that does not change stays exactly as it is. */
  const step = (points: Point[], n: number, up: (p: number) => number): Point[] => points.map((q) => ({ t: n ? axis().moment(axis().place(q.t) + n) : q.t, p: up(q.p) }));
  function shift(points: Point[], from: XY, to: XY): Point[] {
    const n = Math.round((to.x - from.x) / spacing());
    const dy = to.y - from.y;
    const up = value(to.y) - value(from.y);
    return step(points, n, log() && dy ? (p) => value(down(p) + dy) : (p) => p + up);
  }
  /** The moment and price at a pixel, held by the magnet to the open, high, low or close of a real candle. */
  function price({ x, y }: XY, magnet: Pull | null = null, near = WEAK): Point {
    const l = Number(ts.coordinateToLogical(x) ?? 0);
    const free = { t: axis().moment(l), p: value(y) };
    if (!magnet) return free;
    const n = Math.round(l);
    const bar = bars()[n];
    if (!bar) return magnet === "strong" ? { t: axis().moment(n), p: free.p } : free;
    const p = [bar.high, bar.low, bar.open, bar.close].sort((u, v) => Math.abs(down(u) - y) - Math.abs(down(v) - y))[0];
    if (magnet === "weak" && Math.hypot(down(p) - y, Math.max(0, Math.abs(across(n) - x) - spacing() / 2)) > near) return free;
    return { t: bar.time, p };
  }
  /**
   * The pointer held to a step of 45 degrees, as seen on the screen, from a fixed anchor. A level line takes the anchor's own price and an
   * upright one its own moment, so both are exact. On a diagonal the end stands on a candle and the price is calculated for that candle.
   */
  function align(anchor: Point, p: XY, free: Point, type: string): Point {
    const a = screen(anchor);
    const box = !!toolOf(type)?.box;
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

  /** An imagined trade at the pointer: a stop a little away, a target twice as far, and some room to the right. */
  function trade(type: string, at: Point): Point[] {
    const [{ w }, y] = [size(), down(at.p)];
    const way = type === "long" ? 1 : -1;
    const tick = (p: number) => Math.round(p / point) * point;
    const t = price({ x: screen(at).x + Math.max(110, w * 0.17), y }).t;
    const [target, stop] = [tick(value(y - way * 110)), tick(value(y + way * 55))];
    return [at, { t, p: way * (target - at.p) > 0 ? target : at.p + way * 2 * point }, { t: at.t, p: way * (at.p - stop) > 0 ? stop : at.p - way * point }];
  }
  /** One of the four handles of an imagined trade: entry, target, stop, and how long it lasts. They cannot change places. */
  function tradeMove(type: string, was: Point[], h: number, to: Point): Point[] {
    const way = type === "long" ? 1 : -1;
    const [entry, target, stop] = was;
    const past = (p: number, limit: number, side: number) => (side * (p - limit) >= point ? p : limit + side * point);
    if (h === 1) return [entry, { t: target.t, p: past(to.p, entry.p, way) }, stop];
    if (h === 2) return [entry, target, { t: stop.t, p: past(to.p, entry.p, -way) }];
    if (h === 3) return [entry, { t: to.t, p: target.p }, stop];
    const p = past(past(to.p, target.p, -way), stop.p, way);
    return [{ t: to.t, p }, target, { t: to.t, p: stop.p }];
  }
  /** A drawing with one anchor at another place. The second line of a channel goes with its first anchor. */
  function moveEnd(d: Drawing, h: number, next: Point): Point[] {
    if (d.type === "long" || d.type === "short") return tradeMove(d.type, d.points, h, next);
    const points = d.points.map((q, i) => (i === h ? next : q));
    if (!WIDE.includes(d.type) || h === 2) return points;
    if (h === 0) points[2] = carry(d.points, next);
    return keepWide(points, d.points);
  }

  const widths = new Map<string, number>();
  let pen: CanvasRenderingContext2D | null = null;
  function measure(text: string, font: string) {
    const key = font + text;
    let w = widths.get(key);
    if (w === undefined) {
      pen ??= document.createElement("canvas").getContext("2d")!;
      pen.font = font;
      if (widths.size > 800) widths.clear();
      widths.set(key, (w = pen.measureText(text).width));
    }
    return w;
  }
  /** Another font has loaded: the widths of before were those of the stand-in. */
  const fresh = () => widths.clear();
  function env(): Env {
    const th = theme();
    return { ...size(), digits, point, dark: th.dark, canvas: th.canvas, ink: th.text, up: th.up, down: th.down, x: (t) => across(axis().place(t)), y: down, place: (t) => axis().place(t), at: across, guess: (t) => axis().estimated(t), when, bars: bars(), measure };
  }
  /** Changes when the view, the size or the scale does; the parts of a drawing are worked out again only then. */
  function stamp() {
    const { w, h } = size();
    return [across(0), spacing(), value(0), value(h), w, h, log()].join();
  }
  return { price, align, width, wide, screen, place: across, anchors, shift, step, moveEnd, trade, spacing, value, env, stamp, size, fresh, text: (p: number) => fmt(p, digits) };
}
export type Placing = ReturnType<typeof placing>;
