// The drawings of one person (or of the guests of this browser) on one symbol of one price source. They belong to the symbol,
// never to a timeframe: every timeframe shows the same objects. They are kept in this browser; those of a member go to their account
// too (lib/drawingSync.ts), so the same drawings are on their other devices.

import type { Levels } from "./draw/levels.ts";
import { least, PENS, POSITIONS, TYPES } from "./draw/tools.ts";
import { cleanLooks, type Label, type Style } from "./drawingStyle.ts";

/** t: the trade server's clock in seconds. p: the exact price. Never a pixel and never the number of a candle. */
export type Point = { t: number; p: number };
/**
 * `tf` is only a note of where it was made. `style`, `label`, `locked`, `hidden` and `off` came with version 3: without them a drawing
 * looks and behaves as before. `off` names the timeframes that do not show it. The last line came with version 4: `z` is its place from the
 * back to the front, `at` and `edited` are the moments (ms) it was made and changed, `spot` is the place of a text that is pinned to the screen.
 * `tags` is only there when the measurement labels of a long or a short position are hidden. Without it they are shown, as in every older record.
 */
export type Drawing = {
  id: string; type: string; points: Point[]; color: string; text?: string; tf?: string;
  style?: Style; label?: Label; locked?: boolean; hidden?: boolean; off?: string[];
  levels?: Levels; name?: string; group?: string; z?: number; at?: number; edited?: number; spot?: { x: number; y: number };
  tags?: boolean;
};
/** Whose drawings, on which prices. `workspace` is an opaque name, never an email; `source` never holds an MT5 login. */
export type Scope = { workspace: string; source: string; symbol: string };
/** Where versions before 2026-12-20 kept the drawings of each timeframe. */
export type Old = { source: string; frames: string[] };

type Store = Pick<Storage, "getItem" | "setItem">;
type Change = { id: string; at: number; from: Drawing | null; to: Drawing | null };
/** What the account knows: `rev` is the newest change seen, `revs` the one each drawing has, `dirty` what it has not got yet and since when. */
type Cloud = { rev: number; revs: Record<string, number>; dirty: Record<string, number> };
type File = { v: 4; source: string; symbol: string; drawings: Drawing[]; imported: Record<string, string[]>; cloud?: Cloud };
/** One change for the account. `base`: the version it was made on. `d` null: deleted. */
export type Push = { id: string; base: number; at: number; d: Drawing | null };
export type Pull = { rev: number; taken: Record<string, number>; items: { id: string; rev: number; d: Drawing | null }[]; refused?: string[] };

export const MAX_DRAWINGS = 500; // on one symbol
export const MAX_POINTS = 2000;
const HISTORY = 50; // steps of undo
const OWNERS = "atc:drawings:old-owners";
export const keyOf = (s: Scope) => ["atc:drawings:v2", s.workspace, s.source, s.symbol].join(":");
export const newId = () => Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
const changed = (a: Drawing, b: Drawing) => a !== b && JSON.stringify(a) !== JSON.stringify(b);

/** A short fingerprint of a text (two rounds of FNV-1a). Not a secret: it only tells records apart. */
export function mark(text: string) {
  let a = 0x811c9dc5;
  let b = 0x1000193;
  for (let i = 0; i < text.length; i++) {
    a = Math.imul(a ^ text.charCodeAt(i), 16777619);
    b = Math.imul(b ^ text.charCodeAt(i), 2246822519) ^ (b >>> 13);
  }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}

/** The anchors that can be set by number. A channel has two for its first line and one where the second line starts. */
export const handlesOf = (d: Pick<Drawing, "type" | "points">): number[] => (PENS.includes(d.type) ? [...new Set([0, d.points.length - 1])] : d.points.map((_, i) => i));
/** The second line of a channel goes with its first anchor, so moving that one does not change how wide the channel is. */
export const carry = (points: Point[], next: Point): Point => ({ t: next.t + (points[2].t - points[0].t), p: next.p + (points[2].p - points[0].p) });

/** The same drawing with its labels shown or hidden as those of `as`. */
export const tagged = (d: Drawing, as: Drawing) => ((d.tags === false) === (as.tags === false) ? d : cleanLooks({ ...d, tags: as.tags }));

