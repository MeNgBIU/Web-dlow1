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

