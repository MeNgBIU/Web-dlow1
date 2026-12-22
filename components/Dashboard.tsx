"use client";
import { ArrowUpRight, CalendarDays, Play, PlugZap } from "lucide-react";
import { useEffect, useState } from "react";
import { DEFAULT_WATCHLIST, load, SYMBOLS, type Person } from "@/lib/data";
import { artOf, COUNTRIES, type EconEvent, type NewsItem } from "@/lib/newsView";
import { eventDay, zoneName } from "@/lib/econView";
import { KH_TZ, khParts, offsetName, zoneParts } from "@/lib/time";
import { dateName, dayName, eventZone, Waiting } from "./Parts";
import { Asset, type T } from "./ui";
import { impactName, useUpcoming } from "./Upcoming";

/** The start page, the same for everyone: the banner, the watchlist, what comes next, the latest news, the next lesson.
 *  Only the heading and the button of the banner follow the visitor. Account figures are on the P&L calendar and MT5 accounts. */
export default function Dashboard({
  t,
  person,
  linked,
  checked,
  connect,
  openCalendar,
  symbols,
  select,
}: {
  t: T;
  person: Person | null;
  linked: boolean;
  checked: boolean;
  connect: () => void;
  openCalendar: (e?: EconEvent) => void;
  symbols: string[];
  select: (s: string) => void;
}) {
  return (
    <div className="dash">
      {checked ? (
        <section className="mt5hero" aria-labelledby="mt5hero">
          <img
            src="/art/hero.webp"
            srcSet="/art/hero-small.webp 800w, /art/hero.webp 1600w"
            sizes="(max-width: 760px) 490px, 700px"
            alt=""
            width={1600}
            height={400}
            fetchPriority="high"
          />
          <div>
            <h2 id="mt5hero">{person ? t(`សូមស្វាគមន៍ ${person.name}`, `Welcome, ${person.name}`) : t("ភ្ជាប់គណនី MT5 របស់អ្នក", "Connect your MT5 account")}</h2>
            <p>{t("តាមដាន P&L ប្រចាំថ្ងៃ និងប្រវត្តិជួញដូរ។", "Track your daily P&L and trade history.")}</p>
            {person && linked ? (
              <a className="primary" href="#calendar">
                <CalendarDays size={20} /> {t("មើលប្រតិទិន P&L", "View P&L Calendar")}
              </a>
            ) : (
              <button className="primary" onClick={connect}>
                <PlugZap size={20} /> {t("ភ្ជាប់ MT5", "Connect MT5")}
              </button>
            )}
          </div>
        </section>
      ) : (
        <div className="mt5hero blank" role="status" aria-label={t("កំពុងផ្ទុក…", "Loading…")} />
      )}

      <section aria-labelledby="quickcharts">
        <h2 id="quickcharts">{t("បញ្ជីតាមដាន", "Watchlist")}</h2>
        {symbols.length ? (
          <div className="instruments">
            {featured(symbols).map((s) => (
              <button key={s} aria-label={t("បើកក្រាហ្វ ", "Open the chart of ") + s} onClick={() => select(s)}>
                <Instrument sym={s} />
                <b>{s}</b>
                <ArrowUpRight size={20} />
              </button>
            ))}
          </div>
        ) : (
          <p className="block nothing">{t("បញ្ជីទទេ", "The list is empty")}</p>
        )}
      </section>

      <div className="dashgrid">
        <Events t={t} open={openCalendar} />
        <Headlines t={t} />
      </div>
      <NextLesson t={t} />
    </div>
  );
}

const FIVE = ["XAUUSD", "EURUSD", "GBPUSD", "USDJPY", "BTCUSD"];
/** Five symbols of the watchlist: the usual five, or the first ones of a list the member changed. */
const featured = (list: string[]) => (list.join() === DEFAULT_WATCHLIST.join() ? FIVE : list.slice(0, 5));

