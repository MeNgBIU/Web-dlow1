// The chart workspace of one person: how many charts stand beside each other, what each of them shows, and what they do together. No React
// and no browser here: the website, the server and the tests use the same rules. Nothing in it is a price, a password or an MT5 account.
import type { ChartOptions } from "./chartEngine.ts";
import { cleanLook, type Look } from "./chartLook.ts";
import { SYMBOLS } from "./data.ts";
import { cleanIct } from "./ict.ts";
import { STUDIES } from "./indicators.ts";
import { isTf, type Tf } from "./market/candles.ts";
import { isSpeed } from "./replay.ts";
import type { Prefs } from "./toolPrefs.ts";

export type Layout = "1" | "2c" | "2r" | "3" | "4" | "6";
/** Where each chart stands: column, row, width and height, in a grid of so many columns and rows. */
type Spot = [col: number, row: number, wide: number, high: number];
export const LAYOUTS: Record<Layout, { cols: number; rows: number; spots: Spot[] }> = {
  "1": { cols: 1, rows: 1, spots: [[0, 0, 1, 1]] },
  "2c": { cols: 2, rows: 1, spots: [[0, 0, 1, 1], [1, 0, 1, 1]] },
  "2r": { cols: 1, rows: 2, spots: [[0, 0, 1, 1], [0, 1, 1, 1]] },
  "3": { cols: 2, rows: 2, spots: [[0, 0, 1, 2], [1, 0, 1, 1], [1, 1, 1, 1]] },
  "4": { cols: 2, rows: 2, spots: [[0, 0, 1, 1], [1, 0, 1, 1], [0, 1, 1, 1], [1, 1, 1, 1]] },
  "6": { cols: 3, rows: 2, spots: [[0, 0, 1, 1], [1, 0, 1, 1], [2, 0, 1, 1], [0, 1, 1, 1], [1, 1, 1, 1], [2, 1, 1, 1]] },
};
export const MAX_CHARTS = 6;
export type Screen = "phone" | "tablet" | "desktop";
/** What a screen has room for. A phone keeps its own choice, so it never changes the layout of the desktop. */
export const CHOICES: Record<Screen, Layout[]> = { phone: ["1", "2r"], tablet: ["1", "2c", "2r", "4"], desktop: ["1", "2c", "2r", "3", "4", "6"] };

/** The look and the ICT indicator of the first chart are those of the person, as they were before there were several charts. */
export type Chart = { sym: string; tf: Tf; opts: ChartOptions; look?: Look; ict?: Omit<Prefs["ict"], "presets"> };
export const SYNCS = ["symbol", "tf", "cross", "time", "drawings"] as const;
export type Sync = Record<(typeof SYNCS)[number], boolean>;
export type Desk = {
  v: 1;
  layout: Layout;
  phone: 1 | 2;
  active: number;
  charts: Chart[];
  sync: Sync;
  replay: { sync: boolean; speed: number; step: Tf | "auto" };
};

export const DEFAULT_OPTIONS: ChartOptions = { style: "candle", zone: 7, volume: true, sma: false, ema: false };
export const DEFAULT_SYNC: Sync = { symbol: false, tf: false, cross: true, time: false, drawings: true };
const record = (v: unknown): Record<string, any> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, any>) : {});
const flag = (v: unknown, usual: boolean) => (typeof v === "boolean" ? v : usual);
const isSymbol = (v: unknown): v is string => typeof v === "string" && Object.hasOwn(SYMBOLS, v);

