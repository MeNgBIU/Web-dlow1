// "Dlow ICT Liquidity & FVG": buy-side and sell-side liquidity levels and fair value gaps, worked out from closed candles only.
// The rules are written out in docs/ICT_INDICATOR_ALGORITHM.md. Nothing here predicts prices or gives signals: a level is a price where a
// confirmed swing high or low was, and "consumed" only says that a later candle reached it. It says nothing about orders that really rested there.
//
// The machine reads one closed candle at a time (push). The chart gives it the whole history once, then only each candle that closes, so a
// new price of the running candle costs nothing. What it knows at any moment comes only from candles up to that moment: given the candles
// up to a replay time, it shows exactly what was known then (no look-ahead).
import type { Bar } from "./data";

export type Side = "bsl" | "ssl";
export type Way = "bull" | "bear";
export type Mitigation = "touch" | "half" | "full" | "close";
export type Dash = "solid" | "dashed" | "dotted";

export type IctSettings = {
  v: 1;
  // Inputs
  bsl: boolean;
  ssl: boolean;
  left: number; // candles before a swing that must be lower (higher for a low)
  right: number; // candles after it; the swing is confirmed when the last of them has closed
  equal: boolean; // merge swings at nearly the same price into one level
  tolUnit: "ticks" | "atr";
  tol: number;
  consume: "touch" | "breach"; // touch: the high reaches the level (>=); breach: it goes beyond it (>)
  bull: boolean;
  bear: boolean;
  minUnit: "off" | "ticks" | "atr";
  min: number;
  disp: boolean; // the middle candle's body must be at least `dispAtr` ATR
  dispAtr: number;
  atrLength: number;
  mitigation: Mitigation;
  maxLevels: number; // active levels on each side
  maxZones: number; // active gaps in each direction
  maxHistory: number; // consumed levels and filled gaps kept on each side
  lookback: number; // closed candles read
  // Style
  bslColor: string;
  sslColor: string;
  width: number;
  dash: Dash;
  labelSize: number;
  prices: boolean; // the price beside the label of a level
  bullColor: string;
  bearColor: string;
  opacity: number; // of the gap's background
  border: boolean;
  borderColor: string; // "" = the colour of the gap
  mid: boolean; // the 50% line of a gap
  labels: boolean; // "FVG" in a gap
  // Visibility: the timeframes where it is shown; null = all
  frames: string[] | null;
  // General
  extendLevels: boolean;
  extendZones: boolean;
  hideConsumed: boolean;
  hideMitigated: boolean;
  history: boolean; // show consumed levels and filled gaps at all
};

export const ICT_DEFAULTS: IctSettings = {
  v: 1,
  bsl: true,
  ssl: true,
  left: 5,
  right: 5,
  equal: false,
  tolUnit: "ticks",
  tol: 0,
  consume: "touch",
  bull: true,
  bear: true,
  minUnit: "off",
  min: 0,
  disp: false,
  dispAtr: 1,
  atrLength: 14,
  mitigation: "full",
  maxLevels: 15,
  maxZones: 10,
  maxHistory: 20,
  lookback: 5000,
  bslColor: "#e0606e",
  sslColor: "#14a38b",
  width: 1,
  dash: "dashed",
  labelSize: 10,
  prices: false,
  bullColor: "#14a38b",
  bearColor: "#e0606e",
  opacity: 0.15,
  border: false,
  borderColor: "",
  mid: false,
  labels: true,
  frames: null,
  extendLevels: true,
  extendZones: true,
  hideConsumed: false,
  hideMitigated: false,
  history: true,
};

/** Limits of each number, so a stored or received value can never make the chart do unbounded work. */
const RANGES: Partial<Record<keyof IctSettings, [number, number]>> = {
  left: [1, 50],
  right: [1, 50],
  tol: [0, 1e6],
  min: [0, 1e6],
  dispAtr: [0, 20],
  atrLength: [1, 200],
  maxLevels: [1, 100],
  maxZones: [1, 100],
  maxHistory: [0, 200],
  lookback: [100, 20000],
  width: [1, 5],
  labelSize: [8, 16],
  opacity: [0, 1],
};
const CHOICES: Partial<Record<keyof IctSettings, readonly string[]>> = {
  tolUnit: ["ticks", "atr"],
  consume: ["touch", "breach"],
  minUnit: ["off", "ticks", "atr"],
  mitigation: ["touch", "half", "full", "close"],
  dash: ["solid", "dashed", "dotted"],
};
const COLOR = /^#[0-9a-f]{6}$/i;

