// Economic calendar from official U.S. sources only (no Forex Factory data without written permission).
//  - Federal Reserve: calendar JSON (FOMC statement, press conference, minutes, Beige Book, with times)
//    and the FOMC meeting calendar page (future meeting dates; date only, so shown as tentative).
//  - BEA: release schedule page (GDP, Personal Income and Outlays / PCE, trade) with times.
//  - BLS: release schedule (.ics) for CPI, PPI, Employment Situation, ... Automated download needs a contact
//    in ATC_BLS_CONTACT (BLS asks automated clients to identify themselves), or the owner imports the file.
//  - BLS public data API: published values (actual / previous) with revision history.
// Every upstream is on an allowlist, has a timeout and a size cap, and is cached; failures keep the last
// known events, visibly marked stale.
import { zonedToUtc } from "../time.ts";
import { getDb, tx } from "./db.ts";

export const NY = "America/New_York";
export type Impact = "high" | "medium" | "low";
export type ParsedEvent = {
  key: string; // stable identity: event + reference period (+ metric)
  kind: string;
  title: string;
  impact: Impact;
  starts: number; // UTC ms (for a date-only event: midnight in the source zone)
  tentative: boolean;
  sourceLocal: string; // as published, in the source zone
  refPeriod?: string;
  metric?: string;
  url: string;
};

const MONTHS = "january february march april may june july august september october november december".split(" ");
const monthIndex = (m: string) => MONTHS.findIndex((x) => x.startsWith(m.toLowerCase().slice(0, 3))) + 1;
const pad = (n: number) => String(n).padStart(2, "0");
const decode = (s: string) =>
  s
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&#10;/g, " ")
    .replace(/&nbsp;|\s+/g, " ")
    .trim();
const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);

/** "8:30 AM", "2:00 p.m." -> [hour, minute] in 24 h, or null. */
export function parseClock(s: string): [number, number] | null {
  const m = /(\d{1,2}):(\d{2})\s*([ap])\.?\s*m\.?/i.exec(s || "");
  if (!m) return null;
  let h = Number(m[1]) % 12;
  if (m[3].toLowerCase() === "p") h += 12;
  return [h, Number(m[2])];
}

/** "November 2026" -> "2026-11"; "3rd Quarter 2026" / "Fourth Quarter 2026" -> "2026-Q3/Q4". */
export function refPeriodOf(title: string): string | undefined {
  const q = /(1st|2nd|3rd|4th|first|second|third|fourth)\s+quarter[^0-9]*(\d{4})/i.exec(title);
  if (q) {
    const n = { "1st": 1, first: 1, "2nd": 2, second: 2, "3rd": 3, third: 3, "4th": 4, fourth: 4 }[q[1].toLowerCase()];
    return `${q[2]}-Q${n}`;
  }
  const m = /(january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{4})/i.exec(title);
  return m ? `${m[2]}-${pad(monthIndex(m[1]))}` : undefined;
}

function timed(y: number, mo: number, d: number, clock: [number, number] | null) {
  const date = `${y}-${pad(mo)}-${pad(d)}`;
  if (!clock) return { starts: zonedToUtc(y, mo, d, 0, 0, NY), tentative: true, sourceLocal: date };
  return { starts: zonedToUtc(y, mo, d, clock[0], clock[1], NY), tentative: false, sourceLocal: `${date} ${pad(clock[0])}:${pad(clock[1])}` };
}

// ---------- Federal Reserve ----------

const FED_CAL = "https://www.federalreserve.gov/newsevents/calendar.htm";
const FOMC_CAL = "https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm";

