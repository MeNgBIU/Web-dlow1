// Angle alignment: directions on the screen in steps of 45 degrees, and the shapes that came with it. Pixels only, no prices.
import assert from "node:assert/strict";
import { test } from "node:test";
import { arcs, beside, breadth, cut, diagonal, inChannel, inOval, ovalOf, steep, wayOf } from "../lib/align.ts";
import { Drawings, carry, handlesOf, type Drawing } from "../lib/drawings.ts";
import { CAN, labelPlace } from "../lib/drawingStyle.ts";

const A = { x: 300, y: 200 };
const at = (degrees: number, far = 100) => ({ x: A.x + far * Math.cos((degrees * Math.PI) / 180), y: A.y - far * Math.sin((degrees * Math.PI) / 180) }); // degrees as a person counts them: up is 90
const near = (a: number, b: number, what = "") => assert.ok(Math.abs(a - b) < 1e-6, `${what} ${a} is not ${b}`);

test("every direction goes to the nearest of 0, 45, 90, 135, 180, 225, 270 and 315 degrees", () => {
  const ways = { 0: [1, 0], 45: [1, -1], 90: [0, -1], 135: [-1, -1], 180: [-1, 0], 225: [-1, 1], 270: [0, 1], 315: [1, 1] };
  for (let d = 0; d < 360; d++) {
    if (d % 45 === 22 || d % 45 === 23) continue; // beside the border between two of them
    const step = (Math.round(d / 45) * 45) % 360;
    assert.deepEqual(Object.values(wayOf(A, at(d))), ways[step as keyof typeof ways], d + " degrees");
  }
  assert.deepEqual([wayOf(A, at(22)).y, wayOf(A, at(23)).y], [0, -1]);
  assert.ok(Object.values(wayOf(A, at(180))).every((n) => !Object.is(n, -0)), "no negative zero");
});

test("a line ends at the place nearest to the pointer; a box keeps the pointer on its edge and has equal sides", () => {
  for (const d of [30, 45, 60, 130, 220, 300]) {
    const p = at(d);
    const { way, far } = diagonal(A, p, false);
    const end = { x: A.x + way.x * far, y: A.y + way.y * far };
    near((p.x - end.x) * way.x + (p.y - end.y) * way.y, 0, "at a right angle to the line");
  }
  for (const [x, y] of [[80, 30], [-20, 90], [-70, -10], [5, -60], [40, 0], [0, 40]]) {
    const { way, far } = diagonal(A, { x: A.x + x, y: A.y + y }, true);
    assert.equal(far, Math.max(Math.abs(x), Math.abs(y)));
    assert.ok(way.x && way.y && way.x * x >= 0 && way.y * y >= 0, "towards the pointer");
  }
});

test("a channel: the second line goes through the pointer, above or below; beside the first one when that is upright", () => {
  const B = { x: 500, y: 100 };
  const p = { x: 420, y: 260 };
  const c = beside(A, B, p);
  assert.equal(c.x, A.x);
  near(((p.x - c.x) * (B.y - A.y)) / (B.x - A.x), p.y - c.y, "the pointer is on the second line");
  assert.deepEqual(beside(A, { x: 500, y: 200 }, p), { x: 300, y: 260 });
  const up = { x: 300, y: 50 };
  assert.equal(steep(A, up), true);
  assert.deepEqual(beside(A, up, p), { x: 420, y: 200 });
  near(breadth(A, up, { x: 420, y: 200 }), 120);
  near(breadth(A, { x: 400, y: 100 }, { x: 300, y: 300 }), 100 / Math.SQRT2);
  assert.equal(steep(A, A), false);
  assert.equal(Number.isFinite(beside(A, A, p).y), true);
});

test("a click finds a channel between its lines, an ellipse inside its curve, and neither of them outside", () => {
  const [B, C] = [{ x: 500, y: 200 }, { x: 300, y: 300 }];
  assert.deepEqual([[400, 250], [310, 296], [400, 195], [400, 180], [250, 250], [400, 320]].map(([x, y]) => inChannel({ x, y }, A, B, C, A, 7)), [true, true, true, false, false, false]);
  const o = ovalOf("ellipse", { x: 100, y: 100 }, { x: 300, y: 200 });
  assert.deepEqual(o, { x: 200, y: 150, rx: 100, ry: 50 });
  assert.deepEqual([[200, 150], [298, 150], [104, 104], [200, 210]].map(([x, y]) => inOval({ x, y }, o, 6)), [true, true, false, false]);
  assert.deepEqual(ovalOf("circle", { x: 10, y: 10 }, { x: 40, y: 50 }), { x: 10, y: 10, rx: 50, ry: 50 });
});

