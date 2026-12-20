// How one drawing looks: its line, its fill and its text. Everything is optional; a drawing without these fields looks the way all
// drawings did before they could be changed. The fields are part of the drawing, so every timeframe has the same ones.
import { hex } from "./color.ts";

export type Dash = "solid" | "dashed" | "dotted";
export type Style = {
  width?: number;
  dash?: Dash;
  opacity?: number; // of the whole drawing
  fill?: string;
  fillOpacity?: number;
  left?: boolean; // goes on to the edge of the chart
  right?: boolean;
};
export type Side = "left" | "center" | "right";
export type Level = "top" | "middle" | "bottom";
export type Label = {
  color?: string;
  size?: number;
  bold?: boolean;
  italic?: boolean;
  h?: Side;
  v?: Level;
  out?: boolean; // beside a rectangle, not in it
  turn?: boolean; // along the line; upright for a rectangle and a vertical line
};

type Can = { line?: true; fill?: true; extend?: true; text?: true; time?: true; price?: true; align?: true };
/** What each tool has. The settings show only this. `align`: it can be held to steps of 45 degrees while it is drawn or edited. */
export const CAN: Record<string, Can> = {
  trend: { line: true, extend: true, text: true, time: true, price: true, align: true },
  ray: { line: true, text: true, time: true, price: true, align: true },
  arrow: { line: true, text: true, time: true, price: true, align: true },
  channel: { line: true, fill: true, extend: true, text: true, time: true, price: true, align: true },
  level: { line: true, text: true, price: true },
  vline: { line: true, text: true, time: true },
  rect: { line: true, fill: true, extend: true, text: true, time: true, price: true, align: true },
  ellipse: { line: true, fill: true, text: true, time: true, price: true, align: true },
  circle: { line: true, fill: true, text: true, time: true, price: true, align: true },
  fib: { line: true, extend: true, time: true, price: true },
  measure: { line: true, fill: true, time: true, price: true },
  brush: { line: true },
  text: { text: true, time: true, price: true },
};
/** Drawings whose text goes along a line, and those whose text has a place in a box. */
export const ALONG = ["trend", "ray", "arrow", "channel"];
export const BOXES = ["rect", "ellipse", "circle"];
export const LINE = 1.7; // the width of a line that nobody has changed
export const FILL = 30 / 255;
export const WIDTHS = [1, 2, 3, 4, 6];
export const SIZES = [10, 12, 13, 15, 18, 22, 28, 36];
export const MAX_TEXT = 300;

/** The text settings of a drawing, with what is used when nothing was chosen. */
export function labelOf(type: string, l: Label = {}): Required<Omit<Label, "color" | "bold">> & Pick<Label, "color" | "bold"> {
  const line = ALONG.includes(type);
  return {
    size: type === "text" ? 15 : 13,
    italic: false,
    h: type === "vline" ? "right" : type === "text" ? "left" : "center",
    v: BOXES.includes(type) || type === "vline" ? "middle" : "top",
    out: false,
    turn: line,
    ...l,
  };
}
export const fontOf = (type: string, l: Label) =>
  `${l.italic ? "italic " : ""}${l.bold ? 700 : type === "text" && l.bold === undefined ? 600 : 500} ${labelOf(type, l).size}px "Inter Variable","Noto Sans Khmer Variable",sans-serif`;

const number = (v: unknown, min: number, max: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : undefined);
const flag = (v: unknown) => (typeof v === "boolean" ? v : undefined);
const one = <T extends string>(v: unknown, all: readonly T[]) => (all.includes(v as T) ? (v as T) : undefined);
function only<T extends object>(o: T): T | undefined {
  const kept = Object.entries(o).filter(([, v]) => v !== undefined);
  return kept.length ? (Object.fromEntries(kept) as T) : undefined;
}
type Looks = { text?: string; style?: Style; label?: Label; locked?: boolean; hidden?: boolean; off?: string[] };

/**
 * A saved drawing with only the settings this version understands. A wrong value is left out, so the drawing keeps its place
 * and only looks like an unchanged one. Its id, moments, prices and colour are never touched.
 */
