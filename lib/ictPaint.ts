// Paints "Dlow ICT Liquidity & FVG" on the price pane. The gaps lie behind the candles, the levels and labels above them; the person's own
// drawings are above both. Nothing here can be clicked: the indicator never gets in the way of the drawing tools.
import { alpha } from "./color";
import { fmt } from "./data";
import type { Gap, IctResult, IctSettings, Level } from "./ict";

type XY = { x: number; y: number };
export type IctView = {
  w: number; // width of the price pane
  h: number;
  at: (t: number, p: number) => XY; // a moment and a price on the screen (any moment, also between candles)
  lastTime: number; // the newest candle
  digits: number;
};
const DASH = { solid: [], dashed: [5, 4], dotted: [1.5, 3] };

/** The part of a level or gap that is drawn: from its start to its end, or to the right edge while it is active and extended. */
function span(v: IctView, from: number, end: number | null, extend: boolean): [number, number] {
  const a = v.at(from, 0).x;
  const b = end !== null ? v.at(end, 0).x : extend ? v.w : v.at(v.lastTime, 0).x;
  return [a, b];
}

export function paintGaps(ctx: CanvasRenderingContext2D, r: IctResult, s: IctSettings, v: IctView) {
  ctx.save();
  for (const g of r.gaps) {
    if (!shown(g, s)) continue;
    const [x0, x1] = span(v, g.start, g.mitigated, s.extendZones);
    if (x1 < 0 || x0 > v.w) continue;
    const [yTop, yBottom] = [v.at(g.start, g.top).y, v.at(g.start, g.bottom).y];
    if (yBottom < 0 || yTop > v.h) continue;
    const color = g.way === "bull" ? s.bullColor : s.bearColor;
    const faint = g.mitigated !== null ? 0.5 : 1;
    const [left, right] = [Math.max(-2, x0), Math.min(v.w + 2, x1)];
    ctx.globalAlpha = 1;
    ctx.fillStyle = alpha(color, s.opacity * faint);
    ctx.fillRect(left, yTop, right - left, Math.max(1, yBottom - yTop));
    if (s.border) {
      ctx.strokeStyle = alpha(s.borderColor || color, 0.8 * faint);
      ctx.lineWidth = 1;
      ctx.setLineDash([]);
      ctx.strokeRect(left + 0.5, yTop + 0.5, right - left - 1, Math.max(1, yBottom - yTop) - 1);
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

export function paintLevels(ctx: CanvasRenderingContext2D, r: IctResult, s: IctSettings, v: IctView) {
  ctx.save();
  ctx.font = `600 ${s.labelSize}px Inter, system-ui, sans-serif`;
  ctx.textBaseline = "alphabetic";
  const used: { x: number; y: number }[] = []; // where labels already are, so two do not lie on each other
  const word = (text: string, x: number, y: number, color: string, side: "left" | "right") => {
    const w = ctx.measureText(text).width;
    const left = side === "right" ? x - w : x;
    if (left < 2 || left + w > v.w - 2 || y < s.labelSize || y > v.h - 2) return; // a word is shown whole or not at all
    if (used.some((u) => Math.abs(u.y - y) < s.labelSize + 3 && Math.abs(u.x - left) < w + 6)) return;
    used.push({ x: left, y });
    ctx.textAlign = "left";
    ctx.fillStyle = color;
    ctx.fillText(text, left, y);
  };
  for (const l of r.levels) {
    if (!(l.side === "bsl" ? s.bsl : s.ssl) || (l.consumed !== null && (s.hideConsumed || !s.history))) continue;
    const [x0, x1] = span(v, l.pivot, l.consumed, s.extendLevels);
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
    const name = l.count > 1 ? (l.side === "bsl" ? "EQH" : "EQL") : l.side.toUpperCase();
    const text = s.prices ? `${name} ${fmt(l.price, v.digits)}` : name;
    // Above a BSL line and below an SSL line, at its right end, so the label never covers the candles that made it.
    word(text, Math.min(v.w - 4, x1 - 4), l.side === "bsl" ? y - 3 : y + s.labelSize + 1, color, "right");
  }
  if (s.labels) {
    ctx.font = `600 ${Math.max(8, s.labelSize - 1)}px Inter, system-ui, sans-serif`;
    for (const g of r.gaps) {
      if (!shown(g, s) || g.mitigated !== null) continue;
      const [, x1] = span(v, g.start, g.mitigated, s.extendZones);
      const [yTop, yBottom] = [v.at(g.start, g.top).y, v.at(g.start, g.bottom).y];
      if (yBottom - yTop < s.labelSize + 2) continue; // a thin gap keeps its colour only: a word would stick out of it
      ctx.globalAlpha = 0.9;
      // At the right end of the box, where no candle covers it.
      word("FVG", Math.min(v.w - 4, x1 - 4), yTop + s.labelSize, g.way === "bull" ? s.bullColor : s.bearColor, "right");
    }
  }
  ctx.restore();
}

const shown = (g: Gap, s: IctSettings) => (g.way === "bull" ? s.bull : s.bear) && (g.mitigated === null || (s.history && !s.hideMitigated));
export const countShown = (r: IctResult, s: IctSettings) => ({
  levels: r.levels.filter((l: Level) => (l.side === "bsl" ? s.bsl : s.ssl) && (l.consumed === null || (s.history && !s.hideConsumed))).length,
  gaps: r.gaps.filter((g) => shown(g, s)).length,
});
