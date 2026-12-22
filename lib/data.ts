// Market metadata, the deterministic V4 demo-data generator and shared helpers.
// Ported from the published V4 bundle. Demo values are SIMULATED and only
// ever shown under the "ទិន្នន័យសាកល្បង / Demo data" label.

import type { Avatar } from "./avatars.ts";

export type Bar = { time: number; open: number; high: number; low: number; close: number; volume: number };
export type Quote = {
  price: number;
  prev?: number;
  open: number;
  high: number;
  low: number;
  history?: number[];
  digits: number;
  brokerSymbol?: string;
};
/**
 * One read-only MT5 connection, shared by Chart and P&L Calendar.
 *  - "bridge": the same-PC Windows bridge; the ATC- code lives in this tab's memory only.
 *  - "cloud": a verified provider connection held on the server for the signed-in user (no token in the browser).
 */
/** The signed-in person. The website role has nothing to do with MT5 demo or real accounts. */
export type Person = { name: string; email: string | null; role: "ADMIN" | "USER"; avatar: Avatar };
export type Session = { kind: "bridge" | "cloud"; token: string; id?: string; account: string; currency: string; broker?: string; server?: string; provider?: string; simulated?: boolean; real?: boolean };
/** A linked account from the server, as the open session of this page. */
export const sessionOf = (a: { id: string; account: string | null; currency: string | null; broker: string; server: string; provider: string; simulated: boolean; real?: boolean; accountType?: string | null }): Session => ({
  kind: "cloud",
  token: "",
  id: a.id,
  account: a.account || "",
  currency: a.currency || "",
  broker: a.broker,
  server: a.server,
  provider: a.provider,
  simulated: a.simulated,
  real: a.real ?? a.accountType === "real",
});
export const mt5Post = (action: string, body: unknown) =>
  fetch("/api/mt5/" + action, { method: "POST", cache: "no-store", headers: { "Content-Type": "application/json", "X-Angkor": "mt5-connect" }, body: JSON.stringify(body) });
/** The owner's self-hosted connector reads account history only, so it has no chart prices. */
export const hasCharts = (s: Session | null) => !!s && s.provider !== "self-hosted";
export type Source = "public" | "native" | "mt5" | "demo";

export const INTERVALS: Record<string, number> = {
  "1m": 60,
  "5m": 300,
  "15m": 900,
  "30m": 1800,
  "1h": 3600,
  "4h": 14400,
  "1D": 86400,
  "1W": 604800,
};

// name, base icon, quote icon, demo last price, demo change %, digits
export const SYMBOLS: Record<string, [string, string, string, number, number, number]> = {
  XAUUSD: ["Gold / U.S. Dollar", "gold", "us", 2658.42, 0.84, 2],
  EURUSD: ["Euro / U.S. Dollar", "eu", "us", 1.08435, 0.23, 5],
  GBPUSD: ["British Pound / U.S. Dollar", "gb", "us", 1.26874, -0.18, 5],
  USDJPY: ["U.S. Dollar / Japanese Yen", "us", "jp", 154.386, 0.42, 3],
  AUDUSD: ["Australian Dollar / U.S. Dollar", "au", "us", 0.65248, -0.35, 5],
  USDCAD: ["U.S. Dollar / Canadian Dollar", "us", "ca", 1.37428, 0.14, 5],
  BTCUSD: ["Bitcoin / U.S. Dollar", "btc", "us", 97468.15, 1.26, 2],
  XAGUSD: ["Silver / U.S. Dollar", "silver", "us", 31.427, -0.61, 3],
  USDCHF: ["U.S. Dollar / Swiss Franc", "us", "ch", 0.88923, -0.07, 5],
  NZDUSD: ["New Zealand Dollar / U.S. Dollar", "nz", "us", 0.60325, 0.19, 5],
  EURJPY: ["Euro / Japanese Yen", "eu", "jp", 165.897, 0.32, 3],
  GBPJPY: ["British Pound / Japanese Yen", "gb", "jp", 187.452, -0.15, 3],
  ETHUSD: ["Ether / U.S. Dollar", "eth", "us", 3428.13, -1.2, 2],
};
export const DEFAULT_WATCHLIST = Object.keys(SYMBOLS).slice(0, 7);
export const ROUTES = ["dashboard", "chart", "news", "economy", "calendar", "history", "analytics", "accounts", "lessons", "brokers", "settings", "credits"] as const;
/** My account has an address of its own, "/account"; every other page is the part after "#". */
export type Route = (typeof ROUTES)[number] | "account";
/** The page and its detail from the address: "#calendar/2026-12-18". An unknown address opens the dashboard. */
export function routeOf(hash: string): { route: Route; detail: string } {
  const [name, detail = ""] = hash.replace(/^#/, "").split("/");
  if (name === "tradingview") return { route: "chart", detail: "public" };
  return (ROUTES as readonly string[]).includes(name) ? { route: name as Route, detail } : { route: "dashboard", detail: "" };
}

/** YouTube id from watch, shorts, embed, live and youtu.be HTTPS links. */
export function youtubeId(url: string): string {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^(m|www)\./, "");
    if (u.protocol !== "https:") return "";
    const id =
      host === "youtu.be"
        ? u.pathname.slice(1)
        : ["youtube.com", "youtube-nocookie.com"].includes(host)
          ? u.searchParams.get("v") || u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]+)/)?.[1]
          : "";
    return id && /^[\w-]{11}$/.test(id) ? id : "";
  } catch {
    return "";
  }
}

