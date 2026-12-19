// Central bank releases (Federal Reserve, ECB), fetched on the server and cached for five minutes.
// A failed feed simply contributes no items, and the page shows its fallback message.
import { parseFeed, type Item } from "@/lib/server/news";

export const dynamic = "force-dynamic";

const FEEDS = [
  { source: "Federal Reserve", url: "https://www.federalreserve.gov/feeds/press_all.xml", host: "www.federalreserve.gov" },
  { source: "ECB", url: "https://www.ecb.europa.eu/rss/press.html", host: "www.ecb.europa.eu" },
];
let cache: { items: Item[]; at: number } | null = null;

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

export async function GET() {
  if (!cache || Date.now() - cache.at > 3e5) cache = await load();
  return Response.json(cache, { headers: { "Cache-Control": "no-store" } });
}
