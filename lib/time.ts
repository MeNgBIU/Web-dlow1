// Time-zone helpers shared by the server and the browser. Everything is stored in UTC and shown in
// Cambodia time (Asia/Phnom_Penh, UTC+7, no daylight saving). Source zones such as America/New_York
// are converted with the platform's IANA data, so daylight saving is handled.

export const KH_TZ = "Asia/Phnom_Penh";
export const KH_OFFSET_MS = 7 * 3600e3;

/** Offset in ms of `tz` at the UTC instant `ms` (local wall clock = UTC + offset). */
export function tzOffset(ms: number, tz: string): number {
  const f = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const p: Record<string, number> = {};
  for (const x of f.formatToParts(new Date(ms))) if (x.type !== "literal") p[x.type] = Number(x.value);
  const local = Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second);
  return local - Math.floor(ms / 1000) * 1000;
}

/** A wall-clock time in `tz` converted to a UTC timestamp (ms). */
export function zonedToUtc(y: number, mo: number, d: number, h: number, mi: number, tz: string): number {
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  const first = guess - tzOffset(guess, tz);
  return guess - tzOffset(first, tz);
}

/** Cambodia date and time parts of a UTC timestamp. */
export function khParts(ms: number) {
  const s = new Date(ms + KH_OFFSET_MS).toISOString();
  return { date: s.slice(0, 10), time: s.slice(11, 16), seconds: s.slice(11, 19) };
}

/** Date and time parts of a UTC timestamp on the clocks of `tz`, daylight saving included. */
export function zoneParts(ms: number, tz: string) {
  const s = new Date(ms + (tz === KH_TZ ? KH_OFFSET_MS : tzOffset(ms, tz))).toISOString();
  return { date: s.slice(0, 10), time: s.slice(11, 16) };
}

/** UTC start of the calendar day "YYYY-MM-DD" in `tz`. The next day may start 23 or 25 hours later. */
export function zoneDayStart(date: string, tz: string): number {
  const [y, m, d] = date.split("-").map(Number);
  const at = zonedToUtc(y, m, d, 0, 0, tz);
  return zoneParts(at, tz).date < date ? at + 3600e3 : at; // clocks went forward at midnight: the day starts at 01:00
}

/** "UTC+7", "UTC-5", "UTC+5:30": what the clocks of `tz` are set to at this instant. */
export function offsetName(ms: number, tz: string): string {
  const min = Math.round(tzOffset(ms, tz) / 6e4);
  const rest = Math.abs(min) % 60;
  return "UTC" + (min < 0 ? "-" : "+") + Math.floor(Math.abs(min) / 60) + (rest ? ":" + String(rest).padStart(2, "0") : "");
}

/** UTC start (inclusive) and end (exclusive) of a Cambodia calendar month "YYYY-MM". */
export function khMonthRange(month: string): [number, number] {
  if (!/^20\d{2}-(0[1-9]|1[0-2])$/.test(month)) throw new Error("month");
  const [y, m] = month.split("-").map(Number);
  return [Date.UTC(y, m - 1, 1) - KH_OFFSET_MS, Date.UTC(y, m, 1) - KH_OFFSET_MS];
}

/** UTC start of a Cambodia calendar day "YYYY-MM-DD". */
export function khDayStart(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d) - KH_OFFSET_MS;
}

/** Monday (Cambodia) of the week containing the Cambodia date. */
export function khWeekStart(date: string): string {
  const ms = khDayStart(date) + KH_OFFSET_MS;
  const dow = (new Date(ms).getUTCDay() + 6) % 7;
  return new Date(ms - dow * 864e5).toISOString().slice(0, 10);
}

export const addDays = (date: string, n: number) => new Date(Date.parse(date + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