export function cleanOptions(saved: unknown): ChartOptions {
  const o = record(saved);
  const lengths = STUDIES.flatMap(({ id }) => {
    const n = record(o.lengths)[id];
    return Number.isInteger(n) && n >= 2 && n <= 400 ? [[id, n]] : [];
  });
  return {
    style: ["candle", "line", "area"].includes(o.style) ? o.style : DEFAULT_OPTIONS.style,
    zone: o.zone === 0 ? 0 : 7,
    volume: flag(o.volume, true),
    ...Object.fromEntries(STUDIES.map(({ id }) => [id, flag(o[id], false)])),
    ...(lengths.length && { lengths: Object.fromEntries(lengths) }),
  };
}
function cleanChart(saved: unknown, first: boolean): Chart {
  const c = record(saved);
  return {
    sym: isSymbol(c.sym) ? c.sym : "XAUUSD",
    tf: isTf(c.tf) ? c.tf : "H1",
    opts: cleanOptions(c.opts),
    ...(!first && c.look && { look: cleanLook(c.look) }),
    ...(!first && c.ict && { ict: { on: flag(c.ict.on, false), shown: flag(c.ict.shown, true), s: cleanIct(c.ict.s) } }),
  };
}
/** What was saved, with only what is known here. Something that is missing or broken becomes as usual. */
export function cleanDesk(saved: unknown): Desk {
  const d = record(saved);
  const some = Array.isArray(d.charts) ? d.charts.slice(0, MAX_CHARTS) : [];
  const charts = (some.length ? some : [null]).map((c, i) => cleanChart(c, !i));
  const [sync, replay] = [record(d.sync), record(d.replay)];
  const layout: Layout = typeof d.layout === "string" && Object.hasOwn(LAYOUTS, d.layout) ? (d.layout as Layout) : "1";
  const desk: Desk = {
    v: 1,
    layout,
    phone: d.phone === 2 ? 2 : 1,
    active: Number.isInteger(d.active) && d.active >= 0 && d.active < charts.length ? d.active : 0,
    charts,
    sync: Object.fromEntries(SYNCS.map((k) => [k, flag(sync[k], DEFAULT_SYNC[k])])) as Sync,
    replay: { sync: flag(replay.sync, true), speed: isSpeed(replay.speed) ? replay.speed : 1, step: isTf(replay.step) ? replay.step : "auto" },
  };
  return desk;
}

/** The layout that a screen really shows, and which chart stands on which place of it. The chart in use is always among them. */
export function arrange(desk: Desk, screen: Screen, flat = false): { layout: Layout; shown: number[] } {
  const layout: Layout = screen === "phone" ? (desk.phone === 1 ? "1" : flat ? "2c" : "2r") : screen === "tablet" ? ({ "3": "2c", "6": "4" } as Partial<Record<Layout, Layout>>)[desk.layout] ?? desk.layout : desk.layout;
  const places = LAYOUTS[layout].spots.length;
  const shown = Array.from({ length: Math.min(places, desk.charts.length) }, (_, i) => i);
  if (!shown.includes(desk.active)) shown[shown.length - 1] = desk.active;
  return { layout, shown };
}

const NEXT: Tf[] = ["M15", "H4", "M5", "D1", "H1", "M1", "M30"];
/** Room for so many charts. A new one is like the one in use, on a timeframe that no other chart of the symbol shows yet. */
export function grow(desk: Desk, count: number, look: Look, ict: Prefs["ict"]): Desk {
  if (desk.charts.length >= count) return desk;
  const like = desk.charts[desk.active];
  const charts = [...desk.charts];
  while (charts.length < Math.min(count, MAX_CHARTS)) {
    const used = charts.filter((c) => c.sym === like.sym).map((c) => c.tf);
    charts.push({ ...like, tf: NEXT.find((tf) => !used.includes(tf)) ?? like.tf, look: like.look ?? look, ict: like.ict ?? { on: ict.on, shown: ict.shown, s: ict.s } });
  }
  return { ...desk, charts };
}
export function choose(desk: Desk, screen: Screen, layout: Layout, look: Look, ict: Prefs["ict"]): Desk {
  const next = grow(desk, LAYOUTS[layout].spots.length, look, ict);
  return screen === "phone" ? { ...next, phone: layout === "1" ? 1 : 2 } : { ...next, layout };
}
/** Changes one chart, and the others with it where they go together. */
export function put(desk: Desk, i: number, patch: Partial<Chart>): Desk {
  const all = { ...(desk.sync.symbol && patch.sym && { sym: patch.sym }), ...(desk.sync.tf && patch.tf && { tf: patch.tf }) };
  let same = true;
  const charts = desk.charts.map((c, k) => {
    const next = k === i ? { ...c, ...patch } : { ...c, ...all };
    if ((Object.keys(next) as (keyof Chart)[]).every((f) => next[f] === c[f])) return c;
    same = false;
    return next;
  });
  return same ? desk : { ...desk, charts };
}
/** Switches something that the charts do together. The others take over at once what the chart in use shows. */
export function together(desk: Desk, what: keyof Sync, on: boolean): Desk {
  const next = { ...desk, sync: { ...desk.sync, [what]: on } };
  const { sym, tf } = desk.charts[desk.active];
  return on && what === "symbol" ? put(next, desk.active, { sym }) : on && what === "tf" ? put(next, desk.active, { tf }) : next;
}
/** The drawings of a symbol that charts do not share get a name of their own. The first chart keeps those that were always there. */
export const apart = (symbol: string, i: number, desk: Pick<Desk, "sync">) => (desk.sync.drawings || !i ? symbol : `${symbol}#${i + 1}`);