const formats: Intl.NumberFormat[] = []; // made once for each number of digits: a chart writes many numbers in each picture
export function fmt(n: number, digits = 2): string {
  return (formats[digits] ??= new Intl.NumberFormat("en-US", { maximumFractionDigits: digits, minimumFractionDigits: digits })).format(n);
}
export const signed = (n: number, digits = 2) => (n > 0 ? "+" : "") + fmt(n, digits);
/** Cambodia (UTC+7) calendar date, YYYY-MM-DD. */
export const khDate = (ms = Date.now()) => new Date(ms + 252e5).toISOString().slice(0, 10);

export const BRIDGE = "http://127.0.0.1:18741/";
export async function bridge<T = any>(token: string, path: string, signal?: AbortSignal): Promise<T> {
  const r = await fetch(BRIDGE + path, {
    headers: { Authorization: "Bearer " + token },
    cache: "no-store",
    signal: signal ?? AbortSignal.timeout(9e3),
  });
  if (!r.ok) throw Error("MT5 " + r.status);
  return r.json();
}

/** Read-only MT5 request through whichever connection is active. Same paths and shapes for both. */
export async function mt5Get<T = any>(session: Session, path: string, signal?: AbortSignal): Promise<T> {
  if (session.kind === "bridge") return bridge<T>(session.token, path, signal);
  const r = await fetch("/api/broker/mt5/" + path + (session.id ? (path.includes("?") ? "&" : "?") + "account=" + session.id : ""), { cache: "no-store", signal: signal ?? AbortSignal.timeout(2e4) });
  if (!r.ok) {
    const e = Object.assign(new Error("MT5 " + r.status), { status: r.status, body: null as any });
    try {
      e.body = await r.json();
    } catch {}
    throw e;
  }
  return r.json();
}

/**
 * Merge a fresh slice of bars into the loaded history by provider timestamp.
 * Updates the open candle in place, appends exactly one bar per new boundary, drops duplicates and
 * ignores a late (out-of-order) response whose newest bar is older than what is already shown.
 */
export function mergeBars(old: Bar[], incoming: Bar[], max = 1600): Bar[] {
  if (!incoming.length) return old;
  if (!old.length) return [...incoming].sort((a, b) => a.time - b.time).slice(-max);
  if (incoming.reduce((m, b) => Math.max(m, b.time), 0) < old[old.length - 1].time) return old;
  const byTime = new Map(old.map((b) => [b.time, b]));
  for (const b of incoming) byTime.set(b.time, b);
  return [...byTime.values()].sort((a, b) => a.time - b.time).slice(-max);
}

/** Sum amounts per date with integer micro-units so floating error never shows. */
export function dailyTotals(items: { date?: string; amount?: number }[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const it of items)
    if (it.date && Number.isFinite(it.amount)) out[it.date] = (out[it.date] || 0) + Math.round(it.amount! * 1e6);
  for (const k of Object.keys(out)) out[k] /= 1e6;
  return out;
}

