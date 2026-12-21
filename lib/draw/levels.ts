// The calculations behind the drawings: Fibonacci levels, regression, VWAP, risk and reward. Only numbers, nothing of the screen.
import { hex } from "../color.ts";
import type { Dash } from "../drawingStyle.ts";

export type LevelLine = { v: number; on?: boolean; color?: string; opacity?: number; text?: string; dash?: Dash };
export type Levels = {
  list?: LevelLine[];
  price?: boolean; // writes the price of each level
  ratio?: "percent" | "ratio" | "none";
  back?: boolean; // counted from the other end
  fill?: boolean;
  fillOpacity?: number;
  side?: "left" | "center" | "right";
  size?: number;
  log?: boolean; // equal steps in percent, for a logarithmic price scale
};

const of = (list: number[]): LevelLine[] => list.map((v) => ({ v }));
export const FIB_LEVELS = [0, 0.236, 0.382, 0.5, 0.618, 0.705, 0.79, 1]; // what a Fibonacci has had here since the first version
/** Ready sets. The first one of each tool is used when nothing was chosen. */
export const LEVEL_SETS: Record<string, [string, number[]][]> = {
  fib: [
    ["Default", FIB_LEVELS],
    ["Standard", [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1]],
    ["Standard + extension", [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.272, 1.618, 2.618, 4.236]],
    ["ICT OTE", [0, 0.236, 0.382, 0.5, 0.62, 0.705, 0.79, 1]],
  ],
  fibext: [["Standard", [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.272, 1.618, 2.618]]],
  fibchannel: [["Standard", [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618, 2.618]]],
  fibtime: [["Standard", [0, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144]]],
  fibfan: [["Standard", [0.236, 0.382, 0.5, 0.618, 0.786, 1]]],
  fibcircles: [["Standard", [0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618, 2.618]]],
  gannbox: [["Standard", [0, 0.25, 0.382, 0.5, 0.618, 0.75, 1]]],
};
const LIGHT = ["#52647d", "#c63855", "#986b20", "#205ad5", "#007363", "#007d86", "#733cb2", "#52647d", "#b0461b", "#2f7d32", "#8e2f7a", "#205ad5"];
const DARK = ["#929caf", "#e46778", "#d0a955", "#83b9ff", "#21c09c", "#53d9ce", "#c699fc", "#929caf", "#f09a6b", "#8fd694", "#e58fd0", "#83b9ff"];
export const levelColor = (i: number, dark: boolean) => (dark ? DARK : LIGHT)[i % LIGHT.length];
export const levelsOf = (type: string, l: Levels = {}): LevelLine[] => l.list ?? of(LEVEL_SETS[type]?.[0][1] ?? []);
export const makeLevels = of;
export const MAX_LEVELS = 24;

/** The price of a level between two prices. With `log`, the steps are equal in percent, as on a logarithmic scale. */
export const levelPrice = (from: number, to: number, f: number, log = false) => (log && from > 0 && to > 0 ? from * (to / from) ** f : from + (to - from) * f);
/** Trend-based extension: the move from a to b, put on at c. */
export const extensionPrice = (a: number, b: number, c: number, f: number, log = false) => (log && a > 0 && b > 0 && c > 0 ? c * (b / a) ** f : c + (b - a) * f);

