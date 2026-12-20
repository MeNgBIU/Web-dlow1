// Angle alignment: directions in steps of 45 degrees, as they look on the screen. Only pixels are calculated here. The engine turns the
// result into a time and a price once, when the person draws; a saved drawing is never turned again.
import type { XY } from "./drawingStyle.ts";

/** One of the eight directions from a fixed point: -1, 0 or 1 to the right and down. */
export type Way = { x: -1 | 0 | 1; y: -1 | 0 | 1 };
const sign = (n: number) => (n < 0 ? -1 : 1) as -1 | 1;

/** The direction (0, 45, 90 ... 315 degrees) nearest to the one from `a` to `p`. */
export function wayOf(a: XY, p: XY): Way {
  const eighth = Math.round(Math.atan2(p.y - a.y, p.x - a.x) / (Math.PI / 4));
  const round = (n: number) => (Math.round(n) || 0) as -1 | 0 | 1; // || 0: no negative zero
  return { x: round(Math.cos((eighth * Math.PI) / 4)), y: round(Math.sin((eighth * Math.PI) / 4)) };
}

/**
 * How far to go on a diagonal, to the side and down alike. A line ends at the place nearest to the pointer. A box goes as far as its
 * longer side, so the pointer stays on its edge.
 */
export function diagonal(a: XY, p: XY, box: boolean): { way: Way; far: number } {
  const [dx, dy] = [p.x - a.x, p.y - a.y];
  const way: Way = box ? { x: sign(dx), y: sign(dy) } : wayOf(a, p);
  return { way, far: box ? Math.max(Math.abs(dx), Math.abs(dy)) : Math.max(0, (dx * way.x + dy * way.y) / 2) };
}

/** Upright, or nearly: the second line of a channel then stands beside the first one, not above it. */
export const steep = (a: XY, b: XY) => Math.abs(b.x - a.x) <= Math.abs(b.y - a.y) * 0.1 && a.y !== b.y;

/** Where the second line of a channel starts when it goes through `p`: straight above or below the first anchor, or beside it. */
export function beside(a: XY, b: XY, p: XY): XY {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  if (steep(a, b)) return { x: p.x - (dx * (p.y - a.y)) / dy, y: a.y };
  return { x: a.x, y: p.y - (dx ? (dy * (p.x - a.x)) / dx : 0) };
}

/** The distance between the two lines of a channel. */
export function breadth(a: XY, b: XY, c: XY): number {
  const long = Math.hypot(b.x - a.x, b.y - a.y);
  return long ? Math.abs((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)) / long : Math.hypot(c.x - a.x, c.y - a.y);
}

/** Whether a point is in a channel, or at most `more` pixels from it. The lines may go on to one side or both. */
export function inChannel(p: XY, from: XY, to: XY, c: XY, a: XY, more: number): boolean {
  const u = { x: to.x - from.x, y: to.y - from.y };
  const o = { x: c.x - a.x, y: c.y - a.y };
  const area = u.x * o.y - u.y * o.x;
  if (Math.abs(area) < 1e-6) return false;
  const q = { x: p.x - from.x, y: p.y - from.y };
  const along = (q.x * o.y - q.y * o.x) / area;
  const across = (u.x * q.y - u.y * q.x) / area;
  const [l, w] = [more / Math.hypot(u.x, u.y), more / breadth(from, to, { x: from.x + o.x, y: from.y + o.y })];
  return along >= -l && along <= 1 + l && across >= -w && across <= 1 + w;
}

/** The part of an area that lies in the box from `lo` to `hi`. Its corners may be millions of pixels away on a small timeframe. */
export function cut(area: XY[], lo: XY, hi: XY): XY[] {
  let out = area;
  for (const [k, edge, keep] of [["x", lo.x, 1], ["x", hi.x, -1], ["y", lo.y, 1], ["y", hi.y, -1]] as const) {
    const from = out;
    out = [];
    from.forEach((q, i) => {
      const was = from.at(i - 1)!;
      const [now, then] = [(q[k] - edge) * keep >= 0, (was[k] - edge) * keep >= 0];
      if (now !== then) {
        const s = (edge - was[k]) / (q[k] - was[k]);
        out.push({ x: was.x + s * (q.x - was.x), y: was.y + s * (q.y - was.y), [k]: edge });
      }
      if (now) out.push(q);
    });
  }
  return out;
}

export type Oval = XY & { rx: number; ry: number };
/** An ellipse lies in the box between its two anchors. A circle has its centre in the first one and goes through the second. */
export function ovalOf(type: string, a: XY, z: XY): Oval {
  if (type !== "circle") return { x: (a.x + z.x) / 2, y: (a.y + z.y) / 2, rx: Math.abs(z.x - a.x) / 2, ry: Math.abs(z.y - a.y) / 2 };
  const r = Math.hypot(z.x - a.x, z.y - a.y);
  return { x: a.x, y: a.y, rx: r, ry: r };
}
export const inOval = (p: XY, o: Oval, more: number) => ((p.x - o.x) / (o.rx + more)) ** 2 + ((p.y - o.y) / (o.ry + more)) ** 2 <= 1;

/** The upper and the lower edge of a very large oval, for the part between two sides of the screen. */
export function arcs(o: Oval, left: number, right: number): [XY[], XY[]] {
  const [x0, x1] = [Math.max(left, o.x - o.rx), Math.min(right, o.x + o.rx)];
  if (x0 >= x1) return [[], []];
  const n = Math.max(48, Math.ceil((x1 - x0) / 4));
  const edge = (side: number) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const x = x0 + ((x1 - x0) * i) / n;
      return { x, y: o.y + side * o.ry * Math.sqrt(Math.max(0, 1 - ((x - o.x) / o.rx) ** 2)) };
    });
  return [edge(-1), edge(1)];
}
