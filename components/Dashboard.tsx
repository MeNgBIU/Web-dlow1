"use client";
import { ChartCandlestick, ChevronRight, Play, PlugZap, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { dailyTotals, khDate, load, mt5Get, signed, type Session } from "@/lib/data";
import type { EconEvent, NewsItem } from "@/lib/newsView";
import { journalStats } from "@/lib/pnlView";
import type { AccountView, Pnl } from "@/lib/status";
import { khDayStart, khParts } from "@/lib/time";
import { clock, StatusPill, tone } from "./Analytics";
import { BrokerLogo, TypeBadge } from "./BrokerParts";
import type { Entry } from "./Calendar";
import { dayName, Waiting } from "./Parts";
import PnlChart, { type Bar } from "./PnlChart";
import { Asset, type T } from "./ui";
import Upcoming from "./Upcoming";

/** What the page knows about this month. Null figures are unknown and shown as "—", never as zero. */
type Month = { bars: Bar[]; net: number | null; trades: number | null; winRate: number | null; unit: string };

/** The start page: the account and this month at a glance, what comes next, the latest news, the next lesson. */
export default function Dashboard({
  t,
  session,
  checked,
  guest,
  signIn,
  entries,
  connect,
  openCalendar,
  symbols,
  select,
}: {
  t: T;
  session: Session | null;
  checked: boolean;
  guest: boolean;
  signIn: string;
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
      ) : checked && !shown ? (
        <section className="block welcome">
          <div>
            <h2>{t("មើលចំណេញខាត MT5 របស់អ្នកបានច្បាស់ រាល់ថ្ងៃ", "See your MT5 profit and loss clearly, every day")}</h2>
            <p>{t("ភ្ជាប់គណនី ហើយមើលប្រតិទិន P&L ប្រវត្តិជួញដូរ និងស្ថិតិជាភាសាខ្មែរ។", "Connect your account to get a P&L calendar, trade history and statistics.")}</p>
            <div className="welcomebuttons">
              <button className="primary" onClick={() => connect()}>
                <PlugZap size={18} /> {t("ភ្ជាប់គណនី MT5", "Connect an MT5 account")}
              </button>
              <a className="outline" href="#chart">
                <ChartCandlestick size={18} /> {t("បើកក្រាហ្វ", "Open the chart")}
              </a>
            </div>
            <p className="reassure">
              <ShieldCheck size={18} />
              {t("អានតែប៉ុណ្ណោះ៖ គេហទំព័រមិនអាចជួញដូរ ដាក់ ឬដកប្រាក់បានទេ។", "Read only: the website cannot trade, deposit or withdraw.")}
            </p>
          </div>
          <ol>
            <li>
              <b>{t("ជ្រើស Broker និង Server", "Choose your broker and server")}</b>
              <span>{t("ដូចក្នុងកម្មវិធី MetaTrader 5។", "The same ones as in MetaTrader 5.")}</span>
            </li>
            <li>
              <b>{t("ចូលគណនី", "Sign in to the account")}</b>
              <span>{t("អ្នកអាចប្រើលេខសម្ងាត់ Investor ដែលអានបានតែប៉ុណ្ណោះ។", "You can use the investor password, which is read-only.")}</span>
            </li>
            <li>
              <b>{t("មើលលទ្ធផលប្រចាំថ្ងៃ", "See each day’s result")}</b>
              <span>{t("ប្រតិទិន P&L បំពេញដោយខ្លួនឯង។", "The P&L calendar fills in by itself.")}</span>
            </li>
          </ol>
        </section>
      ) : null}
      {guest && checked && (
        <p className="signin">
          <span>{t("មានគណនីរួចហើយ?", "Already have an account?")}</span>
          <a href={signIn} target="_top">
            {t("ចូល ឬបង្កើតគណនី", "Sign in or create an account")}
          </a>
        </p>
      )}

      {(!checked || (session && !shown && !failed)) && <Waiting t={t} rows={3} />}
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

      <div className="dashgrid">
        <div>
          <Upcoming t={t} open={openCalendar} />
        <section className="block quickcharts" aria-labelledby="quickcharts">
          <div className="blockhead">
            <h2 id="quickcharts">{t("បញ្ជីតាមដាន", "Watchlist")}</h2>
            <div className="grow" />
            <a className="seeall" href="#chart">
              {t("បើកក្រាហ្វ", "Open chart")}
            </a>
          </div>
          <div className="quicklist">
            {symbols.slice(0, 8).map((s) => (
              <button key={s} onClick={() => select(s)}>
                <Asset sym={s} /> {s}
              </button>
            ))}
            {!symbols.length && <p className="nothing">{t("បញ្ជីទទេ", "The list is empty")}</p>}
          </div>
        </section>
        </div>
        <div>
          <Headlines t={t} />
          <NextLesson t={t} />
        </div>
      </div>
    </div>
  );
}

/** The four newest official press releases. */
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
      <div className="blockhead">
        <h2 id="headlines">{t("ព័ត៌មានថ្មីៗ", "Latest news")}</h2>
        <div className="grow" />
        <a className="seeall" href="#news">
          {t("ទាំងអស់", "See all")}
        </a>
      </div>
      {!items && !failed && <Waiting t={t} rows={3} />}
      {failed && <p className="nothing">{t("មិនអាចទាញព័ត៌មានថ្មីបាន", "The news could not be loaded")}</p>}
      {items?.slice(0, 4).map((i) => (
        <a key={i.url} className="newscard" href={i.url} target="_blank" rel="noopener noreferrer">
          <img src={`/flags/${i.source === "ECB" ? "eu" : "us"}.svg`} alt="" width={28} height={28} decoding="async" />
          <span>
            <b>{i.title}</b>
            <small>
              {i.source} · {dayName(t, i.at)} {khParts(i.at).time}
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
    <section className="block" aria-labelledby="nextlesson">
      <div className="blockhead">
        <h2 id="nextlesson">{next?.started ? t("បន្តរៀន", "Continue learning") : t("មេរៀនវីដេអូ", "Academy")}</h2>
        <div className="grow" />
        <a className="seeall" href="#lessons">
          {t("ទាំងអស់", "See all")}
        </a>
      </div>
      <a className="lessonline" href="#lessons">
        <span className="lessonpic">
          <img src={lesson?.thumb || "/lesson.svg"} alt="" loading="lazy" />
          <Play size={18} fill="currentColor" />
        </span>
        <span>
          <b>{lesson ? t(lesson.titleKm || lesson.titleEn, lesson.titleEn || lesson.titleKm) : t("របៀបអានទៀនតម្លៃ", "How to read a candlestick")}</b>
          {!!next?.total && <small>{t(`បានរៀនចប់ ${next.done} / ${next.total}`, `${next.done} of ${next.total} completed`)}</small>}
        </span>
      </a>
    </section>
  );
}