const num = (v: unknown, min: number, max: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : undefined);
export function cleanLevels(l: any): Levels | undefined {
  if (!l || typeof l !== "object") return;
  const out: Levels = {};
  if (Array.isArray(l.list)) {
    out.list = l.list.slice(0, MAX_LEVELS).flatMap((x: any) => {
      const v = typeof x?.v === "number" && Number.isFinite(x.v) && Math.abs(x.v) <= 1000 ? x.v : null;
      if (v === null) return [];
      const color = hex(x.color);
      const opacity = num(x.opacity, 0.1, 1);
      return [{ v, ...(x.on === false && { on: false }), ...(color && { color }), ...(opacity !== undefined && { opacity }), ...(typeof x.text === "string" && x.text && { text: x.text.slice(0, 40) }), ...(["solid", "dashed", "dotted"].includes(x.dash) && { dash: x.dash }) }];
    });
  }
  for (const k of ["price", "back", "fill", "log"] as const) if (typeof l[k] === "boolean") out[k] = l[k];
  if (["percent", "ratio", "none"].includes(l.ratio)) out.ratio = l.ratio;
  if (["left", "center", "right"].includes(l.side)) out.side = l.side;
  const [fo, size] = [num(l.fillOpacity, 0, 1), num(l.size, 8, 28)];
  if (fo !== undefined) out.fillOpacity = fo;
  if (size !== undefined) out.size = size;
  return Object.keys(out).length ? out : undefined;
}

/** The straight line that fits best through some values, and how far they lie from it (standard deviation of what is left over). */
export function regression(values: number[]): { from: number; to: number; dev: number } | null {
  const n = values.length;
  if (n < 2) return null;
  const mx = (n - 1) / 2;
  let my = 0;
  for (const v of values) my += v / n;
  let [sxy, sxx] = [0, 0];
  values.forEach((v, i) => ((sxy += (i - mx) * (v - my)), (sxx += (i - mx) ** 2)));
  const slope = sxy / sxx;
  const from = my - slope * mx;
  let left = 0;
  values.forEach((v, i) => (left += (v - from - slope * i) ** 2));
  return { from, to: from + slope * (n - 1), dev: Math.sqrt(left / n) };
}

type Candle = { time: number; high: number; low: number; close: number; volume: number };
/** The average price weighted by volume, from one candle on. The typical price of a candle is (high + low + close) / 3. */
export function vwap(bars: Candle[], start: number): number[] {
  let [pv, v] = [0, 0];
  const out: number[] = [];
  for (let i = Math.max(0, start); i < bars.length; i++) {
    const b = bars[i];
    pv += ((b.high + b.low + b.close) / 3) * b.volume;
    v += b.volume;
    out.push(v > 0 ? pv / v : (b.high + b.low + b.close) / 3);
  }
  return out;
}

export type Risk = { reward: number; risk: number; ratio: number | null; rewardPct: number; riskPct: number; rewardPoints: number; riskPoints: number };
/** Distances of an imagined trade. `point` is the broker's own smallest price step. No money: that needs the broker's contract data. */
export function riskOf(entry: number, target: number, stop: number, point: number): Risk {
  const [reward, risk] = [Math.abs(target - entry), Math.abs(entry - stop)];
  const pct = (n: number) => (entry ? (100 * n) / Math.abs(entry) : 0);
  const points = (n: number) => Math.round(n / point);
  return { reward, risk, ratio: risk > 0 ? reward / risk : null, rewardPct: pct(reward), riskPct: pct(risk), rewardPoints: points(reward), riskPoints: points(risk) };
}

/** Fewer points for a hand-drawn line, none of them further away than `near` pixels (Ramer, Douglas and Peucker). Gives the numbers of the points that stay. */
export function thin(pts: { x: number; y: number }[], near: number): number[] {
  const keep = new Set([0, pts.length - 1]);
  const todo: [number, number][] = [[0, pts.length - 1]];
  while (todo.length) {
    const [i, j] = todo.pop()!;
    const [a, b] = [pts[i], pts[j]];
    const long = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
    let [far, at] = [near, -1];
    for (let k = i + 1; k < j; k++) {
      const q = pts[k];
      const s = long ? Math.min(1, Math.max(0, ((q.x - a.x) * (b.x - a.x) + (q.y - a.y) * (b.y - a.y)) / long)) : 0;
      const d = Math.hypot(q.x - a.x - s * (b.x - a.x), q.y - a.y - s * (b.y - a.y));
      if (d > far) [far, at] = [d, k];
    }
    if (at > 0) keep.add(at), todo.push([i, at], [at, j]);
  }
  return [...keep].sort((a, b) => a - b);
}
