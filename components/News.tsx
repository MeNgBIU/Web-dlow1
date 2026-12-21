"use client";
import { ArrowRight, ChevronRight, ExternalLink, Newspaper, Plus, RefreshCw, Search, SquarePen, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { BRAND } from "@/lib/brand";
import { artOf, CATEGORIES, categoriesOf, topicOf, type EconEvent, type NewsCategory, type NewsItem } from "@/lib/newsView";
import type { ChartTheme } from "@/lib/themes";
import { khParts } from "@/lib/time";
import type { Entry } from "./Calendar";
import { dayName } from "./Parts";
import { Modal, type T } from "./ui";
import Upcoming from "./Upcoming";

const BANKS: Record<string, { name: string; flag: string; currency: string; home: string }> = {
  "Federal Reserve": { name: "Federal Reserve", flag: "us", currency: "USD", home: "https://www.federalreserve.gov/newsevents/pressreleases.htm" },
  ECB: { name: "European Central Bank", flag: "eu", currency: "EUR", home: "https://www.ecb.europa.eu/press/pr/html/index.en.html" },
};
const COMMUNITY = "community";
const PAGE = 6; // rows of "Latest news" at first, and how many more each "Load more" shows
type Story = { id: string; source: string; title: string; url: string; at: number; post?: Entry; cats: NewsCategory[] };

/** News: the newest central bank releases and community posts, the next economic events, and TradingView's top stories. */
export default function News({
  t,
  theme,
  posts,
  create,
  edit,
  remove,
  openCalendar,
}: {
  t: T;
  theme: ChartTheme;
  posts: Entry[];
  create: () => void;
  edit: (e: Entry) => void;
  remove: (e: Entry) => void;
  openCalendar: (e?: EconEvent) => void;
}) {
  const [items, setItems] = useState<NewsItem[]>([]);
  const [at, setAt] = useState(0);
  const [busy, setBusy] = useState(true);
  const [failed, setFailed] = useState(false);
  const [again, setAgain] = useState(0);
  const [category, setCategory] = useState<NewsCategory | "">("");
  const [source, setSource] = useState(""); // empty: every source
  const [query, setQuery] = useState("");
  const [count, setCount] = useState(PAGE);
  const [open, setOpen] = useState<Story | null>(null);

  // Federal Reserve and ECB press releases, fetched by the server and asked again every five minutes.
  useEffect(() => {
    let dead = false;
    async function get() {
      setBusy(true);
      try {
        const r = await fetch("/api/market-news", { cache: "no-store" });
        if (!r.ok) throw Error();
        const j = await r.json();
        if (dead) return;
        setItems(j.items);
        setAt(j.at);
        setFailed(false);
      } catch {
        if (!dead) setFailed(true); // what is already on the page stays
      } finally {
        if (!dead) setBusy(false);
      }
    }
    get();
    const id = setInterval(get, 3e5);
    return () => {
      dead = true;
      clearInterval(id);
    };
  }, [again]);

  const name = (s: string) => (s === COMMUNITY ? t("សហគមន៍ " + BRAND, BRAND + " community") : BANKS[s]?.name || s);
  const topic = (s: Story) => {
    const x = s.post ? null : topicOf(s);
    return x ? t(...x) : "";
  };
  const catName = (c: NewsCategory) => t(...CATEGORIES.find(([k]) => k === c)![1]);
  const stories: Story[] = [
    ...items.map((i) => ({ id: i.url, ...i, cats: categoriesOf(i) })),
    ...posts.map((p) => ({ id: p.id, source: COMMUNITY, title: p.title, url: p.url, at: p.created || 0, post: p, cats: categoriesOf({ source: COMMUNITY, title: p.title, body: p.body }) })),
  ].sort((a, b) => b.at - a.at);
  const words = query.toLowerCase().trim();
  const shown = stories.filter(
    (s) =>
      (!category || s.cats.includes(category)) &&
      (!source || s.source === source) &&
      [s.title, s.post?.body, name(s.source), s.source, topic(s), ...s.cats.map(catName)].join(" ").toLowerCase().includes(words),
  );
  // Only categories that have at least one story: no empty chip, nothing invented to fill one.
  const cats = CATEGORIES.map(([c]) => c).filter((c) => c === category || stories.some((s) => s.cats.includes(c)));
  const sources = [...Object.keys(BANKS), ...(posts.length ? [COMMUNITY] : [])];
  const filtered = !!(category || source || words);
  const lead = shown[0];
  const rest = shown.slice(1);
  const clear = () => (setCategory(""), setSource(""), setQuery(""), setCount(PAGE));
  const when = (s: Story) => (
    <time dateTime={new Date(s.at).toISOString()}>
      {dayName(t, s.at)}, {khParts(s.at).time}
    </time>
  );
  const flag = (s: Story, size: number) =>
    BANKS[s.source] ? <img className="srcflag" src={`/flags/${BANKS[s.source].flag}.svg`} alt="" width={size} height={size} decoding="async" /> : <Newspaper className="srcflag" size={size} />;
  // A drawing of the kind of news (our own, not a photograph of the event). Community posts have none unless they are about gold.
  const pic = (s: Story) => (s.post ? (s.cats.includes("gold") ? "/art/gold.webp" : "") : artOf(s));
  // The most telling category: "Central banks" only when nothing more precise applies.
  const best = (s: Story) => s.cats.find((c) => c !== "banks") ?? s.cats[0];
  const label = (s: Story) => (best(s) ? catName(best(s)!) : topic(s) || name(s.source));
  // A bank missing from the answer is said to be missing. It is never replaced with anything else.
  const missing = at ? Object.keys(BANKS).filter((b) => !items.some((i) => i.source === b)) : [];
  const refresh = t("ផ្ទុកឡើងវិញ", "Refresh");
  const addNews = t("បន្ថែមព័ត៌មាន", "Add news");

  return (
    <div className="newsgrid">
      <section className="newsmain" aria-labelledby="latest">
        <div className="newstools">
          <div className="finder">
            <Search size={18} />
            <input
              type="search"
              placeholder={t("ស្វែងរកព័ត៌មាន ឬពាក្យគន្លឹះ…", "Search news, topics or keywords…")}
              aria-label={t("ស្វែងរកព័ត៌មាន", "Search news")}
              value={query}
              onChange={(e) => (setQuery(e.target.value), setCount(PAGE))}
            />
          </div>
          <button className="outline icon" disabled={busy} aria-busy={busy} title={refresh} aria-label={refresh} onClick={() => setAgain((n) => n + 1)}>
            <RefreshCw size={18} className={busy ? "spin" : ""} />
          </button>
          <button className="outline icon" title={addNews} aria-label={addNews} onClick={create}>
            <Plus size={18} />
          </button>
        </div>
        <div className="newsfilters">
          <div className="pills" role="group" aria-label={t("ប្រភេទ", "Category")}>
            {(["", ...cats] as const).map((c) => {
              const text = c ? catName(c) : t("ទាំងអស់", "All");
              return (
                <button key={c} type="button" data-text={text} aria-pressed={category === c} onClick={() => (setCategory(c), setCount(PAGE))}>
                  {text}
                </button>
              );
            })}
          </div>
          <label className="sourcepick">
            <span className="quiet">{t("ប្រភព", "Source")}</span>
            <select value={source} onChange={(e) => (setSource(e.target.value), setCount(PAGE))}>
              <option value="">{t("គ្រប់ប្រភព", "All sources")}</option>
              {sources.map((s) => (
                <option key={s} value={s}>
                  {name(s)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="newsstate" role="status">
          <span>
            {at
              ? t(`ធ្វើបច្ចុប្បន្នភាព ${dayName(t, at)} ${khParts(at).time} (ម៉ោងកម្ពុជា UTC+7)`, `Updated ${dayName(t, at)}, ${khParts(at).time} (Cambodia time, UTC+7)`)
              : busy
                ? t("កំពុងផ្ទុក…", "Loading…")
                : ""}
            {filtered && stories.length > 0 && <> · {t(`${shown.length} ក្នុងចំណោម ${stories.length}`, `${shown.length} of ${stories.length}`)}</>}
          </span>
          {filtered && (
            <button type="button" className="seeall clearall" onClick={clear}>
              <X size={16} />
              {t("សម្អាតតម្រង", "Clear filters")}
            </button>
          )}
        </p>
        {(failed || missing.length > 0) && (
          <p className="notice" role="status">
            {t("មិនអាចទាញព័ត៌មានថ្មីបាន។ បើកប្រភពផ្ទាល់៖", "The feed is not available now. Open the source:")}{" "}
            {(missing.length ? missing : Object.keys(BANKS)).map((b) => (
              <a key={b} href={BANKS[b].home} target="_blank" rel="noopener noreferrer">
                {BANKS[b].name}
              </a>
            ))}
          </p>
        )}
        {busy && !items.length && !failed ? (
          <div className="newswait" role="status" aria-label={t("កំពុងផ្ទុក…", "Loading…")}>
            <i className="lead" />
            {Array.from({ length: 4 }, (_, i) => (
              <i key={i} />
            ))}
          </div>
        ) : (
          <>
            {lead && (
              <article className="leadstory" aria-labelledby="leadtitle">
                <div className="leadart">
                  {pic(lead) ? <Art src={pic(lead)} width={720} height={420} /> : <Newspaper size={56} />}
                  {pic(lead) && <small>{t("រូបគំនូរ", "Illustration")}</small>}
                </div>
                <div className="leadbody">
                  <span className="newstag">{label(lead)}</span>
                  <h3 id="leadtitle">
                    <button type="button" aria-haspopup="dialog" onClick={() => setOpen(lead)}>
                      {lead.title}
                    </button>
                  </h3>
                  {lead.post?.body && <p className="newssum">{lead.post.body}</p>}
                  <p className="newsmeta leadmeta">
                    {flag(lead, 20)}
                    <span>{name(lead.source)}</span>
                    <span className="newsnowrap newsstamp">
                      {when(lead)} <span className="newstz">UTC+7</span>
                    </span>
                  </p>
                  {lead.url ? (
                    <a className="primary" href={lead.url} target="_blank" rel="noopener noreferrer">
                      {t("អានអត្ថបទ", "Read article")}
                      <ArrowRight size={17} />
                    </a>
                  ) : (
                    <button type="button" className="primary" aria-haspopup="dialog" onClick={() => setOpen(lead)}>
                      {t("អានអត្ថបទ", "Read article")}
                      <ArrowRight size={17} />
                    </button>
                  )}
                </div>
              </article>
            )}
            {!!rest.length && (
              <>
                <h2 id="latest" className="newshead">
                  {t("ព័ត៌មានថ្មីៗ", "Latest news")}
                </h2>
                <div className="newslist">
                  {rest.slice(0, count).map((s) => (
                    <button key={s.id} type="button" className="newscard newsrow" aria-haspopup="dialog" onClick={() => setOpen(s)}>
                      <span className="newsthumb">{pic(s) ? <Art src={pic(s)} width={240} height={135} lazy /> : <Newspaper size={28} />}</span>
                      <span className="rowtext">
                        <b>{s.title}</b>
                        {s.post?.body && <span className="newssum">{s.post.body}</span>}
                        <small className="newsmeta">
                          {flag(s, 16)}
                          <span>{name(s.source)}</span>
                          <span className="newssep">·</span>
                          <span className="newsnowrap">{when(s)}</span>
                          {best(s) && <span className="newstag small">{catName(best(s)!)}</span>}
                        </small>
                      </span>
                      <ChevronRight size={20} />
                    </button>
                  ))}
                </div>
              </>
            )}
            {!rest.length && <h2 id="latest" className="quiet">{t("ព័ត៌មានថ្មីៗ", "Latest news")}</h2>}
          </>
        )}
        {!shown.length && !busy && !(failed && !stories.length) && (
          <div className="nothing">
            <p>{stories.length ? t("គ្មានព័ត៌មានត្រូវនឹងតម្រង", "No news matches the filters") : t("មិនទាន់មានព័ត៌មាន", "No news yet")}</p>
            {filtered && (
              <button type="button" className="outline" onClick={clear}>
                {t("សម្អាតតម្រង", "Clear filters")}
              </button>
            )}
          </div>
        )}
        {rest.length > count && (
          <button className="outline loadmore" onClick={() => setCount(count + PAGE)}>
            {t(`បង្ហាញបន្ថែម (នៅសល់ ${rest.length - count})`, `Load more (${rest.length - count} left)`)}
          </button>
        )}
      </section>
      <div className="newsside">
        <Upcoming t={t} open={openCalendar} />
        <TopStories key={String(theme.dark)} t={t} theme={theme} />
      </div>

      {open && (
        <Modal sheet title={t("ព័ត៌មានលម្អិត", "News details")} close={() => setOpen(null)}>
          <h3 className="storytitle">{open.title}</h3>
          <dl className="facts">
            <div>
              <dt>{t("ប្រភព", "Source")}</dt>
              <dd>{name(open.source)}</dd>
            </div>
            <div>
              <dt>{t("ពេលចេញផ្សាយ", "Published")}</dt>
              <dd>
                {dayName(t, open.at, "long")}, {khParts(open.at).time} (UTC+7)
              </dd>
            </div>
            {topic(open) && (
              <div>
                <dt>{t("ប្រធានបទ", "Topic")}</dt>
                <dd>{topic(open)}</dd>
              </div>
            )}
            {open.cats.length > 0 && (
              <div>
                <dt>{t("ប្រភេទ", "Category")}</dt>
                <dd>{open.cats.map(catName).join(", ")}</dd>
              </div>
            )}
            {BANKS[open.source] && (
              <div>
                <dt>{t("រូបិយប័ណ្ណ", "Currency")}</dt>
                <dd>{BANKS[open.source].currency}</dd>
              </div>
            )}
          </dl>
          <p>
            {open.post
              ? open.post.body
              : t("ប្រភពផ្ដល់តែចំណងជើងប៉ុណ្ណោះ។ សូមអានអត្ថបទពេញនៅគេហទំព័រផ្លូវការ។", "The source sends only the headline. Read the full text on its official website.")}
          </p>
          {open.url && (
            <a className="primary" href={open.url} target="_blank" rel="noopener noreferrer">
              <ExternalLink size={17} />
              {t("អានអត្ថបទពេញ", "Read the full text")}
            </a>
          )}
          {open.post && (
            <div className="sheetactions">
              <button
                className="outline"
                onClick={() => {
                  setOpen(null);
                  edit(open.post!);
                }}
              >
                <SquarePen size={17} />
                {t("កែប្រែ", "Edit")}
              </button>
              <button
                className="outline"
                onClick={() => {
                  setOpen(null);
                  remove(open.post!);
                }}
              >
                <Trash2 size={17} />
                {t("លុប", "Delete")}
              </button>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}

/** One of our own drawings. It fades in once loaded, so a slow picture never flashes half drawn. */
function Art({ src, width, height, lazy = false }: { src: string; width: number; height: number; lazy?: boolean }) {
  const [ready, setReady] = useState(false);
  return (
    <img
      className={"newsart" + (ready ? " ready" : "")}
      src={src}
      alt=""
      width={width}
      height={height}
      loading={lazy ? "lazy" : "eager"}
      decoding="async"
      ref={(e) => {
        if (e?.complete && e.naturalWidth) setReady(true);
      }}
      onLoad={() => setReady(true)}
    />
  );
}

/** TradingView's own "Top stories" widget. Its content belongs to TradingView and is shown as it is, with its attribution. */
function TopStories({ t, theme }: { t: T; theme: ChartTheme }) {
  const [ready, setReady] = useState(false); // until TradingView's page has loaded, a line says so
  const config = {
    feedMode: "all_symbols",
    colorTheme: theme.dark ? "dark" : "light",
    displayMode: "regular",
    isTransparent: true,
    width: "100%",
    height: "100%",
    locale: "en",
    utm_source: location.hostname,
    utm_medium: "widget_new",
    utm_campaign: "timeline",
  };
  return (
    <section className="block major" aria-labelledby="major">
      {/* The widget shows its own "Top Stories" title; ours is for screen readers only, so the page does not say it twice. */}
      <h2 id="major" className="quiet">
        {t("ព័ត៌មានកំពូលពី TradingView", "Top stories from TradingView")}
      </h2>
      {!ready && (
        <p className="majorwait" role="status">
          {t("កំពុងផ្ទុកព័ត៌មានកំពូលពី TradingView…", "Loading top stories from TradingView…")}
        </p>
      )}
      <iframe
        key={String(theme.dark)}
        title="TradingView Top Stories"
        loading="lazy"
        onLoad={() => setReady(true)}
        sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
        referrerPolicy="origin"
        src={"https://www.tradingview-widget.com/embed-widget/timeline/?locale=en#" + encodeURIComponent(JSON.stringify(config))}
      />
      <div className="majorlinks">
        <a href="https://www.tradingview.com/markets/currencies/news/" target="_blank" rel="noopener noreferrer">
          Forex
        </a>
        <a href="https://www.tradingview.com/symbols/XAUUSD/news/" target="_blank" rel="noopener noreferrer">
          XAUUSD
        </a>
        <div className="grow" />
        <a href="https://www.tradingview.com/news/top-providers/tradingview/" rel="noopener nofollow" target="_blank">
          Top stories by TradingView
        </a>
      </div>
    </section>
  );
}