export function parseFedCalendar(text: string): ParsedEvent[] {
  const data = JSON.parse(text.replace(/^﻿/, ""));
  if (!data || !Array.isArray(data.events)) throw new Error("unexpected Fed calendar format");
  const out: ParsedEvent[] = [];
  for (const e of data.events) {
    if (typeof e?.month !== "string" || !/^\d{4}-\d{2}$/.test(e.month)) continue;
    const name = String(e.title || "").trim();
    let kind = "";
    let title = "";
    let impact: Impact = "medium";
    if (e.type === "FOMC" && /meeting/i.test(name)) [kind, title, impact] = ["fomc", "FOMC Statement & Rate Decision", "high"];
    else if (e.type === "FOMC" && /press conference/i.test(name)) [kind, title, impact] = ["fomc-press", "FOMC Press Conference", "high"];
    else if (e.type === "FOMC" && /minutes/i.test(name)) [kind, title, impact] = ["fomc-minutes", "FOMC Meeting Minutes", "medium"];
    else if (e.type === "Beige") [kind, title, impact] = ["beige", "Fed Beige Book", "medium"];
    else continue;
    const days = String(e.days || "").match(/\d+/g);
    if (!days) continue;
    const [y, mo] = e.month.split("-").map(Number);
    const d = Number(days[days.length - 1]);
    const t = timed(y, mo, d, parseClock(String(e.time || "")));
    const meeting = decode(String(e.description || "")).match(/meeting of ([a-z]+ \d+(?:-\d+)?)/i)?.[1];
    out.push({
      key: `${kind}:${t.sourceLocal.slice(0, 10)}`,
      kind,
      title: meeting && kind === "fomc-minutes" ? `${title} (${meeting})` : title,
      impact,
      ...t,
      url: typeof e.link === "string" && e.link.startsWith("https://www.federalreserve.gov/") ? e.link : kind.startsWith("fomc") ? FOMC_CAL : FED_CAL,
    });
  }
  return out;
}

/** Future FOMC meetings from the meeting calendar page. Date only (decision day), so tentative. */
export function parseFomcPage(html: string): ParsedEvent[] {
  const out: ParsedEvent[] = [];
  const parts = html.split(/(\d{4}) FOMC Meetings/);
  for (let i = 1; i + 1 < parts.length; i += 2) {
    const year = Number(parts[i]);
    const re = /fomc-meeting__month[^>]*>\s*(?:<strong>)?\s*([A-Za-z/]+)\s*(?:<\/strong>)?\s*<\/div>\s*<div class="fomc-meeting__date[^>]*>\s*([^<]+?)\s*<\/div>/g;
    for (const m of parts[i + 1].matchAll(re)) {
      const months = m[1].split("/");
      const nums = m[2].match(/\d+/g);
      if (!nums) continue;
      const first = Number(nums[0]);
      const last = Number(nums[nums.length - 1]);
      const mo = monthIndex(months.length > 1 && last < first ? months[1] : months[0]);
      if (!mo) continue;
      const t = timed(year, mo, last, null);
      out.push({ key: `fomc:${t.sourceLocal}`, kind: "fomc", title: "FOMC Statement & Rate Decision", impact: "high", ...t, url: FOMC_CAL });
    }
  }
  return out;
}

// ---------- BEA ----------

const BEA_SCHEDULE = "https://www.bea.gov/news/schedule";

export function parseBeaSchedule(html: string): ParsedEvent[] {
  const year = Number(/Year (\d{4})/.exec(html)?.[1]);
  if (!year) throw new Error("unexpected BEA schedule format");
  const out: ParsedEvent[] = [];
  for (const row of html.matchAll(/<tr class="scheduled-releases-type-(\w+)">([\s\S]*?)<\/tr>/g)) {
    if (row[1] !== "press") continue;
    const date = /release-date">\s*([A-Za-z]+)\s+(\d{1,2})/.exec(row[2]);
    const clock = parseClock(/<small[^>]*>([^<]*)<\/small>/.exec(row[2])?.[1] || "");
    const name = decode(/release-title[^>]*>([\s\S]*?)<\/td>/.exec(row[2])?.[1] || "");
    if (!date || !name) continue;
    const mo = monthIndex(date[1]);
    if (!mo) continue;
    let [kind, impact]: [string, Impact] = ["bea", "low"];
    if (/^GDP\b|Gross Domestic Product/i.test(name)) [kind, impact] = ["gdp", "high"];
    else if (/Personal Income and Outlays/i.test(name)) [kind, impact] = ["pce", "high"];
    else if (/International Trade in Goods and Services/i.test(name)) [kind, impact] = ["trade", "medium"];
    const ref = refPeriodOf(name);
    const t = timed(year, mo, Number(date[2]), clock);
    const base = slug(name.replace(/,?\s*(\d(st|nd|rd|th)\s+quarter|[a-z]+)\s+\d{4}.*$/i, ""));
    out.push({ key: `${kind}:${base}:${ref || t.sourceLocal.slice(0, 10)}`, kind, title: name, impact, ...t, refPeriod: ref, url: BEA_SCHEDULE });
  }
  return out;
}