/** Any stored or received value as settings this version understands. Unknown keys are dropped. */
export function cleanIct(v: unknown): IctSettings {
  const s = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const out: Record<string, unknown> = { ...ICT_DEFAULTS };
  for (const [k, usual] of Object.entries(ICT_DEFAULTS) as [keyof IctSettings, unknown][]) {
    const x = s[k];
    if (k === "v" || x === undefined) continue;
    if (k === "frames") out.frames = Array.isArray(x) ? [...new Set(x.filter((f) => typeof f === "string" && /^[A-Z]{1,2}\d{1,2}$/.test(f)))].slice(0, 30) : null;
    else if (typeof usual === "boolean") out[k] = typeof x === "boolean" ? x : usual;
    else if (typeof usual === "number") {
      const [lo, hi] = RANGES[k] ?? [0, 1e6];
      const n = Number(x);
      out[k] = Number.isFinite(n) ? Math.min(hi, Math.max(lo, ["left", "right", "atrLength", "maxLevels", "maxZones", "maxHistory", "lookback", "width", "labelSize"].includes(k) ? Math.round(n) : n)) : usual;
    } else if (CHOICES[k]) out[k] = CHOICES[k]!.includes(x as string) ? x : usual;
    else if (k.endsWith("Color")) out[k] = typeof x === "string" && (COLOR.test(x) || (k === "borderColor" && x === "")) ? x.toLowerCase() : usual;
  }
  return out as IctSettings;
}

export type Level = {
  id: string;
  side: Side;
  price: number;
  pivot: number; // time of the swing candle
  confirmed: number; // time of the candle whose close confirmed it
  consumed: number | null; // time of the candle that reached it
  count: number; // swings merged into it (equal highs or lows)
};
export type Gap = {
  id: string;
  way: Way;
  top: number;
  bottom: number;
  mid: number;
  start: number; // time of candle 1
  created: number; // time of candle 2, the middle one
  confirmed: number; // time of candle 3, whose close confirmed it
  mitigated: number | null;
  jumped: boolean; // the mitigating candle did not trade inside the gap: price opened beyond it
};
export type IctResult = {
  levels: Level[];
  gaps: Gap[];
  filtered: { small: number; weak: number }; // gaps left out by the minimum size and by the displacement filter
  last: number | null; // time of the last closed candle read
};

/** Rounds away the binary noise of a sum, so equal prices stay equal. */
const clean = (x: number) => Math.round(x * 1e10) / 1e10;

/**
 * The machine. `tick`: the smallest price step of the symbol (10^-digits), for tolerances and minimums in ticks.
 */
