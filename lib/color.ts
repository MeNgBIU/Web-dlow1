// Small colour sums for the chart. Colours are written as #rrggbb.

/** The colour as #rrggbb, or null when it is not a hex colour. Accepts "#fff" and "2166EE" too. */
export function hex(v: unknown): string | null {
  const m = typeof v === "string" && /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(v.trim());
  if (!m) return null;
  const s = m[1].toLowerCase();
  return "#" + (s.length === 3 ? [...s].map((c) => c + c).join("") : s);
}
const parts = (c: string) => [1, 3, 5].map((i) => parseInt((hex(c) ?? "#808080").slice(i, i + 2), 16));

/** The same colour, partly see-through. 1 is solid. */
export const alpha = (c: string, a: number) => (hex(c) ?? "#808080") + Math.round(Math.min(1, Math.max(0, a)) * 255).toString(16).padStart(2, "0");
/** `k` of the second colour in the first one. */
export function mix(a: string, b: string, k: number) {
  const z = parts(b);
  return "#" + parts(a).map((v, i) => Math.round(v + (z[i] - v) * k).toString(16).padStart(2, "0")).join("");
}
/** Brightness as the eye sees it, from 0 to 1 (WCAG). */
function light(c: string) {
  const [r, g, b] = parts(c).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
/** From 1 (the same) to 21 (black on white). */
export function contrast(a: string, b: string) {
  const [x, y] = [light(a), light(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
export const isDark = (c: string) => contrast(c, "#ffffff") > contrast(c, "#000000");
