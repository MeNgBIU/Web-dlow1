// How a chart looks for one person: its theme, its background and lines, and the six colours of the candles. Nothing here knows a
// price; the candles keep their values and times whatever their colour.
import { contrast, hex, isDark, mix } from "./color.ts";
import type { Dash } from "./drawingStyle.ts";
import { THEMES, type ChartTheme } from "./themes.ts";

/** Without a colour of its own, a part has the colour of the chart theme. */
export type Pair = { on: boolean; up?: string; down?: string };
export const PARTS = ["canvas", "vert", "horz", "price", "time", "cross"] as const;
export type Part = (typeof PARTS)[number];
export type Look = {
  v: 1;
  theme: "site" | "light" | "dark" | "custom"; // site: the same as the website
  custom: Partial<Record<Part, string>>; // kept while another theme is in use
  vert: boolean;
  horz: boolean;
  cross: Dash;
  body: Pair;
  border: Pair;
  wick: Pair;
};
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
    theme: ["light", "dark", "custom"].includes(s.theme) ? s.theme : "site",
    custom,
    vert: flag(s.vert, grid),
    horz: flag(s.horz, grid),
    cross: ["solid", "dotted"].includes(s.cross) ? s.cross : "dashed",
    body: pair(s.body, CANDLE.body),
    border: pair(s.border, CANDLE.border),
    wick: pair(s.wick, CANDLE.wick),
  };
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
};
/**
 * The colours in use. A background of one's own brings the light or the dark set of the other colours with it, so text, lines and
 * drawings can be read on it; each of them can still be chosen.
 */
export function paintOf(look: Look, site: ChartTheme): Paint {
  const dark = site.dark ? site : THEMES.midnight;
  const own = look.theme === "custom" ? look.custom : {};
  const base = look.theme === "light" ? THEMES.light : look.theme === "dark" ? dark : own.canvas ? (isDark(own.canvas) ? dark : THEMES.light) : site;
  let theme = base;
  if (own.canvas && own.canvas !== base.canvas) {
    const canvas = own.canvas;
    const text = contrast(base.text, canvas) < 7 ? (isDark(canvas) ? "#ffffff" : "#000000") : base.text;
    theme = { ...base, canvas, text, grid: mix(canvas, text, 0.1), axis: contrast(base.axis, canvas) < 4.5 ? text : base.axis, cross: contrast(base.cross, canvas) < 2.5 ? text : base.cross };
  }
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
  };
}