export function load<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem("atc:" + key);
    return v == null ? fallback : JSON.parse(v);
  } catch {
    return fallback;
  }
}
export function save(key: string, value: unknown): boolean {
  try {
    localStorage.setItem("atc:" + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

// ---------- deterministic demo generator (V4) ----------
const ANCHOR = Date.UTC(2026, 11, 18, 20) / 1e3;
const symIndex = (s: string) => 1 + Object.keys(SYMBOLS).indexOf(s);
function lcg(seed: number) {
  return () => ((seed = (seed * 1664525 + 1013904223) >>> 0), seed / 4294967296);
}
const XAU_PATH: [number, number][] = [
  [0, 0], [3, -2.8], [6, -1], [10, -4.2], [13, -3.7], [16, -8.9], [21, -8.3], [25, -11], [29, -7], [33, -5.5],
  [36, -2.5], [40, -5], [44, -3.4], [50, -9], [54, -11], [57, -9], [60, -13], [64, -14], [68, -19], [72, -17],
  [74, -19.7], [79, -16], [83, -11.6], [87, -12.4], [91, -9.6], [96, -12], [102, -13.5], [105, -17], [110, -15],
  [114, -20], [118, -19], [122, -23], [128, -21],
];

/** Hourly demo bars, newest anchored at the V4 sample price. */
export function hourly(sym: string, count: number): Bar[] {
  const idx = symIndex(sym);
  const rnd = lcg(1898 + idx * 5);
  const [, , , last, chg] = SYMBOLS[sym];
  const prevClose = last / (1 + chg / 100);
  const step = last * (sym === "BTCUSD" || sym === "ETHUSD" ? 0.003 : idx === 1 ? 0.001 : 38e-5);
  const path = (n: number) => {
    const i = XAU_PATH.findIndex((p) => p[0] >= n);
    if (i < 1) return 0;
    const [x0, y0] = XAU_PATH[i - 1];
    const [x1, y1] = XAU_PATH[i];
    return y0 + ((y1 - y0) * (n - x0)) / (x1 - x0);
  };
  let close = last;
  let t = ANCHOR;
  const out: Bar[] = [];
  for (let n = 0; n < count; ) {
    const day = new Date(t * 1e3).getUTCDay();
    if ((day != 0 && day != 6) || ["BTCUSD", "ETHUSD"].includes(sym)) {
      const v = rnd();
      const jitter = (rnd() - 0.5) * 1.78;
      let open = sym === "XAUUSD" && n < 128 ? last + step * (path(n + 1) + jitter) : close + step * (rnd() - 0.5) * 2.2;
      if (n === 20) open = prevClose;
      if (n === 0 && sym === "XAUUSD") open = last - 3.18;
      if (n >= 128) open += 0.004 * (last - open);
      const high = Math.max(open, close) + step * (rnd() * 0.94 + 0.09);
      const low = Math.min(open, close) - step * (rnd() * 0.96 + 0.08);
      out.push({
        time: t,
        open,
        high,
        low,
        close,
        volume: Math.round(800 + 1e3 * (v * v * 6 + (Math.abs(close - open) / step) * 1.8)),
      });
      close = open;
      n++;
    }
    t -= 3600;
  }
  return out.reverse();
}

const bucket = (time: number, size: number) => {
  const shift = size === 604800 ? 345600 : 0; // weeks start on Monday
  return Math.floor((time - shift) / size) * size + shift;
};

/** Demo bars for any timeframe (minute bars are interpolated from hourly bars). */
export function demoBars(sym: string, tf: string): Bar[] {
  const size = INTERVALS[tf];
  const base = hourly(sym, Math.min(45e3, Math.max(60, Math.ceil((1400 * size) / 3600))));
  const out: Bar[] = [];
  function push(b: Bar) {
    const time = bucket(b.time, size);
    const last = out.at(-1);
    if (last && last.time === time) {
      last.close = b.close;
      last.high = Math.max(last.high, b.high);
      last.low = Math.min(last.low, b.low);
      last.volume += b.volume;
    } else out.push({ ...b, time });
  }
  for (const h of base) {
    if (size >= 3600) {
      push(h);
      continue;
    }
    const rnd = lcg(h.time + symIndex(sym));
    let prev = h.open;
    const mid = (h.high + h.low) / 2;
    const knots = [
      h.open,
      h.open < h.close ? h.low : h.high,
      mid + (rnd() - 0.5) * (h.high - h.low) * 0.5,
      h.open < h.close ? h.high : h.low,
      h.close,
    ];
    for (let m = 0; m < 60; m++) {
      const seg = Math.floor(m / 15);
      const f = ((m % 15) + 1) / 15;
      const lin = knots[seg] * (1 - f) + knots[seg + 1] * f;
      const c = f === 1 ? lin : Math.min(h.high, Math.max(h.low, lin + (rnd() - 0.5) * (h.high - h.low) * 0.24));
      push({
        time: h.time + m * 60,
        open: prev,
        close: c,
        high: Math.min(h.high, Math.max(prev, c) + rnd() * (h.high - h.low) * 0.08),
        low: Math.max(h.low, Math.min(prev, c) - rnd() * (h.high - h.low) * 0.08),
        volume: Math.floor(((m + 1) * h.volume) / 60) - Math.floor((m * h.volume) / 60),
      });
      prev = c;
    }
  }
  return out.slice(-1600);
}

/** Demo quotes for the watchlist and the instrument panel. */
export function demoQuotes(): Record<string, Quote> {
  return Object.fromEntries(
    Object.keys(SYMBOLS).map((s) => {
      const bars = hourly(s, 110);
      const day = bars.slice(-21);
      return [
        s,
        {
          price: day.at(-1)!.close,
          prev: day[0].open,
          open: day[0].open,
          high: Math.max(...day.map((b) => b.high)),
          low: Math.min(...day.map((b) => b.low)),
          history: bars.slice(-64).map((b) => b.close),
          digits: SYMBOLS[s][5],
        },
      ];
    }),
  );
}

/** Simple (or exponential) moving average of closes. */
export function movingAverage(bars: Bar[], period: number, exponential = false) {
  let ma = 0;
  let sum = 0;
  return bars
    .map((b, i) => {
      sum += b.close - (i >= period ? bars[i - period].close : 0);
      ma = i >= period && exponential ? ((b.close - ma) * 2) / (period + 1) + ma : sum / period;
      return { time: b.time, value: ma };
    })
    .slice(period - 1);
}

/** Readable ink (dark or white) on a hex background. */
export function inkOn(hex: string) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return r * 0.2126 + g * 0.7152 + b * 0.0722 > 0.179 ? "#070d18" : "#ffffff";
}
