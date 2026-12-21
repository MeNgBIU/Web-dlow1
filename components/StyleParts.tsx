"use client";
// Small parts of all the settings of the chart: colours, opacity, kinds of lines.
import { RotateCcw } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { hex } from "@/lib/color";
import { load, save } from "@/lib/data";
import type { Drawing } from "@/lib/drawings";
import { CAN, wideOf, WIDTHS, type Dash } from "@/lib/drawingStyle";
import type { T } from "./ui";

const PALETTE = [
  "#ffffff", "#e2e8f0", "#b4bfcd", "#8593a6", "#5b6b80", "#37465a", "#1b2738", "#000000",
  "#ec4759", "#f2762e", "#e8a221", "#2f9e5b", "#099575", "#1597c4", "#2166ee", "#865ce0",
  "#f7a8b1", "#fbc08f", "#f6d58a", "#9fdcb4", "#8fdccb", "#98d8ee", "#a3c4fb", "#cdb8f7",
  "#8f1d2c", "#93400f", "#7d5506", "#17602f", "#055643", "#0b5a78", "#173f97", "#4c2b92",
];

export function Opacity({ label, value, change, min = 0 }: { label: string; value: number; change: (v: number) => void; min?: number }) {
  return (
    <label className="setrow setrange">
      <span>{label}</span>
      <input type="range" min={min * 100} max={100} step={5} value={Math.round(value * 100)} onChange={(e) => change(+e.target.value / 100)} />
      <output>{Math.round(value * 100)}%</output>
    </label>
  );
}

function lastColors(who: string): string[] {
  const list = load<unknown>("colors:" + who, []);
  return Array.isArray(list) ? list.flatMap((c) => hex(c) ?? []).slice(0, 8) : [];
}
/** Ready colours, a colour by its number, and the ones used last. `who`: each person has their own last colours. */
export function ColorPanel({ t, who, value, change }: { t: T; who: string; value: string; change: (c: string) => void }) {
  const [recent, setRecent] = useState(() => lastColors(who));
  const [typed, setTyped] = useState(value);
  useEffect(() => setTyped(value), [value]);
  const take = (c: string) => {
    const next = [c, ...lastColors(who).filter((x) => x !== c)].slice(0, 8);
    setRecent(next);
    save("colors:" + who, next);
    change(c);
  };
  const dots = (list: string[]) =>
    list.map((c) => <button key={c} type="button" className="colordot" aria-label={c} title={c} aria-pressed={c === value} style={{ background: c }} onClick={() => take(c)} />);
  const wrong = !hex(typed);
  return (
    <div className="colorpanel">
      <div className="dots">{dots(PALETTE)}</div>
      {!!recent.length && (
        <>
          <small>{t("បានប្រើថ្មីៗ", "Recently used")}</small>
          <div className="dots recent">{dots(recent)}</div>
        </>
      )}
      <label className="hexrow">
        <span>HEX</span>
        <input
          value={typed}
          maxLength={7}
          spellCheck={false}
          autoComplete="off"
          aria-label="HEX"
          aria-invalid={wrong}
          onChange={(e) => {
            setTyped(e.target.value);
            const c = e.target.value.replace("#", "").length === 6 && hex(e.target.value);
            if (c) take(c);
          }}
          onKeyDown={(e) => {
            const c = e.key === "Enter" && hex(typed);
            if (c) e.preventDefault(), take(c);
          }}
          onBlur={() => (wrong ? setTyped(value) : hex(typed) !== value && take(hex(typed)!))}
        />
        <i style={{ background: hex(typed) ?? value }} />
      </label>
    </div>
  );
}

type Swatch = { label: string; value: string; change: (c: string) => void };
/** A row with one or more colours. The one that is clicked opens below the row. */
export function Colors({ t, who, label, items, side, off = false }: { t: T; who: string; label: ReactNode; items: Swatch[]; side?: ReactNode; off?: boolean }) {
  const [open, setOpen] = useState(-1);
  const now = off ? undefined : items[open];
  return (
    <div className="colorset">
      <div className="setrow">
        <span>{label}</span>
        {side}
        {items.map((x, i) => (
          <button key={x.label} type="button" className="swatch" aria-label={x.label} title={x.label} aria-expanded={open === i && !off} disabled={off} onClick={() => setOpen(open === i ? -1 : i)}>
            <i style={{ background: x.value }} />
          </button>
        ))}
      </div>
      {now && <ColorPanel key={open} t={t} who={who} value={now.value} change={now.change} />}
    </div>
  );
}

export const Line = ({ dash = "solid", width = 2 }: { dash?: Dash; width?: number }) => (
  <svg width="30" height="16" viewBox="0 0 30 16" aria-hidden="true">
    <path d="M3 8h24" stroke="currentColor" strokeWidth={width} strokeLinecap={dash === "dotted" ? "round" : "butt"} strokeDasharray={{ solid: undefined, dashed: "6 4", dotted: `0.1 ${width + 3}` }[dash]} fill="none" />
  </svg>
);
export const DASHES: Dash[] = ["solid", "dashed", "dotted"];
export const dashName = (t: T, d: Dash) => ({ solid: t("បន្ទាត់ពេញ", "Solid"), dashed: t("ដាច់ៗ", "Dashed"), dotted: t("ចុចៗ", "Dotted") })[d];
/** The button that is marked when nobody has chosen a width: the nearest one. */
export const widthOf = (d: Drawing) => d.style?.width ?? (CAN[d.type]?.levels || d.type === "gannfan" ? 1 : Math.round(wideOf(d.type)));
export const widthsOf = (type: string) => (type === "marker" ? [6, 10, 14, 20, 28] : WIDTHS);
/** A drawing as its tool makes it: without a look of its own. */
export const plain = ({ style, label, levels, ...d }: Drawing): Drawing => d;

export const kept = (t: T, who: string) => (who === "guest" ? t("រក្សាទុកក្នុង Browser នេះ។", "Kept in this browser.") : t("រក្សាទុកក្នុងគណនីរបស់អ្នក។", "Kept in your account."));
export const Reset = ({ t, click }: { t: T; click: () => void }) => (
  <button type="button" className="btn-flat" onClick={click}>
    <RotateCcw size={17} />
    {t("កំណត់ដូចដើម", "Reset to default")}
  </button>
);

