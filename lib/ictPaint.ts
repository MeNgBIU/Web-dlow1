// Paints "Dlow ICT Liquidity & FVG" on the price pane: what it is given, which is what `ictVisible` chose to show (lib/ict.ts). The gaps lie behind the candles, the levels and labels above them; the person's own
// drawings are above both. Nothing here can be clicked: the indicator never gets in the way of the drawing tools.
import { alpha } from "./color.ts";
import { fmt } from "./data.ts";
import type { Gap, IctResult, IctSettings } from "./ict.ts";

type XY = { x: number; y: number };
/** What a painter needs to know about the part of the chart on screen. */
export type PaintView = {
  w: number; // width of the price pane
  h: number;
  at: (t: number, p: number) => XY; // a moment and a price on the screen (any moment, also between candles)
  lastTime: number; // the newest candle
  step: number; // seconds of one bar, for the bars past the newest candle
  digits: number;
};
const DASH = { solid: [], dashed: [5, 4], dotted: [1.5, 3] };

/** Where a level or gap ends on the screen: where it was taken or filled; while active, `extendBars` bars past the newest candle (or at
 *  it). Liquidity lines and gaps end at the same place, and never run to the edge of the chart by themselves. */
const endOf = (v: PaintView, s: IctSettings, ended: number | null, extend: boolean) => v.at(ended ?? v.lastTime + (extend ? s.extendBars * v.step : 0), 0).x;

export function paintGaps(ctx: CanvasRenderingContext2D, r: IctResult, s: IctSettings, v: PaintView) {
  ctx.save();
  for (const g of r.gaps) {
    if (!shown(g, s)) continue;
    const [x0, x1] = [v.at(g.start, 0).x, endOf(v, s, g.mitigated, s.extendZones)];
    if (x1 < 0 || x0 > v.w) continue;
    // The exact prices of the gap; only the screen place changes with zoom and scroll.
    const [yTop, yBottom] = [v.at(g.start, g.top).y, v.at(g.start, g.bottom).y];
    if (yBottom < 0 || yTop > v.h) continue;
    const color = g.way === "bull" ? s.bullColor : s.bearColor;
    const faint = g.mitigated !== null ? 0.5 : 1;
    const [left, right] = [Math.max(-2, x0), Math.min(v.w + 2, x1)];
    ctx.globalAlpha = 1;
    ctx.fillStyle = alpha(color, s.opacity * faint);
    ctx.fillRect(left, yTop, right - left, Math.max(1, yBottom - yTop));
    if (s.border) {
      // 1 px, solid, in the colour of the gap (or its own colour); fainter once filled.
      ctx.globalAlpha = faint;
      ctx.strokeStyle = s.borderColor || color;
      ctx.lineWidth = 1;
      ctx.setLineDash([]);
      ctx.strokeRect(Math.round(left) + 0.5, Math.round(yTop) + 0.5, Math.round(right - left) - 1, Math.max(1, Math.round(yBottom - yTop) - 1));
      ctx.globalAlpha = 1;
    }
    if (s.mid) {
      const y = Math.round(v.at(g.start, g.mid).y) + 0.5;
      ctx.strokeStyle = alpha(color, 0.75 * faint);
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(left, y);
      ctx.lineTo(right, y);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function paintLevels(ctx: CanvasRenderingContext2D, r: IctResult, s: IctSettings, v: PaintView) {
  ctx.save();
  ctx.font = `600 ${s.labelSize}px Inter, system-ui, sans-serif`;
  const used: { left: number; right: number; top: number; bottom: number }[] = []; // the boxes of the labels already painted
  /** A word that ends at x (`right`) or starts there. `base`: y is the bottom of the word ("bottom"), its top ("top"), or its baseline. */
  const word = (text: string, x: number, y: number, color: string, side: "left" | "right", base: CanvasTextBaseline = "alphabetic", size = s.labelSize) => {
    const w = ctx.measureText(text).width;
    const left = side === "right" ? x - w : x;
    const top = base === "top" ? y : base === "middle" ? y - size / 2 : y - size;
    if (left < 2 || left + w > v.w - 2 || top < 0 || top + size > v.h - 2) return; // a word is shown whole or not at all
    // Two words never lie on each other: the boxes, with 1 px around them, must not meet. When they would, the word painted first stays
    // (Buyside and Sell Side before "FVG").
    const box = { left: left - 1, right: left + w + 1, top: top - 1, bottom: top + size + 1 };
    if (used.some((u) => u.left < box.right && box.left < u.right && u.top < box.bottom && box.top < u.bottom)) return;
    used.push(box);
    ctx.textAlign = "left";
    ctx.textBaseline = base;
    ctx.fillStyle = color;
    ctx.fillText(text, left, y);
  };
  for (const l of r.levels) {
    if (!(l.side === "bsl" ? s.bsl : s.ssl)) continue;
    // An active line ends `extendBars` bars past the newest candle (or at it); a taken one at the candle that took it.
    const [x0, x1] = [v.at(l.pivot, 0).x, endOf(v, s, l.consumed, s.extendLevels)];
    if (x1 < 0 || x0 > v.w) continue;
    const y = Math.round(v.at(l.pivot, l.price).y) + (s.width % 2 ? 0.5 : 0);
    if (y < -2 || y > v.h + 2) continue;
    const color = l.side === "bsl" ? s.bslColor : s.sslColor;
    const faint = l.consumed !== null ? 0.45 : 1;
    ctx.globalAlpha = faint;
    ctx.strokeStyle = color;
    ctx.lineWidth = s.width;
    ctx.setLineDash(DASH[s.dash]);
    ctx.beginPath();
    ctx.moveTo(Math.max(-2, x0), y);
    ctx.lineTo(Math.min(v.w + 2, x1), y);
    ctx.stroke();
    if (l.consumed !== null) continue; // a level that was taken keeps its faint line, without a word on the candles
    const name = (l.side === "bsl" ? "Buyside" : "Sell Side") + (l.count > 1 ? (l.side === "bsl" ? " (EQH)" : " (EQL)") : "");
    const text = s.prices ? `${name} ${fmt(l.price, v.digits)}` : name;
    // Right-aligned at the end of its line (at the right edge only while that end is past it): Buyside 5 px above the line, Sell Side
    // 5 px below it. No background; the colour of the line.
    word(text, Math.min(v.w - 4, x1), l.side === "bsl" ? y - 5 : y + 5, color, "right", l.side === "bsl" ? "bottom" : "top");
  }
  if (s.labels) {
    // "FVG" inside the box: right-aligned 5 px from its right side, in the middle of its height, 500 weight, in the gap's colour.
    // Left out when the box is too small to hold it.
    const size = s.fvgLabelSize;
    ctx.font = `500 ${size}px Inter, system-ui, sans-serif`;
    const wide = ctx.measureText("FVG").width;
    for (const g of r.gaps) {
      if (!shown(g, s) || g.mitigated !== null) continue;
      const [x0, x1] = [v.at(g.start, 0).x, endOf(v, s, g.mitigated, s.extendZones)];
      const [yTop, yBottom] = [v.at(g.start, g.top).y, v.at(g.start, g.bottom).y];
      const right = Math.min(v.w, x1);
      if (yBottom - yTop < size + 4 || right - Math.max(0, x0) < wide + 10) continue;
      ctx.globalAlpha = 1;
      word("FVG", right - 5, (yTop + yBottom) / 2, g.way === "bull" ? s.bullColor : s.bearColor, "right", "middle", size);
    }
  }
  ctx.restore();
}

const shown = (g: Gap, s: IctSettings) => (g.way === "bull" ? s.bull : s.bear);
