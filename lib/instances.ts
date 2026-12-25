// The indicators that stand on one chart: a list, in the order they were added. Each of them is an instance with its own id, so there can be
// several of one kind, and nothing here knows which kind it is. Every function gives a new list in which only the instance that was meant is
// another object: the chart sees by that what it has to paint again. No React and no browser here: the website, the server and the tests use it.
import type { ChartOptions } from "./chartEngine.ts";
import type { Paint } from "./chartLook.ts";
import { alpha, hex } from "./color.ts";
import type { Dash } from "./drawingStyle.ts";
import { newId } from "./drawings.ts";
import type { IctSettings } from "./ict.ts";
import { isStudy, settingsOf, STUDIES, studyOf, type Line, type Settings, type Study, type StudyId } from "./indicators.ts";

/** How one line of an instance looks. What is left out is as usual. */
export type LineStyle = { color?: string; down?: string; width?: number; dash?: Dash; opacity?: number; off?: true };
/** What is left out is as usual: shown, on every timeframe, in its usual place, with the usual settings and colours. */
export type Instance = {
  id: string;
  type: StudyId;
  name?: string; // the person's own name for it
  hidden?: true;
  frames?: string[]; // the only timeframes it is shown on
  pane?: string; // the pane it stands in, "" for that of the candles; those with the same one share it. Without it: its usual place
  set?: Settings; // only what is not as usual
  look?: Record<string, LineStyle>; // of each line, by its key
};
/** More would make the chart slow and leave no room for the candles. */
export const MAX_INSTANCES = 20;

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const record = (v: unknown): Record<string, any> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, any>) : {});
const isId = (v: unknown): v is string => typeof v === "string" && /^[\w-]{1,48}$/.test(v);
const isFrame = (v: unknown): v is string => typeof v === "string" && /^(MN|[MHDW])\d{1,2}$/.test(v);
/** The other chart sources call the timeframes 5m, 1h and 1D. Instances always keep MT5's names. */
export const frameKey = (tf: string) => tf.replace(/^(\d+)([mhDW])$/, (_, n, u) => u.toUpperCase() + n);

/** Only what is not as usual, so a record stays small and a better usual setting reaches those who never changed it. */
function changes(study: Study, all: Settings): Settings | undefined {
  const usual = study.own?.usual ?? Object.fromEntries(study.params.map((p) => [p.key, p.usual]));
  const out = Object.entries(all).filter(([k, v]) => k !== "v" && k !== "frames" && JSON.stringify(v) !== JSON.stringify(usual[k]));
  // An indicator with its own settings reads by their version how old ones have to be understood.
  return out.length ? { ...(usual.v !== undefined && { v: usual.v }), ...Object.fromEntries(out) } : undefined;
}
function cleanStyle(v: unknown): LineStyle {
  const s = record(v);
  const [color, down] = [hex(s.color), hex(s.down)];
  return {
    ...(color && { color }),
    ...(down && { down }),
    ...([1, 2, 3, 4].includes(s.width) && { width: s.width }),
    ...(["solid", "dashed", "dotted"].includes(s.dash) && { dash: s.dash }),
    ...(typeof s.opacity === "number" && s.opacity >= 0.05 && s.opacity <= 1 && { opacity: s.opacity }),
    ...(s.off === true && { off: true as const }),
  };
}
/** The usual place needs no word. */
function cleanPane(study: Study, { id, pane }: Instance): string | undefined {
  const [usual] = study.places;
  if (!study.places.includes("own") || pane === (usual === "price" ? "" : id)) return undefined;
  return isId(pane) || (pane === "" && study.places.includes("price")) ? pane : undefined;
}
/** One instance with only what is known here, written in one way: the same instance always gives the same text. */
function tidy(x: Instance): Instance {
  const study = studyOf(x.type);
  const name = text(x.name, 40);
  const pane = cleanPane(study, x);
  const set = x.set && changes(study, settingsOf(study, x.set));
  const look = study.lines.flatMap(({ key }) => {
    const s = cleanStyle(record(x.look)[key]);
    return Object.keys(s).length ? [[key, s] as const] : [];
  });
  return {
    id: x.id,
    type: x.type,
    ...(name && { name }),
    ...(x.hidden === true && { hidden: true as const }),
    ...(Array.isArray(x.frames) && { frames: [...new Set(x.frames.filter(isFrame))].slice(0, 30) }),
    ...(pane !== undefined && { pane }),
    ...(set && { set }),
    ...(look.length && { look: Object.fromEntries(look) }),
  };
}