test("far bigger than the screen: only the part on screen is painted", () => {
  const [lo, hi] = [{ x: -20, y: -20 }, { x: 1000, y: 600 }];
  const area = cut([{ x: -4e6, y: 100 }, { x: 5e6, y: 100 }, { x: 5e6, y: 400 }, { x: -4e6, y: 400 }], lo, hi);
  assert.deepEqual([Math.min(...area.map((q) => q.x)), Math.max(...area.map((q) => q.x)), Math.min(...area.map((q) => q.y)), Math.max(...area.map((q) => q.y))], [-20, 1000, 100, 400]);
  assert.deepEqual(cut([{ x: 2e3, y: 0 }, { x: 3e3, y: 0 }, { x: 3e3, y: 50 }], lo, hi), []);
  const [top, bottom] = arcs({ x: 0, y: 2e6, rx: 2e6, ry: 2e6 }, -20, 1000);
  assert.ok(top.length < 400 && top.every((q) => q.x >= -20 && q.x <= 1000 && q.y >= -1e-6 && q.y < 1) && bottom.every((q) => q.y > 3.9e6));
  assert.deepEqual(arcs({ x: -900, y: 0, rx: 100, ry: 100 }, -20, 1000), [[], []]);
});

test("the new shapes are kept like the others; the second line of a channel goes with its first anchor", () => {
  const items = new Map<string, string>();
  const store = { getItem: (k: string) => items.get(k) ?? null, setItem: (k: string, v: string) => void items.set(k, v) };
  const scope = { workspace: "ana", source: "S", symbol: "X" };
  const points = [{ t: 1000, p: 10.123456 }, { t: 5000, p: 12 }, { t: 1000, p: 8.5 }];
  const list: Drawing[] = [
    { id: "a", type: "channel", color: "#099575", points },
    { id: "b", type: "ellipse", color: "#099575", points: points.slice(0, 2) },
    { id: "c", type: "circle", color: "#099575", points: points.slice(0, 2) },
  ];
  new Drawings(scope, store).change(list);
  const again = new Drawings(scope, store);
  assert.deepEqual(again.list, list);
  items.set(again.key, JSON.stringify({ v: 3, drawings: [{ ...list[0], points: points.slice(0, 2) }, list[1]] }));
  assert.deepEqual(new Drawings(scope, store).list, [list[1]], "a channel without its third anchor cannot be drawn");
  assert.deepEqual(handlesOf(list[0]), [0, 1, 2]);
  assert.deepEqual(handlesOf({ type: "brush", points: [...points, ...points] }), [0, 5]);
  const moved = carry(points, { t: 3000, p: 20 });
  assert.equal(moved.t, 3000);
  near(moved.p, 20 - 1.623456);
  assert.equal(carry([points[0], points[1], { t: 4000, p: points[0].p }], { t: 2000, p: 3.3 }).p, 3.3, "a level offset stays exactly level");
});

test("only the tools that were asked for follow the alignment; a text has its place in the new shapes", () => {
  for (const k of ["arrow", "channel", "circle", "ellipse", "ray", "rect", "trend", "extended", "triangle", "polyline"]) assert.ok(CAN[k].align, k);
  for (const k of ["level", "vline", "fib", "brush", "text", "measure", "long", "vwap"]) assert.ok(!CAN[k].align, k);
  const [size, view] = [{ w: 40, h: 16 }, { w: 1000, h: 600 }];
  const [a, z] = [{ x: 100, y: 100 }, { x: 300, y: 200 }];
  for (const type of ["ellipse", "circle"]) assert.deepEqual(labelPlace(type, undefined, a, z, size, view), { x: 200, y: 150, angle: 0 });
  assert.ok(labelPlace("channel", undefined, a, z, size, view).angle > 0);
});
