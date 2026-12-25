// The indicators of the chart: what each one is called, what can be set, how it is worked out and what it paints.
//
// To add one, write its entry in STUDIES (and its name in StudyId). Everything else is shared and needs no change: any number of them on a
// chart, each with its own settings, colours, timeframes and pane (lib/instances.ts); their painting (lib/studyLayer.ts); the list, the legend,
// the menu and the settings window (components/Indicators.tsx); saving, several charts and Bar Replay.
//
// There are two kinds. One gives a value for each candle and is painted as lines (`lines` and `make`). The other paints for itself, like the
// ICT levels and gaps (`painted`). Both read closed candles once, so a new price never works out the whole history again.
import type { Paint } from "./chartLook.ts";
import type { Bar } from "./data.ts";
import { cleanIct, ICT_DEFAULTS, ictMachine, ictVisible } from "./ict.ts";
import { paintGaps, paintLevels, type PaintView } from "./ictPaint.ts";

type Value = number | null;
/** One value for each line of the study. `peek` says the value for the running candle without keeping it. */
export type Machine = { push: (b: Bar) => Value[]; peek: (b: Bar) => Value[] };
export type StudyId = "vol" | "sma" | "ema" | "bb" | "rsi" | "macd" | "atr" | "ict";
export type Settings = Record<string, any>;

