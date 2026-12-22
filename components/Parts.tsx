"use client";
// Small pieces shared by News, the Economic Calendar and the P&L Calendar.
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { useEffect, useId, useState, useSyncExternalStore, type ReactNode } from "react";
import { load } from "@/lib/data";
import { zoneOf } from "@/lib/econView";
import { KH_TZ, zoneParts } from "@/lib/time";
import { useSlide } from "./motion";
import type { T } from "./ui";

/** Whether a CSS media query matches now. */
export function useMedia(query: string) {
  return useSyncExternalStore(
    (changed) => {
      const m = matchMedia(query);
      m.addEventListener("change", changed);
      return () => m.removeEventListener("change", changed);
    },
    () => matchMedia(query).matches,
    () => false,
  );
}

/** One choice out of a few, always visible. */
export function Segments<V extends string>({ label, value, change, choices }: { label: string; value: V; change: (v: V) => void; choices: readonly (readonly [V, ReactNode])[] }) {
  const box = useSlide<HTMLDivElement>('[aria-pressed="true"]', value);
  return (
    <div className="segments" role="group" aria-label={label} ref={box}>
      {choices.map(([v, text]) => (
        // data-text keeps room for the bold text, so choosing one does not push the others aside.
        <button key={v} type="button" aria-pressed={value === v} data-text={typeof text === "string" ? text : undefined} onClick={() => change(v)}>
          {text}
        </button>
      ))}
    </div>
  );
}

/** A section that stays closed until it is wanted. */
export function Fold({ title, side, children }: { title: ReactNode; side?: ReactNode; children: ReactNode }) {
  return (
    <details className="fold">
      <summary>
        <h2>{title}</h2>
        {side && <small>{side}</small>}
        <ChevronDown size={19} />
      </summary>
      <div className="foldbody">{children}</div>
    </details>
  );
}

/** The one button that opens the filters, and its panel. `count` is how many are in use. */
export function useFilters(t: T, count: number, clear: () => void) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return {
    button: (
      <button type="button" className={"outline filterbutton" + (count ? " on" : "")} aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        <SlidersHorizontal size={17} />
        {t("តម្រង", "Filters")}
        {count > 0 && <b>{count}</b>}
      </button>
    ),
    panel: (children: ReactNode) => (
      <div className="filters" id={id} hidden={!open}>
        {children}
        {count > 0 && (
          <button type="button" className="btn-flat" onClick={clear}>
            {t("សម្អាតតម្រង", "Clear filters")}
          </button>
        )}
      </div>
    ),
  };
}

/** Buttons that can each be on or off. Nothing chosen means everything is shown; `all` is the text of a button that says so. */
export function Chips({ label, all, chosen, change, choices }: { label: string; all?: string; chosen: string[]; change: (v: string[]) => void; choices: [string, ReactNode][] }) {
  return (
    <div className="chips" role="group" aria-label={label}>
      <small>{label}</small>
      {all && (
        <button type="button" aria-pressed={!chosen.length} onClick={() => change([])}>
          {all}
        </button>
      )}
      {choices.map(([v, text]) => (
        <button key={v} type="button" aria-pressed={chosen.includes(v)} onClick={() => change(chosen.includes(v) ? chosen.filter((x) => x !== v) : [...chosen, v])}>
          {text}
        </button>
      ))}
    </div>
  );
}

/** Grey rows of about the final height while data loads, so the page does not jump. */
export const Waiting = ({ t, rows = 3 }: { t: T; rows?: number }) => (
  <div className="waiting" role="status" aria-label={t("កំពុងផ្ទុក…", "Loading…")}>
    {Array.from({ length: rows }, (_, i) => (
      <i key={i} />
    ))}
  </div>
);

// Browsers often come without Khmer date names and fall back to English, so they are written here.
const WEEKDAYS = "អាទិត្យ ចន្ទ អង្គារ ពុធ ព្រហស្បតិ៍ សុក្រ សៅរ៍".split(" ");
export const MONTHS_KM = "មករា កុម្ភៈ មីនា មេសា ឧសភា មិថុនា កក្កដា សីហា កញ្ញា តុលា វិច្ឆិកា ធ្នូ".split(" ");

/** The time zone economic events are shown in: Cambodia, or the one chosen on the Economic Calendar in this browser. */
export const eventZone = () => zoneOf(load<unknown>("econ-zone", ""));

/** A date for reading, e.g. "19 Dec", "Sat 19 Dec" or "Saturday 19 December 2026". In Cambodia, unless another zone is given. */
export const dayName = (t: T, ms: number, size: "day" | "short" | "long" = "short", tz = KH_TZ) => dateName(t, zoneParts(ms, tz).date, size);
export function dateName(t: T, date: string, size: "day" | "short" | "long" = "short") {
  const [y, m, d] = date.split("-").map(Number);
  const at = new Date(Date.UTC(y, m - 1, d));
  const en = (o: Intl.DateTimeFormatOptions) => at.toLocaleDateString("en-GB", { timeZone: "UTC", ...o });
  if (size === "day") return t(`${d} ${MONTHS_KM[m - 1]}`, `${d} ${en({ month: "short" })}`);
  return t(`${WEEKDAYS[at.getUTCDay()]} ${d} ${MONTHS_KM[m - 1]}`, `${en({ weekday: size })} ${d} ${en({ month: size })}`) + (size === "long" ? " " + y : "");
}

const DAY = 864e5;
/** Time left until a release. Only this text is redrawn each second, not the whole calendar. */
export function Countdown({ t, to, done }: { t: T; to: number; done: () => void }) {
  const [now, setNow] = useState(() => Date.now());
  const over = now >= to;
  useEffect(() => {
    if (over) {
      done();
      return;
    }
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [to, over]);
  const left = Math.max(0, to - now);
  const two = (n: number) => String(Math.floor(n)).padStart(2, "0");
  return (
    <b className="countdown">
      {left >= DAY && Math.floor(left / DAY) + t("ថ្ងៃ ", "d ")}
      {two((left % DAY) / 36e5)}:{two((left % 36e5) / 6e4)}:{two((left % 6e4) / 1e3)}
    </b>
  );
}
