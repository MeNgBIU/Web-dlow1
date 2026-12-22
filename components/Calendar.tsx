"use client";
import { Analytics, RefreshButton, tone } from "./Analytics";
import { BrokerLogo, Picker, TypeBadge, type Choice } from "./BrokerParts";
import History, { type Deal } from "./History";
import { MetricCard, MetricCards, metricState } from "./MetricCard";
import { dayName, Fold, MONTHS_KM, Segments, useMedia } from "./Parts";
import { ConnectBanner, DayDetails, fullDay, Legend, MonthGrid, NoDay, SyncDot, SyncStatus, type DayFigure } from "./PnlParts";
import { useSlide } from "./motion";
import { selfProblem } from "./SelfConnect";
import { CalendarDays, ChartNoAxesColumnIncreasing, ChevronLeft, ChevronRight, List, NotebookPen, Plus, PlugZap, RefreshCw, Scale, Target, TrendingDown, TrendingUp, TrendingUpDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { dailyTotals, khDate, load, mt5Get, mt5Post, save, sessionOf, signed, type Session } from "@/lib/data";
import { journalPeriod, journalStats, monthsBetween } from "@/lib/pnlView";
import type { AccountView, Pnl } from "@/lib/status";
import { khDayStart } from "@/lib/time";
import { Modal, type T } from "./ui";

export type Entry = {
  id: string;
  kind: string;
  title: string;
  body: string;
  url: string;
  date?: string;
  amount?: number;
  currency?: string;
  done?: boolean;
  created?: number;
};
type Ledger = { funding: number; adjustments: { type: string; count: number }[]; missingCosts: number; zoneVerified: boolean; balanced?: boolean | null };

const pad = (n: number) => String(n).padStart(2, "0");
const monthOf = (d: string) => d.slice(0, 7);
const isDay = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d);
const MOST_MONTHS = 24; // the longest trade history read at once
/** What the last answers for one account and one month said. An answer never outlives its account: `key` names both. */
type Feed = { key: string; rows: Deal[]; sync: string; synced: number; ledger: Ledger | null };
const NO_FEED: Feed = { key: "", rows: [], sync: "loading", synced: 0, ledger: null };

