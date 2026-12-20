// The drawings of one person (or of the guests of this browser) on one symbol of one price source. They belong to the symbol,
// never to a timeframe: every timeframe shows the same objects. They are kept in this browser.

import { cleanLooks, type Label, type Style } from "./drawingStyle.ts";

/** t: the trade server's clock in seconds. p: the exact price. Never a pixel and never the number of a candle. */
export type Point = { t: number; p: number };
/**
 * `tf` is only a note of where it was made. `style`, `label`, `locked`, `hidden` and `off` came with version 3: without them a drawing
 * looks and behaves as before. `off` names the timeframes that do not show it.
 */
export type Drawing = { id: string; type: string; points: Point[]; color: string; text?: string; tf?: string; style?: Style; label?: Label; locked?: boolean; hidden?: boolean; off?: string[] };
/** Whose drawings, on which prices. `workspace` is an opaque name, never an email; `source` never holds an MT5 login. */
export type Scope = { workspace: string; source: string; symbol: string };
/** Where versions before 2026-12-20 kept the drawings of each timeframe. */
export type Old = { source: string; frames: string[] };

type Store = Pick<Storage, "getItem" | "setItem">;
type Change = { id: string; at: number; from: Drawing | null; to: Drawing | null };
type File = { v: 3; source: string; symbol: string; drawings: Drawing[]; imported: Record<string, string[]> };

const TYPES = ["trend", "ray", "arrow", "channel", "level", "vline", "fib", "rect", "ellipse", "circle", "brush", "text", "measure"];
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

/** The anchors that can be taken and moved, by their number. A channel has two for its first line and one where the second line starts. */
export const handlesOf = (d: Pick<Drawing, "type" | "points">): number[] => (d.type === "brush" ? [...new Set([0, d.points.length - 1])] : d.points.map((_, i) => i));
/** The second line of a channel goes with its first anchor, so moving that one does not change how wide the channel is. */
export const carry = (points: Point[], next: Point): Point => ({ t: next.t + (points[2].t - points[0].t), p: next.p + (points[2].p - points[0].p) });

/** Whether a drawing is shown on this timeframe. */
export const shownOn = (d: Drawing, tf?: string) => !d.hidden && !(tf && d.off?.includes(tf));

/** Something this version can put on a chart exactly. */
function usable(d: any): boolean {
  return (
    !!d &&
    TYPES.includes(d.type) &&
    typeof d.color === "string" &&
    Array.isArray(d.points) &&
    d.points.length >= (["level", "vline", "text"].includes(d.type) ? 1 : d.type === "channel" ? 3 : 2) &&
    d.points.every((q: any) => Number.isFinite(q?.t) && Number.isFinite(q?.p))
  );
}

export class Drawings {
  list: Drawing[] = [];
  /** What the tools look like on this symbol. It outlives a change of timeframe, not a reload. */
  tools: { locked?: boolean; hidden?: boolean; magnet?: boolean; color?: string } = {};
  /** Old records that could not be converted exactly. They stay where they are. */
  refused = 0;
  onChange: () => void = () => {};
  readonly key: string;
  private undos: Change[][] = [];
  private redos: Change[][] = [];
  private imported: File["imported"] = {};
  private raw: string | null = null;
  private damaged = false;
  private unsaved = false;
  private scope: Scope | null;
  private store: Store | null;

  /** Without a scope the drawings are only in memory: the website has not said yet whose they are. */
  constructor(scope: Scope | null = null, store: Store | null = null, old?: Old) {
    this.scope = scope;
    this.store = scope && store;
    this.key = scope ? keyOf(scope) : "";
    this.read();
    if (old) this.migrate(old);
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
    this.list = all.filter((d) => usable(d) && typeof d.id === "string").map(cleanLooks);
    this.imported = file?.imported && typeof file.imported === "object" ? file.imported : {};
    // Version 2 has the same objects without the new fields, so it is read as it is and written as version 3 with the next change.
    this.damaged = !!raw && (![2, 3].includes(file?.v) || !Array.isArray(file.drawings) || this.list.length < all.length);
  }

  private write(): boolean {
    if (!this.scope) return true;
    if (!this.store) return !(this.unsaved = true);
    const file: File = { v: 3, source: this.scope.source, symbol: this.scope.symbol, drawings: this.list, imported: this.imported };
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
      if (!to) i >= 0 && next.splice(i, 1);
      else if (i >= 0) next[i] = to;
      else if (!from) next.splice(Math.min(c.at, next.length), 0, to);
      // else: it was deleted in another tab, so there is nothing left to edit
    }
    this.list = next;
    const ok = this.write();
    this.onChange();
    return ok;
  }

  /** Takes a new list. Only what really differs is written, so an edit from another tab is never lost. False: not saved. */
  change(next: Drawing[]): boolean {
    const had = new Map(this.list.map((d, at) => [d.id, { d, at }]));
    const has = new Set(next.map((d) => d.id));
    const changes: Change[] = [];
    for (const [id, { d, at }] of had) if (!has.has(id)) changes.push({ id, at, from: d, to: null });
    next.forEach((d, at) => {
      const was = had.get(d.id)?.d ?? null;
      if (!was || changed(was, d)) changes.push({ id: d.id, at, from: was, to: d });
    });
    if (!changes.length) return true;
    this.undos = [...this.undos.slice(1 - HISTORY), changes];
    this.redos = [];
    return this.apply(changes, false);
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
  /** Another tab wrote. */
  reload() {
    this.read();
    this.onChange();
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
        this.imported = imported;
        this.write();
      }
    } catch {
      // This browser does not let the website keep anything. The first drawing says so.
    }
  }
}
