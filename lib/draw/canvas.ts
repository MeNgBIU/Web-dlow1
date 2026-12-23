// Puts the parts of a drawing on the canvas. Only what lies on the screen is given to it: an end can be millions of pixels away.
import { arcs, cut } from "../align.ts";
import { clip } from "../chartTime.ts";
import { alpha } from "../color.ts";
import { opacityOf, wideOf, type Dash, type XY } from "../drawingStyle.ts";
import type { Drawing } from "../drawings.ts";
import { fontAt, inkOf, wordBox, type Env, type Part } from "./parts.ts";

const DASH: Record<Dash, (w: number) => number[]> = { solid: () => [], dashed: (w) => [4 + 2 * w, 3 + 2 * w], dotted: (w) => [0.1, 1.5 + 2 * w] };
const EDGE = 20; // so far outside the screen a line may go

export function paintParts(ctx: CanvasRenderingContext2D, d: Drawing, parts: Part[], e: Env, faint = false) {
  const ink = inkOf(d, e);
  const wide = wideOf(d.type, d.style);
  const whole = opacityOf(d.type, d.style) * (faint ? 0.35 : 1);
  const [right, bottom] = [e.w + EDGE, e.h + EDGE];
  const within = (v: number, max: number) => Math.min(max, Math.max(-EDGE, v));
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const pen = (p: { color?: string; width?: number; dash?: Dash | number[]; alpha?: number }) => {
    const w = p.width ?? wide;
    const dash = p.dash ?? d.style?.dash ?? "solid";
    ctx.globalAlpha = whole * (p.alpha ?? 1);
    ctx.lineWidth = w;
    ctx.setLineDash(typeof dash === "string" ? DASH[dash](w) : dash);
    ctx.strokeStyle = p.color ?? ink;
  };
  const segment = (a: XY, b: XY) => {
    const seen = clip(a.x, a.y, b.x, b.y, -EDGE, -EDGE, right, bottom);
    if (!seen) return;
    ctx.beginPath();
    ctx.moveTo(seen[0], seen[1]);
    ctx.lineTo(seen[2], seen[3]);
    ctx.stroke();
  };
  for (const p of parts) {
    switch (p.k) {
      case "line":
        pen(p);
        segment(p.a, p.b);
        break;
      case "path": {
        pen(p);
        if (p.fill) {
          const out = p.pts.some((q) => q.x < -EDGE || q.x > right || q.y < -EDGE || q.y > bottom);
          ctx.fillStyle = p.fill;
          ctx.beginPath();
          (out ? cut(p.pts, { x: -EDGE, y: -EDGE }, { x: right, y: bottom }) : p.pts).forEach((q, i) => ctx[i ? "lineTo" : "moveTo"](q.x, q.y));
          ctx.fill();
        }
        if (!p.line) break;
        let end: XY | null = null;
        ctx.beginPath();
        const pts = p.shut ? [...p.pts, p.pts[0]] : p.pts;
        for (let i = 1; i < pts.length; i++) {
          const seen = clip(pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y, -EDGE, -EDGE, right, bottom);
          if (!seen) continue;
          if (end?.x !== seen[0] || end?.y !== seen[1]) ctx.moveTo(seen[0], seen[1]);
          ctx.lineTo(seen[2], seen[3]);
          end = { x: seen[2], y: seen[3] };
        }
        if (end) ctx.stroke();
        break;
      }
      case "box": {
        if (Math.max(p.a.x, p.b.x) < 0 || Math.min(p.a.x, p.b.x) > e.w || Math.max(p.a.y, p.b.y) < 0 || Math.min(p.a.y, p.b.y) > e.h) break;
        pen(p);
        const [x, y] = [within(p.a.x, right), within(p.a.y, bottom)];
        const box = [x, y, within(p.b.x, right) - x, within(p.b.y, bottom) - y] as const;
        if (p.fill) {
          ctx.fillStyle = p.fill;
          ctx.fillRect(...box);
        }
        if (p.line) ctx.strokeRect(...box);
        break;
      }
      case "oval": {
        const o = p.o;
        if (o.x + o.rx < 0 || o.x - o.rx > e.w || o.y + o.ry < 0 || o.y - o.ry > e.h) break;
        pen(p);
        if (p.fill) ctx.fillStyle = p.fill;
        ctx.beginPath();
        if (Math.max(o.rx, o.ry) < 5e3) {
          ctx.ellipse(o.x, o.y, o.rx, o.ry, 0, 0, Math.PI * 2);
          if (p.fill) ctx.fill();
          ctx.stroke();
          break;
        }
        // Far bigger than the screen: only the part that can be seen.
        const edges = arcs(o, -EDGE, right);
        [...edges[0], ...[...edges[1]].reverse()].forEach((q, i) => ctx[i ? "lineTo" : "moveTo"](q.x, within(q.y, bottom)));
        if (p.fill) ctx.fill();
        for (const x of edges) for (let i = 1; i < x.length; i++) segment(x[i - 1], x[i]);
        break;
      }
      case "word": {
        if (p.x < -400 || p.x > e.w + 400 || p.y < -60 || p.y > e.h + 60) break;
        ctx.globalAlpha = whole * (p.alpha ?? 1);
        ctx.font = fontAt(p.size, p.bold);
        const b = p.bg || p.mid ? wordBox(p, e) : null;
        if (b && p.bg) {
          ctx.fillStyle = p.bg;
          ctx.beginPath();
          if (p.edge) ctx.roundRect(Math.round(b.x) + 0.5, Math.round(b.y) + 0.5, Math.round(b.w), Math.round(b.h), 4); // so a thin border is sharp
          else ctx.roundRect(b.x, b.y, b.w, b.h, 4);
          ctx.fill();
          if (p.edge) {
            ctx.setLineDash([]);
            ctx.lineWidth = 1;
            ctx.strokeStyle = p.edge;
            ctx.stroke();
          }
        }
        ctx.fillStyle = p.color ?? ink;
        if (b) b.lines.forEach((x, i) => ctx.fillText(x, b.x + b.px, b.y + b.py + b.size * (1.02 + i * 1.3)));
        else ctx.fillText(p.text, p.x, p.y);
        break;
      }
      case "label": {
        // Plain text, never HTML. A thin edge in the colour of the background keeps it readable over candles.
        ctx.save();
        ctx.globalAlpha = whole * p.alpha;
        ctx.font = p.font;
        ctx.translate(p.at.x, p.at.y);
        ctx.rotate(p.at.angle);
        if (p.bg) {
          ctx.fillStyle = p.bg;
          ctx.beginPath();
          ctx.roundRect(-p.w / 2 - 8, -p.h / 2 - 5, p.w + 16, p.h + 10, 5);
          ctx.fill();
        } else if (p.gap) {
          ctx.fillStyle = e.canvas; // a gap in the line, or it would strike the words through
          ctx.fillRect(-p.w / 2 - 4, -p.h / 2, p.w + 8, p.h);
        }
        ctx.setLineDash([]);
        ctx.lineWidth = 3;
        ctx.strokeStyle = alpha(e.canvas, 0.85);
        ctx.fillStyle = p.color;
        ctx.textAlign = p.side;
        const left = { left: -p.w / 2, center: 0, right: p.w / 2 }[p.side];
        for (const paint of p.bg ? (["fillText"] as const) : (["strokeText", "fillText"] as const)) p.lines.forEach((x, n) => ctx[paint](x, left, -p.h / 2 + p.size * (0.925 + n * 1.25)));
        ctx.restore();
        break;
      }
    }
  }
  ctx.restore();
}