// ---------- BLS ----------

/** BLS metrics shown as separate rows. Only measures the data identifies exactly. */
export const METRICS: Record<string, { kind: string; series: string; label: string; calc: "pct" | "diff" | "level"; unit: string }> = {
  "cpi-headline": { kind: "cpi", series: "CUSR0000SA0", label: "CPI m/m (all items, SA)", calc: "pct", unit: "%" },
  "cpi-core": { kind: "cpi", series: "CUSR0000SA0L1E", label: "Core CPI m/m (less food and energy, SA)", calc: "pct", unit: "%" },
  "ppi-headline": { kind: "ppi", series: "WPSFD4", label: "PPI final demand m/m (SA)", calc: "pct", unit: "%" },
  "ppi-core": { kind: "ppi", series: "WPSFD49104", label: "PPI final demand less foods, energy and trade services m/m (SA)", calc: "pct", unit: "%" },
  "nfp-payrolls": { kind: "nfp", series: "CES0000000001", label: "Nonfarm payrolls change (SA)", calc: "diff", unit: "K" },
  "nfp-unemployment": { kind: "nfp", series: "LNS14000000", label: "Unemployment rate (SA)", calc: "level", unit: "%" },
};
const BLS_PAGES: Record<string, string> = {
  cpi: "https://www.bls.gov/schedule/news_release/cpi.htm",
  ppi: "https://www.bls.gov/schedule/news_release/ppi.htm",
  nfp: "https://www.bls.gov/schedule/news_release/empsit.htm",
};

function unfoldIcs(text: string) {
  return text.replace(/\r\n/g, "\n").replace(/\n[ \t]/g, "");
}
const icsText = (s: string) => s.replace(/\\n/gi, " ").replace(/\\([,;\\])/g, "$1").trim();

/** RFC 5545 schedule (BLS publishes one). Expands CPI, PPI and Employment Situation into metric rows. */
export function parseBlsIcs(text: string): ParsedEvent[] {
  const body = unfoldIcs(text);
  if (!body.includes("BEGIN:VCALENDAR")) throw new Error("not an iCalendar file");
  const out: ParsedEvent[] = [];
  for (const ev of body.split("BEGIN:VEVENT").slice(1)) {
    const lines = ev.split("\n");
    const get = (name: string) => lines.find((l) => l.startsWith(name + ":") || l.startsWith(name + ";"));
    const summary = icsText((get("SUMMARY") || "").replace(/^SUMMARY[^:]*:/, ""));
    const dt = get("DTSTART");
    if (!summary || !dt) continue;
    const [params, value] = [dt.slice(0, dt.indexOf(":")), dt.slice(dt.indexOf(":") + 1).trim()];
    const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})\d{2}(Z)?)?$/.exec(value);
    if (!m) continue;
    const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
    let t: { starts: number; tentative: boolean; sourceLocal: string };
    if (!m[4] || /VALUE=DATE(?!-)/.test(params)) t = timed(y, mo, d, null);
    else if (m[6]) {
      const starts = Date.UTC(y, mo - 1, d, Number(m[4]), Number(m[5]));
      const local = new Date(starts + new Date(starts).getTimezoneOffset() * 0); // keep UTC, label below
      t = { starts, tentative: false, sourceLocal: local.toISOString().slice(0, 16).replace("T", " ") + " UTC" };
    } else t = timed(y, mo, d, [Number(m[4]), Number(m[5])]);
    let kind = "bls";
    let impact: Impact = "low";
    if (/Consumer Price Index/i.test(summary) && !/real earnings/i.test(summary)) [kind, impact] = ["cpi", "high"];
    else if (/Producer Price Index/i.test(summary)) [kind, impact] = ["ppi", "high"];
    else if (/Employment Situation/i.test(summary)) [kind, impact] = ["nfp", "high"];
    else if (/Job Openings and Labor Turnover/i.test(summary)) [kind, impact] = ["jolts", "medium"];
    else if (/Employment Cost Index/i.test(summary)) [kind, impact] = ["eci", "medium"];
    const ref = refPeriodOf(summary);
    const url = BLS_PAGES[kind] || "https://www.bls.gov/schedule/news_release/";
    const metrics = Object.entries(METRICS).filter(([, v]) => v.kind === kind);
    if (metrics.length)
      for (const [id, metric] of metrics)
        out.push({ key: `${kind}:${id}:${ref || t.sourceLocal.slice(0, 10)}`, kind, title: metric.label, impact, ...t, refPeriod: ref, metric: id, url });
    else out.push({ key: `${kind}:${slug(summary.replace(/\s+for\s+.*$/i, ""))}:${ref || t.sourceLocal.slice(0, 10)}`, kind, title: summary, impact, ...t, refPeriod: ref, url });
  }
  return out;
}

