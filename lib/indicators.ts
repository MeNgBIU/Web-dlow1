// Indicators of the chart. Each one is a small machine that reads closed candles once (push) and can say its value for
// the running candle without keeping it (peek), so a new price never recalculates the whole history.
// To add one, for example Liquidity Matrix Pro later: write its `make` and add a line to STUDIES. The chart needs no change.
import type { Bar } from "./data";

type Value = number | null;
/** One value for each line of the study. */
export type Machine = { push: (b: Bar) => Value[]; peek: (b: Bar) => Value[] };
export type StudyId = "sma" | "ema" | "bb" | "rsi" | "macd" | "atr";
export type Line = { name: string; kind?: "line" | "histogram"; color: "sma" | "ema" | "accent" | "cross" | "up" };
export type Study = {
  id: StudyId;
  name: string;
  short: string;
  pane: "price" | "own";
  length: number; // the usual setting; the person can change it when `fixed` is not set
  fixed?: string; // the settings to show when they cannot be changed
  guides?: number[];
  lines: Line[];
  make: (length: number) => Machine;
};

/** A running value that a machine can copy for peek. `step` must not change its argument. */
function machine<S>(first: S, step: (s: S, b: Bar) => [S, Value[]]): Machine {
  let s = first;
  return {
    push: (b) => {
      const [next, out] = step(s, b);
      s = next;
      return out;
    },
    peek: (b) => step(s, b)[1],
  };
}
type Smooth = { n: number; v: number };
/** An average that starts as the simple average of the first `length` values, then moves by `k`. */
const smooth = (s: Smooth, x: number, length: number, k: number): Smooth =>
  s.n + 1 < length ? { n: s.n + 1, v: s.v + x } : s.n + 1 === length ? { n: length, v: (s.v + x) / length } : { n: s.n + 1, v: s.v + (x - s.v) * k };
const ready = (s: Smooth, length: number): Value => (s.n >= length ? s.v : null);
const ZERO: Smooth = { n: 0, v: 0 };

const ema = (length: number) =>
  machine(ZERO, (s, b) => {
    const next = smooth(s, b.close, length, 2 / (length + 1));
    return [next, [ready(next, length)]];
  });
/** The last closes. Summed each time: at most a few hundred numbers, and no rounding error can grow. */
const closes = (length: number, value: (list: number[]) => Value[], lines: number) =>
  machine([] as number[], (s, b) => {
    const next = [...s.slice(1 - length || s.length), b.close];
    return [next, next.length < length ? Array(lines).fill(null) : value(next)];
  });
const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;

export const STUDIES: Study[] = [
  { id: "sma", name: "Simple Moving Average", short: "SMA", pane: "price", length: 50, lines: [{ name: "SMA", color: "sma" }], make: (n) => closes(n, (list) => [mean(list)], 1) },
  { id: "ema", name: "Exponential Moving Average", short: "EMA", pane: "price", length: 20, lines: [{ name: "EMA", color: "ema" }], make: ema },
  {
    id: "bb",
    name: "Bollinger Bands",
    short: "BB",
    pane: "price",
    length: 20,
    lines: [
      { name: "Middle", color: "cross" },
      { name: "Upper", color: "accent" },
      { name: "Lower", color: "accent" },
    ],
    make: (n) =>
      closes(
        n,
        (list) => {
          const m = mean(list);
          const d = 2 * Math.sqrt(mean(list.map((x) => (x - m) ** 2)));
          return [m, m + d, m - d];
        },
        3,
      ),
  },
  {
    id: "rsi",
    name: "Relative Strength Index",
    short: "RSI",
    pane: "own",
    length: 14,
    guides: [30, 70],
    lines: [{ name: "RSI", color: "sma" }],
    make: (n) =>
      machine({ last: null as Value, up: ZERO, down: ZERO }, (s, b) => {
        if (s.last === null) return [{ ...s, last: b.close }, [null]];
        const d = b.close - s.last;
        const next = { last: b.close as Value, up: smooth(s.up, Math.max(d, 0), n, 1 / n), down: smooth(s.down, Math.max(-d, 0), n, 1 / n) };
        const [u, w] = [ready(next.up, n), ready(next.down, n)];
        return [next, [u === null || w === null ? null : w === 0 ? (u === 0 ? 50 : 100) : 100 - 100 / (1 + u / w)]];
      }),
  },
  {
    id: "macd",
    name: "MACD",
    short: "MACD",
    pane: "own",
    length: 12,
    fixed: "12, 26, 9",
    lines: [
      { name: "Histogram", kind: "histogram", color: "up" },
      { name: "MACD", color: "accent" },
      { name: "Signal", color: "ema" },
    ],
    make: () =>
      machine({ fast: ZERO, slow: ZERO, signal: ZERO }, (s, b) => {
        const fast = smooth(s.fast, b.close, 12, 2 / 13);
        const slow = smooth(s.slow, b.close, 26, 2 / 27);
        const [f, w] = [ready(fast, 12), ready(slow, 26)];
        if (f === null || w === null) return [{ fast, slow, signal: s.signal }, [null, null, null]];
        const signal = smooth(s.signal, f - w, 9, 0.2);
        const g = ready(signal, 9);
        return [{ fast, slow, signal }, [g === null ? null : f - w - g, f - w, g]];
      }),
  },
  {
    id: "atr",
    name: "Average True Range",
    short: "ATR",
    pane: "own",
    length: 14,
    lines: [{ name: "ATR", color: "ema" }],
    make: (n) =>
      machine({ last: null as Value, avg: ZERO }, (s, b) => {
        const range = s.last === null ? b.high - b.low : Math.max(b.high, s.last) - Math.min(b.low, s.last);
        const avg = smooth(s.avg, range, n, 1 / n);
        return [{ last: b.close as Value, avg }, [ready(avg, n)]];
      }),
  },
];
export const lengthOf = (study: Study, lengths?: Partial<Record<StudyId, number>>) => {
  const n = lengths?.[study.id];
  return !study.fixed && Number.isInteger(n) && n! >= 2 && n! <= 400 ? n! : study.length;
};
