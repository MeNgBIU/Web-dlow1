// RSS parsing for the central bank feeds.
export type Item = { source: string; title: string; url: string; at: number };
const decode = (s: string) =>
  s
    .replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, "$1")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&amp;/g, "&")
    .trim();
const tag = (xml: string, name: string) => decode(xml.match(new RegExp("<" + name + "[^>]*>([\\s\\S]*?)</" + name + ">"))?.[1] || "");

export function parseFeed(xml: string, source: string, host: string): Item[] {
  const out: Item[] = [];
  for (const m of xml.matchAll(/<item\b[\s\S]*?<\/item>/g)) {
    const title = tag(m[0], "title").replace(/\s+/g, " ");
    let url = tag(m[0], "link");
    const at = Date.parse(tag(m[0], "pubDate"));
    try {
      const u = new URL(url);
      if (u.protocol !== "https:" || u.hostname !== host) continue;
      u.pathname = u.pathname.replace(/\/{2,}/g, "/");
      url = u.toString();
    } catch {
      continue;
    }
    if (title && Number.isFinite(at)) out.push({ source, title: title.slice(0, 300), url, at });
  }
  return out;
}

const FEEDS = [
  { source: "Federal Reserve", url: "https://www.federalreserve.gov/feeds/press_all.xml", host: "www.federalreserve.gov" },
  { source: "ECB", url: "https://www.ecb.europa.eu/rss/press.html", host: "www.ecb.europa.eu" },
];
let cache: { items: Item[]; at: number } | null = null;

/** Central bank releases, fetched on the server and cached for five minutes. A failed feed simply contributes no items. */
export async function marketNews(fresh = false) {
  if (fresh || !cache || Date.now() - cache.at > 3e5) cache = await load();
  return cache;
}
/** For the admin page: what visitors get at the moment. Fetches nothing. */
export const newsState = () => ({ at: cache?.at ?? null, feeds: FEEDS.map((f) => ({ source: f.source, items: cache?.items.filter((i) => i.source === f.source).length ?? 0 })) });

async function load(): Promise<{ items: Item[]; at: number }> {
  const results = await Promise.all(
    FEEDS.map(async (f) => {
      try {
        const r = await fetch(f.url, {
          headers: { "User-Agent": "Mozilla/5.0 (compatible; ATC-news/1.0)", Accept: "application/rss+xml, application/xml, text/xml" },
          signal: AbortSignal.timeout(8e3),
          cache: "no-store",
        });
        if (!r.ok) return [];
        return parseFeed(await r.text(), f.source, f.host);
      } catch {
        return [];
      }
    }),
  );
  const items = results
    .flat()
    .sort((a, b) => b.at - a.at)
    .slice(0, 12);
  return { items, at: Date.now() };
}