/** One clear picture per symbol: gold bars, the coin, or the flag of the currency that is not the dollar. */
function Instrument({ sym }: { sym: string }) {
  const [, base, quote] = SYMBOLS[sym];
  if (base === "gold") return <img className="goldbars" src="/art/gold.webp" alt="" width={240} height={180} decoding="async" />;
  if (base === "btc")
    return (
      <svg className="round" viewBox="0 0 32 32" aria-hidden="true">
        <circle cx="16" cy="16" r="16" fill="#f7931a" />
        <path
          fill="#fff"
          d="M23.19 14.02c.31-2.1-1.29-3.22-3.47-3.98l.71-2.84-1.73-.43-.69 2.77c-.45-.12-.92-.22-1.38-.33l.69-2.78L15.6 6l-.71 2.84c-.38-.09-.75-.17-1.1-.26v-.01l-2.39-.6-.46 1.85s1.28.3 1.26.31c.7.18.83.64.8 1.01l-.8 3.23.18.06-.18-.05-1.13 4.54c-.09.21-.3.53-.8.41.02.02-1.25-.32-1.25-.32l-.86 1.98 2.25.56 1.23.32-.71 2.87 1.72.43.71-2.84c.47.13.93.25 1.38.36l-.71 2.83 1.73.43.71-2.87c2.95.56 5.17.33 6.1-2.33.75-2.15-.04-3.39-1.59-4.2 1.13-.26 1.98-1 2.21-2.53zm-3.95 5.54c-.54 2.14-4.15.98-5.32.69l.95-3.8c1.17.29 4.93.87 4.37 3.11zm.53-5.57c-.49 1.95-3.49.96-4.47.72l.86-3.45c.98.24 4.12.69 3.61 2.73z"
        />
      </svg>
    );
  if (["silver", "eth"].includes(base)) return <Asset sym={sym} large />;
  return <img className="round" src={`/flags/${base === "us" ? quote : base}.svg`} alt="" width={40} height={40} decoding="async" />;
}

/** The next three releases, in Cambodia time. A press opens the details in the calendar. */
function Events({ t, open }: { t: T; open: (e?: EconEvent) => void }) {
  const { next, failed } = useUpcoming(3);
  const tz = eventZone();
  const level = impactName(t);
  return (
    <section className="block" aria-labelledby="upcoming">
      <div className="dashhead">
        <h2 id="upcoming">{t("ព្រឹត្តិការណ៍ខាងមុខ", "Upcoming events")}</h2>
        <button className="seeall" onClick={() => open()}>
          {t("មើលប្រតិទិន", "View calendar")}
        </button>
      </div>
      {!next && !failed && <Waiting t={t} rows={3} />}
      {!next && failed && (
        <p className="notice" role="status">
          {t("មិនអាចផ្ទុកប្រតិទិនបាន", "The calendar could not be loaded")}
        </p>
      )}
      {next?.map((e) => (
        <button key={e.id} type="button" className="dashrow eventline" onClick={() => open(e)}>
          <span className="when" title={zoneName(t, tz, e.starts)}>
            <b>{dateName(t, eventDay(e, tz))}</b>
            <small>{e.tentative ? t("មិនទាន់កំណត់ម៉ោង", "Time not set") : zoneParts(e.starts, tz).time + (tz === KH_TZ ? "" : " " + offsetName(e.starts, tz))}</small>
          </span>
          {COUNTRIES[e.currency] ? (
            <img className="round" src={`/flags/${COUNTRIES[e.currency][0]}.svg`} alt={t(COUNTRIES[e.currency][1], COUNTRIES[e.currency][2])} width={34} height={34} decoding="async" />
          ) : (
            <i />
          )}
          <span className="what">{e.title}</span>
          <em className={"badge " + e.impact}>{level[e.impact]}</em>
        </button>
      ))}
      {next && !next.length && <p className="nothing">{t("គ្មានព្រឹត្តិការណ៍ក្នុង 14 ថ្ងៃខាងមុខ", "No events in the next 14 days")}</p>}
    </section>
  );
}

