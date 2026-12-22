// What the Economic Calendar shows: days, time zones, filters and states. Only facts from the sources; a missing figure stays missing.
import type { EconEvent } from "./newsView.ts";
import { addDays, KH_TZ, khWeekStart, offsetName, zoneDayStart, zoneParts } from "./time.ts";

type Words = (km: string, en: string) => string;
const DAY = 864e5;

// ---------- time zones ----------

/** What can be chosen. "local" is the zone of the browser. */
export const ZONES: [key: string, km: string, en: string][] = [
  [KH_TZ, "កម្ពុជា", "Cambodia"],
  ["UTC", "UTC", "UTC"],
  ["local", "ម៉ោងឧបករណ៍នេះ", "This device"],
  ["Europe/London", "ឡុងដ៍", "London"],
  ["America/New_York", "ញូវយ៉ក", "New York"],
  ["Asia/Tokyo", "តូក្យូ", "Tokyo"],
];
/** A saved choice as a key of ZONES. Anything unknown is Cambodia. */
export const zoneKey = (saved: unknown): string => ZONES.find(([k]) => k === saved)?.[0] ?? KH_TZ;
/** The IANA zone of a saved choice. */
export function zoneOf(saved: unknown): string {
  const key = zoneKey(saved);
  return key === "local" ? Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC" : key;
}
/** "Cambodia (UTC+7)". The offset is the one in force at `ms`, so London is UTC+0 in winter and UTC+1 in summer. */
export function zoneName(t: Words, tz: string, ms: number, key = tz): string {
  const zone = ZONES.find(([k]) => k === key);
  return tz === "UTC" && key === "UTC" ? "UTC" : `${zone ? t(zone[1], zone[2]) : tz} (${offsetName(ms, tz)})`;
}

// ---------- the days shown ----------

export type Period = "today" | "tomorrow" | "week" | "next" | "custom";
/** First and last day shown, both included, as "YYYY-MM-DD". */
export type Days = [first: string, last: string];
export const MAX_DAYS = 56; // with the margin of `askRange` this stays inside the server's 62 days

export function periodDays(period: Exclude<Period, "custom">, today: string): Days {
  if (period === "today") return [today, today];
  if (period === "tomorrow") return [addDays(today, 1), addDays(today, 1)];
  const monday = khWeekStart(addDays(today, period === "next" ? 7 : 0));
  return [monday, addDays(monday, 6)];
}
/** The name of these days, or "custom" when they have none. */
export const periodOf = (days: Days, today: string): Period =>
  (["today", "tomorrow", "week", "next"] as const).find((p) => periodDays(p, today).join() === days.join()) ?? "custom";

const dayCount = ([first, last]: Days) => Math.round((Date.parse(last) - Date.parse(first)) / DAY) + 1;
/** Why these days cannot be shown, or null when they can. */
export function daysProblem(days: Days): "date" | "order" | "long" | null {
  if (!days.every((d) => /^20\d{2}-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(d)))) return "date";
  const n = dayCount(days);
  return n < 1 ? "order" : n > MAX_DAYS ? "long" : null;
}
/** The same number of days, before (-1) or after (1). */
export const stepDays = (days: Days, by: 1 | -1): Days => days.map((d) => addDays(d, by * dayCount(days))) as Days;
/** The time to ask the server for. A day wider on both sides: a date without a time belongs to its day at the source. */
export const askRange = ([first, last]: Days, tz: string): [number, number] => [zoneDayStart(first, tz) - DAY, zoneDayStart(addDays(last, 1), tz) + DAY];

/** The day an event is listed under. A date without a time stays the date the source gave, in every zone. */
export const eventDay = (e: Pick<EconEvent, "starts" | "tentative" | "sourceLocal">, tz: string) => (e.tentative ? e.sourceLocal.slice(0, 10) : zoneParts(e.starts, tz).date);

// ---------- events ----------

const RANK = { high: 0, medium: 1, low: 2 };
/** Every release once, by time and then by impact. */
export function tidyEvents(events: EconEvent[]): EconEvent[] {
  const once = new Map<string, EconEvent>();
  for (const e of events) {
    const key = [e.currency, e.title.toLowerCase(), e.starts, e.refPeriod].join("|");
    if (!once.has(key)) once.set(key, e);
  }
  return [...once.values()].sort((a, b) => a.starts - b.starts || RANK[a.impact] - RANK[b.impact]);
}

