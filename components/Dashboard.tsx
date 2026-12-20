"use client";
import { ArrowUpRight, ChevronRight, Play, PlugZap, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { dailyTotals, DEFAULT_WATCHLIST, khDate, load, mt5Get, signed, SYMBOLS, type Session } from "@/lib/data";
import { artOf, COUNTRIES, type EconEvent, type NewsItem } from "@/lib/newsView";
import { journalStats } from "@/lib/pnlView";
import type { AccountView, Pnl } from "@/lib/status";
import { khDayStart, khParts } from "@/lib/time";
import { clock, StatusPill, tone } from "./Analytics";
import { BrokerLogo, TypeBadge } from "./BrokerParts";
import type { Entry } from "./Calendar";
import { dayName, Waiting } from "./Parts";
import PnlChart, { type Bar } from "./PnlChart";
import { Asset, type T } from "./ui";
import { impactName, useUpcoming } from "./Upcoming";

/** What the page knows about this month. Null figures are unknown and shown as "—", never as zero. */
type Month = { bars: Bar[]; net: number | null; trades: number | null; winRate: number | null; unit: string };

/** The start page: the account and this month at a glance, what comes next, the latest news, the next lesson. */
export default function Dashboard({
  t,
  session,
  checked,
  entries,
  connect,
  openCalendar,
  symbols,
  select,
}: {
  t: T;
  session: Session | null;
  checked: boolean;
  entries: Entry[];
  connect: (manage?: boolean) => void;
  openCalendar: (e?: EconEvent) => void;
  symbols: string[];
  select: (s: string) => void;
}) {
  const today = khDate();
  const month = today.slice(0, 7);
  const [account, setAccount] = useState<AccountView | null>(null);
  const [data, setData] = useState<Month | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setAccount(null);
    setData(null);
    setFailed(false);
    if (!session) return;
    let dead = false;
    let first = true;
    let timer: ReturnType<typeof setTimeout>;
    const self = session.provider === "self-hosted";
    async function poll() {
      let wait = 3e4;
      try {
        if (document.hidden) wait = 5e3;
        else if (self) {
          const r = await fetch(`/api/mt5/pnl?account=${session!.id}&from=${month}-01&to=${today}${first ? "&open=1" : ""}`, { cache: "no-store", signal: AbortSignal.timeout(2e4) });
          if (!r.ok) throw Error();
          const j: { pnl: Pnl; account: AccountView } = await r.json();
          if (dead) return;
          first = false;
          const known = !j.pnl.missing.length || j.pnl.months.length > 0;
          setAccount(j.account);
          setData({
            bars: j.pnl.days.map((d) => ({ key: d.date, value: Number(d.net) })),
            net: known ? Number(j.pnl.totals.net) : null,
            trades: known ? j.pnl.totals.trades : null,
            winRate: known ? j.pnl.totals.winRate : null,
            unit: j.account.currency,
          });
          if (["queued", "connecting", "synchronizing"].includes(j.account.status)) wait = 3e3;
        } else {
          const r = await mt5Get(session!, "deals?month=" + month);
          if (dead) return;
          if (!Array.isArray(r.deals)) throw Error();
          const ready = session!.kind === "bridge" || r.sync?.complete;
          const days = dailyTotals(r.deals);
          const net = Object.values(days).reduce((s, v) => s + Math.round(v * 1e6), 0) / 1e6;
          setData({ bars: Object.entries(days).map(([key, value]) => ({ key, value })), net: ready ? net : null, trades: null, winRate: null, unit: session!.currency });
        }
        if (!dead) setFailed(false);
      } catch {
        if (!dead) setFailed(true);
      }
      if (!dead) timer = setTimeout(poll, wait);
    }
    poll();
    return () => {
      dead = true;
      clearTimeout(timer);
    };
  }, [session, month, today]);

  // Without a linked account, the member's own journal fills the page when it has entries this month.
  const own = entries.filter((e) => e.date?.startsWith(month + "-"));
  const unit = own.some((e) => e.currency === "USD") ? "USD" : "USC";
  const journal = own.filter((e) => e.currency === unit);
  const days = dailyTotals(journal);
  const shown: Month | null = session
    ? data
    : journal.length
      ? {
          bars: Object.entries(days).map(([key, value]) => ({ key, value })),
          net: Object.values(days).reduce((s, v) => s + Math.round(v * 1e6), 0) / 1e6,
          trades: journal.length,
          winRate: journalStats(journal.map((e) => e.amount || 0)).winRate,
          unit,
        }
      : null;
  const snap = account?.snapshot;
  const dash = (v: string | null | undefined) => (v == null ? "—" : Number(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
  const latest = shown?.bars
    .map((b) => b.key)
    .sort()
    .at(-1);
  const tiles: [string, string, string?][] = !shown
    ? []
    : [
        ...(session?.provider === "self-hosted" ? ([[t("សមតុល្យ", "Balance"), dash(snap?.balance)], ["Equity", dash(snap?.equity)]] as [string, string][]) : []),
        [t("ចំណេញខាតសុទ្ធខែនេះ", "Net P&L this month"), shown.net == null ? "—" : signed(shown.net), tone(shown.net || 0)],
        ...(shown.trades == null ? [] : ([[session ? t("ការជួញដូរបានបិទ", "Closed trades") : t("កំណត់ត្រា", "Entries"), String(shown.trades)]] as [string, string][])),
        ...(session?.provider === "self-hosted" || !session ? ([[t("អត្រាឈ្នះ", "Win rate"), shown.winRate == null ? "—" : shown.winRate + "%"]] as [string, string][]) : []),
      ];

  return (
    <div className="dash">
      {session ? (
        <a className="block dashaccount" href="#accounts">
          <BrokerLogo name={session.broker || "MT5"} />
          <span>
            <b>
              {session.broker || "MetaTrader 5"} {(session.kind === "cloud" || session.real) && <TypeBadge real={!!session.real} />}
              {(session.simulated || account?.simulated) && <em className="neg">SIMULATED</em>}
            </b>
            <small>
              {session.account}
              {session.server && " · " + session.server}
            </small>
          </span>
          <span className="dashstate">
            {account && <StatusPill t={t} account={account} />}
            {account?.lastSync && (
              <small>
                {t("សមកាលកម្ម", "Synced")} {clock(account.lastSync)}
              </small>
            )}
          </span>
          <ChevronRight size={18} />
        </a>
      ) : checked ? (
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
            <h2 id="mt5hero">{t("ភ្ជាប់គណនី MT5 របស់អ្នក", "Connect your MT5 account")}</h2>
            <p>{t("តាមដាន P&L ប្រចាំថ្ងៃ និងប្រវត្តិជួញដូរ។", "Track your daily P&L and trade history.")}</p>
            <div className="herobuttons">
              <button className="primary" onClick={() => connect()}>
                <PlugZap size={20} /> {t("ភ្ជាប់ MT5", "Connect MT5")}
              </button>
              <span title={t("គេហទំព័រមិនអាចជួញដូរ ដាក់ ឬដកប្រាក់បានទេ។", "The website cannot trade, deposit or withdraw.")}>
                <ShieldCheck size={22} /> {t("អានតែប៉ុណ្ណោះ", "Read-only access")}
              </span>
            </div>
          </div>
        </section>
      ) : (
        <div className="mt5hero blank" role="status" aria-label={t("កំពុងផ្ទុក…", "Loading…")} />
      )}

      {session && !shown && !failed && <Waiting t={t} rows={3} />}
      {session && failed && (
        <p className="notice" role="status">
          {data
            ? t("គេហទំព័រមិនឆ្លើយតប។ កំពុងបង្ហាញទិន្នន័យដែលទទួលបានចុងក្រោយ។", "The website is not answering. Showing the last data received.")
            : t("មិនអាចទាញទិន្នន័យគណនីបាន — នេះមិនមែនចំណេញខាតសូន្យទេ។", "The account data could not be loaded. This is not zero P&L.")}
        </p>
      )}

      {shown && (
        <>
          <div className="stats five">
            {tiles.map(([label, value, cls]) => (
              <div key={label}>
                <small>{label}</small>
                <b className={cls || ""}>
                  {value} {!value.endsWith("%") && value !== "—" && value !== String(shown.trades) && <small>{shown.unit}</small>}
                </b>
              </div>
            ))}
          </div>
          <section className="block padded">
            <PnlChart t={t} bars={shown.bars} unit={shown.unit} month={month} />
            <div className="chartlinks">
              <a href="#calendar">{t("បើកប្រតិទិន P&L", "Open the P&L calendar")}</a>
              {latest && (
                <a href={"#calendar/" + latest}>
                  {t("ថ្ងៃជួញដូរចុងក្រោយ", "Latest trading day")}: {dayName(t, khDayStart(latest), "day")}
                </a>
              )}
            </div>
          </section>
        </>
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
          <span className="when" title={t("ម៉ោងកម្ពុជា (UTC+7)", "Cambodia time (UTC+7)")}>
            <b>{dayName(t, e.starts)}</b>
            <small>{e.tentative ? t("មិនទាន់កំណត់ម៉ោង", "Time not set") : khParts(e.starts).time}</small>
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