/** The pane an instance stands in: "" is that of the candles. */
export const paneOf = (x: Instance) => x.pane ?? (studyOf(x.type).places[0] === "price" ? "" : x.id);

/** Any saved or received list as one that this version understands. A kind that it does not know is left out. */
export function cleanList(saved: unknown): Instance[] {
  const out: Instance[] = [];
  const ids = new Set<string>();
  const units = new Map<string, string | undefined>();
  for (const [i, v] of (Array.isArray(saved) ? saved.slice(0, 200) : []).entries()) {
    if (out.length === MAX_INSTANCES) break;
    if (!isStudy(record(v).type)) continue;
    let id = isId(v.id) ? v.id : v.type + i;
    while (ids.has(id)) id = (id + "_" + i).slice(-48);
    ids.add(id);
    let x = tidy({ ...v, id });
    if (paneOf(x)) {
      // One pane, one scale: what does not fit with the first one in it gets a pane of its own.
      const { unit } = studyOf(x.type);
      let pane = paneOf(x);
      for (let n = 0; units.has(pane) && units.get(pane) !== unit; n++) pane = n ? x.id.slice(0, 40) + "-" + n : x.id;
      units.set(pane, unit);
      if (pane !== paneOf(x)) x = tidy({ ...x, pane });
    }
    out.push(x);
  }
  return out;
}

// ---------- what a person does with them ----------
/** Easy to tell apart on a light and on a dark chart, and from the usual gold and violet of the first one. */
const COLORS = ["#1597c4", "#f2762e", "#2f9e5b", "#d9488f", "#2f7ff0", "#ec4759", "#8593a6", "#a5673f"];
/** The look of a new instance: the usual one, and another colour when there is one of its kind already. */
function newLook(others: Instance[], type: StudyId, again = others.some((x) => x.type === type)): Pick<Instance, "look"> {
  const { mark } = studyOf(type);
  if (!mark || !again) return {};
  const used = new Set(others.flatMap((x) => Object.values(x.look ?? {}).map((s) => s.color)));
  const color = COLORS.find((c) => !used.has(c)) ?? COLORS[others.length % COLORS.length];
  return { look: Object.fromEntries(mark.map((key) => [key, { color }])) };
}
/** A place for one more of this kind. What stands with the candles and would cover another of its kind there gets a pane. */
function newPlace(list: Instance[], type: StudyId, id: string): Pick<Instance, "pane"> {
  const { places } = studyOf(type);
  return places.length > 1 && places[0] === "price" && list.some((x) => x.type === type && !paneOf(x)) ? { pane: id } : {};
}
/** One more, always a new one, also when there is one of its kind already. `from`: what it begins with. */
export function add(list: Instance[], type: StudyId, from?: Pick<Instance, "set" | "frames">): Instance[] {
  if (list.length >= MAX_INSTANCES) return list;
  const id = newId();
  return [...list, tidy({ id, type, ...newPlace(list, type, id), ...newLook(list, type), ...from })];
}
/** The same once more, right behind it, with everything that was set. */
export function duplicate(list: Instance[], id: string): Instance[] {
  const i = list.findIndex((x) => x.id === id);
  if (i < 0 || list.length >= MAX_INSTANCES) return list;
  const { pane, ...x } = list[i];
  const copy = { ...x, id: newId() };
  return [...list.slice(0, i + 1), tidy({ ...copy, ...(pane !== undefined && { pane: pane && copy.id }), ...newPlace(list, x.type, copy.id) }), ...list.slice(i + 1)];
}
/** Changes one instance; undefined takes a part back to usual. Nothing changed gives the same list. */
export function edit(list: Instance[], id: string, patch: Partial<Instance> | ((x: Instance) => Partial<Instance>)): Instance[] {
  let same = true;
  const next = list.map((x) => {
    if (x.id !== id) return x;
    const now = tidy({ ...x, ...(typeof patch === "function" ? patch(x) : patch), id: x.id, type: x.type });
    if (JSON.stringify(now) === JSON.stringify(x)) return x;
    same = false;
    return now;
  });
  return same ? list : next;
}
export const setParam = (list: Instance[], id: string, patch: Settings) => edit(list, id, (x) => ({ set: { ...settingsOf(studyOf(x.type), x.set), ...patch } }));
export const setStyle = (list: Instance[], id: string, line: string, patch: Partial<LineStyle>) => edit(list, id, (x) => ({ look: { ...x.look, [line]: { ...x.look?.[line], ...patch } } }));
/** Settings, colours and timeframes as when it was added. Its name, its place and whether it is shown stay. */
export const reset = (list: Instance[], id: string) =>
  edit(list, id, (x) => ({ set: undefined, frames: undefined, look: undefined, ...newLook(list.filter((y) => y !== x), x.type, list.slice(0, list.indexOf(x)).some((y) => y.type === x.type)) }));