/** P&L calendar: manual USD / USC ledgers, or read-only MT5 deals grouped by Cambodia day. */
export default function Calendar({
  t,
  part,
  detail,
  session,
  setSession,
  items,
  journal,
  guest,
  checked,
  saved,
  add,
  edit,
  remove,
  connect,
  signIn,
}: {
  t: T;
  /** Which of the page's three parts is open. They share the account, the period and the figures. */
  part: "calendar" | "history" | "analytics";
  detail: string; // a day asked for in the address: opened in the calendar, or the only one listed in the history
  session: Session | null;
  setSession: (s: Session) => void;
  items: Entry[];
  /** Whether the member's own entries have been read. Until then they are unknown, not zero. */
  journal: "loading" | "failed" | "ready";
  guest: boolean;
  checked: boolean; // the server has said whether an MT5 account is linked
  saved: Entry | null; // the entry that was just added or changed
  add: (date: string, currency: string) => void;
  edit: (e: Entry) => void;
  remove: (e: Entry) => void;
  connect: (manage?: boolean) => void;
  signIn: () => void;
}) {
  const today = khDate();
  const [month, setMonth] = useState(monthOf(today));
  const [day, setDay] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [got, setGot] = useState<Feed>(NO_FEED);
  const [refresh, setRefresh] = useState(0);
  const [view, setView] = useState<"month" | "year" | "range">("month");
  const [range, setRange] = useState({ from: month + "-01", to: today });
  const [accounts, setAccounts] = useState<AccountView[]>([]);
  // Self-hosted MT5: the account's status and the figures for a month, a year or a chosen range.
  const [status, setStatus] = useState<AccountView | null>(null);
  const [figures, setFigures] = useState<{ key: string; pnl: Pnl } | null>(null);
  const [listed, setListed] = useState<{ key: string; rows: Deal[]; done: boolean; failed: string[] }>({ key: "", rows: [], done: false, failed: [] }); // the deals of a longer period, for the history
  const [offline, setOffline] = useState(false);
  const [cool, setCool] = useState(0); // the time Refresh works again
  const [layout, setLayout] = useState<"grid" | "list">(() => (load<string>("pnl-layout", "grid") === "list" ? "list" : "grid"));
  const [banner, setBanner] = useState(() => !closedBanner);
  const narrow = useMedia("(max-width: 590px)"); // phones: short amounts and a choice of calendar or list
  const wide = useMedia("(min-width: 1180px)"); // room for the day's details beside the calendar
  // The window became too narrow for the panel: its day does not jump up as a sheet that nobody asked for.
  const [wasWide, setWasWide] = useState(wide);
  if (wasWide !== wide) {
    setWasWide(wide);
    if (!wide) setDay("");
  }
  const shown = useRef({ deals: "", pnl: "" });
  const tabs = useSlide<HTMLElement>("[aria-current]", part);
  const [askedFor, setAskedFor] = useState(""); // the account whose Refresh was pressed, until the server has answered
  const [mode, setMode] = useState(session ? "mt5" : "manual");
  const mt5 = !!session && mode === "mt5";
  const self = session?.provider === "self-hosted";
  const online = mt5 && self; // the parts that only the self-hosted connector has
  const unit = mt5 ? session!.currency : currency;
  const [year, mon] = month.split("-").map(Number);
  const days = new Date(Date.UTC(year, mon, 0)).getUTCDate();
  const shifted = (n: number) => new Date(Date.UTC(year, mon + n - 1, 1)).toISOString().slice(0, 7);
  const monthNames = t(MONTHS_KM.join(" "), "January February March April May June July August September October November December").split(" ");
  const thisYear = Number(today.slice(0, 4));
  const firstYear = Math.min(2015, year);
  const years = Array.from({ length: Math.max(thisYear, year) - firstYear + 1 }, (_, i) => firstYear + i).reverse();
  const periodic = online || !mt5; // the other connections give one month at a time
  const period = periodic ? view : "month";
  const [from, to] = period === "year" ? [year + "-01-01", year + "-12-31"] : period === "range" ? [range.from, range.to] : [month + "-01", month + "-" + pad(days)];
  const only = part === "history" && isDay(detail) ? detail : ""; // the history of one day

  // Every answer is kept with the account and the period it belongs to. Another account's figures are never on the screen, not even for a moment.
  const id = session ? session.id || "mt5:" + session.account : "";
  const here = useRef(id);
  here.current = id;
  const asked = askedFor !== "" && askedFor === id;
  const wanted = useRef("");
  const dealsKey = id + "|" + month;
  const pnlKey = [id, from, to].join("|");
  const feed = !mt5 ? { ...NO_FEED, sync: "" } : got.key === dealsKey ? got : NO_FEED;
  const { sync, synced, ledger } = feed;
  const account = online && status?.id === id ? status : null;
  const pnl = online && figures?.key === pnlKey ? figures.pnl : null;

  useEffect(() => {
    setMode(session ? "mt5" : "manual");
    setCool(0);
    setOffline(false);
  }, [session]);
  useEffect(() => {
    if (!isDay(detail)) return;
    if (part === "calendar" && detail <= today) openDay(detail);
    if (part === "history") {
      setMonth(monthOf(detail));
      setView("month");
    }
  }, [detail, part]);
  // An entry that was just saved is shown where it went.
  useEffect(() => {
    if (!saved?.date) return;
    setCurrency(saved.currency || "USD");
    if (part === "calendar") {
      setMonth(monthOf(saved.date));
      setView("month");
      if (wide) setDay(saved.date);
    }
  }, [saved]);

  // MT5 deals for the month, refreshed every 30 s.
  useEffect(() => {
    if (!mt5) return;
    let dead = false;
    let timer: ReturnType<typeof setTimeout>;
    const key = dealsKey;
    const put = (change: Partial<Feed>) => setGot((now) => ({ ...(now.key === key ? now : NO_FEED), ...change, key }));
    if (shown.current.deals !== key) put({ ...NO_FEED });
    else if (!self) put({ sync: "loading" }); // Refresh was pressed: the last copy stays while the new one comes
    shown.current.deals = key;
    let wait = 3e4;
    let force = refresh > 0 && !self; // self-hosted: the Refresh button asks for the sync itself
    async function poll() {
      if (self && document.hidden) {
        timer = setTimeout(poll, 5e3); // a hidden page is not "being looked at"
        return;
      }
      try {
        const cloud = session!.kind === "cloud";
        const r = await mt5Get(session!, "deals?month=" + month + (cloud && force ? "&refresh=1" : ""));
        force = false;
        if (dead) return;
        if (!Array.isArray(r.deals)) throw Error();
        if (cloud) {
          // The server reports whether the month is fully synced; anything else is not shown as zero.
          // After a failure, the last complete copy stays on screen and is marked as old.
          const state = r.sync?.state;
          put({ rows: r.deals, sync: r.sync?.complete ? "" : state === "error" || state === "partial" ? state : "loading", synced: r.sync?.lastOk || 0, ledger: r.ledger ?? null });
          wait = state === "syncing" || state === "partial" || r.sync?.refreshing ? 3e3 : 3e4;
        } else put({ rows: r.deals, sync: "", synced: Date.now() });
      } catch {
        if (!dead) put({ sync: "error" });
      }
      if (!dead) timer = setTimeout(poll, wait);
    }
    poll();
    return () => {
      dead = true;
      clearTimeout(timer);
    };
  }, [mt5, self, session, month, refresh]);

  // Self-hosted: totals and status for the chosen period. The stored copy comes at once; a running sync is asked again soon.
  useEffect(() => {
    if (!online) return;
    const key = pnlKey;
    let open = shown.current.pnl !== key;
    shown.current.pnl = key;
    if (!from || !to || from > to) return;
    let dead = false;
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      if (document.hidden) {
        timer = setTimeout(poll, 5e3);
        return;
      }
      let wait = 3e4;
      try {
        const r = await fetch(`/api/mt5/pnl?account=${session!.id}&from=${from}&to=${to}${open ? "&open=1" : ""}`, { cache: "no-store", signal: AbortSignal.timeout(2e4) });
        if (!r.ok) throw Error();
        const j = await r.json();
        if (dead) return;
        open = false;
        setFigures({ key, pnl: j.pnl });
        setStatus(j.account);
        setOffline(false);
        if (["queued", "connecting", "synchronizing"].includes(j.account.status)) wait = 3e3;
      } catch {
        if (!dead) setOffline(true);
      }
      if (!dead) timer = setTimeout(poll, wait);
    }
    poll();
    return () => {
      dead = true;
      clearTimeout(timer);
    };
  }, [online, session, from, to, refresh]);

  // The history of a year or a range: the stored deals, one month after the other, the newest first.
  const span = online && part === "history" && period !== "month";
  const spanMonths = span ? monthsBetween(from, to).filter((m) => m <= monthOf(today)) : [];
  useEffect(() => {
    if (!span) return;
    let dead = false;
    (async () => {
      let rows: Deal[] = [];
      const failed: string[] = [];
      for (const m of spanMonths.slice(0, MOST_MONTHS)) {
        const r = await mt5Get(session!, "deals?month=" + m).catch(() => null);
        if (dead) return;
        if (Array.isArray(r?.deals)) rows = [...rows, ...r.deals];
        else failed.push(m);
        setListed((now) => (now.key === pnlKey && now.done ? now : { key: pnlKey, rows, done: false, failed: [] }));
      }
      if (!dead) setListed({ key: pnlKey, rows, done: true, failed });
    })();
    return () => {
      dead = true;
    };
  }, [span, pnlKey, refresh, account?.lastSync]);

  // The accounts of the list, with their status. Asked again when the status of the open one changes.
  useEffect(() => {
    if (!self) return setAccounts([]);
    let dead = false;
    fetch("/api/mt5/accounts", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => j && !dead && setAccounts(j.accounts.filter((a: AccountView) => a.provider === "self-hosted")))
      .catch(() => {});
    return () => {
      dead = true;
    };
  }, [self, session, account?.status, refresh]);
  // Connected, disconnected or deleted in the accounts dialog: ask for the new status now, not at the next poll.
  useEffect(() => {
    const changed = () => setRefresh((n) => n + 1);
    window.addEventListener("atc:accounts", changed);
    return () => window.removeEventListener("atc:accounts", changed);
  }, []);

  async function pull() {
    if (asked) return;
    setAskedFor(id);
    const r = await mt5Post("refresh", { account: session!.id, month: period === "month" ? month : monthOf(today) }).catch(() => null);
    const j = r?.ok ? await r.json().catch(() => null) : null;
    setAskedFor((now) => (now === id ? "" : now));
    if (here.current !== id) return; // another account was opened while the server was answering
    if (!j) return setOffline(true);
    setCool(Date.now() + (j.started ? 30 : j.wait) * 1e3);
    setStatus(j.account);
    setRefresh((n) => n + 1);
  }
  async function change(to: string) {
    const next = accounts.find((a) => a.id === to);
    if (!next) return;
    wanted.current = to;
    await mt5Post("choose", { account: to }).catch(() => null);
    if (wanted.current === to) setSession(sessionOf(next)); // the last choice wins, whichever answer comes first
  }

  const entries = items.filter((e) => e.currency === currency && e.date && e.date >= from && e.date <= to);
  const rows: (Entry | Deal)[] = !mt5 ? entries : span ? (listed.key === pnlKey ? listed.rows : []).filter((e) => e.date >= from && e.date <= to) : feed.rows.filter((e) => e.date?.startsWith(month + "-"));
  const book = mt5 ? pnl : journalPeriod(entries, from, to); // days and months of the period; null: not known (yet)
  const totals = period === "month" ? dailyTotals(rows) : {};
  const values = Object.values(totals);
  const net = rows.reduce((s, e) => s + Math.round((e.amount || 0) * 1e6), 0) / 1e6;
  const waiting = !mt5 ? journal !== "ready" : period === "month" ? !!sync && !synced : !pnl; // failed or pending is not zero P&L
  const missing = pnl?.missing || [];
  const unknown = online ? !pnl || (!!missing.length && !pnl.months.length) : waiting; // nothing stored for this period yet
  const busy = !!account && ["queued", "connecting", "synchronizing"].includes(account.status);
  const problem = [
    offline
      ? t("គេហទំព័រមិនឆ្លើយតប។ កំពុងបង្ហាញទិន្នន័យដែលទទួលបានចុងក្រោយ។", "The website is not answering. Showing the last data received.")
      : account?.error
        ? selfProblem(t, account.error)
        : sync === "partial" && period === "month"
          ? selfProblem(t, "history-incomplete")
          : "",
    missing.length && !busy
      ? t(
          `មិនទាន់មានទិន្នន័យពេញលេញសម្រាប់ ${missing.length > 3 ? missing.length + " ខែ" : missing.join(", ")}៖ នេះមិនមែនចំណេញខាតសូន្យទេ។`,
          `No complete data yet for ${missing.length > 3 ? missing.length + " months" : missing.join(", ")}: this is not zero P&L.`,
        )
      : "",
  ]
    .filter(Boolean)
    .join(" ");

  // What the history of a longer period does not hold is said under it.
  const unread = span && listed.key === pnlKey ? listed.failed.join(", ") : "";
  const historyNote = [
    unread && t(`មិនអាចអានប្រតិបត្តិការនៃ ${unread} បានទេ ដូច្នេះបញ្ជីនេះមិនពេញលេញ។`, `The deals of ${unread} could not be read, so this list is not complete.`),
    span && spanMonths.length > MOST_MONTHS && t(`បង្ហាញតែ ${MOST_MONTHS} ខែចុងក្រោយនៃចន្លោះនេះ។`, `Only the last ${MOST_MONTHS} months of this range are listed.`),
  ]
    .filter(Boolean)
    .join(" ");

  const warnings =
    mt5 && period === "month" && ledger && !waiting
      ? [
          ledger.adjustments.length && t("ការកែតម្រូវដែលមិនរាប់បញ្ចូល សូមផ្ទៀងផ្ទាត់ជាមួយ MT5៖ ", "Adjustments left out, please compare with MT5: ") + ledger.adjustments.map((a) => `${a.type} ×${a.count}`).join(", ") + ".",
          ledger.missingCosts && t(`ប្រតិបត្តិការ ${ledger.missingCosts} ខ្វះព័ត៌មានថ្លៃសេវា។`, `${ledger.missingCosts} deal(s) came without full cost fields.`),
          ledger.balanced === false && t("ប្រវត្តិដែលទទួលបានបូកមិនត្រូវនឹងសមតុល្យក្នុង MT5 ទេ ដូច្នេះអាចខ្វះប្រតិបត្តិការចាស់ៗ។", "The history received does not add up to the MT5 balance, so older deals may be missing."),
        ].filter(Boolean)
      : [];

  // Net P&L, win rate, trades and profit factor. The server calculates them for MT5; hand-written entries are counted here.
  const stats = journalStats(rows.map((e) => e.amount || 0));
  const total = Number(pnl?.totals.net || 0);
  const shownNet = online && period !== "month" ? total : net;
  const rate = online ? pnl?.totals.winRate : mt5 ? null : stats.winRate;
  const factor = online ? pnl?.totals.profitFactor : mt5 ? null : stats.profitFactor;
  const noNet = period === "month" ? waiting : unknown;
  // Missing figures that are still on their way. After a failure, or without an open MT5 session, nothing is coming: a dash, not a loading bar.
  const asking = !offline && !!from && !!to && from <= to;
  const statsComing = online ? asking && (!pnl || busy) : mt5 ? sync === "loading" : journal === "loading";
  const netComing = online && period === "month" ? asking && (busy || (sync === "loading" && (!account || account.live))) : statsComing;
  const coming = t("កំពុងទាញទិន្នន័យ…", "Syncing…");

  // What the chart draws: the days of a month, or the months of a longer period. An unknown month is left out, not drawn as zero.
  const long = period === "year" || (period === "range" && (Date.parse(range.to) - Date.parse(range.from)) / 864e5 > 62);
  const bars = book ? (long ? book.months.map((m) => ({ key: m.month, value: Number(m.net) })) : book.days.map((d) => ({ key: d.date, value: Number(d.net) }))) : Object.entries(totals).map(([key, value]) => ({ key, value }));
  const peak = Math.max(1e-9, ...(period === "month" ? values : ((period === "year" ? book?.months : book?.days) ?? []).map((x) => Number(x.net))).map(Math.abs));
  /** How large a result is beside the largest one shown. */
  const size = (v: number) => <i className="size" style={{ width: Math.max(8, (Math.abs(v) / peak) * 100) + "%" }} />;
  const trades = new Map((book && !unknown ? book.days : []).map((d) => [d.date, d.trades]));
  const squares = new Map<string, DayFigure>(Object.entries(totals).map(([date, v]) => [date, { net: v, trades: trades.get(date) ?? null }]));

  // The day whose details are open. On a wide screen the panel is always there, so it starts on the latest trading day.
  const latest = Object.keys(totals).sort().at(-1) || "";
  const picked = period !== "month" ? "" : day.startsWith(month) ? day : wide ? latest : "";
  /** Another period: the list of one single day ends with it. */
  const turn = (f: () => void) => {
    f();
    if (only) location.hash = "history";
  };
  const go = (next: string) =>
    turn(() => {
      setMonth(next);
      setDay("");
    });
  function openDay(date: string) {
    setMonth(monthOf(date));
    setView("month");
    setDay(date);
  }
  const leaveDay = () => !wide && setDay(""); // the sheet closes before another dialog opens
  const details = picked && (
    <DayDetails
      t={t}
      date={picked}
      unit={unit}
      rows={rows.filter((e) => e.date === picked)}
      net={totals[picked] || 0}
      waiting={waiting}
      mt5={mt5}
      trades={online && !unknown ? (trades.get(picked) ?? 0) : null}
      edit={(e) => {
        leaveDay();
        edit(e);
      }}
      remove={(e) => {
        leaveDay();
        remove(e);
      }}
      add={() => {
        leaveDay();
        add(picked, currency);
      }}
    />
  );
  const dayTitle = (date: string, size: "short" | "long" = "short") => dayName(t, khDayStart(date), size);
  const newDate = month === monthOf(today) ? today : month + "-01";
  const periodName =
    period === "month" ? monthNames[mon - 1] + " " + year : period === "year" ? String(year) : isDay(from) && isDay(to) ? dayName(t, khDayStart(from), "day") + " " + from.slice(0, 4) + " – " + dayName(t, khDayStart(to), "day") + " " + to.slice(0, 4) : "";

  // Every account the member can look at, plus the hand-written journal, in one list.
  const linked = accounts.length ? accounts : session ? [{ id: session.id || "mt5", broker: session.broker || "MT5", account: session.account, currency: session.currency, server: session.server || "", real: !!session.real }] : [];
  const choices: Choice[] = [
    ...linked.map((a) => ({
      value: a.id,
      text: [a.broker, a.real ? "REAL" : "DEMO", a.account, a.currency, a.server].join(" "),
      label: (
        <>
          <BrokerLogo name={a.broker} small />
          <span className="pickertext">
            {a.account} · {a.currency}
            <small>{a.server}</small>
          </span>
          {"status" in a && <SyncDot t={t} account={a.id === account?.id ? account : a} />}
          {(session?.kind === "cloud" || a.real) && <TypeBadge real={a.real} />}
        </>
      ),
    })),
    {
      value: "manual",
      text: t("កត់ដោយដៃ", "Manual journal"),
      label: (
        <>
          <i className="brokerlogo small" aria-hidden="true">
            <NotebookPen size={15} />
          </i>
          <span className="pickertext">
            {t("កត់ដោយដៃ", "Manual journal")}
            <small>{t("កំណត់ត្រាផ្ទាល់ខ្លួន", "Your own entries")}</small>
          </span>
        </>
      ),
    },
    {
      value: "manage",
      text: session ? t("គ្រប់គ្រងគណនី MT5", "Manage MT5 accounts") : t("ភ្ជាប់គណនី MT5", "Connect an MT5 account"),
      label: (
        <>
          <i className="brokerlogo small" aria-hidden="true">
            <PlugZap size={15} />
          </i>
          <span className="pickertext">{session ? t("គ្រប់គ្រងគណនី MT5", "Manage MT5 accounts") : t("ភ្ជាប់គណនី MT5", "Connect an MT5 account")}</span>
        </>
      ),
    },
  ];
  const periods: [typeof view, string][] = [
    ["month", t("ខែ", "Month")],
    ["year", t("ឆ្នាំ", "Year")],
    ["range", t("ចន្លោះថ្ងៃ", "Range")],
  ];
  function choose(to: string) {
    if (to === "manage") return connect(true);
    if (to === "manual") {
      wanted.current = "";
      return setMode("manual");
    }
    setMode("mt5");
    if (to !== (session?.id || "mt5")) change(to);
  }

  return (
    <div className="pnl">
      {banner && checked && !session && (
        <ConnectBanner
          t={t}
          guest={guest}
          connect={() => connect()}
          signIn={signIn}
          close={() => {
            closedBanner = true;
            setBanner(false);
          }}
        />
      )}
      <section className="acct" aria-label={t("គណនី", "Account")}>
        <Picker t={t} label={t("គណនី", "Account")} value={mt5 ? session!.id || "mt5" : "manual"} change={choose} choices={choices} />
        <div className="acctstate" role="status">
          {online ? (
            <SyncStatus t={t} account={account} offline={offline} asked={asked} />
          ) : mt5 ? (
            <small className={sync === "error" ? "neg" : ""}>
              {session?.real && <b className="neg">LIVE · </b>}
              {session?.simulated && <b className="neg">SIMULATED · </b>}
              {sync === "partial"
                ? selfProblem(t, "history-incomplete")
                : sync === "error"
                  ? session!.kind === "cloud"
                    ? t("ការធ្វើសមកាលកម្មបរាជ័យ — មិនមែនចំណេញខាតសូន្យទេ។ សូមចុចធ្វើបច្ចុប្បន្នភាព។", "Sync failed — this is not zero P&L. Press Refresh to retry.")
                    : t("មិនអាចទាញទិន្នន័យបាន។ សូមពិនិត្យ Bridge។", "Sync failed. Check the bridge.")
                  : sync === "loading"
                    ? t("កំពុងទាញទិន្នន័យ…", "Syncing…")
                    : t("បានធ្វើបច្ចុប្បន្នភាព", "Last synced") + " " + new Date(synced).toLocaleTimeString("en-GB", { timeZone: "Asia/Phnom_Penh" })}
              {" · UTC+7"}
            </small>
          ) : (
            <Segments label={t("រូបិយប័ណ្ណ", "Currency")} value={currency} change={setCurrency} choices={[["USD", "USD"], ["USC", "USC"]]} />
          )}
        </div>
        {!mt5 ? (
          <button className="primary" onClick={() => add(newDate, currency)}>
            <Plus size={18} />
            {t("បន្ថែម P&L", "Add P&L")}
          </button>
        ) : !online ? (
          <button className="outline" onClick={() => setRefresh((n) => n + 1)}>
            <RefreshCw size={17} />
            {t("ធ្វើបច្ចុប្បន្នភាព", "Refresh")}
          </button>
        ) : account?.status === "unsupported-broker" ? null : account && !account.live ? (
          <button className="primary" onClick={() => connect()} disabled={account.status === "vps-offline" || account.status === "unsupported-server"}>
            {t("ភ្ជាប់ម្ដងទៀត", "Reconnect")}
          </button>
        ) : (
          <RefreshButton t={t} busy={asked || busy || !account} until={cool} refresh={pull} />
        )}
      </section>
      {online && problem && <p className={"notice pnlproblem" + ((account?.status === "disconnected" || account?.status === "unsupported-broker") && !offline ? " calm" : "")}>{problem}</p>}

      <div className="pnlbar">
        <nav className="subtabs" aria-label="P&L" ref={tabs}>
          {(
            [
              ["calendar", t("ប្រតិទិន", "Calendar")],
              ["history", t("ប្រវត្តិជួញដូរ", "Trade history")],
              ["analytics", t("ស្ថិតិ", "Analytics")],
            ] as const
          ).map(([id, text]) => (
            <a key={id} href={"#" + id} aria-current={part === id ? "page" : undefined} data-text={text}>
              {text}
            </a>
          ))}
        </nav>
        <div className="datebar">
          {period === "range" ? (
            <div className="rangepick">
              <input type="date" aria-label={t("ពីថ្ងៃ", "From")} value={range.from} max={range.to} onChange={(e) => setRange({ ...range, from: e.target.value })} />
              <span>→</span>
              <input type="date" aria-label={t("ដល់ថ្ងៃ", "To")} value={range.to} min={range.from} onChange={(e) => setRange({ ...range, to: e.target.value })} />
            </div>
          ) : (
            <div className="monthnav">
              <button className="ic" aria-label={period === "year" ? t("ឆ្នាំមុន", "Previous year") : t("ខែមុន", "Previous month")} onClick={() => go(shifted(period === "year" ? -12 : -1))}>
                <ChevronLeft />
              </button>
              <h2 className="pick">
                {period === "month" && (
                  <select aria-label={t("ខែ", "Month")} value={mon} onChange={(e) => go(year + "-" + pad(Number(e.target.value)))}>
                    {monthNames.map((m, i) => (
                      <option key={m} value={i + 1}>
                        {m}
                      </option>
                    ))}
                  </select>
                )}
                <select aria-label={t("ឆ្នាំ", "Year")} value={year} onChange={(e) => go(e.target.value + "-" + pad(mon))}>
                  {years.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </h2>
              <button className="ic" aria-label={period === "year" ? t("ឆ្នាំបន្ទាប់", "Next year") : t("ខែបន្ទាប់", "Next month")} onClick={() => go(shifted(period === "year" ? 12 : 1))}>
                <ChevronRight />
              </button>
              <button
                className="today"
                onClick={() => {
                  go(monthOf(today));
                  if (wide && period === "month") setDay(today);
                }}
              >
                {t("ថ្ងៃនេះ", "Today")}
              </button>
            </div>
          )}
          {periodic && (
            <div className="period">
              <Segments label={t("រយៈពេល", "Period")} value={view} change={(v) => turn(() => setView(v))} choices={periods} />
              <select aria-label={t("រយៈពេល", "Period")} value={view} onChange={(e) => turn(() => setView(e.target.value as typeof view))}>
                {periods.map(([v, text]) => (
                  <option key={v} value={v}>
                    {text}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      <MetricCards>
        <MetricCard
          icon={noNet || !shownNet ? TrendingUpDown : shownNet > 0 ? TrendingUp : TrendingDown}
          label={period === "month" ? t("ចំណេញខាតប្រចាំខែ", "Monthly Net P&L") : period === "year" ? t("ចំណេញខាតប្រចាំឆ្នាំ", "Yearly Net P&L") : t("ចំណេញខាតក្នុងចន្លោះនេះ", "Net P&L for this range")}
          value={noNet ? null : signed(shownNet)}
          unit={unit}
          state={metricState(shownNet)}
          loading={netComing}
          loadingText={coming}
        />
        <MetricCard icon={Target} color="purple" label={t("អត្រាឈ្នះ", "Win Rate")} value={unknown || rate == null ? null : rate + "%"} loading={unknown && statsComing} loadingText={coming} />
        <MetricCard
          icon={ChartNoAxesColumnIncreasing}
          color="blue"
          label={mt5 && !online ? t("ប្រតិបត្តិការ", "Deals") : t("ការជួញដូរសរុប", "Total Trades")}
          value={unknown ? null : online ? (pnl?.totals.trades ?? 0) : rows.length}
          loading={statsComing}
          loadingText={coming}
        />
        <MetricCard icon={Scale} color="amber" label="Profit Factor" value={unknown ? null : (factor ?? null)} loading={unknown && statsComing} loadingText={coming} />
      </MetricCards>

      {part === "history" && (
        <History
          key={id + mode + unit}
          t={t}
          rows={only ? rows.filter((e) => e.date === only) : rows}
          day={only}
          unit={unit}
          mt5={mt5}
          waiting={waiting || (span && !(listed.key === pnlKey && listed.done) && !rows.length)}
          note={historyNote}
          edit={edit}
          remove={remove}
        />
      )}

      {part === "analytics" && (
        <>
          <p className="periodname">
            {t("រយៈពេល", "Period")}: <b>{periodName}</b> · {mt5 ? session!.account : t("កត់ដោយដៃ", "Manual journal")} · {unit}
          </p>
          {unknown ? (
            <section className="block">
              <p className="nothing">{t("មិនទាន់ទទួលទិន្នន័យ", "Waiting for data")}</p>
            </section>
          ) : (
            <Analytics t={t} unit={unit} bars={bars} list={book?.days} pnl={pnl} account={account} weeks={period !== "year"} span={long ? "months" : period === "month" ? month : "days"} />
          )}
        </>
      )}

      {part === "calendar" && (
        <div className={"pnlbody" + (wide && period === "month" ? " split" : "")}>
          <div>
            <section className="cal">
              {narrow && period === "month" && (
                <div className="calbar">
                  <h3>{t("ចំណេញខាតប្រចាំថ្ងៃ", "Daily P&L")}</h3>
                  <div className="grow" />
                  <Segments
                    label={t("របៀបមើល", "Layout")}
                    value={layout}
                    change={(v) => {
                      setLayout(v);
                      save("pnl-layout", v);
                    }}
                    choices={[
                      ["grid", <CalendarDays key="g" size={18} aria-label={t("ប្រតិទិន", "Calendar view")} />],
                      ["list", <List key="l" size={18} aria-label={t("បញ្ជី", "List view")} />],
                    ]}
                  />
                </div>
              )}
              {period === "year" && (
                <div className="periodgrid">
                  {monthNames.map((name, i) => {
                    const key = year + "-" + pad(i + 1);
                    const m = book?.months.find((x) => x.month === key);
                    const v = Number(m?.net || 0);
                    const none = waiting || !book || missing.includes(key);
                    return (
                      <button
                        key={key}
                        className={"day " + (key === monthOf(today) ? "current " : "") + (v > 0 ? "win" : v < 0 ? "loss" : "")}
                        onClick={() => {
                          go(key);
                          setView("month");
                        }}
                      >
                        {name}
                        {m && (m.trades > 0 || v) ? <b className={tone(v)}>{signed(v)}</b> : <small>{key > monthOf(today) ? "" : none ? t("មិនទាន់មានទិន្នន័យ", "No data yet") : t("គ្មានការជួញដូរ", "No trades")}</small>}
                        {v !== 0 && size(v)}
                      </button>
                    );
                  })}
                </div>
              )}
              {period === "range" && (
                <div className="periodgrid">
                  {book?.days.map((d) => {
                    const v = Number(d.net);
                    return (
                      <button key={d.date} className={"day " + (v > 0 ? "win" : v < 0 ? "loss" : "")} onClick={() => openDay(d.date)}>
                        {dayTitle(d.date)}
                        <b className={tone(v)}>{signed(v)}</b>
                        {v !== 0 && size(v)}
                      </button>
                    );
                  })}
                  {!book?.days.length && (
                    <p className="nothing">
                      {range.from > range.to || !range.from || !range.to
                        ? t("សូមជ្រើសថ្ងៃចាប់ផ្ដើម និងថ្ងៃបញ្ចប់។", "Choose a start and an end date.")
                        : waiting || missing.length
                          ? t("មិនទាន់ទទួលទិន្នន័យ", "Waiting for data")
                          : t("គ្មានការជួញដូរក្នុងចន្លោះនេះទេ។", "No trades in this range.")}
                    </p>
                  )}
                </div>
              )}
              {period === "month" && narrow && layout === "list" && (
                <div className="daylist">
                  {Object.keys(totals)
                    .sort()
                    .reverse()
                    .map((date) => (
                      <button key={date} className="dayrow" aria-haspopup="dialog" onClick={() => setDay(date)}>
                        <i className={totals[date] > 0 ? "win" : totals[date] < 0 ? "loss" : ""} />
                        <span>{dayTitle(date)}</span>
                        <b className={tone(totals[date])}>{signed(totals[date])}</b>
                        <ChevronRight size={18} />
                      </button>
                    ))}
                  {!values.length && <p className="nothing">{waiting ? t("មិនទាន់ទទួលទិន្នន័យ", "Waiting for data") : t("គ្មានកំណត់ត្រាក្នុងខែនេះទេ។", "Nothing recorded this month.")}</p>}
                </div>
              )}
              {period === "month" && !(narrow && layout === "list") && <MonthGrid t={t} month={month} today={today} picked={picked} days={squares} unit={unit} journal={!mt5} narrow={narrow} wide={wide} bar={size} pick={setDay} />}
            </section>
            <Legend t={t} today={period === "month"} />
          </div>
          {wide && period === "month" && (
            <aside className="cal daypanel" aria-live="polite">
              <div className="calbar">
                <h2>{picked ? fullDay(t, picked) : t("លម្អិតប្រចាំថ្ងៃ", "Daily details")}</h2>
              </div>
              <div className="daybody" key={id + mode + picked}>
                {details || <NoDay t={t} waiting={waiting} empty={!rows.length} add={mt5 ? undefined : () => add(newDate, currency)} />}
              </div>
            </aside>
          )}
        </div>
      )}

      {warnings.length > 0 && (
        <p className="notice" role="note">
          {warnings.join(" ")}
        </p>
      )}
      {part === "calendar" && period === "month" && narrow && layout === "grid" && values.some((v) => Math.abs(v) >= 99.995) && <p className="hintline">{t("ចំនួនធំៗត្រូវបានបង្រួម។ ចុចលើថ្ងៃ ដើម្បីឃើញចំនួនពិត។", "Large amounts are shortened. Tap a day for the exact amount.")}</p>}

      {mt5 && period === "month" && ledger && !waiting && !ledger.zoneVerified && (
        <p className="hintline">
          {t("ម៉ោងរបស់ Server មិនទាន់បានផ្ទៀងផ្ទាត់ជាមួយ Statement MT5 ទេ។ ប្រតិបត្តិការជិតពាក់កណ្ដាលអធ្រាត្រអាចធ្លាក់លើថ្ងៃជាប់គ្នា។", "Server time is not yet checked against an MT5 statement: deals near midnight may fall on the neighbouring day.")}
        </p>
      )}

      <Fold title={t("របៀបគណនា", "How this is calculated")}>
        <p>
          {mt5
            ? t(
                "គិតតាមថ្ងៃកត់ត្រា UTC+7។ បូក Profit, Commission, Swap និង Fee លើប្រតិបត្តិការទិញលក់ និងកម្រៃជើងសាដែលកត់ដាច់ដោយឡែក។ មិនរាប់ការដាក់ប្រាក់ ដកប្រាក់ ឬ Floating P&L។",
                "UTC+7 posting date. Includes booked profit, commission, swap and fees on trades plus separate commission deals. Excludes deposits, withdrawals and floating P&L.",
              )
            : t(
                "ចុចលើថ្ងៃណាមួយដើម្បីមើល ឬបញ្ចូលចំណេញខាតសុទ្ធ។ អត្រាឈ្នះ និង Profit Factor គិតតាមកំណត់ត្រានីមួយៗ។ កំណត់ត្រាដោយដៃ និងទិន្នន័យ MT5 ត្រូវបានគណនាដាច់ដោយឡែក។",
                "Choose a day to inspect or add net P&L. Win rate and profit factor count each entry once. Manual entries and MT5 deals are calculated separately.",
              )}{" "}
          {unit === "USC" && "100 USC = 1 USD."}
        </p>
        {mt5 && !online && <p>{t("ការភ្ជាប់នេះមិនផ្ដល់អត្រាឈ្នះ និង Profit Factor ទេ ដូច្នេះបង្ហាញ «—»។", "This connection does not supply a win rate or profit factor, so they show “—”.")}</p>}
        {mt5 && period === "month" && ledger && !waiting && (
          <p>
            {!rows.length &&
              (ledger.funding || ledger.adjustments.length
                ? t("ខែនេះមានតែចលនាទឹកប្រាក់ គ្មានប្រតិបត្តិការជួញដូរទេ។ ", "This month has ledger movements but no trading deals. ")
                : t("ខែនេះគ្មានប្រតិបត្តិការក្នុងប្រវត្តិ MT5 ទេ។ ", "MT5 history has no deals this month. "))}
            {!!ledger.funding && t(`មិនរាប់ការដាក់/ដកប្រាក់ ឬ Credit ${ledger.funding}។ `, `${ledger.funding} deposit, withdrawal or credit row(s) not counted. `)}
            {ledger.balanced === true && t("ប្រវត្តិទាំងមូលបូកត្រូវនឹងសមតុល្យក្នុង MT5។ ", "The full history adds up to the MT5 balance. ")}
          </p>
        )}
      </Fold>

      {part === "calendar" && picked && !wide && (
        <Modal sheet title={fullDay(t, picked)} close={() => setDay("")}>
          {details}
        </Modal>
      )}
    </div>
  );
}
let closedBanner = false; // closed by hand: it stays away until the site is opened again
