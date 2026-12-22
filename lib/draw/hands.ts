// What the person does with the drawings: the pointer, the keys, selecting, copying, the order. It changes the store only when a step is
// finished, so one drag is one step of undo and one thing to save, however many times the pointer moved.
import type { XY } from "../drawingStyle.ts";
import { CAN, cleanLooks, spoken } from "../drawingStyle.ts";
import { Drawings, MAX_POINTS, newId, shownOn, tagged, type Drawing, type Point } from "../drawings.ts";
import { busy, shortcutOf } from "../shortcuts.ts";
import type { Cursor, Looks, Pull } from "../toolPrefs.ts";
import { thin } from "./levels.ts";
import { gripsOf, hitPart, type Part } from "./parts.ts";
import type { Placing } from "./place.ts";
import { PENS, POSITIONS, toolOf, WIDE } from "./tools.ts";

export type ToolState = {
  tool: string; // "cross": nothing is being drawn. "eraser" takes drawings away
  color: string;
  hidden: boolean;
  locked: boolean;
  magnet: boolean;
  pull: Pull;
  flip: boolean; // Ctrl is down: the magnet is the other way round
  align: boolean; // angle alignment, until it is switched off
  held: boolean; // the same for as long as Shift is down
  keep: boolean; // the tool stays after a drawing is finished
  cursor: Cursor;
  multi: boolean; // a tap adds to what is selected, for hands without a Ctrl key
  widening: boolean; // the first line of a channel is there, its width is not
  step: [number, number] | null; // which point comes next, and how many there are (0: until the person ends it)
  selected: number;
  ids: string[]; // all selected ones
  drawing: Drawing | null; // the selected one, when it is only one
  list: Drawing[];
  unseen: number; // drawings that were hidden one by one
  canUndo: boolean;
  canRedo: boolean;
  canPaste: boolean;
};
export const DEFAULT_TOOLS: ToolState = {
  tool: "cross", color: "#2166ee", hidden: false, locked: false, magnet: false, pull: "weak", flip: false, align: false, held: false, keep: false, cursor: "cross", multi: false,
  widening: false, step: null, selected: -1, ids: [], drawing: null, list: [], unseen: 0, canUndo: false, canRedo: false, canPaste: false,
};
export type Order = "front" | "back" | "forward" | "backward";
export type HandExtras = {
  tf?: string; // written down with a new drawing
  align?: boolean;
  magnet?: boolean;
  pull?: Pull;
  keep?: boolean;
  cursor?: Cursor;
  looks?: (type: string) => Looks | undefined; // the person's usual look of a tool
  onSettings?: () => void; // a drawing was clicked twice
  onMenu?: (at: { x: number; y: number }, id: string | null) => void; // right click, or a long press on a drawing
  onHelp?: () => void;
  memory?: Drawings["tools"]; // what the tools of this chart look like, when other charts show the same drawings. Else it is kept with them
  active?: () => boolean; // of several charts only the one in use has the keys
  still?: () => boolean; // the pointer is used for something else now, not for drawings
};
type Setup = {
  el: HTMLElement;
  geo: Placing;
  key: string; // of the chart: pasting into the same one puts the copy beside the first
  store: Drawings;
  accent: () => string;
  partsFor: (d: Drawing, live?: boolean) => Part[];
  request: () => void;
  onTools: (s: ToolState) => void;
  askText: (done: (text: string) => void) => void;
  onStorageFail: () => void;
  saved: () => void; // the list has changed
  extras: HandExtras;
};
type Press = { h: number; origin: XY; from: Drawing[]; add: boolean; copy: boolean; id: string; grip: boolean };

/** What was copied, for every chart of this page. `at`: where it stood on the screen, for a chart with other prices. */
let clip: { key: string; list: Drawing[]; at: XY[][]; times: number } | null = null;
const dist = (a: XY, b: XY) => Math.hypot(a.x - b.x, a.y - b.y);
const FINGER = 12; // a finger is less exact than a mouse
const PLACED = POSITIONS; // one click puts all of its anchors down; they are dragged afterwards
const LONG = 500; // ms until a press that stays still opens the menu

/** Closing the settings without a change is no change: nothing to undo and nothing to send. */
const same = (a: Drawing | undefined, b: Drawing) => a === b || (!!a && JSON.stringify(cleanLooks(a)) === JSON.stringify(cleanLooks(b)));