export function ictMachine(settings: IctSettings, tick: number) {
  const s = settings;
  const span = s.left + s.right + 1;
  const recent: Bar[] = []; // the last `span` closed candles (at least 3)
  let atr: number | null = null;
  let trs = 0;
  let prevClose: number | null = null;
  const active: Record<Side, Level[]> = { bsl: [], ssl: [] };
  const used: Record<Side, Level[]> = { bsl: [], ssl: [] };
  const open: Record<Way, Gap[]> = { bull: [], bear: [] };
  const filled: Record<Way, Gap[]> = { bull: [], bear: [] };
  const filtered = { small: 0, weak: 0 };
  let last: number | null = null;

  const keep = <X>(list: X[], max: number) => (list.length > max ? list.splice(0, list.length - max) : []);

  function measure(b: Bar) {
    const tr = prevClose === null ? b.high - b.low : Math.max(b.high - b.low, Math.abs(b.high - prevClose), Math.abs(b.low - prevClose));
    prevClose = b.close;
    trs++;
    // Wilder's average true range; before `atrLength` candles, the plain average of those there are.
    atr = atr === null ? tr : trs <= s.atrLength ? atr + (tr - atr) / trs : atr + (tr - atr) / s.atrLength;
  }

  /** A later candle reaches active levels and gaps. Only candles after the confirming one come here. */
  function reach(b: Bar) {
    for (const side of ["bsl", "ssl"] as const) {
      const still: Level[] = [];
      for (const l of active[side]) {
        const hit = side === "bsl" ? (s.consume === "touch" ? b.high >= l.price : b.high > l.price) : s.consume === "touch" ? b.low <= l.price : b.low < l.price;
        if (hit) used[side].push({ ...l, consumed: b.time });
        else still.push(l);
      }
      active[side] = still;
      keep(used[side], s.maxHistory);
    }
    for (const way of ["bull", "bear"] as const) {
      const still: Gap[] = [];
      for (const g of open[way]) {
        const bull = way === "bull";
        const line = { touch: bull ? g.top : g.bottom, half: g.mid, full: bull ? g.bottom : g.top, close: bull ? g.bottom : g.top }[s.mitigation];
        const hit = s.mitigation === "close" ? (bull ? b.close <= line : b.close >= line) : bull ? b.low <= line : b.high >= line;
        if (!hit) {
          still.push(g);
          continue;
        }
        // The candle's range never met the gap: it opened beyond it. It is still past the line, but nothing was traded inside.
        const jumped = bull ? b.high < g.bottom : b.low > g.top;
        filled[way].push({ ...g, mitigated: b.time, jumped });
      }
      open[way] = still;
      keep(filled[way], s.maxHistory);
    }
  }

  function swing(side: Side) {
    if (recent.length < span) return;
    const i = s.left; // the candidate in the middle of `recent`
    const c = recent[i];
    const high = side === "bsl";
    const v = high ? c.high : c.low;
    // Strictly beyond every candle on the left, and at least as far as every candle on the right: of two equal neighbours the first is the swing.
    for (let k = 0; k < span; k++) {
      if (k === i) continue;
      const w = high ? recent[k].high : recent[k].low;
      if (k < i ? (high ? w >= v : w <= v) : high ? w > v : w < v) return;
    }
    const confirmed = recent[span - 1].time;
    const tol = s.equal ? (s.tolUnit === "ticks" ? s.tol * tick : s.tol * (atr ?? 0)) : 0;
    const near = active[side].find((l) => Math.abs(l.price - v) <= tol + tick * 1e-6);
    if (near) {
      // Equal highs (lows): one level at the outermost of them, kept under its first id so it does not jump in a list.
      near.price = high ? Math.max(near.price, v) : Math.min(near.price, v);
      near.count++;
      return;
    }
    active[side].push({ id: `${side}:${c.time}`, side, price: v, pivot: c.time, confirmed, consumed: null, count: 1 });
    keep(active[side], s.maxLevels);
  }

  function gap() {
    if (recent.length < 3) return;
    const [a, m, z] = recent.slice(-3);
    for (const way of ["bull", "bear"] as const) {
      const bull = way === "bull";
      if (bull ? !s.bull : !s.bear) continue;
      if (bull ? !(z.low > a.high) : !(z.high < a.low)) continue;
      const [bottom, top] = bull ? [a.high, z.low] : [z.high, a.low];
      const size = top - bottom;
      const least = s.minUnit === "ticks" ? s.min * tick : s.minUnit === "atr" ? s.min * (atr ?? 0) : 0;
      if (size < least - tick * 1e-6) {
        filtered.small++;
        continue;
      }
      if (s.disp && Math.abs(m.close - m.open) < s.dispAtr * (atr ?? 0) - tick * 1e-6) {
        filtered.weak++;
        continue;
      }
      open[way].push({ id: `fvg:${way}:${m.time}`, way, top, bottom, mid: clean((top + bottom) / 2), start: a.time, created: m.time, confirmed: z.time, mitigated: null, jumped: false });
      keep(open[way], s.maxZones);
    }
  }

  return {
    /** One more closed candle, in time order. */
    push(b: Bar) {
      if (last !== null && b.time <= last) return; // the same candle twice, or an older one: nothing new is learned
      reach(b); // before this candle can confirm anything, so nothing is consumed by the candle that confirmed it
      measure(b);
      recent.push(b);
      if (recent.length > Math.max(span, 3)) recent.shift();
      if (s.bsl) swing("bsl");
      if (s.ssl) swing("ssl");
      gap();
      last = b.time;
    },
    result(): IctResult {
      return {
        levels: [...used.bsl, ...used.ssl, ...active.bsl, ...active.ssl],
        gaps: [...filled.bull, ...filled.bear, ...open.bull, ...open.bear],
        filtered: { ...filtered },
        last,
      };
    },
  };
}

/**
 * Everything known after the closed candles in `bars` (the last `lookback` of them). For a replay, give only the candles up to the replay
 * time: nothing later can show up, and going back in time is the same call with fewer candles.
 */
export function calcIct(bars: Bar[], settings: IctSettings, tick: number): IctResult {
  const m = ictMachine(settings, tick);
  for (const b of bars.slice(-settings.lookback)) m.push(b);
  return m.result();
}
