// What the News and Economic Calendar pages show. No text or figure is invented: topics come from the publisher's own web address.
import { addDays, khDayStart, khWeekStart } from "./time.ts";

export type NewsItem = { source: string; title: string; url: string; at: number };
type Words = [km: string, en: string];

const FED: [string, Words][] = [
  ["monetary", ["គោលនយោបាយរូបិយវត្ថុ", "Monetary policy"]],
  ["bcreg", ["បទប្បញ្ញត្តិធនាគារ", "Banking regulation"]],
  ["enforcement", ["វិធានការអនុវត្តច្បាប់", "Enforcement"]],
  ["orders", ["ពាក្យស្នើសុំធនាគារ", "Bank applications"]],
];
const ECB: [string, Words][] = [
  ["/press_conference/", ["គោលនយោបាយរូបិយវត្ថុ", "Monetary policy"]],
  ["/govcdec/", ["សេចក្ដីសម្រេចក្រុមប្រឹក្សា", "Governing Council"]],
  ["/key/", ["សុន្ទរកថា", "Speech"]],
  ["/inter/", ["បទសម្ភាសន៍", "Interview"]],
];
/** The topic the publisher files a release under, read from its address. Null when the address does not say. */
export function topicOf(item: { source: string; url: string }): Words | null {
  const path = URL.canParse(item.url) ? new URL(item.url).pathname : "";
  if (item.source === "ECB") return ECB.find(([k]) => path.includes(k))?.[1] ?? null;
  return FED.find(([k]) => path.includes("/pressreleases/" + k))?.[1] ?? null;
}

/** The drawing beside a headline. The feeds bring no photographs, so it shows the kind of news, never the event itself. */
export function artOf(item: { source: string; url: string }): string {
  const topic = topicOf(item)?.[1];
  const art = item.source === "ECB" ? (topic ? "ecb" : "coins") : topic === "Enforcement" ? "gavel" : topic === "Monetary policy" ? "coins" : "fed";
  return `/art/news-${art}.webp`;
}

/** Sources that are central banks. Their releases are the "Central banks" category. */
export const CENTRAL_BANKS = ["Federal Reserve", "ECB"];

export type NewsCategory = "gold" | "forex" | "banks" | "crypto" | "economy";
/** The categories of the News page, in the order the chips show them. */
export const CATEGORIES: [NewsCategory, Words][] = [
  ["gold", ["មាស", "Gold"]],
  ["forex", ["Forex", "Forex"]],
  ["banks", ["ធនាគារកណ្ដាល", "Central banks"]],
  ["crypto", ["គ្រីបតូ", "Crypto"]],
  ["economy", ["ព័ត៌មានសេដ្ឋកិច្ច", "Economic news"]],
];
// Words the publisher itself wrote in the headline (or a community post). Nothing else decides a category.
const WORDS: [NewsCategory, RegExp][] = [
  ["gold", /\b(gold|bullion|xau|precious metals?)\b/i],
  ["forex", /\b(forex|fx|foreign exchange|exchange rates?|currenc(y|ies)|swap lines?|eur\/?usd|usd\/?jpy|gbp\/?usd)\b/i],
  ["crypto", /\b(crypto(-?assets?|currenc(y|ies))?|bitcoin|ethereum|stablecoins?|digital euro|digital assets?|blockchain|tokeni[sz]\w*)\b/i],
  [
    "economy",
    /\b(econom(y|ic|ies)|inflation|prices?|gdp|growth|wages?|employment|unemployment|jobs|labou?r|payrolls?|consumer|retail|output|recession|projections?|outlook|monetary policy)\b/i,
  ],
];
/** The categories one story belongs to: a central bank source, or words in its own text. Empty when nothing matches. */
export function categoriesOf(item: { source: string; title: string; url?: string; body?: string }): NewsCategory[] {
  const text = item.title + " " + (item.body || "");
  const out = WORDS.filter(([, re]) => re.test(text)).map(([c]) => c);
  if (topicOf({ source: item.source, url: item.url || "" })?.[1] === "Monetary policy" && !out.includes("economy")) out.push("economy");
  if (CENTRAL_BANKS.includes(item.source)) out.push("banks");
  return CATEGORIES.map(([c]) => c).filter((c) => out.includes(c));
}

export type EconEvent = {
  id: string;
  source: string;
  sourceName: string;
  kind: string;
  title: string;
  currency: string;
  impact: "high" | "medium" | "low";
  starts: number;
  tentative: boolean;
  sourceLocal: string;
  refPeriod: string | null;
  actual: string | null;
  forecast: string | null;
  previous: string | null;
  revisedFrom: string | null;
  url: string;
};

/** Currency -> flag file and country name. */
export const COUNTRIES: Record<string, [flag: string, km: string, en: string]> = {
  USD: ["us", "សហរដ្ឋអាមេរិក", "United States"],
  EUR: ["eu", "តំបន់អឺរ៉ូ", "Euro area"],
  GBP: ["gb", "ចក្រភពអង់គ្លេស", "United Kingdom"],
  JPY: ["jp", "ជប៉ុន", "Japan"],
  CHF: ["ch", "ស្វីស", "Switzerland"],
  CAD: ["ca", "កាណាដា", "Canada"],
  AUD: ["au", "អូស្ត្រាលី", "Australia"],
  NZD: ["nz", "នូវែលសេឡង់", "New Zealand"],
};

const DAY = 864e5;
export type EconView = "today" | "tomorrow" | "week" | "date";
/** Start and end (UTC ms) of a view, in Cambodia days. Null when no valid date is chosen. */
export function viewRange(view: EconView, today: string, week: number, date: string): [number, number] | null {
  if (view === "week") {
    const start = khDayStart(khWeekStart(addDays(today, week * 7)));
    return [start, start + 7 * DAY];
  }
  const day = view === "today" ? today : view === "tomorrow" ? addDays(today, 1) : date;
  const start = /^\d{4}-\d{2}-\d{2}$/.test(day) ? khDayStart(day) : NaN;
  return Number.isFinite(start) ? [start, start + DAY] : null;
}

/** The periods to ask for: the view plus the next 14 days (for "next release"), in one request when it fits the 62-day limit. */
export function askFor([from, to]: [number, number], now: number): [number, number][] {
  const soon: [number, number] = [now - DAY, now + 14 * DAY];
  const all: [number, number] = [Math.min(from, soon[0]), Math.max(to, soon[1])];
  return all[1] - all[0] <= 60 * DAY ? [all] : [[from, to], soon];
}