/** Whether a drawing is shown on this timeframe. */
export const shownOn = (d: Drawing, tf?: string) => !d.hidden && !(tf && d.off?.includes(tf));

/** Something this version can put on a chart exactly. */
export function usable(d: any): boolean {
  return (
    !!d &&
    TYPES.includes(d.type) &&
    typeof d.color === "string" &&
    Array.isArray(d.points) &&
    d.points.length >= (PENS.includes(d.type) || ["polyline", "path"].includes(d.type) ? 2 : least(d.type)) &&
    d.points.length <= MAX_POINTS &&
    d.points.every((q: any) => Number.isFinite(q?.t) && Number.isFinite(q?.p))
  );
}
/** A drawing that came from outside, with the known fields only and nothing that could be more than a drawing. Null: it is not one. */
export function received(d: any): Drawing | null {
  if (!usable(d) || typeof d.id !== "string" || !/^[\w:.-]{1,80}$/.test(d.id) || !/^[#\w(),.% ]{1,40}$/.test(d.color)) return null;
  const { id, type, color, points, tf, text, style, label, levels, locked, hidden, tags, off, name, group, z, at, edited, spot } = d;
  return cleanLooks({ id, type, color, points: points.map((q: Point) => ({ t: q.t, p: q.p })), ...(typeof tf === "string" && tf.length < 6 && { tf }), text, style, label, levels, locked, hidden, tags, off, name, group, z, at, edited, spot });
}
/** From the back to the front. Without a place of its own a drawing stays in the order it was made in. */
const stacked = (list: Drawing[]) => (list.some((d) => d.z !== undefined) ? [...list].sort((a, b) => (a.z ?? 0) - (b.z ?? 0)) : list);

export class Drawings {
  list: Drawing[] = [];
  /** What the tools look like on this symbol. It outlives a change of timeframe, not a reload. */
  tools: { locked?: boolean; hidden?: boolean; color?: string } = {};
  /** Old records that could not be converted exactly. They stay where they are. */
  refused = 0;
  onChange: () => void = () => {};
  private readers = new Set<() => void>();
  /** Something has to go to the account. */
  onDirty: () => void = () => {};
  readonly key: string;
  private cloud: Cloud = { rev: 0, revs: {}, dirty: {} };
  private last = { at: 0, ids: "" }; // the last step of undo, so many small moves become one
  private undos: Change[][] = [];
  private redos: Change[][] = [];
  private imported: File["imported"] = {};
  private raw: string | null = null;
  private damaged = false;
  private unsaved = false;
  private scope: Scope | null;
  private store: Store | null;

  /** Whose and where, for the account. Guests and drawings without an owner stay in this browser. */
  get home(): Scope | null {
    return this.scope && this.store && !["guest", "?"].includes(this.scope.workspace) ? this.scope : null;
  }

  /** Without a scope the drawings are only in memory: the website has not said yet whose they are. */
  constructor(scope: Scope | null = null, store: Store | null = null, old?: Old) {
    this.scope = scope;
    this.store = scope && store;
    this.key = scope ? keyOf(scope) : "";
    this.read();
    if (old) this.migrate(old);
  }

  /** Tells about every change; several charts can show the same drawings. The function it gives ends it. */
  watch(read: () => void) {
    this.readers.add(read);
    return () => void this.readers.delete(read);
  }
  private tell() {
    this.onChange();
    for (const read of [...this.readers]) read();
  }

  get canUndo() {
    return this.undos.length > 0;
  }
  get canRedo() {
    return this.redos.length > 0;
  }

  /** The newest saved state. Another tab may have written since. */
  private read() {
    if (!this.store || this.unsaved) return; // what could not be saved is only here
    let raw: string | null = null;
    try {
      raw = this.store.getItem(this.key);
    } catch {
      return;
    }
    if (raw === this.raw) return;
    this.raw = raw;
    this.damaged = false;
    let file: any = null;
    try {
      file = raw && JSON.parse(raw);
    } catch {}
    const all: any[] = Array.isArray(file?.drawings) ? file.drawings : [];
    this.list = stacked(all.filter((d) => usable(d) && typeof d.id === "string").map(cleanLooks));
    this.imported = file?.imported && typeof file.imported === "object" ? file.imported : {};
    const c = file?.cloud;
    const record = (v: any) => (v && typeof v === "object" ? v : {});
    this.cloud = { rev: Number(c?.rev) || 0, revs: record(c?.revs), dirty: record(c?.dirty) };
    // What was drawn before there was a place for it in the account goes there once.
    if (this.home && !c) for (const d of this.list) this.cloud.dirty[d.id] = d.edited ?? 1;
    // Versions 2 and 3 have the same objects without the new fields, so they are read as they are and written as version 4 with the next change.
    this.damaged = !!raw && (![2, 3, 4].includes(file?.v) || !Array.isArray(file.drawings) || this.list.length < all.length);
  }

  private write(): boolean {
    if (!this.scope) return true;
    if (!this.store) return !(this.unsaved = true);
    const file: File = { v: 4, source: this.scope.source, symbol: this.scope.symbol, drawings: this.list, imported: this.imported, ...(this.home && { cloud: this.cloud }) };
    try {
      if (this.damaged && this.raw) this.store.setItem(this.key + ":damaged", this.raw); // never write over what cannot be read
      const raw = JSON.stringify(file);
      this.store.setItem(this.key, raw);
      this.raw = raw;
      this.damaged = this.unsaved = false;
    } catch {
      this.unsaved = true;
    }
    return !this.unsaved;
  }

  private apply(changes: Change[], back: boolean): boolean {
    this.read();
    const next = [...this.list];
    for (const c of changes) {
      const [from, to] = back ? [c.to, c.from] : [c.from, c.to];
      const i = next.findIndex((d) => d.id === c.id);
      if (!to) {
        if (i >= 0) c[back ? "to" : "from"] = tagged(from!, next.splice(i, 1)[0]); // so it comes back with its labels as they are now
      } else if (i >= 0) next[i] = tagged(to, next[i]); // labels are not a step: undo and redo leave them as they are
      else if (!from) next.splice(Math.min(c.at, next.length), 0, to);
      // else: it was deleted in another tab, so there is nothing left to edit
      if (this.home) this.cloud.dirty[c.id] = Math.max(Date.now(), (this.cloud.dirty[c.id] ?? 0) + 1);
    }
    this.list = stacked(next);
    const ok = this.write();
    this.tell();
    if (this.home) this.onDirty();
    return ok;
  }

  /**
   * Takes a new list. Only what really differs is written, so an edit from another tab is never lost. False: not saved. `joined`: with the
   * step before it when that was about the same drawings a moment ago, so holding an arrow key is one step of undo.
   */
  change(next: Drawing[], joined = false): boolean {
    const had = new Map(this.list.map((d, at) => [d.id, { d, at }]));
    const has = new Set(next.map((d) => d.id));
    const changes: Change[] = [];
    for (const [id, { d, at }] of had) if (!has.has(id)) changes.push({ id, at, from: d, to: null });
    next.forEach((d, at) => {
      const was = had.get(d.id)?.d ?? null;
      if (!was || changed(was, d)) changes.push({ id: d.id, at, from: was, to: d });
    });
    if (!changes.length) return true;
    const [at, ids] = [Date.now(), changes.map((c) => c.id).join()];
    const before = joined && this.last.ids === ids && at - this.last.at < 800 ? this.undos.pop() : undefined;
    this.last = { at, ids: joined ? ids : "" };
    if (before) {
      const step = changes.map((c, i) => ({ ...c, from: before[i].from }));
      this.undos.push(step);
      this.redos = [];
      return this.apply(changes, false);
    }
    this.undos = [...this.undos.slice(1 - HISTORY), changes];
    this.redos = [];
    return this.apply(changes, false);
  }
  /**
   * Shows or hides the measurement labels of positions. It is saved like a change, but it is no step of undo: a click must neither fill the
   * steps of the real edits nor take away what can be done again. False: not saved.
   */
  tag(ids: string[], on: boolean): boolean {
    this.read();
    const now = Date.now();
    const some = this.list.filter((d) => ids.includes(d.id) && POSITIONS.includes(d.type) && (d.tags !== false) !== on).map((d) => d.id);
    if (!some.length) return true;
    this.list = this.list.map((d) => (some.includes(d.id) ? cleanLooks({ ...d, tags: on }) : d));
    if (this.home) for (const id of some) this.cloud.dirty[id] = Math.max(now, (this.cloud.dirty[id] ?? 0) + 1);
    const ok = this.write();
    this.tell();
    if (this.home) this.onDirty();
    return ok;
  }
  undo(): boolean {
    const c = this.undos.pop();
    if (!c) return true;
    this.redos.push(c);
    return this.apply(c, true);
  }
  redo(): boolean {
    const c = this.redos.pop();
    if (!c) return true;
    this.undos.push(c);
    return this.apply(c, false);
  }
  /** What the account has not got yet. */
  pending(): { since: number; changes: Push[] } {
    this.read();
    const has = new Map(this.list.map((d) => [d.id, d]));
    return { since: this.cloud.rev, changes: Object.entries(this.cloud.dirty).map(([id, at]) => ({ id, at, base: this.cloud.revs[id] ?? 0, d: has.get(id) ?? null })) };
  }
  /**
   * The answer of the account to `sent`. What was changed here in the meantime stays and goes there next time. A drawing that was deleted on
   * another device goes away here too, so an old copy can never bring it back.
   */
  accept(sent: Push[], answer: Pull) {
    this.read();
    const { revs, dirty } = this.cloud;
    const still = (id: string) => dirty[id] !== undefined && dirty[id] !== sent.find((x) => x.id === id)?.at;
    const before = JSON.stringify(this.list);
    for (const [id, rev] of Object.entries(answer.taken)) {
      if (!still(id)) delete dirty[id];
      revs[id] = rev;
    }
    for (const id of answer.refused ?? []) if (!still(id)) delete dirty[id]; // it stays in this browser
    let list = [...this.list];
    for (const { id, rev, d: raw } of answer.items) {
      const d = raw && received(raw);
      if (raw && !d) continue; // from a newer version of the website
      revs[id] = rev;
      if (!d) {
        delete dirty[id];
        list = list.filter((x) => x.id !== id);
      } else if (!still(id)) {
        delete dirty[id];
        const i = list.findIndex((x) => x.id === id);
        if (i >= 0) list[i] = d;
        else list.push(d);
      }
    }
    this.cloud.rev = Math.max(this.cloud.rev, answer.rev);
    this.list = stacked(list);
    this.write();
    if (JSON.stringify(this.list) !== before) this.tell();
  }
  /** Another tab wrote. */
  reload() {
    this.read();
    this.tell();
  }

  /**
   * Version 1 kept one list for each timeframe, for everyone who used this browser. Each old drawing is copied once, with its
   * own moments and prices; none is joined with another one, also when two look the same. The old records are not changed.
   * Because they do not say who made them, the first person who opens them keeps them; nobody else is shown them.
   */
  private migrate(old: Old) {
    if (!this.store || !this.scope) return;
    try {
      const found = old.frames.flatMap((tf) => {
        const raw = this.store!.getItem(`atc:${old.source}:${this.scope!.symbol}:${tf}`);
        return raw ? [{ tf, raw }] : [];
      });
      if (!found.length) return;
      const owners = JSON.parse(this.store.getItem(OWNERS) || "{}");
      const name = mark(old.source);
      if (owners[name] && owners[name] !== this.scope.workspace) return;
      const add: Drawing[] = [];
      const imported = { ...this.imported };
      for (const { tf, raw } of found) {
        let items: unknown = null;
        try {
          items = JSON.parse(raw);
        } catch {}
        if (!Array.isArray(items)) {
          this.refused++;
          continue;
        }
        const done = new Set(imported[tf]);
        const twins: Record<string, number> = {};
        for (const item of items) {
          if (!usable(item)) {
            this.refused++;
            continue;
          }
          const look = mark(JSON.stringify(item));
          const n = (twins[look] = (twins[look] ?? 0) + 1);
          const id = ["old", tf, look, n].join("-");
          if (done.has(id)) continue; // taken over before; it may have been moved or deleted since
          done.add(id);
          add.push(cleanLooks({ ...item, id, tf }));
        }
        imported[tf] = [...done];
      }
      if (!owners[name]) this.store.setItem(OWNERS, JSON.stringify({ ...owners, [name]: this.scope.workspace }));
      if (add.length) {
        this.list = [...this.list, ...add];
        if (this.home) for (const d of add) this.cloud.dirty[d.id] = 1;
        this.imported = imported;
        this.write();
      }
    } catch {
      // This browser does not let the website keep anything. The first drawing says so.
    }
  }
}