export type Param = { key: string; km: string; en: string } & (
  | { kind: "number"; usual: number; min: number; max: number; step?: number } // without `step` a whole number
  | { kind: "choice"; usual: string; options: readonly (readonly [value: string, km: string, en: string])[] }
);
export type Line = {
  key: string;
  name: string;
  kind?: "histogram";
  /** Its colours while the person has not chosen others: those of the chart, so they follow its theme. */
  tint: (look: Paint) => { up: string; down?: string };
  by?: "value" | "candle"; // what decides between the two colours of a histogram
  width?: 1 | 2;
};
/** An indicator that paints for itself. What it knows comes from closed candles only. */
export type Painted = {
  machine: (s: any, tick: number) => { push: (b: Bar) => void; result: () => any };
  lookback: (s: any) => number;
  /** What is shown of the result, given the latest price. */
  pick: (result: any, s: any, price: number | null, tick: number) => any;
  layers: { zOrder: "bottom" | "normal"; paint: (ctx: CanvasRenderingContext2D, shown: any, s: any, v: PaintView) => void }[];
};
export type Study = {
  id: StudyId;
  name: string;
  short: string;
  group: "volume" | "price" | "own" | "ict";
  /** Where it can stand: with the candles, or in a pane below them. The first is the usual one. */
  places: readonly ("price" | "own")[];
  /** What its values are. Only those with the same unit can stand in one pane, because a pane has one scale. */
  unit?: "0-100" | "price" | "volume";
  digits?: number; // of its values; without it those of the symbol
  params: readonly Param[];
  /** An indicator with a window of its own for its settings also has its own way to put saved ones right. */
  own?: { usual: Settings; clean: (saved: unknown) => Settings };
  /** What stands behind its short name, so two of them can be told apart. */
  label: (s: Settings) => string;
  guides?: (s: Settings) => number[];
  lines: readonly Line[];
  /** The lines that get another colour when there is one of this kind already. */
  mark?: readonly string[];
  make?: (s: Settings) => Machine;
  painted?: Painted;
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

/** The last prices. Summed each time: at most a few hundred numbers, and no rounding error can grow. */
function last(length: number, of: (b: Bar) => number, value: (list: number[]) => Value[], lines: number): Machine {
  const kept: number[] = [];
  const said = (list: number[]) => (list.length < length ? Array<Value>(lines).fill(null) : value(list));
  return {
    push: (b) => {
      if (kept.length === length) kept.shift();
      kept.push(of(b));
      return said(kept);
    },
    peek: (b) => said([...(kept.length === length ? kept.slice(1) : kept), of(b)]),
  };
}
const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;

const PRICES: Record<string, (b: Bar) => number> = {
  close: (b) => b.close,
  open: (b) => b.open,
  high: (b) => b.high,
  low: (b) => b.low,
  hl2: (b) => (b.high + b.low) / 2,
  hlc3: (b) => (b.high + b.low + b.close) / 3,
  ohlc4: (b) => (b.open + b.high + b.low + b.close) / 4,
};
const LENGTH = { kind: "number", min: 2, max: 400 } as const;
const length = (usual: number): Param => ({ key: "length", km: "រយៈពេល", en: "Length", usual, ...LENGTH });
const SOURCE: Param = {
  key: "source",
  km: "តម្លៃដែលប្រើ",
  en: "Price used",
  kind: "choice",
  usual: "close",
  options: [
    ["close", "បិទ", "Close"],
    ["open", "បើក", "Open"],
    ["high", "ខ្ពស់", "High"],
    ["low", "ទាប", "Low"],
    ["hl2", "(H+L)/2", "(H+L)/2"],
    ["hlc3", "(H+L+C)/3", "(H+L+C)/3"],
    ["ohlc4", "(O+H+L+C)/4", "(O+H+L+C)/4"],
  ],
};
/** The price used is only named when it is not the close. */
const priced = (s: Settings) => (s.source === "close" ? "" : " " + s.source);
const only = (up: string) => ({ up });

export const STUDIES: readonly Study[] = [
  {
    id: "vol",
    name: "Volume",
    short: "Vol",
    group: "volume",
    places: ["price", "own"],
    unit: "volume",
    digits: 0,
    params: [],
    label: () => "",
    lines: [{ key: "vol", name: "Volume", kind: "histogram", tint: (l) => l.vol, by: "candle" }],
    make: () => ({ push: (b) => [b.volume], peek: (b) => [b.volume] }),
  },
  {
    id: "sma",
    name: "Simple Moving Average",
    short: "SMA",
    group: "price",
    places: ["price"],
    params: [length(50), SOURCE],
    label: (s) => s.length + priced(s),
    lines: [{ key: "sma", name: "SMA", tint: (l) => only(l.theme.sma) }],
    mark: ["sma"],
    make: (s) => last(s.length, PRICES[s.source], (list) => [mean(list)], 1),
  },
  {
    id: "ema",
    name: "Exponential Moving Average",
    short: "EMA",
    group: "price",
    places: ["price"],
    params: [length(20), SOURCE],
    label: (s) => s.length + priced(s),
    lines: [{ key: "ema", name: "EMA", tint: (l) => only(l.theme.ema) }],
    mark: ["ema"],
    make: ({ length, source }) =>
      machine(ZERO, (s, b) => {
        const next = smooth(s, PRICES[source](b), length, 2 / (length + 1));
        return [next, [ready(next, length)]];
      }),
  },
  {
    id: "bb",
    name: "Bollinger Bands",
    short: "BB",
    group: "price",
    places: ["price"],
    params: [length(20), { key: "dev", km: "គម្លាតស្តង់ដារ", en: "Standard deviations", kind: "number", usual: 2, min: 0.1, max: 10, step: 0.1 }, SOURCE],
    label: (s) => s.length + (s.dev === 2 ? "" : ", " + s.dev) + priced(s),
    lines: [
      { key: "middle", name: "Middle", tint: (l) => only(l.theme.cross), width: 1 },
      { key: "upper", name: "Upper", tint: (l) => only(l.theme.accent), width: 1 },
      { key: "lower", name: "Lower", tint: (l) => only(l.theme.accent), width: 1 },
    ],
    mark: ["upper", "lower"],
    make: (s) =>
      last(
        s.length,
        PRICES[s.source],
        (list) => {
          const m = mean(list);
          const d = s.dev * Math.sqrt(mean(list.map((x) => (x - m) ** 2)));
          return [m, m + d, m - d];
        },
        3,
      ),
  },
  {
    id: "rsi",
    name: "Relative Strength Index",
    short: "RSI",
    group: "own",
    places: ["own"],
    unit: "0-100",
    digits: 2,
    params: [
      length(14),
      SOURCE,
      { key: "high", km: "កម្រិតលើ", en: "Upper level", kind: "number", usual: 70, min: 0, max: 100 },
      { key: "low", km: "កម្រិតក្រោម", en: "Lower level", kind: "number", usual: 30, min: 0, max: 100 },
    ],
    label: (s) => s.length + priced(s),
    guides: (s) => [s.low, s.high],
    lines: [{ key: "rsi", name: "RSI", tint: (l) => only(l.theme.sma) }],
    mark: ["rsi"],
    make: ({ length: n, source }) =>
      machine({ last: null as Value, up: ZERO, down: ZERO }, (s, b) => {
        const x = PRICES[source](b);
        if (s.last === null) return [{ ...s, last: x }, [null]];
        const d = x - s.last;
        const next = { last: x as Value, up: smooth(s.up, Math.max(d, 0), n, 1 / n), down: smooth(s.down, Math.max(-d, 0), n, 1 / n) };
        const [u, w] = [ready(next.up, n), ready(next.down, n)];
        return [next, [u === null || w === null ? null : w === 0 ? (u === 0 ? 50 : 100) : 100 - 100 / (1 + u / w)]];
      }),
  },
  {
    id: "macd",
    name: "MACD",
    short: "MACD",
    group: "own",
    places: ["own"],
    unit: "price",
    params: [
      { key: "fast", km: "រយៈពេលលឿន", en: "Fast length", usual: 12, ...LENGTH },
      { key: "slow", km: "រយៈពេលយឺត", en: "Slow length", usual: 26, ...LENGTH },
      { key: "signal", km: "រយៈពេល Signal", en: "Signal length", usual: 9, ...LENGTH },
      SOURCE,
    ],
    label: (s) => [s.fast, s.slow, s.signal].join(", ") + priced(s),
    lines: [
      { key: "hist", name: "Histogram", kind: "histogram", tint: (l) => ({ up: l.theme.up + "99", down: l.theme.down + "99" }), by: "value" },
      { key: "macd", name: "MACD", tint: (l) => only(l.theme.accent) },
      { key: "signal", name: "Signal", tint: (l) => only(l.theme.ema) },
    ],
    mark: ["macd"],
    make: (p) =>
      machine({ fast: ZERO, slow: ZERO, signal: ZERO }, (s, b) => {
        const x = PRICES[p.source](b);
        const fast = smooth(s.fast, x, p.fast, 2 / (p.fast + 1));
        const slow = smooth(s.slow, x, p.slow, 2 / (p.slow + 1));
        const [f, w] = [ready(fast, p.fast), ready(slow, p.slow)];
        if (f === null || w === null) return [{ fast, slow, signal: s.signal }, [null, null, null]];
        const signal = smooth(s.signal, f - w, p.signal, 2 / (p.signal + 1));
        const g = ready(signal, p.signal);
        return [{ fast, slow, signal }, [g === null ? null : f - w - g, f - w, g]];
      }),
  },
  {
    id: "atr",
    name: "Average True Range",
    short: "ATR",
    group: "own",
    places: ["own"],
    unit: "price",
    params: [length(14)],
    label: (s) => String(s.length),
    lines: [{ key: "atr", name: "ATR", tint: (l) => only(l.theme.ema) }],
    mark: ["atr"],
    make: ({ length: n }) =>
      machine({ last: null as Value, avg: ZERO }, (s, b) => {
        const range = s.last === null ? b.high - b.low : Math.max(b.high, s.last) - Math.min(b.low, s.last);
        const avg = smooth(s.avg, range, n, 1 / n);
        return [{ last: b.close as Value, avg }, [ready(avg, n)]];
      }),
  },
  {
    id: "ict",
    name: "Dlow ICT Liquidity & FVG",
    short: "ICT Liq & FVG",
    group: "ict",
    places: ["price"],
    params: [],
    own: { usual: ICT_DEFAULTS, clean: cleanIct },
    label: () => "",
    lines: [],
    painted: {
      machine: ictMachine,
      lookback: (s) => s.lookback,
      pick: ictVisible,
      // The gaps lie behind the candles, the levels and their labels above them.
      layers: [
        { zOrder: "bottom", paint: paintGaps },
        { zOrder: "normal", paint: paintLevels },
      ],
    },
  },
];
const BY_ID = new Map<string, Study>(STUDIES.map((s) => [s.id, s]));
export const isStudy = (id: unknown): id is StudyId => typeof id === "string" && BY_ID.has(id);
export const studyOf = (id: StudyId): Study => BY_ID.get(id)!;

/** All settings of a study: what was saved, where it makes sense, and the usual value of everything else. */
export function settingsOf(study: Study, saved?: Settings): Settings {
  if (study.own) return study.own.clean({ v: study.own.usual.v, ...saved });
  return Object.fromEntries(
    study.params.map((p) => {
      const v = saved?.[p.key];
      if (p.kind === "choice") return [p.key, p.options.some(([o]) => o === v) ? v : p.usual];
      return [p.key, typeof v === "number" && Number.isFinite(v) && v >= p.min && v <= p.max && (p.step || Number.isInteger(v)) ? v : p.usual];
    }),
  );
}