export const remove = (list: Instance[], id: string) => (list.some((x) => x.id === id) ? list.filter((x) => x.id !== id) : list);

/** The other panes that an instance could stand in, with who is there. */
export function panesFor(list: Instance[], x: Instance): { pane: string; who: Instance[] }[] {
  const { places, unit } = studyOf(x.type);
  if (!places.includes("own")) return [];
  const panes = new Map<string, Instance[]>();
  for (const y of list) if (y.id !== x.id && paneOf(y) && studyOf(y.type).unit === unit) panes.set(paneOf(y), [...(panes.get(paneOf(y)) ?? []), y]);
  return [...panes].map(([pane, who]) => ({ pane, who }));
}
/** Puts an instance in a pane: that of the candles (""), one that is there, or (null) one of its own. The others stay where they are. */
export function place(list: Instance[], id: string, pane: string | null): Instance[] {
  const free = pane ?? (list.some((x) => x.id !== id && paneOf(x) === id) ? newId() : id);
  return edit(list, id, { pane: free });
}
/** The same instances for another chart, as new ones. */
export function copies(list: Instance[]): Instance[] {
  const ids = new Map<string, string>();
  const as = (id: string) => ids.get(id) ?? ids.set(id, newId()).get(id)!;
  return list.map((x) => ({ ...x, id: as(x.id), ...(x.pane !== undefined && { pane: x.pane && as(x.pane) }) }));
}

// ---------- how it is called and painted ----------
export const labelOf = (x: Instance) => {
  const study = studyOf(x.type);
  return x.name ?? [study.short, study.label(settingsOf(study, x.set))].filter(Boolean).join(" ");
};
/** A name for each one that no other has, for lists and for screen readers. */
export function names(list: Instance[]): Map<string, string> {
  const seen = new Map<string, number>();
  return new Map(
    list.map((x) => {
      const label = labelOf(x);
      const n = (seen.get(label) ?? 0) + 1;
      seen.set(label, n);
      return [x.id, n > 1 ? `${label} (${n})` : label];
    }),
  );
}
export const isOn = (x: Instance, frame?: string) => !x.hidden && (!x.frames || !frame || x.frames.includes(frame));
/** The colours of a line as the chart paints them: chosen ones, or those of the chart. */
export function inkOf(line: Line, style: LineStyle | undefined, look: Paint) {
  const usual = line.tint(look);
  const paint = (own: string | undefined, was: string) => {
    if (!own && style?.opacity === undefined) return was;
    const solid = style?.opacity ?? (was.length > 7 ? parseInt(was.slice(7), 16) / 255 : 1);
    return solid >= 1 ? (own ?? was.slice(0, 7)) : alpha(own ?? was.slice(0, 7), solid);
  };
  const up = paint(style?.color, usual.up);
  return { up, down: usual.down ? paint(style?.down, usual.down) : up };
}