export function hands({ el, geo, key, store, accent, partsFor, request, onTools, askText, onStorageFail, saved, extras }: Setup) {
  let kept = store;
  const active = () => extras.active?.() !== false;
  let state: ToolState = { ...DEFAULT_TOOLS, color: accent(), ...(extras.memory ?? kept.tools), align: !!extras.align, magnet: !!extras.magnet, pull: extras.pull ?? "weak", keep: !!extras.keep, cursor: extras.cursor ?? "cross" };
  let picked: string[] = []; // the last one is the one that was chosen last
  let draft: Drawing | null = null; // a new drawing that is not finished
  let next = 0; // the number of its point that follows the pointer
  let moving = new Map<string, Drawing>(); // drawings as they are while they are dragged
  let press: Press | null = null;
  let hover: string | null = null;
  let erased: Set<string> | null = null;
  let down: XY | null = null;
  let last: XY | null = null; // where the pointer was in a drawing that is not finished
  let fresh = false; // this press began the drawing
  let moved = false;
  let pointer = -1;
  let touch = false;
  let tap = { id: "", at: 0 }; // the drawing that was clicked last
  let twice = false;
  let quiet: { id: string; at: XY; pointer: number } | null = null; // a press on a locked position: the chart has the pointer, but a click counts
  let flipped = ""; // the position whose labels the click before this one changed, for a double click
  let spot: (XY & { id: string }) | null = null; // where that click was
  let point = { at: 0, x: 0, y: 0 }; // the last point of a path, so a double click ends it
  let long: ReturnType<typeof setTimeout> | undefined;
  let looking = 0;

  const byId = (id: string) => kept.list.find((d) => d.id === id);
  const visible = (d: Drawing) => shownOn(d, extras.tf);
  function emit(patch: Partial<ToolState> = {}, select: string[] = picked) {
    const ids = new Set(kept.list.map((d) => d.id));
    picked = select.filter((id) => ids.has(id));
    const only = picked.length === 1 ? picked[0] : null;
    const n = draft ? (toolOf(draft.type)?.free ? 0 : toolOf(draft.type)!.n) : 0;
    state = {
      ...state,
      ...patch,
      ids: picked,
      selected: only ? kept.list.findIndex((d) => d.id === only) : -1,
      drawing: only ? byId(only)! : null,
      list: kept.list,
      unseen: kept.list.filter((d) => d.hidden).length,
      widening: !!draft && WIDE.includes(draft.type) && next === 2,
      step: draft && !PENS.includes(draft.type) ? [next + 1, n] : null,
      canUndo: kept.canUndo,
      canRedo: kept.canRedo,
      canPaste: !!clip,
    };
    const { locked, hidden, color } = state;
    // For the next timeframe.
    const tools = { locked, hidden, ...(color !== accent() && { color }) };
    if (!extras.memory) kept.tools = tools;
    else {
      delete extras.memory.color;
      Object.assign(extras.memory, tools);
    }
    onTools(state);
    request();
  }
  function after(ok: boolean, select: string[]) {
    if (!ok) onStorageFail();
    emit({}, select);
    saved();
  }
  /** Saves a new list as one step. What was changed gets the moment it was changed. */
  function commit(list: Drawing[], select: string[] = [], joined = false) {
    const was = new Map(kept.list.map((d) => [d.id, d]));
    const now = Date.now();
    const next = list.map((d) => (was.has(d.id) ? tagged(d, was.get(d.id)!) : d)); // the labels of a position have their own way: tag()
    after(kept.change(next.map((d) => (same(was.get(d.id), d) ? was.get(d.id)! : { ...d, edited: now })), joined), select);
  }
  const put = (change: (d: Drawing) => Drawing, ids = picked, joined = false) => commit(kept.list.map((d) => (ids.includes(d.id) ? cleanLooks(change(d)) : d)), picked, joined);
  const top = () => (kept.list.some((d) => d.z !== undefined) ? { z: Math.max(...kept.list.map((d) => d.z ?? 0)) + 1 } : {});
  const add = (list: Drawing[], select = true) => {
    const { z } = top() as { z?: number };
    commit([...kept.list, ...list.map((d, i) => (z === undefined ? d : { ...d, z: z + i }))], select ? list.map((d) => d.id) : []);
  };
  /** Copies with names of their own; what was a group is a group again, but another one. */
  function copies(list: Drawing[]): Drawing[] {
    const groups = new Map<string, string>();
    return list.map(({ z, at, edited, ...d }) => ({ ...d, id: newId(), at: Date.now(), tf: extras.tf, locked: undefined, ...(d.group && { group: groups.get(d.group) ?? groups.set(d.group, newId()).get(d.group)! }) }) as Drawing).map(cleanLooks);
  }
  const tag = (ids: string[], on: boolean) => kept.tag(ids, on) || onStorageFail();
  /**
   * A click on a long or short position shows or hides its measurement labels, only its own. The second of two clicks opens the settings
   * instead, so it takes back what the first one did.
   */
  function flip(d: Drawing, p: XY, second = false) {
    if (!POSITIONS.includes(d.type) || (second && flipped !== d.id)) return;
    flipped = second ? "" : d.id;
    spot = { ...p, id: d.id };
    tag([d.id], d.tags === false);
  }
  const familyOf = (d: Drawing) => (d.group ? kept.list.filter((x) => x.group === d.group && visible(x)).map((x) => x.id) : [d.id]);
  const moveBy = (d: Drawing, from: XY, to: XY): Drawing => {
    if (!d.spot) return { ...d, points: geo.shift(d.points, from, to) };
    const { w, h } = geo.size();
    const in01 = (v: number) => Math.min(0.98, Math.max(0.02, v));
    return { ...d, spot: { x: in01(d.spot.x + (to.x - from.x) / w), y: in01(d.spot.y + (to.y - from.y) / h) } };
  };

  function reset() {
    clearTimeout(long);
    draft = null;
    next = 0;
    moving = new Map();
    press = quiet = null;
    erased = null;
    down = last = null;
    fresh = moved = twice = false;
    pointer = -1;
  }
  function cancel() {
    reset();
    emit({ tool: "cross", flip: false, multi: false }, []);
  }
  const free = () => kept.list.filter((d) => picked.includes(d.id) && !d.locked);

  function order(how: Order, ids = picked) {
    const chosen = kept.list.filter((d) => ids.includes(d.id));
    const others = kept.list.filter((d) => !ids.includes(d.id));
    let list = how === "front" ? [...others, ...chosen] : [...chosen, ...others];
    if (how === "forward" || how === "backward") {
      list = [...kept.list];
      const by = how === "forward" ? 1 : -1;
      for (const d of by > 0 ? [...chosen].reverse() : chosen) {
        const i = list.indexOf(d);
        const j = i + by;
        if (list[j] && !ids.includes(list[j].id)) [list[i], list[j]] = [list[j], list[i]];
      }
    }
    commit(list.map((d, z) => (d.z === z ? d : { ...d, z })), picked);
  }
  function paste(at?: XY) {
    if (!clip) return;
    const same = clip.key === key;
    const by = same && !at ? 24 * ++clip.times : 0;
    const home = clip.at[0]?.[0];
    const list = copies(clip.list).map((d, i) => {
      if (d.spot) return moveBy(d, { x: 0, y: 0 }, { x: 24, y: 24 });
      if (same && !at) return moveBy(d, { x: 0, y: 0 }, { x: Math.max(by, geo.spacing()), y: by });
      const move = at && home ? { x: at.x - home.x, y: at.y - home.y } : { x: 0, y: 0 };
      if (same) return moveBy(d, { x: 0, y: 0 }, move);
      return { ...d, points: clip!.at[i].map((q) => geo.price({ x: q.x + move.x, y: q.y + move.y })) }; // other prices: the same place on the screen
    });
    add(list);
  }
  function nudge(way: string, far: boolean) {
    const list = free();
    if (!list.length) return;
    const k = far ? 10 : 1;
    const { point: tick } = geo.env();
    const { h } = geo.size();
    const up = Math.max(tick, Math.round(Math.abs(geo.value(h / 2) - geo.value(h / 2 + 1)) / tick) * tick) * k;
    put(
      (d) => {
        if (d.spot) return moveBy(d, { x: 0, y: 0 }, { x: way === "left" ? -4 * k : way === "right" ? 4 * k : 0, y: way === "up" ? -4 * k : way === "down" ? 4 * k : 0 });
        if (way === "left" || way === "right") return { ...d, points: geo.step(d.points, way === "left" ? -k : k, (p) => p) };
        const clean = (p: number) => +(p + (way === "up" ? up : -up)).toPrecision(12); // no dust behind the last digit
        return { ...d, points: geo.step(d.points, 0, clean) };
      },
      list.map((d) => d.id),
      true,
    );
  }

  /** Everything the toolbar, the menu and the keys can ask for. False: this name is not known here. */
  function act(name: string, value?: string): boolean {
    switch (name) {
      case "align": // Only what is drawn or edited now follows it. Saved drawings stay where they are, and one that was begun goes on.
        emit({ align: !state.align });
        again();
        return true;
      case "magnet":
        emit(value ? { magnet: value !== "off", pull: value === "off" ? state.pull : (value as Pull) } : { magnet: !state.magnet });
        again();
        return true;
      case "keep":
        emit({ keep: !state.keep });
        return true;
      case "multi":
        emit({ multi: !state.multi, tool: "cross" });
        return true;
      case "finish":
        finish();
        return true;
    }
    reset();
    switch (name) {
      case "undo":
        if (kept.canUndo) after(kept.undo(), picked);
        break;
      case "redo":
        if (kept.canRedo) after(kept.redo(), picked);
        break;
      case "clear":
        if (!state.locked) commit(kept.list.filter((d) => d.locked));
        break;
      case "delete":
        if (!state.locked && free().length) commit(kept.list.filter((d) => !picked.includes(d.id) || d.locked));
        break;
      case "color":
        if (picked.length && !state.locked) put((d) => ({ ...d, color: value! }));
        emit({ color: value });
        break;
      case "locked":
      case "hidden":
        emit({ [name]: !state[name], tool: "cross" }, []);
        saved();
        break;
      case "tool":
        emit({ tool: value, multi: false, hidden: value === "cross" ? state.hidden : false }, []);
        break;
      case "cursor":
        emit({ cursor: value as Cursor, tool: "cross" }, []);
        break;
      case "cancel":
        cancel();
        break;
      case "copy":
        if (picked.length) {
          const list = kept.list.filter((d) => picked.includes(d.id));
          clip = { key, list, at: list.map(geo.anchors), times: 0 };
          emit();
        }
        break;
      case "paste":
        paste(value ? { x: +value.split(",")[0], y: +value.split(",")[1] } : undefined);
        break;
      case "duplicate":
        if (picked.length) add(copies(kept.list.filter((d) => picked.includes(d.id))).map((d) => moveBy(d, { x: 0, y: 0 }, { x: Math.max(24, geo.spacing()), y: 24 })));
        break;
      case "group": {
        const group = newId();
        if (picked.length > 1) put((d) => ({ ...d, group }));
        break;
      }
      case "ungroup":
        put(({ group, ...d }) => d);
        break;
      case "lock":
      case "unlock":
        put((d) => ({ ...d, locked: name === "lock" }));
        break;
      case "hide":
      case "show":
        put((d) => ({ ...d, hidden: name === "hide" }));
        break;
      case "labels":
        tag(picked, value !== "hide");
        break;
      case "all":
        emit({ tool: "cross" }, kept.list.filter(visible).map((d) => d.id));
        break;
      case "front":
      case "back":
      case "forward":
      case "backward":
        if (picked.length) order(name);
        break;
      case "nudge":
        nudge(value!.replace("+", ""), value!.endsWith("+"));
        break;
      default:
        return false;
    }
    request();
    return true;
  }

  // ---------- the pointer ----------
  const pos = (e: PointerEvent | MouseEvent): XY => {
    const r = el.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const stop = (e: Event) => {
    e.preventDefault();
    e.stopPropagation();
  };
  /** The drawing at a point, the one in front first; `h` is the number of its handle, or -1. */
  function hit(p: XY, more: number, list: Drawing[]) {
    const e = geo.env();
    for (let i = list.length - 1; i >= 0; i--) {
      const d = list[i];
      const grips = gripsOf(d, geo.anchors(d), e);
      const h = grips.findIndex((q) => dist(q, p) < 10 + more);
      if (h >= 0 && !(PENS.includes(d.type) && h > 1)) return { d, h: PENS.includes(d.type) ? -1 : h };
      if (partsFor(d).some((x) => hitPart(p, x, 7 + more, e))) return { d, h: -1 };
    }
    return null;
  }
  const under = (p: XY, e: PointerEvent | MouseEvent) => {
    if (state.locked || state.hidden) return null;
    const more = (e as PointerEvent).pointerType === "touch" ? FINGER : 0;
    // The handles of the selected one come first, also when another drawing lies over them.
    const mine = picked.length === 1 && byId(picked[0]);
    const first = mine && hit(p, more, [mine]);
    if (first && first.h >= 0) return first;
    // A label can lie beside the zones. A click there hides it, so a second click at the same place still belongs to it and brings it back.
    const bare = spot && dist(spot, p) <= FINGER ? byId(spot.id) : undefined;
    if (bare?.tags === false && visible(bare) && partsFor({ ...bare, id: "spot", tags: undefined }).some((x) => x.k === "word" && hitPart(p, x, 0, geo.env()))) return { d: bare, h: -1 };
    return hit(p, more, kept.list.filter((d) => visible(d) || picked.includes(d.id)));
  };
  const inPane = (p: XY) => p.x >= 0 && p.y >= 0 && p.x <= geo.size().w && p.y <= geo.size().h; // drawings belong to the price pane
  const aligned = (type: string) => !!CAN[type]?.align && (state.align || state.held);
  const pulls = (): Pull | null => (state.magnet !== state.flip ? state.pull : null);
  const spotOf = (p: XY) => geo.price(p, pulls(), touch ? 22 : 14);
  /** The end of a drawing at the pointer. `from` is the anchor that stays. Where the magnet and the angle want something else, the angle is kept. */
  const aim = (p: XY, from: Point, type: string) => (aligned(type) ? geo.align(from, p, spotOf(p), type) : spotOf(p));
  const through = (p: XY) => (pulls() ? geo.screen(spotOf(p)) : p);

  /** What is being drawn or dragged goes to the pointer. */
  function follow(p: XY) {
    last = p;
    if (press) {
      const { h, origin, from } = press;
      if (h === -1) {
        // With Shift a drawing moves only sideways or only up and down, whichever is further.
        const to = state.held ? (Math.abs(p.x - origin.x) >= Math.abs(p.y - origin.y) ? { x: p.x, y: origin.y } : { x: origin.x, y: p.y }) : p;
        for (const d of from) moving.set(d.id, moveBy(d, origin, to));
      } else {
        const d = from[0];
        const { type, points } = d;
        const wide = WIDE.includes(type);
        if (wide && h === 2) moving.set(d.id, { ...d, points: [points[0], points[1], geo.width(points, through(p))] });
        else if (d.spot) moving.set(d.id, moveBy(d, origin, p));
        else {
          const was = points[h] ?? points[0];
          const all = geo.shift(points, origin, p);
          const at = spotOf(p);
          const stays = points[wide ? 1 - h : points.length === 2 ? 1 - h : h ? h - 1 : 1];
          const to = aligned(type) && stays
            ? aim(p, stays, type)
            : // An end that is only moved up or down keeps its exact moment, also between two candles of this timeframe.
              { t: (all[h] ?? all[0]).t === was.t && !pulls() && h !== 3 ? was.t : at.t, p: p.y === origin.y ? was.p : at.p };
          moving.set(d.id, { ...d, points: geo.moveEnd(d, h, to) });
        }
      }
    } else if (draft) {
      const type = draft.type;
      if (PENS.includes(type)) {
        if (draft.points.length < MAX_POINTS) draft.points.push(geo.price(p));
      } else if (PLACED.includes(type)) draft.points = geo.trade(type, spotOf(p));
      else if (next === 2 && WIDE.includes(type)) draft.points[2] = geo.width(draft.points, through(p));
      else draft.points[next] = next ? aim(p, draft.points[next - 1], type) : spotOf(p);
    }
    request();
  }
  /** The alignment or the magnet changed while the pointer stands still. */
  function again() {
    if (last && ((press && moved) || (draft && !PENS.includes(draft.type)))) follow(last);
  }
  /** Shift and Ctrl are the same as their buttons, for as long as they are down. */
  function hold(shift: boolean, ctrl: boolean) {
    const flip = ctrl && (!!draft || (!!press && press.h >= 0) || !["cross", "eraser"].includes(state.tool));
    if (shift === state.held && flip === state.flip) return;
    emit({ held: shift, flip });
    again();
  }

  function begin(p: XY): Drawing {
    const type = state.tool;
    const usual = extras.looks?.(type);
    const color = state.color !== accent() ? state.color : (usual?.color ?? state.color);
    return { id: newId(), type, points: [spotOf(p)], ...usual, color, tf: extras.tf, at: Date.now() };
  }
  function done(d: Drawing) {
    reset();
    const stay = state.keep;
    if (!stay) emit({ tool: "cross", flip: false });
    if (!spoken(d.type)) return add([d], !stay);
    askText((text) => text && add([{ ...d, text }], !stay));
  }
  /** The last point of a path was set: the one at the pointer does not count. */
  function finish(shut = false) {
    if (!draft || toolOf(draft.type)?.free !== "clicks") return;
    const points = draft.points.slice(0, next);
    if (points.length < 2) return cancel();
    done({ ...draft, points, ...(shut && { style: { ...draft.style, shut: true } }) });
  }
  /** Everything between the last place and this one: a fast hand must not jump over a line. */
  function wipe(p: XY, e: PointerEvent) {
    if (state.locked || state.hidden) return;
    const from = last ?? p;
    const n = Math.min(60, Math.ceil(dist(from, p) / 6)) || 1;
    for (let i = 1; i <= n; i++) {
      const h = hit({ x: from.x + ((p.x - from.x) * i) / n, y: from.y + ((p.y - from.y) * i) / n }, e.pointerType === "touch" ? FINGER : 0, kept.list.filter((d) => visible(d) && !d.locked && !erased?.has(d.id)));
      if (h) erased?.add(h.d.id);
    }
    last = p;
    request();
  }

  function onDown(e: PointerEvent) {
    if (!e.isPrimary && e.pointerType === "touch") {
      // A second finger: the person wants to zoom. What this press had begun is taken back, and the chart gets both fingers.
      clearTimeout(long);
      quiet = null;
      if (pointer === -1) return;
      pointer = -1;
      if (press || erased) reset();
      else if (fresh) draft = null;
      down = null;
      return emit();
    }
    if (e.button !== 0 || !e.isPrimary || pointer !== -1 || extras.still?.()) return;
    const p = pos(e);
    if (!inPane(p)) return;
    touch = e.pointerType === "touch";
    const ctrl = e.ctrlKey || e.metaKey;
    hold(e.shiftKey, ctrl); // before the first point is set
    if (state.tool === "cross") {
      const found = under(p, e);
      const d = found?.d;
      const add = ctrl || state.multi;
      const again = !!d && d.id === tap.id && e.timeStamp - tap.at < 450;
      twice = again && !d!.locked && !add;
      tap = { id: again ? "" : (d?.id ?? ""), at: e.timeStamp };
      quiet = null;
      if (!again) flipped = "";
      if (d?.id !== spot?.id) spot = null; // a click elsewhere: where the label was is only the chart again
      if (!d) return add ? undefined : emit({}, []);
      const family = familyOf(d);
      if (touch) {
        long = setTimeout(() => {
          const at = { x: e.clientX, y: e.clientY };
          reset();
          emit({}, picked.includes(d.id) ? picked : family);
          extras.onMenu?.(at, d.id);
        }, LONG);
      }
      if (d.locked) {
        // It cannot be moved, so the chart under it can.
        if (add) toggle(family), stop(e);
        else if (again) stop(e), clearTimeout(long), flip(d, p, true), setTimeout(() => extras.onSettings?.());
        else {
          emit({}, picked.includes(d.id) ? picked : family);
          quiet = { id: d.id, at: p, pointer: e.pointerId };
        }
        return;
      }
      // On a handle that can be seen the person wants to change the size, also when nothing moved in the end.
      const grip = found!.h >= 0 && picked.includes(d.id) && dist(gripsOf(d, geo.anchors(d), geo.env())[found!.h], p) < 10;
      const several = picked.includes(d.id) && picked.length > 1;
      if (!add && !picked.includes(d.id)) emit({}, family);
      const ids = add ? (picked.includes(d.id) ? picked : family) : several || !picked.length ? picked : family;
      // A handle belongs to one drawing; its body takes all the selected ones along.
      press = { h: found!.h, origin: p, from: found!.h >= 0 ? [d] : kept.list.filter((x) => ids.includes(x.id) && !x.locked), add, copy: ctrl && found!.h === -1, id: d.id, grip };
    } else if (state.tool === "eraser") {
      erased = new Set();
      wipe(p, e);
    } else {
      tap = { id: "", at: 0 }; // a click on a drawing before this one is not the first of two
      const tool = toolOf(state.tool)!;
      if (tool.n === 1 && spoken(state.tool)) {
        stop(e);
        const d = begin(p);
        const { w, h } = geo.size();
        return done(d.type === "pinned" ? { ...d, spot: { x: p.x / w, y: p.y / h } } : d);
      }
      fresh = !draft;
      if (draft) follow(p);
      else {
        draft = begin(p);
        next = tool.n > 1 && tool.free !== "drag" && !PLACED.includes(draft.type) ? 1 : 0;
        last = p;
        if (PLACED.includes(draft.type)) follow(p);
        emit();
      }
    }
    down = p;
    pointer = e.pointerId;
    el.setPointerCapture(e.pointerId);
    stop(e);
    hold(e.shiftKey, ctrl);
    request();
  }
  const toggle = (ids: string[]) => emit({}, ids.every((id) => picked.includes(id)) ? picked.filter((id) => !ids.includes(id)) : [...picked.filter((id) => !ids.includes(id)), ...ids]);

  function onMove(e: PointerEvent) {
    const p = pos(e);
    if (pointer === -1 && !draft) {
      if (quiet?.pointer === e.pointerId && dist(p, quiet.at) > (touch ? 8 : 4)) quiet = null;
      if (long && down === null && touch) clearTimeout(long); // the finger moves the chart under a locked drawing
      if (e.pointerType === "mouse" && (state.tool === "cross" || state.tool === "eraser") && !looking)
        looking = requestAnimationFrame(() => {
          looking = 0;
          if (pointer !== -1 || draft) return;
          const h = inPane(p) && !extras.still?.() ? under(p, e) : null;
          el.classList.toggle("target", !!h);
          el.classList.toggle("grip", !!h && h.h >= 0 && !h.d.locked);
          if (hover !== (h?.d.id ?? null)) (hover = h?.d.id ?? null), request();
        });
      return;
    }
    if (pointer !== -1 && e.pointerId !== pointer) return;
    if (down && dist(p, down) > (touch ? 8 : 4)) (moved = true), clearTimeout(long);
    if (erased) return wipe(p, e), stop(e);
    hold(e.shiftKey, e.ctrlKey || e.metaKey);
    if (press && !moved) return stop(e); // a click selects, also when the hand trembles a little
    follow(p);
    if (pointer !== -1) stop(e);
  }
  function onUp(e: PointerEvent) {
    clearTimeout(long);
    if (quiet?.pointer === e.pointerId) {
      const d = byId(quiet.id);
      if (d) flip(d, quiet.at);
      quiet = null;
      return;
    }
    if (pointer !== e.pointerId) return;
    stop(e);
    if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    pointer = -1;
    if (erased) {
      const gone = erased;
      reset();
      if (gone.size) commit(kept.list.filter((d) => !gone.has(d.id)));
      return;
    }
    if (press) {
      const { add: more, copy, id, from, grip, origin } = press;
      const [was, changed, open] = [moved, moving, twice && !moved];
      if (was) tap = { id: "", at: 0 };
      reset();
      state = { ...state, flip: false };
      if (!was) {
        const d = byId(id);
        if (more && d) toggle(familyOf(d));
        else emit({}, d ? (open ? [id] : familyOf(d)) : []);
        if (d && !more && (open || !grip)) flip(d, origin, open);
        if (open) extras.onSettings?.();
      } else if (copy) add(copies(from.map((d) => changed.get(d.id) ?? d)));
      else commit(kept.list.map((d) => changed.get(d.id) ?? d), from.length > 1 ? picked : familyOf(from[0]));
      return;
    }
    if (!draft) return;
    const tool = toolOf(draft.type)!;
    const p = pos(e);
    if (tool.free === "drag") {
      const d = draft;
      const keep = thin(d.points.map(geo.screen), 0.6); // what the eye cannot see is not kept
      if (d.points.length < 2) return reset(), emit();
      return done({ ...d, points: keep.map((i) => d.points[i]) });
    }
    if (tool.n === 1 || PLACED.includes(draft.type)) return done(draft);
    // A plain click sets the first point; the next ones are set by a click each, or the second one by letting go after a drag.
    if (fresh && !moved) {
      fresh = false;
      down = null;
      return emit();
    }
    follow(p);
    fresh = false;
    down = null;
    moved = false;
    const s = draft.points.map(geo.screen);
    if (tool.free === "clicks") {
      const ends = next > 1 && e.timeStamp - point.at < 450 && dist(point, p) < 12;
      if (ends) return finish();
      if (next > 2 && dist(s[0], p) < (touch ? 22 : 10)) return finish(draft.type === "polyline");
      point = { at: e.timeStamp, ...p };
    }
    if (draft.type === "channel" || draft.type === "fibchannel" ? (next === 2 ? geo.wide(draft.points) < 4 : dist(s[next], s[next - 1]) < 4) : dist(s[next], s[next - 1]) < 4) {
      if (next === 1) draft.points.length = 1;
      return request(); // too near to the point before: it is not set yet
    }
    if (next + 1 < tool.n) {
      next++;
      draft.points[next] = WIDE.includes(draft.type) && next === 2 ? draft.points[0] : draft.points[next - 1];
      return emit();
    }
    done(draft);
  }
  function onCancel() {
    clearTimeout(long);
    quiet = null;
    if (pointer !== -1 || draft) cancel(); // the system took the pointer away: back to the normal chart
  }

  // ---------- keys, menu and focus ----------
  const onKey = (e: KeyboardEvent) => {
    if (!active() || busy(e.target)) return;
    if (e.key === "Shift" || e.key === "Control" || e.key === "Meta") hold(e.shiftKey, e.ctrlKey || e.metaKey);
    const s = shortcutOf(e);
    if (!s) return;
    if (s.id === "help") return e.preventDefault(), extras.onHelp?.();
    const some = picked.length > 0;
    if (s.id === "copy" && (!some || String(getSelection() ?? ""))) return; // the person copies words of the page
    if ((s.id === "nudge" || s.id === "delete") && !some) return;
    if (s.id === "paste" && !clip) return;
    if (s.id === "finish" && !draft) return;
    if (s.id !== "cancel") e.preventDefault();
    act(s.id, s.id === "nudge" ? s.value + (e.shiftKey ? "+" : "") : s.value);
  };
  const onKeyUp = (e: KeyboardEvent) => active() && (e.key === "Shift" || e.key === "Control" || e.key === "Meta") && hold(e.shiftKey, e.ctrlKey || e.metaKey);
  const onBlur = () => hold(false, false);
  const onPress = (e: PointerEvent) => active() && hold(e.shiftKey, e.ctrlKey || e.metaKey); // anywhere on the page: the end of Shift can be missed
  const onContext = (e: MouseEvent) => {
    const p = pos(e);
    if (!inPane(p)) return;
    e.preventDefault();
    if ((e as PointerEvent).pointerType === "touch" || extras.still?.()) return; // the long press has its own clock
    if (draft) return toolOf(draft.type)?.free === "clicks" ? finish() : cancel();
    const d = state.tool === "cross" ? under(p, e)?.d : undefined;
    emit({}, d ? (picked.includes(d.id) ? picked : familyOf(d)) : []);
    extras.onMenu?.({ x: e.clientX, y: e.clientY }, d?.id ?? null);
  };
  const leave = () => {
    if (hover === null) return;
    hover = null;
    request();
  };
  // While drawing, keep the chart from panning (also stops accidental drawing during touch pan). Two fingers are for the chart.
  const guard = (e: Event) => {
    if ((e as TouchEvent).touches?.length > 1) return;
    if (pointer !== -1 || state.tool !== "cross") stop(e);
  };
  el.addEventListener("pointerdown", onDown, true);
  el.addEventListener("pointermove", onMove, true);
  el.addEventListener("pointerup", onUp, true);
  el.addEventListener("pointercancel", onCancel, true);
  el.addEventListener("pointerleave", leave);
  el.addEventListener("contextmenu", onContext);
  el.addEventListener("mousedown", guard, true);
  el.addEventListener("touchstart", guard, { capture: true, passive: false });
  window.addEventListener("keydown", onKey);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);
  window.addEventListener("pointerdown", onPress, true);
  const listen = () => kept.watch(() => emit()); // also an edit in another chart or another tab
  let deaf = listen();

  return {
    act,
    emit,
    put,
    order,
    select: (ids: string[]) => {
      reset();
      emit({ tool: "cross" }, ids);
    },
    remove: (ids: string[]) => commit(kept.list.filter((d) => !ids.includes(d.id) || d.locked), picked.filter((id) => !ids.includes(id))),
    /** What has to be painted now, from the back to the front, and what of it is chosen or moves. */
    scene: () => ({
      hidden: state.hidden,
      list: kept.list.filter((d) => (visible(d) || picked.includes(d.id)) && !erased?.has(d.id)),
      moving,
      copying: !!press?.copy && moved,
      draft,
      picked,
      hover: pointer === -1 && !draft ? hover : null,
      touch,
      seen: visible,
    }),
    state: () => state,
    store: () => kept,
    attach: (drawings: Drawings, bring = !kept.key) => {
      if (drawings === kept) return;
      const mine = bring ? kept.list : [];
      deaf();
      kept = drawings;
      deaf = listen();
      if (mine.length) after(kept.change([...kept.list, ...mine]), picked);
      else emit();
      saved();
    },
    dispose: () => {
      reset();
      cancelAnimationFrame(looking);
      deaf();
      el.removeEventListener("pointerdown", onDown, true);
      el.removeEventListener("pointermove", onMove, true);
      el.removeEventListener("pointerup", onUp, true);
      el.removeEventListener("pointercancel", onCancel, true);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("contextmenu", onContext);
      el.removeEventListener("mousedown", guard, true);
      el.removeEventListener("touchstart", guard, true);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("pointerdown", onPress, true);
    },
  };
}
export type Hands = ReturnType<typeof hands>;