/**
 * upcoming   the time is set and still to come
 * tentative  only the date is known
 * released   the source has published the figure
 * waiting    the time has passed and the figure has not arrived (late at the source, or not read yet)
 * past       the time has passed; this source sends no figures, so nothing more is known
 */
export type EventState = "upcoming" | "tentative" | "released" | "waiting" | "past";
export function stateOf(e: Pick<EconEvent, "starts" | "tentative" | "actual" | "metric">, now: number): EventState {
  if (e.tentative) return e.starts + DAY > now ? "tentative" : "past";
  if (e.starts > now) return "upcoming";
  return e.actual !== null ? "released" : e.metric ? "waiting" : "past";
}

/** The next event with a set time. Expects `tidyEvents` order. */
export const nextEvent = (events: EconEvent[], now: number) => events.find((e) => !e.tentative && e.starts > now);
/** The next high-impact events, those with only a date included. */
export const nextHigh = (events: EconEvent[], now: number, count = 5) => events.filter((e) => e.impact === "high" && ["upcoming", "tentative"].includes(stateOf(e, now))).slice(0, count);

/** What traders call these releases, beside the official title. */
const ALSO: Record<string, string> = {
  fomc: "interest rate decision federal funds rate fed",
  "fomc-press": "interest rate powell fed",
  "fomc-minutes": "interest rate fed",
  beige: "fed economy",
  gdp: "gdp gross domestic product growth",
  pce: "pce inflation personal consumption expenditures price index spending",
  trade: "trade balance deficit exports imports",
  cpi: "cpi consumer price index inflation",
  ppi: "ppi producer price index inflation",
  nfp: "nfp non-farm nonfarm payrolls employment jobs labor unemployment rate",
  jolts: "jolts job openings labor",
  eci: "eci wages employment cost",
};
export type Filter = { impact: string[]; currency: string[]; query: string };
/** Every word that was typed must be in the title, the source, the currency or the usual names of the release. */
export function matches(e: EconEvent, f: Filter): boolean {
  const text = [e.title, e.sourceName, e.currency, ALSO[e.kind]].join(" ").toLowerCase();
  return (
    (!f.impact.length || f.impact.includes(e.impact)) &&
    (!f.currency.length || f.currency.includes(e.currency)) &&
    f.query.toLowerCase().split(/\s+/).every((w) => text.includes(w))
  );
}

/** Currencies the connected sources publish for. Add one here only together with its source in lib/server/econ.ts. */
export const ECON_CURRENCIES = ["USD"];
export const IMPACTS = ["high", "medium", "low"] as const;
/** Saved filters, without anything that no longer exists. */
export function cleanFilter(saved: unknown): Pick<Filter, "impact" | "currency"> {
  const s = (saved && typeof saved === "object" ? saved : {}) as Record<string, unknown>;
  const keep = (list: unknown, known: readonly string[]) => (Array.isArray(list) ? known.filter((k) => list.includes(k)) : []);
  return { impact: keep(s.impact, IMPACTS), currency: keep(s.currency, ECON_CURRENCIES) };
}

/** Days, hours, minutes and seconds left, two digits each, never below zero. */
export function timeLeft(ms: number): [d: string, h: string, m: string, s: string] {
  const s = Math.max(0, Math.floor(ms / 1000));
  return [s / 86400, (s % 86400) / 3600, (s % 3600) / 60, s % 60].map((n) => String(Math.floor(n)).padStart(2, "0")) as [string, string, string, string];
}

/** Whether the actual figure is above (1), equal to (0) or below (-1) the forecast. Null without two figures of one unit. Says nothing about the market. */
export function against(actual: string | null, forecast: string | null): -1 | 0 | 1 | null {
  const read = (v: string | null) => /^([+-]?)[$€£¥]?([\d,]*\.?\d+)\s*(\D*)$/.exec(v?.trim().replace("−", "-") ?? "");
  const [a, f] = [read(actual), read(forecast)];
  if (!a || !f || a[3] !== f[3]) return null;
  const value = (m: RegExpExecArray) => Number(m[2].replace(/,/g, "")) * (m[1] === "-" ? -1 : 1);
  return Math.sign(value(a) - value(f)) as -1 | 0 | 1;
}
