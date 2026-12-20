"use client";
import { ChevronRight, ExternalLink, Newspaper, Plus, RefreshCw, Search, SquarePen, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { BRAND } from "@/lib/brand";
import { topicOf, type EconEvent, type NewsItem } from "@/lib/newsView";
import type { ChartTheme } from "@/lib/themes";
import { khParts } from "@/lib/time";
import type { Entry } from "./Calendar";
import { dayName, Waiting } from "./Parts";
import { Modal, type T } from "./ui";
import Upcoming from "./Upcoming";

const BANKS: Record<string, { name: string; flag: string; currency: string; home: string }> = {
  "Federal Reserve": { name: "Federal Reserve", flag: "us", currency: "USD", home: "https://www.federalreserve.gov/newsevents/pressreleases.htm" },
  ECB: { name: "European Central Bank", flag: "eu", currency: "EUR", home: "https://www.ecb.europa.eu/press/pr/html/index.en.html" },
};
const COMMUNITY = "community";
const FIRST = 8;
type Story = { id: string; source: string; title: string; url: string; at: number; post?: Entry };

/** News: the newest releases and community posts, the next economic events, and TradingView's market stories. */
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
  const [category, setCategory] = useState(""); // a source or a topic; empty shows everything
  const [query, setQuery] = useState("");
  const [all, setAll] = useState(false);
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
  const stories: Story[] = [
    ...items.map((i) => ({ id: i.url, ...i })),
    ...posts.map((p) => ({ id: p.id, source: COMMUNITY, title: p.title, url: p.url, at: p.created || 0, post: p })),
  ].sort((a, b) => b.at - a.at);
  const shown = stories.filter(
    (s) => (!category || s.source === category || topic(s) === category) && [s.title, s.post?.body, name(s.source), topic(s)].join(" ").toLowerCase().includes(query.toLowerCase().trim()),
  );
  const topics = [...new Set(stories.map(topic).filter(Boolean))];
  const whole = !category && !query.trim(); // the newest story leads only when nothing is filtered out
  const lead = whole ? shown[0] : undefined;
  const rest = lead ? shown.slice(1) : shown;
  const line = (s: Story) => [s.post ? name(s.source) : s.source, dayName(t, s.at) + " " + khParts(s.at).time, topic(s)].filter(Boolean).join(" · ");
  const mark = (s: Story, size: number) => (BANKS[s.source] ? <img src={`/flags/${BANKS[s.source].flag}.svg`} alt="" width={size} height={size} decoding="async" /> : <Newspaper size={20} />);
  // A bank missing from the answer is said to be missing. It is never replaced with anything else.
  const missing = at ? Object.keys(BANKS).filter((b) => !items.some((i) => i.source === b)) : [];
  const again1 = t("ផ្ទុកឡើងវិញ", "Refresh");
  const addNews = t("បន្ថែមព័ត៌មាន", "Add news");

  return (
    <div className="newsgrid">
      <section className="newsmain" aria-labelledby="latest">
        <div className="newstools">
          <div className="finder">
            <Search size={18} />
            <input type="search" placeholder={t("ស្វែងរកព័ត៌មាន…", "Search news…")} aria-label={t("ស្វែងរកព័ត៌មាន", "Search news")} value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <button className="outline icon" disabled={busy} title={again1 + (at ? ` · ${khParts(at).time} UTC+7` : "")} aria-label={again1} onClick={() => setAgain((n) => n + 1)}>
            <RefreshCw size={18} className={busy ? "spin" : ""} />
          </button>
          <button className="outline icon" title={addNews} aria-label={addNews} onClick={create}>
            <Plus size={18} />
          </button>
        </div>
        <div className="pills" role="group" aria-label={t("ប្រភេទ", "Category")}>
          {["", ...Object.keys(BANKS), ...(posts.length ? [COMMUNITY] : []), ...topics].map((c) => (
            <button key={c} type="button" aria-pressed={category === c} onClick={() => (setCategory(c), setAll(false))}>
              {c === "" ? t("ទាំងអស់", "All") : topics.includes(c) ? c : name(c)}
            </button>
          ))}
        </div>
        <h2 id="latest" className="quiet">
          {t("ព័ត៌មានថ្មីៗ", "Latest news")}
        </h2>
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
        {busy && !items.length ? (
          <Waiting t={t} rows={FIRST} />
        ) : (
          <>
            {lead && (
              <button type="button" className="leadstory" aria-haspopup="dialog" onClick={() => setOpen(lead)}>
                <small>
                  {mark(lead, 22)}
                  {line(lead)}
                </small>
                <b>{lead.title}</b>
              </button>
            )}
            {!!rest.length && (
              <div className="block">
                {rest.slice(0, all ? undefined : FIRST).map((s) => (
                  <button key={s.id} type="button" className="newscard" aria-haspopup="dialog" onClick={() => setOpen(s)}>
                    {mark(s, 28)}
                    <span>
                      <b>{s.title}</b>
                      <small>{line(s)}</small>
                    </span>
                    <ChevronRight size={18} />
                  </button>
                ))}
              </div>
            )}
          </>
        )}
        {!shown.length && !busy && !(failed && !stories.length) && <p className="nothing">{stories.length ? t("គ្មានព័ត៌មានត្រូវនឹងតម្រង", "No news matches the filters") : t("មិនទាន់មានព័ត៌មាន", "No news yet")}</p>}
        {rest.length > FIRST && (
          <button className="btn-flat more" aria-expanded={all} onClick={() => setAll(!all)}>
            {all ? t("បង្ហាញតិចវិញ", "Show less") : t(`បង្ហាញទាំងអស់ (${rest.length})`, `Show all (${rest.length})`)}
          </button>
        )}
      </section>
      <div className="newsside">
        <Upcoming t={t} open={openCalendar} />
        <MajorNews t={t} theme={theme} />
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

/** TradingView's own "Top stories" widget. Its content belongs to TradingView and is shown as it is. */
function MajorNews({ t, theme }: { t: T; theme: ChartTheme }) {
  const config = {
    feedMode: "all_symbols",
    colorTheme: theme.dark ? "dark" : "light",
    displayMode: "regular",
    isTransparent: false,
    width: "100%",
    height: "100%",
    locale: "en",
    utm_source: location.hostname,
    utm_medium: "widget_new",
    utm_campaign: "timeline",
  };
  return (
    <section className="block major" aria-labelledby="major">
      <div className="blockhead">
        <h2 id="major">{t("ព័ត៌មានទីផ្សារសំខាន់ៗ", "Major Market News")}</h2>
      </div>
      <iframe
        key={String(theme.dark)}
        title="TradingView Market News"
        loading="lazy"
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