export function cleanLooks<D extends Looks>(d: D): D {
  const { text, style: s, label: l, locked, hidden, off, ...rest } = d as D & { style?: any; label?: any };
  const style = s && only<Style>({ width: number(s.width, 1, 8), dash: one(s.dash, ["solid", "dashed", "dotted"] as const), opacity: number(s.opacity, 0.1, 1), fill: hex(s.fill) ?? undefined, fillOpacity: number(s.fillOpacity, 0, 1), left: flag(s.left), right: flag(s.right) });
  const label = l && only<Label>({ color: hex(l.color) ?? undefined, size: number(l.size, 8, 48), bold: flag(l.bold), italic: flag(l.italic), h: one(l.h, ["left", "center", "right"] as const), v: one(l.v, ["top", "middle", "bottom"] as const), out: flag(l.out), turn: flag(l.turn) });
  const frames = Array.isArray(off) ? off.filter((x) => typeof x === "string" && x.length < 6) : [];
  return {
    ...rest,
    ...(typeof text === "string" && text && { text: text.slice(0, MAX_TEXT) }),
    ...(style && { style }),
    ...(label && { label }),
    ...(locked === true && { locked }),
    ...(hidden === true && { hidden }),
    ...(frames.length && { off: frames }),
  } as unknown as D;
}

export type XY = { x: number; y: number };
/** The ends of a line, made longer up to far outside the screen where it goes on. `left` and `right` are sides of the screen. */
export function reach(a: XY, z: XY, left: boolean, right: boolean): [XY, XY] {
  const [dx, dy] = [z.x - a.x, z.y - a.y];
  const long = Math.hypot(dx, dy);
  if (!long || (!left && !right)) return [a, z];
  const k = 1e5 / long;
  const before = { x: a.x - dx * k, y: a.y - dy * k };
  const after = { x: z.x + dx * k, y: z.y + dy * k };
  const turned = dx < 0; // drawn from the right to the left
  return [(turned ? right : left) ? before : a, (turned ? left : right) ? after : z];
}

/**
 * The middle of the text and its angle. `a` and `z` are the anchors on the screen, `size` the text's own width and height, `view` the
 * price pane. Only a place on the screen is calculated: the text follows its drawing, and the anchors never change.
 */
export function labelPlace(type: string, l: Label | undefined, a: XY, z: XY, size: { w: number; h: number }, view: { w: number; h: number }, style: Style = {}): XY & { angle: number } {
  const { h, v, out, turn, size: font } = labelOf(type, l);
  const { w, h: tall } = size;
  if (type === "text") return { x: a.x + (h === "left" ? w / 2 : h === "right" ? -w / 2 : 0), y: a.y - 0.925 * font + tall / 2, angle: 0 };
  const gap = 5 + (style.width ?? LINE) / 2;
  if (BOXES.includes(type) || type === "vline") {
    const angle = turn ? -Math.PI / 2 : 0;
    const [bw, bh] = turn ? [tall, w] : [w, tall];
    if (type === "vline")
      return {
        x: h === "left" ? a.x - gap - bw / 2 : h === "right" ? a.x + gap + bw / 2 : a.x,
        y: v === "top" ? 8 + bh / 2 : v === "bottom" ? view.h - 28 - bh / 2 : view.h / 2,
        angle,
      };
    const x0 = style.left ? 0 : Math.min(a.x, z.x);
    const x1 = style.right ? view.w : Math.max(a.x, z.x);
    const [y0, y1] = [Math.min(a.y, z.y), Math.max(a.y, z.y)];
    const beside = out && v === "middle"; // beside the box on the left or the right; otherwise above or below it
    return {
      x: beside ? (h === "left" ? x0 - gap - bw / 2 : x1 + gap + bw / 2) : h === "left" ? x0 + gap + bw / 2 : h === "right" ? x1 - gap - bw / 2 : (x0 + x1) / 2,
      y: v === "middle" ? (y0 + y1) / 2 : (v === "top") === out ? (out ? y0 : y1) - gap - bh / 2 : (out ? y1 : y0) + gap + bh / 2,
      angle,
    };
  }
  const [from, to] = type === "level" ? [{ x: 0, y: a.y }, { x: view.w - 90, y: a.y }] : a.x <= z.x ? [a, z] : [z, a];
  const long = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  const u = { x: (to.x - from.x) / long, y: (to.y - from.y) / long };
  if (from.x === to.x && from.y === to.y) u.x = 1;
  const up = { x: u.y, y: -u.x };
  const along = turn && type !== "level";
  // How far the text reaches in a direction: its own half size when it lies along the line, its shadow when it stays level.
  const half = (d: XY, own: number) => (along ? own : (Math.abs(d.x) * w + Math.abs(d.y) * tall) / 2);
  const s = h === "left" ? half(u, w / 2) + gap : h === "right" ? long - half(u, w / 2) - gap : long / 2;
  const side = v === "middle" ? 0 : (half(up, tall / 2) + gap) * (v === "top" ? 1 : -1);
  return { x: from.x + u.x * s + up.x * side, y: from.y + u.y * s + up.y * side, angle: along ? Math.atan2(u.y, u.x) : 0 };
}