export type Observation = { series: string; period: string; value: string; footnote: string };

/** BLS API v1/v2 response -> monthly observations ("M13" annual averages are skipped). */
export function parseBlsApi(text: string): Observation[] {
  const j = JSON.parse(text);
  if (j.status !== "REQUEST_SUCCEEDED" || !Array.isArray(j?.Results?.series)) throw new Error("BLS API: " + (j.message?.[0] || j.status));
  const out: Observation[] = [];
  for (const s of j.Results.series)
    for (const x of s.data || []) {
      if (!/^M(0[1-9]|1[0-2])$/.test(x.period) || !/^-?\d+(\.\d+)?$/.test(String(x.value))) continue;
      out.push({
        series: s.seriesID,
        period: `${x.year}-${x.period.slice(1)}`,
        value: String(x.value),
        footnote: (x.footnotes || []).map((f: any) => f?.code).filter(Boolean).join(","),
      });
    }
  return out;
}

const prevMonth = (p: string) => {
  const [y, m] = p.split("-").map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${pad(m - 1)}`;
};

/** Value of a metric for a reference period from a series lookup (latest or first-published values). */
export function metricValue(metric: string, period: string, value: (series: string, period: string) => string | undefined): string | null {
  const def = METRICS[metric];
  if (!def || !/^\d{4}-\d{2}$/.test(period)) return null;
  const a = value(def.series, period);
  if (a === undefined) return null;
  if (def.calc === "level") return Number(a).toFixed(1) + "%";
  const b = value(def.series, prevMonth(period));
  if (b === undefined) return null;
  if (def.calc === "diff") {
    const d = Math.round(Number(a) - Number(b));
    return (d > 0 ? "+" : "") + d + "K";
  }
  const pct = Math.round((Number(a) / Number(b) - 1) * 1000) / 10;
  return (pct > 0 ? "+" : "") + pct.toFixed(1) + "%";
}

// ---------- fetching and sync ----------

const UA = "AngkorTradingCommunity/1.0 (economic calendar)";
const ALLOWED = new Set(["www.federalreserve.gov", "www.bea.gov", "www.bls.gov", "api.bls.gov"]);

export async function fetchText(url: string, init: RequestInit = {}, ua = UA): Promise<string> {
  const u = new URL(url);
  if (u.protocol !== "https:" || !ALLOWED.has(u.hostname)) throw new Error("upstream not allowed");
  const r = await fetch(u, { ...init, headers: { "User-Agent": ua, ...(init.headers || {}) }, signal: AbortSignal.timeout(12e3), cache: "no-store" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const text = await r.text();
  if (text.length > 8e6) throw new Error("response too large");
  return text;
}

type SourceDef = { id: string; name: string; url: string; every: number; enabled: () => boolean; reason?: string; run: () => Promise<number> };

/** `until`: stored events from this instant on are kept, for a source page that covers only the time before it. */
function storeEvents(source: string, events: ParsedEvent[], until = Number.MAX_SAFE_INTEGER) {
  const db = getDb();
  const now = Date.now();
  const since = now - 120 * 864e5;
  // A changed page format usually yields nothing instead of failing. Never let that wipe the stored calendar:
  // the error marks the source stale and the last known events stay.
  if (!events.some((e) => e.starts >= since)) throw new Error("no current events found (the source format may have changed)");
  tx(() => {
    // Replace this source's upcoming and recent events; stable keys keep rescheduled releases as one event.
    db.prepare("DELETE FROM econ_events WHERE source = ? AND starts >= ? AND starts < ?").run(source, since, until);
    const ins = db.prepare(
      `INSERT OR REPLACE INTO econ_events (id, source, kind, title, currency, impact, starts, tentative, source_tz, source_local, ref_period, metric, url, seen)
       VALUES (?, ?, ?, ?, 'USD', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    for (const e of events)
      if (e.starts >= since)
        ins.run(source + "|" + e.key, source, e.kind, e.title, e.impact, e.starts, e.tentative ? 1 : 0, NY, e.sourceLocal, e.refPeriod ?? null, e.metric ?? null, e.url, now);
  });
  return events.length;
}