// ---------- what was saved before there were instances ----------
/** Until 2026-12-23 each indicator was only on or off (`sma: true`), with its length in `lengths`. The ids are always the same ones, so two
 *  devices that read the same old record make the same list of it. */
function oldList(o: Record<string, any>): Instance[] {
  return STUDIES.filter(({ id }) => id !== "ict" && (id === "vol" ? o.volume !== false : o[id] === true)).map(({ id, params }) => {
    const length = params.some((p) => p.key === "length") ? record(o.lengths)[id] : undefined;
    return tidy({ id, type: id, ...(length !== undefined && { set: { length } }) });
  });
}
/** The same as an older version of the website understands it, so nothing is lost for it when it has to come back: the first of each kind. */
export function oldFlags(list: Instance[]): Pick<ChartOptions, "volume" | "lengths"> & Partial<Record<StudyId, boolean>> {
  const first = (id: StudyId) => list.find((x) => x.type === id && !x.hidden);
  const lengths = STUDIES.flatMap(({ id }) => {
    const x = first(id);
    return x?.set?.length ? [[id, x.set.length] as const] : [];
  });
  return {
    ...Object.fromEntries(STUDIES.filter(({ id }) => id !== "vol" && id !== "ict").map(({ id }) => [id, !!first(id)])),
    volume: !!first("vol"),
    lengths: lengths.length ? Object.fromEntries(lengths) : undefined,
  };
}
/** The options of a chart with this list. Always written in one order: what is kept is compared as text. */
export function withList({ style, zone }: Pick<ChartOptions, "style" | "zone">, inds: Instance[]): ChartOptions {
  const { lengths, ...flags } = oldFlags(inds);
  return { style, zone, ...flags, ...(lengths && { lengths }), inds, whole: true };
}
export const savedList = (o: Record<string, any>) => (Array.isArray(o.inds) ? cleanList(o.inds) : oldList(o));

export type OldIct = { on: boolean; shown: boolean; s: IctSettings };
/** The ICT indicator had a place of its own: with the tools of the person for the first chart, beside `opts` for the others. */
export const fromOldIct = (ict: OldIct | undefined): Instance[] => (ict?.on ? [tidy({ id: "ict", type: "ict", ...(!ict.shown && { hidden: true }), ...(ict.s.frames && { frames: ict.s.frames }), set: ict.s })] : []);
/** The first ICT indicator of a list in that older place. Without one its last settings stay there, for when it is added again. */
export function toOldIct(list: Instance[], was: OldIct): OldIct {
  const x = list.find((y) => y.type === "ict");
  return x ? { on: true, shown: !x.hidden, s: { ...(settingsOf(studyOf("ict"), x.set) as IctSettings), frames: x.frames ?? null } } : { on: false, shown: true, s: was.s };
}
/** All indicators of a chart. `whole` says that the ICT indicator is in the list already; before that it is still in its older place. */
export const listOf = (o: ChartOptions, ict?: OldIct): Instance[] => (o.whole ? o.inds : [...o.inds.filter((x) => x.type !== "ict"), ...fromOldIct(ict)]);

/** The tick "Volume" in the chart settings: is any volume shown? */
export const hasVolume = (list: Instance[]) => list.some((x) => x.type === "vol" && !x.hidden);
/** Off: a volume as it was added goes away, one with settings of its own is only hidden. On: hidden ones come back, or a new one is added. */
export function switchVolume(list: Instance[], on: boolean): Instance[] {
  const mine = list.filter((x) => x.type === "vol");
  if (on) return mine.length ? mine.reduce((l, x) => edit(l, x.id, { hidden: undefined }), list) : [...add([], "vol"), ...list].slice(0, MAX_INSTANCES);
  return mine.reduce((l, x) => (x.name || x.look || x.frames || x.pane ? edit(l, x.id, { hidden: true }) : remove(l, x.id)), list);
}
