// How one person likes the drawing tools: starred tools, templates, the usual look of each tool, the magnet and the cursor. Like the look
// of the chart it is kept in the browser for a guest, and in the account of a member.
import { cleanLook as cleanChart, type Look } from "./chartLook.ts";
import { cleanLevels } from "./draw/levels.ts";
import { toolOf } from "./draw/tools.ts";
import { cleanLooks } from "./drawingStyle.ts";
import type { Drawing } from "./drawings.ts";
import { hex } from "./color.ts";
import { cleanIct, ICT_DEFAULTS, type IctSettings } from "./ict.ts";

/** The part of a drawing that a template keeps: never its place, its words or its name. */
export type Looks = Partial<Pick<Drawing, "color" | "style" | "label" | "levels">>;
export type Template = { id: string; name: string; type: string; look: Looks };
export type Pull = "weak" | "strong";
export type Cursor = "cross" | "arrow" | "dot";
export type Prefs = {
  v: 1;
  stars: string[]; // in the order of the bar
  bar: boolean; // the bar of the starred tools is shown
  templates: Template[];
  defaults: Record<string, Looks>;
  scenes: { id: string; name: string; look: Look }[]; // saved looks of the whole chart
  magnet: boolean;
  pull: Pull;
  cursor: Cursor;
  keep: boolean; // the tool stays after a drawing is finished
  /** "Dlow ICT Liquidity & FVG": on the chart, shown or hidden, its settings and saved presets of them. */
  ict: { on: boolean; shown: boolean; s: IctSettings; presets: { id: string; name: string; s: IctSettings }[] };
};
export const DEFAULT_PREFS: Prefs = { v: 1, stars: [], bar: true, templates: [], defaults: {}, scenes: [], magnet: false, pull: "strong", cursor: "cross", keep: false, ict: { on: false, shown: true, s: ICT_DEFAULTS, presets: [] } };
export const MAX_TEMPLATES = 60;

export const looksOf = ({ color, style, label, levels }: Looks): Looks => ({ ...(color && { color }), ...(style && { style }), ...(label && { label }), ...(levels && { levels }) });
function cleanLook(v: any): Looks {
  const color = hex(v?.color);
  const levels = cleanLevels(v?.levels);
  const { style, label } = cleanLooks({ style: v?.style && typeof v.style === "object" ? v.style : undefined, label: v?.label && typeof v.label === "object" ? v.label : undefined });
  return looksOf({ ...(color && { color }), style, label, levels });
}
/** Any saved or received value as settings this version understands. */
export function cleanPrefs(saved: unknown): Prefs {
  const s = (saved && typeof saved === "object" ? saved : {}) as any;
  const flag = (v: unknown, or: boolean) => (typeof v === "boolean" ? v : or);
  const list = (v: unknown): any[] => (Array.isArray(v) ? v : []);
  const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  return {
    v: 1,
    stars: [...new Set(list(s.stars).filter((x) => typeof x === "string" && toolOf(x)))],
    bar: flag(s.bar, true),
    templates: list(s.templates)
      .filter((x) => x && text(x.id, 40) && text(x.name, 40) && toolOf(String(x.type)))
      .slice(0, MAX_TEMPLATES)
      .map((x) => ({ id: text(x.id, 40), name: text(x.name, 40), type: String(x.type), look: cleanLook(x.look) })),
    defaults: Object.fromEntries(Object.entries(s.defaults && typeof s.defaults === "object" ? s.defaults : {}).flatMap(([k, v]) => (toolOf(k) ? [[k, cleanLook(v)]] : []))),
    scenes: list(s.scenes)
      .filter((x) => x && text(x.id, 40) && text(x.name, 40))
      .slice(0, 20)
      .map((x) => ({ id: text(x.id, 40), name: text(x.name, 40), look: cleanChart(x.look) })),
    magnet: flag(s.magnet, false),
    pull: s.pull === "weak" ? "weak" : "strong",
    cursor: ["arrow", "dot"].includes(s.cursor) ? s.cursor : "cross",
    keep: flag(s.keep, false),
    ict: {
      on: flag(s.ict?.on, false),
      shown: flag(s.ict?.shown, true),
      s: cleanIct(s.ict?.s),
      presets: list(s.ict?.presets)
        .filter((x) => x && text(x.id, 40) && text(x.name, 40))
        .slice(0, 20)
        .map((x) => ({ id: text(x.id, 40), name: text(x.name, 40), s: cleanIct(x.s) })),
    },
  };
}