/** The three newest official press releases. */
function Headlines({ t }: { t: T }) {
  const [items, setItems] = useState<NewsItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const ctl = new AbortController();
    fetch("/api/market-news", { signal: ctl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j) => setItems(j.items.slice().sort((a: NewsItem, b: NewsItem) => b.at - a.at)))
      .catch(() => !ctl.signal.aborted && setFailed(true));
    return () => ctl.abort();
  }, []);
  return (
    <section className="block" aria-labelledby="headlines">
      <div className="dashhead">
        <h2 id="headlines">{t("ព័ត៌មានថ្មីៗ", "Latest news")}</h2>
        <a className="seeall" href="#news">
          {t("មើលទាំងអស់", "View all")}
        </a>
      </div>
      {!items && !failed && <Waiting t={t} rows={3} />}
      {failed && <p className="nothing">{t("មិនអាចទាញព័ត៌មានថ្មីបាន", "The news could not be loaded")}</p>}
      {items?.slice(0, 3).map((i) => (
        <a key={i.url} className="dashrow newsline" href={i.url} target="_blank" rel="noopener noreferrer">
          <img src={artOf(i)} alt="" width={480} height={240} decoding="async" />
          <span className="what">
            <span>{i.title}</span>
            <small>
              {i.source + "\u00a0·"}{" "}
              <time dateTime={new Date(i.at).toISOString()}>
                {dayName(t, i.at)} {khParts(i.at).time}
              </time>
            </small>
          </span>
        </a>
      ))}
      {items && !items.length && <p className="nothing">{t("មិនទាន់មានព័ត៌មាន", "No news yet")}</p>}
    </section>
  );
}

type Lesson = { id: string; titleKm: string; titleEn: string; thumb: string | null; video: string | null; status?: string };
/** The lesson that was started, or the first one that is not finished. */
function NextLesson({ t }: { t: T }) {
  const [next, setNext] = useState<{ lesson: Lesson | null; started: boolean; done: number; total: number } | null>(null);
  useEffect(() => {
    const ctl = new AbortController();
    fetch("/api/lessons", { cache: "no-store", signal: ctl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j) => {
        const progress: Record<string, { position: number; completed: boolean }> = j.signedIn ? j.progress : load("lesson-progress", {});
        const lessons: Lesson[] = j.lessons.filter((l: Lesson) => l.video && (!l.status || l.status === "published"));
        const open = lessons.filter((l) => !progress[l.id]?.completed);
        const started = open.find((l) => (progress[l.id]?.position || 0) > 5);
        setNext({ lesson: started || open[0] || null, started: !!started, done: lessons.length - open.length, total: lessons.length });
      })
      .catch(() => {});
    return () => ctl.abort();
  }, []);
  const lesson = next?.lesson;
  return (
    <section className="block academyline" aria-labelledby="nextlesson">
      <h2 id="nextlesson">{t("មេរៀនវីដេអូ", "Academy")}</h2>
      <a href={"#lessons/" + (lesson?.id ?? "intro")}>
        <span className="lessonpic">
          <img src={lesson?.thumb || "/lesson.svg"} alt="" loading="lazy" />
          <Play size={18} fill="currentColor" />
        </span>
        <span>
          <b>{lesson ? t(lesson.titleKm || lesson.titleEn, lesson.titleEn || lesson.titleKm) : t("របៀបអានទៀនតម្លៃ", "How to read a candlestick")}</b>
          {!!next?.total && <small>{t(`បានរៀនចប់ ${next.done} / ${next.total}`, `${next.done} of ${next.total} completed`)}</small>}
          <span className="watchlesson">
            {next?.started ? t("បន្តមេរៀន", "Continue lesson") : t("មើលមេរៀន", "Watch lesson")} <ArrowUpRight size={18} />
          </span>
        </span>
      </a>
    </section>
  );
}
