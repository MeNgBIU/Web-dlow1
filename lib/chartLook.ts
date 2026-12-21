// How a chart looks for one person: its theme, its background and lines, and the six colours of the candles. Nothing here knows a
// price; the candles keep their values and times whatever their colour.
import { alpha, contrast, hex, isDark, mix } from "./color.ts";
import type { Dash } from "./drawingStyle.ts";
import { THEMES, type ChartTheme } from "./themes.ts";

/** Without a colour of its own, a part has the colour of the chart theme. */
export type Pair = { on: boolean; up?: string; down?: string };
export const PARTS = ["canvas", "vert", "horz", "price", "time", "cross"] as const;
export type Part = (typeof PARTS)[number];
export type Look = {
  v: 1;
  theme: "site" | "light" | "dark" | "emerald" | "custom"; // site: the same as the website
  custom: Partial<Record<Part, string>>; // kept while another theme is in use
  vert: boolean;
  horz: boolean;
  cross: Dash;
  body: Pair;
  border: Pair;
  wick: Pair;
  /** Everything below is left out while it is as usual. */
  sky?: string; // the upper colour of a background with two colours; `custom.canvas` is the lower one
  labels?: false; // no price and time at the crosshair
  size?: number; // of the text of both scales
  line?: false; // no line at the last price
  last?: false; // no label of the last price
  count?: false; // no countdown of the running candle
  log?: true; // logarithmic price scale
  top?: number; // free room above and below the candles, in percent
  bottom?: number;
  vol?: { up?: string; down?: string; opacity?: number };
};
export const SCALE_KEYS = ["labels", "size", "line", "last", "count", "log", "top", "bottom", "vol"] as const;
export const CANDLE: Pick<Look, "body" | "border" | "wick"> = { body: { on: true }, border: { on: false }, wick: { on: true } };
export const SCENE: Omit<Look, "body" | "border" | "wick"> = { v: 1, theme: "site", custom: {}, vert: true, horz: true, cross: "dashed" };
export const DEFAULT_LOOK: Look = { ...SCENE, ...CANDLE };

/** Any saved or received value as settings this version understands. `grid` is the one setting of this kind that earlier versions had. */
export function cleanLook(saved: unknown, grid = true): Look {
  const s = (saved && typeof saved === "object" ? saved : {}) as any;
  const flag = (v: unknown, or: boolean) => (typeof v === "boolean" ? v : or);
  const pair = (v: any, or: Pair): Pair => {
    const [up, down] = [hex(v?.up), hex(v?.down)];
    return { on: flag(v?.on, or.on), ...(up && { up }), ...(down && { down }) };
  };
  const custom: Look["custom"] = {};
  for (const p of PARTS) {
    const c = hex(s.custom?.[p]);
    if (c) custom[p] = c;
  }
  const look: Look = {
    v: 1,
    theme: ["light", "dark", "emerald", "custom"].includes(s.theme) ? s.theme : "site",
    custom,
    vert: flag(s.vert, grid),
    horz: flag(s.horz, grid),
    cross: ["solid", "dotted"].includes(s.cross) ? s.cross : "dashed",
    body: pair(s.body, CANDLE.body),
    border: pair(s.border, CANDLE.border),
    wick: pair(s.wick, CANDLE.wick),
  };
  const number = (v: unknown, min: number, max: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : undefined);
  const sky = hex(s.sky);
  if (sky) look.sky = sky;
  for (const k of ["labels", "line", "last", "count"] as const) if (s[k] === false) look[k] = false;
  if (s.log === true) look.log = true;
  const size = number(s.size, 9, 18);
  if (size !== undefined && size !== 12) look.size = size;
  for (const k of ["top", "bottom"] as const) {
    const v = number(s[k], 0, 45);
    if (v !== undefined) look[k] = v;
  }
  const vol = { up: hex(s.vol?.up) ?? undefined, down: hex(s.vol?.down) ?? undefined, opacity: number(s.vol?.opacity, 0.05, 1) };
  const set = Object.entries(vol).filter(([, v]) => v !== undefined);
  if (set.length) look.vol = Object.fromEntries(set);
  if (!look.body.on && !look.border.on && !look.wick.on) look.body.on = true; // a chart without candles would look broken
  return look;
}

/** Everything the chart paints with. */
export type Paint = {
  theme: ChartTheme;
  vert: { visible: boolean; color: string };
  horz: { visible: boolean; color: string };
  price: string;
  time: string;
  cross: string;
  crossStyle: Dash;
  body: Required<Pair>;
  border: Required<Pair>;
  wick: Required<Pair>;
  sky?: string;
  labels: boolean;
  size: number;
  line: boolean;
  last: boolean;
  log: boolean;
  top?: number; // a part of the height, from 0 to 1
  bottom?: number;
  /** With two more digits for how solid the bars are. */
  vol: { up: string; down: string };
};
/**
 * The colours in use. A background of one's own brings the light or the dark set of the other colours with it, so text, lines and
 * drawings can be read on it; each of them can still be chosen.
 */
export function paintOf(look: Look, site: ChartTheme): Paint {
  const dark = site.dark ? site : THEMES.midnight;
  const own = look.theme === "custom" ? look.custom : {};
  const base = look.theme === "light" ? THEMES.light : look.theme === "dark" ? dark : look.theme === "emerald" ? THEMES.emerald : own.canvas ? (isDark(own.canvas) ? dark : THEMES.light) : site;
  let theme = base;
  if (own.canvas && own.canvas !== base.canvas) {
    const canvas = own.canvas;
    const text = contrast(base.text, canvas) < 7 ? (isDark(canvas) ? "#ffffff" : "#000000") : base.text;
    theme = { ...base, canvas, text, grid: mix(canvas, text, 0.1), axis: contrast(base.axis, canvas) < 4.5 ? text : base.axis, cross: contrast(base.cross, canvas) < 2.5 ? text : base.cross };
  }
  const solid = theme.dark ? 0x80 / 255 : 0x58 / 255;
  const pair = (p: Pair): Required<Pair> => ({ on: p.on, up: p.up ?? theme.up, down: p.down ?? theme.down });
  return {
    theme,
    vert: { visible: look.vert, color: own.vert ?? theme.grid },
    horz: { visible: look.horz, color: own.horz ?? theme.grid },
    price: own.price ?? theme.axis,
    time: own.time ?? theme.axis,
    cross: own.cross ?? theme.cross,
    crossStyle: look.cross,
    body: pair(look.body),
    border: pair(look.border),
    wick: pair(look.wick),
    ...(look.theme === "custom" && look.sky && { sky: look.sky }),
    labels: look.labels !== false,
    size: look.size ?? 12,
    line: look.line !== false,
    last: look.last !== false,
    log: !!look.log,
    ...(look.top !== undefined && { top: look.top / 100 }),
    ...(look.bottom !== undefined && { bottom: look.bottom / 100 }),
    vol: { up: alpha(look.vol?.up ?? theme.up, look.vol?.opacity ?? solid), down: alpha(look.vol?.down ?? theme.down, look.vol?.opacity ?? solid) },
  };
}