function storeObservations(obs: Observation[]) {
  const db = getDb();
  const now = Date.now();
  tx(() => {
    const up = db.prepare(
      `INSERT INTO econ_obs (series, period, value, footnote, first_seen, last_seen) VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT (series, period, value) DO UPDATE SET last_seen = excluded.last_seen, footnote = excluded.footnote`,
    );
    for (const o of obs) up.run(o.series, o.period, o.value, o.footnote, now, now);
  });
  return obs.length;
}

const blsContact = () => (process.env.ATC_BLS_CONTACT || "").trim();

export const SOURCES: SourceDef[] = [
  {
    id: "fed",
    name: "Federal Reserve calendar",
    url: FED_CAL,
    every: 6 * 3600e3,
    enabled: () => true,
    run: async () => storeEvents("fed", parseFedCalendar(await fetchText("https://www.federalreserve.gov/json/calendar.json"))),
  },
  {
    id: "fomc",
    name: "FOMC meeting calendar",
    url: FOMC_CAL,
    every: 24 * 3600e3,
    enabled: () => true,
    run: async () => storeEvents("fomc", parseFomcPage(await fetchText(FOMC_CAL))),
  },
  {
    id: "bea",
    name: "BEA release schedule",
    url: BEA_SCHEDULE,
    every: 12 * 3600e3,
    enabled: () => true,
    run: async () => {
      const now = parseBeaSchedule(await fetchText(BEA_SCHEDULE));
      if (!now.length) throw new Error("no current events found (the source format may have changed)");
      const next = await fetchText(BEA_SCHEDULE + "/next-year")
        .then(parseBeaSchedule)
        .catch(() => []);
      // The next-year page is missing for part of the year; without it, next year's stored events are kept.
      const nextYear = Number(now[0].sourceLocal.slice(0, 4)) + 1;
      return storeEvents("bea", [...now, ...next], next.length ? undefined : zonedToUtc(nextYear, 1, 1, 0, 0, NY));
    },
  },
  {
    id: "bls",
    name: "BLS release schedule",
    url: "https://www.bls.gov/schedule/news_release/",
    every: 12 * 3600e3,
    enabled: () => !!blsContact(),
    reason: "BLS refuses unidentified automated downloads. Set ATC_BLS_CONTACT, or import the schedule file as owner.",
    run: async () => storeEvents("bls", parseBlsIcs(await fetchText("https://www.bls.gov/schedule/news_release/bls.ics", {}, `${UA.slice(0, -1)}; ${blsContact()})`))),
  },
  {
    id: "bls-data",
    name: "BLS data API",
    url: "https://www.bls.gov/developers/",
    every: 6 * 3600e3,
    enabled: () => true,
    run: async () => {
      const key = process.env.ATC_BLS_API_KEY;
      const year = new Date().getUTCFullYear();
      const body = { seriesid: [...new Set(Object.values(METRICS).map((m) => m.series))], startyear: String(year - 1), endyear: String(year), ...(key ? { registrationkey: key } : {}) };
      const text = await fetchText(`https://api.bls.gov/publicAPI/${key ? "v2" : "v1"}/timeseries/data/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      return storeObservations(parseBlsApi(text));
    },
  },
];

type SyncRow = { source: string; last_ok: number | null; last_try: number | null; error: string | null; count: number; origin: string };
let running: Promise<void> | null = null;

/** Refresh due sources (within each provider's interval). Concurrent callers share one run. */
export function syncDue(force = false): Promise<void> {
  if (process.env.ATC_ECON_OFFLINE === "1") return Promise.resolve();
  if (running) return running;
  running = (async () => {
    const db = getDb();
    for (const s of SOURCES) {
      if (!s.enabled()) continue;
      const row = db.prepare("SELECT * FROM econ_sync WHERE source = ?").get(s.id) as SyncRow | undefined;
      if (row?.origin === "owner-import" && s.id === "bls" && !blsContact()) continue;
      const retry = row?.error ? 30 * 60e3 : s.every; // retry failures sooner, but not on every request
      if (!force && row?.last_try && Date.now() - row.last_try < retry) continue;
      const now = Date.now();
      try {
        const count = await s.run();
        db.prepare(
          `INSERT INTO econ_sync (source, last_ok, last_try, error, count, origin) VALUES (?, ?, ?, NULL, ?, 'fetch')
           ON CONFLICT (source) DO UPDATE SET last_ok = excluded.last_ok, last_try = excluded.last_try, error = NULL, count = excluded.count, origin = 'fetch'`,
        ).run(s.id, now, now, count);
      } catch (e) {
        db.prepare(
          `INSERT INTO econ_sync (source, last_try, error) VALUES (?, ?, ?)
           ON CONFLICT (source) DO UPDATE SET last_try = excluded.last_try, error = excluded.error`,
        ).run(s.id, now, String((e as Error).message || e).slice(0, 200));
      }
    }
  })().finally(() => {
    running = null;
  });
  return running;
}

/** Owner-supplied BLS schedule file (downloaded in a browser from bls.gov). */
export function importBlsIcs(text: string) {
  const events = parseBlsIcs(text);
  if (!events.length) throw new Error("no events found");
  const count = storeEvents("bls", events);
  const now = Date.now();
  getDb()
    .prepare(
      `INSERT INTO econ_sync (source, last_ok, last_try, error, count, origin) VALUES ('bls', ?, ?, NULL, ?, 'owner-import')
       ON CONFLICT (source) DO UPDATE SET last_ok = excluded.last_ok, last_try = excluded.last_try, error = NULL, count = excluded.count, origin = 'owner-import'`,
    )
    .run(now, now, count);
  return count;
}

type EventRow = {
  id: string;
  source: string;
  kind: string;
  title: string;
  currency: string;
  impact: Impact;
  starts: number;
  tentative: number;
  source_tz: string;
  source_local: string;
  ref_period: string | null;
  metric: string | null;
  url: string;
  seen: number;
};

/** Latest and first-published values per series and period. */
function observationLookup() {
  const rows = getDb().prepare("SELECT series, period, value, first_seen, last_seen FROM econ_obs").all() as {
    series: string;
    period: string;
    value: string;
    first_seen: number;
    last_seen: number;
  }[];
  const latest = new Map<string, { v: string; t: number }>();
  const first = new Map<string, { v: string; t: number }>();
  for (const r of rows) {
    const k = r.series + "|" + r.period;
    if (!latest.has(k) || latest.get(k)!.t < r.last_seen) latest.set(k, { v: r.value, t: r.last_seen });
    if (!first.has(k) || first.get(k)!.t > r.first_seen) first.set(k, { v: r.value, t: r.first_seen });
  }
  return {
    latest: (s: string, p: string) => latest.get(s + "|" + p)?.v,
    first: (s: string, p: string) => first.get(s + "|" + p)?.v,
  };
}

const SOURCE_NAMES: Record<string, string> = { fed: "Federal Reserve", fomc: "Federal Reserve (FOMC calendar)", bea: "BEA", bls: "BLS" };

/** Events between two UTC instants, de-duplicated across sources (a timed event wins over a tentative one). */
export function readEvents(from: number, to: number, now = Date.now()) {
  const rows = getDb().prepare("SELECT * FROM econ_events WHERE starts >= ? AND starts < ? ORDER BY starts").all(from - 864e5, to + 864e5) as EventRow[];
  const obs = observationLookup();
  const byKey = new Map<string, EventRow>();
  for (const r of rows) {
    const key = r.id.slice(r.id.indexOf("|") + 1);
    const prev = byKey.get(key);
    if (!prev || (prev.tentative && !r.tentative)) byKey.set(key, r);
  }
  // A tentative FOMC date from the meeting page is dropped when the Fed calendar has a timed decision that day.
  const timedFomc = new Set([...byKey.values()].filter((r) => r.kind === "fomc" && !r.tentative).map((r) => r.source_local.slice(0, 10)));
  return [...byKey.entries()]
    .filter(([, r]) => !(r.kind === "fomc" && r.tentative && timedFomc.has(r.source_local.slice(0, 10))))
    .map(([key, r]) => {
      const released = !r.tentative && r.starts <= now;
      let actual: string | null = null;
      let previous: string | null = null;
      let revisedFrom: string | null = null;
      if (r.metric && r.ref_period) {
        if (released) actual = metricValue(r.metric, r.ref_period, obs.latest);
        const prior = prevMonth(r.ref_period);
        previous = metricValue(r.metric, prior, obs.latest);
        const original = metricValue(r.metric, prior, obs.first);
        if (previous && original && original !== previous) revisedFrom = original;
      }
      return {
        id: r.id,
        key,
        source: r.source,
        sourceName: SOURCE_NAMES[r.source] || r.source,
        kind: r.kind,
        title: r.title,
        currency: r.currency,
        impact: r.impact,
        starts: r.starts,
        tentative: !!r.tentative,
        sourceLocal: r.source_local,
        sourceTz: r.source_tz,
        refPeriod: r.ref_period,
        metric: r.metric,
        seen: r.seen, // when this entry was last read from the source
        actual,
        forecast: null, // no authorized consensus source
        previous,
        revisedFrom,
        url: r.url,
      };
    })
    .filter((e) => e.starts >= from && e.starts < to);
}

/** Up to twelve published months of a metric, newest first, as BLS states them now. A month without a value is left out. */
function historyOf(metric: string, latest: string, value: (series: string, period: string) => string | undefined) {
  const out: { period: string; value: string }[] = [];
  for (let i = 0, period = latest; i < 12; i++, period = prevMonth(period)) {
    const v = metricValue(metric, period, value);
    if (v !== null) out.push({ period, value: v });
  }
  return out;
}

/** Latest published BLS values (shown even when the schedule source is not configured). */
export function latestResults() {
  const obs = observationLookup();
  const rows = getDb().prepare("SELECT series, MAX(period) AS period FROM econ_obs GROUP BY series").all() as { series: string; period: string }[];
  const latestPeriod = new Map(rows.map((r) => [r.series, r.period]));
  return Object.entries(METRICS)
    .map(([id, m]) => {
      const period = latestPeriod.get(m.series);
      if (!period) return null;
      const prior = prevMonth(period);
      const previous = metricValue(id, prior, obs.latest);
      const original = metricValue(id, prior, obs.first);
      return {
        metric: id,
        title: m.label,
        period,
        value: metricValue(id, period, obs.latest),
        previous,
        revisedFrom: previous && original && original !== previous ? original : null,
        history: historyOf(id, period, obs.latest),
        series: m.series,
        url: BLS_PAGES[m.kind],
      };
    })
    .filter(Boolean);
}

export function sourceStatus(now = Date.now()) {
  const rows = getDb().prepare("SELECT * FROM econ_sync").all() as SyncRow[];
  return SOURCES.map((s) => {
    const r = rows.find((x) => x.source === s.id);
    const enabled = s.enabled() || r?.origin === "owner-import";
    const stale = !!r?.last_ok && (now - r.last_ok > 2 * s.every || (!!r.error && (r.last_try || 0) > r.last_ok));
    return {
      id: s.id,
      name: s.name,
      url: s.url,
      enabled,
      reason: enabled ? null : s.reason || null,
      origin: r?.origin || null,
      lastOk: r?.last_ok || null,
      lastTry: r?.last_try || null,
      error: r?.error || null,
      stale,
      count: r?.count || 0,
    };
  });
}