/** The handles of a selected drawing. `soft`: it is only under the pointer. `big`: for a finger. */
export function paintGrips(ctx: CanvasRenderingContext2D, d: Drawing, grips: XY[], e: Env, soft = false, big = false) {
  ctx.save();
  ctx.globalAlpha = soft ? 0.55 : 1;
  ctx.setLineDash([]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = inkOf(d, e);
  ctx.fillStyle = e.canvas;
  for (const q of grips) {
    if (q.x < -EDGE || q.x > e.w + EDGE || q.y < -EDGE || q.y > e.h + EDGE) continue;
    ctx.beginPath();
    if (d.locked) ctx.rect(q.x - 3, q.y - 3, 6, 6);
    else ctx.arc(q.x, q.y, big ? 6 : 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}
/** A dashed frame: where the anchors of an ellipse belong, or around one of several chosen drawings. */
export function paintFrame(ctx: CanvasRenderingContext2D, a: XY, z: XY, ink: string, e: Env) {
  const [x0, x1] = [Math.min(a.x, z.x), Math.max(a.x, z.x)].map((v) => Math.min(e.w + EDGE, Math.max(-EDGE, v)));
  const [y0, y1] = [Math.min(a.y, z.y), Math.max(a.y, z.y)].map((v) => Math.min(e.h + EDGE, Math.max(-EDGE, v)));
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 4]);
  ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
  ctx.restore();
}
