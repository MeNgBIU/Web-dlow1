"use client";
import {
  CalendarClock,
  CalendarDays,
  ChartCandlestick,
  ChartNoAxesCombined,
  Check,
  ChevronDown,
  CircleQuestionMark,
  CircleUserRound,
  Ellipsis,
  FlaskConical,
  GraduationCap,
  Landmark,
  LayoutDashboard,
  Monitor,
  Newspaper,
  PanelLeftClose,
  PanelLeftOpen,
  PlugZap,
  Search,
  Settings,
  type LucideIcon,
} from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { BRAND } from "@/lib/brand";
import { DEFAULT_WATCHLIST, hasCharts, INTERVALS, load, routeOf, save, sessionOf, SYMBOLS, type Route, type Session, type Source } from "@/lib/data";
import { THEMES, themeId, type ThemeId } from "@/lib/themes";
import { TypeBadge } from "./BrokerParts";
import { Waiting } from "./Parts";
import Sections from "./Sections";
import { Modal } from "./ui";
import { SymbolPicker, TradingViewChart, useQuotes, Watch } from "./Watch";

// Opened on demand: the drawing chart, the broker page and the connection forms are not part of the first download.
const loading = () => <div className="inner" aria-hidden="true" />;
const Chart = dynamic(() => import("./Chart"), { ssr: false, loading });
const Brokers = dynamic(() => import("./Brokers"), { ssr: false, loading });
const Connect = dynamic(() => import("./Connect").then((m) => m.Connect), { ssr: false });
const Accounts = dynamic(() => import("./AccountsPage"), { ssr: false, loading });
const Preferences = dynamic(() => import("./Preferences"), { ssr: false, loading });

/** The menu item that is lit for a page. Trade history and Analytics are parts of the P&L page. */
const homeOf = (route: Route): Route => (route === "history" || route === "analytics" ? "calendar" : route);

export default function App() {
  const [route, setRoute] = useState<Route | null>(null); // known in the browser only: it is the part after "#"
  const [detail, setDetail] = useState("");
  const [khmer, setKhmer] = useState(true);
  const [sym, setSym] = useState("XAUUSD");
  const [tf, setTf] = useState("1h");
  // Chart source. A fresh visit opens the public market chart; Demo is only ever an explicit choice.
  const [source, setSource] = useState<Source>("public");
  const tradingView = source === "public";
  const [fold, setFold] = useState(false);
  const [dialog, setDialog] = useState("");
  const [full, setFull] = useState(false);
  // Beside the public chart the list has no prices, so it starts closed and leaves the room to the chart.
  const [watchChoice, setWatchOpen] = useState<boolean | null>(null);
  const watchOpen = watchChoice ?? !tradingView;
  const [drawer, setDrawer] = useState(false);
  const [symbols, setSymbols] = useState(DEFAULT_WATCHLIST);
  // MT5 connection: a bridge session lives in tab memory only; a cloud session is held server-side.
  const [session, setSession] = useState<Session | null>(null);
  const [checked, setChecked] = useState(false); // whether the server has said if an account is linked
  const [themeKey, setThemeKey] = useState<ThemeId>("light");
  const theme = THEMES[themeKey];
  const { quotes, problem } = useQuotes(sym, symbols, session, source, route === "chart" && !tradingView);
  const t = (km: string, en: string) => (khmer ? km : en);
  const pages: Record<Route, [title: string, short: string, icon: LucideIcon]> = {
    dashboard: [t("ទំព័រដើម", "Dashboard"), t("ដើម", "Home"), LayoutDashboard],
    chart: [t("ក្រាហ្វតម្លៃ", "Chart"), t("ក្រាហ្វ", "Chart"), ChartCandlestick],
    news: [t("ព័ត៌មានទីផ្សារ", "Market news"), t("ព័ត៌មាន", "News"), Newspaper],
    economy: [t("ប្រតិទិនសេដ្ឋកិច្ច", "Economic calendar"), "", CalendarClock],
    calendar: [t("ប្រតិទិន P&L", "P&L calendar"), "P&L", CalendarDays],
    history: [t("ប្រវត្តិជួញដូរ", "Trade history"), "", CalendarDays],
    analytics: [t("ស្ថិតិជួញដូរ", "Analytics"), "", CalendarDays],
    accounts: [t("គណនី MT5", "MT5 accounts"), "", PlugZap],
    lessons: [t("មេរៀនវីដេអូ", "Academy"), "", GraduationCap],
    brokers: [t("ណែនាំ Broker", "Brokers"), "", Landmark],
    settings: [t("ការកំណត់", "Settings"), "", Settings],
  };
  const menu: [string, Route[]][] = [
    ["", ["dashboard"]],
    [t("ទីផ្សារ", "Markets"), ["chart", "news", "economy"]],
    [t("ការជួញដូររបស់ខ្ញុំ", "My trading"), ["calendar", "accounts"]],
    [t("រៀន និង Broker", "Learn and brokers"), ["lessons", "brokers"]],
  ];
  const tabs: Route[] = ["dashboard", "chart", "calendar", "news"];
  const here = route && homeOf(route);
  const title = route ? pages[route][0] : "";
  const closeDialog = () => setDialog("");

  useEffect(() => {
    const go = () => {
      const next = routeOf(location.hash);
      if (next.route === "chart" && next.detail === "public") setSource("public");
      setRoute(next.route);
      setDetail(next.detail);
      setDrawer(false);
      setFull(false);
      closeDialog();
    };
    go();
    window.addEventListener("hashchange", go);
    setKhmer(load("khmer", true));
    setThemeKey(themeId(load("appearance", "light")));
    const list = load<string[]>("symbols", DEFAULT_WATCHLIST);
    if (Array.isArray(list)) setSymbols(list.filter((s) => Object.hasOwn(SYMBOLS, s)));
    const s = load("sym", "XAUUSD");
    const f = load("tf", "1h");
    if (Object.hasOwn(SYMBOLS, s)) setSym(s);
    if (Object.hasOwn(INTERVALS, f)) setTf(f);
    setFold(load("fold", false));
    if (load<string>("source", "public") === "demo") setSource("demo");
    // Restore a verified read-only cloud connection for the signed-in user (verified on the server).
    fetch("/api/broker/connection", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        const c = j?.connection;
        if (c?.state === "verified") setSession((s) => s ?? sessionOf(c));
      })
      .catch(() => {})
      .finally(() => setChecked(true));
    const keys = (e: KeyboardEvent) => {
      if (document.querySelector("dialog[open]")) return;
      if (e.key === "Escape") {
        setDrawer(false);
        setFull(false);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setDialog("symbol");
      }
    };
    window.addEventListener("keydown", keys);
    return () => {
      window.removeEventListener("hashchange", go);
      window.removeEventListener("keydown", keys);
    };
  }, []);
  useEffect(() => {
    if (!route) return; // until then the saved language is not known
    document.documentElement.lang = khmer ? "km" : "en";
    // The account pages are made by the server and read the language and the colours from here.
    document.cookie = `atc_lang=${khmer ? "km" : "en"}; path=/; max-age=31536000; samesite=lax`;
    document.cookie = `atc_theme=${themeKey}; path=/; max-age=31536000; samesite=lax`;
  }, [khmer, themeKey, route]);
  useEffect(() => {
    if (title) document.title = title + " · " + BRAND;
  }, [title]);
  // Never fall back to Demo: without a connection the private source returns to Public.
  useEffect(() => {
    if (!hasCharts(session) && source === "mt5") setSource("public");
  }, [session, source]);

  function select(s: string) {
    setSym(s);
    save("sym", s);
    setDrawer(false);
    if (route !== "chart") location.hash = "chart";
  }
  function chooseTheme(id: ThemeId) {
    setThemeKey(id);
    save("appearance", id);
  }
  function storeSymbols(list: string[]) {
    setSymbols(list);
    save("symbols", list);
  }
  const star = () => storeSymbols(symbols.includes(sym) ? symbols.filter((s) => s !== sym) : [sym, ...symbols]);
  function setLanguage(km: boolean) {
    save("khmer", km);
    setKhmer(km);
  }
  const toggleWatch = () => (window.innerWidth <= 1100 ? setDrawer(true) : setWatchOpen(!watchOpen));
  useEffect(() => {
    const mq = matchMedia("(min-width: 1101px)");
    const wide = () => {
      if (mq.matches) setDrawer(false);
    };
    mq.addEventListener("change", wide);
    return () => mq.removeEventListener("change", wide);
  }, []);
  const leaveTradingViewRoute = () => {
    if (location.hash === "#tradingview") history.replaceState(null, "", "#chart");
  };
  function choose(next: Source) {
    setSource(next);
    if (next !== "mt5") save("source", next);
    if (next !== "public") leaveTradingViewRoute();
    closeDialog();
  }
  /** A new, changed or ended MT5 connection, from the dialog or the accounts page. */
  function connected(s: Session | null, keepOpen?: boolean) {
    setSession(s);
    // Connected: show the private feed for the same symbol and interval. Disconnected: back to Public.
    // The self-hosted server has history only, so the chart keeps the source it already shows.
    if (!s) setSource((x) => (x === "mt5" ? "public" : x));
    else if (hasCharts(s)) {
      setSource("mt5");
      leaveTradingViewRoute();
    }
    if (!keepOpen) closeDialog();
  }
  const openConnect = (manage?: boolean) => {
    if (manage && session) location.hash = "accounts";
    else setDialog(session ? "reconnect" : "connect");
  };
  const mt5Live = source === "mt5" && !!session;
  const sourceName =
    source === "public" ? t("ទីផ្សារសាធារណៈ", "Public market") : source === "mt5" ? t("គណនី MT5 របស់ខ្ញុំ", "My MT5") : t("ហាត់ · ទិន្នន័យសាកល្បង", "Demo · practice");
  const feed = (
    <button className={"feed " + (mt5Live ? "connected" : "")} title={t("ប្រភពទិន្នន័យ", "Chart source")} onClick={() => setDialog("feed")}>
      <i />
      <span>{sourceName}</span>
      <span className="short">{source === "mt5" ? "MT5" : source === "public" ? t("សាធារណៈ", "Public") : "Demo"}</span>
      <ChevronDown size={14} />
    </button>
  );
  const link = (r: Route) => {
    const [name, , Icon] = pages[r];
    return (
      <a key={r} href={"#" + r} title={name} className={here === r ? "active" : ""} aria-current={here === r ? "page" : undefined}>
        <Icon size={20} />
        <span>{name}</span>
      </a>
    );
  };
  const help = t("ជំនួយ", "Help");
  const sections = route && (
    <Sections route={route} detail={detail} theme={theme} t={t} session={session} checked={checked} setSession={setSession} connect={openConnect} symbols={symbols} select={select} />
  );

  return (
    <main
      data-theme={themeKey}
      className={"app " + (khmer ? "kh " : "en ") + (route === "dashboard" || !route ? "home " : "") + (fold ? "fold " : "") + (full ? "full " : "") + (watchOpen ? "" : "nowatch ") + (drawer ? "narrow " : "")}
    >
      {drawer && <button aria-label={t("បិទបញ្ជី", "Close list")} className="veil" onClick={() => setDrawer(false)} />}
      <a className="brand" href="#dashboard">
        <b>{BRAND}</b>
      </a>
      <header className="topbar">
        <h1>{title}</h1>
        <div className="grow" />
        <button className="searchbox" aria-label={t("ស្វែងរកគូរូបិយប័ណ្ណ", "Search symbols")} onClick={() => setDialog("symbol")}>
          <Search size={18} />
          <span>{t("ស្វែងរកគូរូបិយប័ណ្ណ", "Search symbols")}</span>
          <kbd>Ctrl K</kbd>
        </button>
        <button className="lang" aria-label={khmer ? "Switch to English" : "ប្ដូរទៅភាសាខ្មែរ"} title={khmer ? "English" : "ខ្មែរ"} onClick={() => setLanguage(!khmer)}>
          <img alt="" src={khmer ? "/flags/kh.svg" : "/flags/gb.svg"} />
          {khmer ? "ខ្មែរ" : "EN"}
        </button>
        {session ? (
          <a className="mt5chip" href="#accounts" aria-label={"MT5 " + session.account}>
            <span>{session.account}</span>
            {(session.kind === "cloud" || session.real) && <TypeBadge real={!!session.real} />}
          </a>
        ) : (
          <button className="primary connect" onClick={() => setDialog("connect")}>
            <PlugZap size={17} />
            <span className="wide">{t("ភ្ជាប់ MT5", "Connect MT5")}</span>
            <span className="short">MT5</span>
          </button>
        )}
        <a className="ic wide" href="/account" title={t("គណនីរបស់ខ្ញុំ", "My account")} aria-label={t("គណនីរបស់ខ្ញុំ", "My account")}>
          <CircleUserRound />
        </a>
      </header>
      <aside className="sidebar">
        <nav aria-label={t("ម៉ឺនុយមេ", "Main menu")}>{menu.map(([group, routes]) => [group && <small key={group}>{group}</small>, ...routes.map(link)])}</nav>
        <div className="grow" />
        <button title={help} onClick={() => setDialog("help")}>
          <CircleQuestionMark size={20} />
          <span>{help}</span>
        </button>
        {link("settings")}
        <button
          className="collapse"
          aria-expanded={!fold}
          title={t("ប្ដូរទំហំម៉ឺនុយ", "Resize menu")}
          onClick={() => {
            setFold(!fold);
            save("fold", !fold);
          }}
        >
          {fold ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}
          <span>{t("បង្រួមម៉ឺនុយ", "Collapse menu")}</span>
        </button>
      </aside>
      <div className="content">
        {!route ? (
          <div className="scrollpage">
            <div className="inner">
              <Waiting t={t} rows={4} />
            </div>
          </div>
        ) : route === "chart" ? (
          <div className="terminal">
            {tradingView ? (
              <TradingViewChart
                sym={sym}
                tf={tf}
                choose={() => setDialog("symbol")}
                symbols={symbols}
                select={select}
                t={t}
                full={full}
                theme={theme}
                feed={feed}
                expand={() => setFull(!full)}
                watch={toggleWatch}
                watching={watchOpen}
              />
            ) : (
              <Chart
                sym={sym}
                tf={tf}
                t={t}
                session={mt5Live ? session : null}
                choose={setDialog}
                setTF={(v) => {
                  setTf(v);
                  save("tf", v);
                }}
                full={full}
                expand={() => setFull(!full)}
                watch={toggleWatch}
                theme={theme}
                quote={quotes[sym]}
                feed={feed}
                favorite={symbols.includes(sym)}
                star={star}
              />
            )}
            {(!tradingView || !full) && (
              <Watch
                source={source}
                sym={sym}
                t={t}
                quotes={quotes}
                problem={problem}
                symbols={symbols}
                select={select}
                manage={() => setDialog("watch")}
                hide={() => {
                  setDrawer(false);
                  if (innerWidth > 1100) setWatchOpen(false);
                }}
              />
            )}
          </div>
        ) : route === "brokers" ? (
          <Brokers t={t}>{sections}</Brokers>
        ) : route === "accounts" ? (
          <Accounts t={t} session={session} set={connected} />
        ) : route === "settings" ? (
          <Preferences t={t} khmer={khmer} setLanguage={setLanguage} theme={themeKey} setTheme={chooseTheme} source={sourceName} session={session} open={setDialog} />
        ) : (
          sections
        )}
      </div>
      <nav className="tabbar" aria-label={t("ម៉ឺនុយមេ", "Main menu")}>
        {tabs.map((r) => {
          const [name, short, Icon] = pages[r];
          return (
            <a key={r} href={"#" + r} aria-label={name} className={here === r ? "active" : ""} aria-current={here === r ? "page" : undefined}>
              <Icon />
              <span>{short}</span>
            </a>
          );
        })}
        <button className={here && !tabs.includes(here) ? "active" : ""} aria-haspopup="dialog" onClick={() => setDialog("more")}>
          <Ellipsis />
          <span>{t("ច្រើនទៀត", "More")}</span>
        </button>
      </nav>

      {dialog === "more" && (
        <Modal title={t("ច្រើនទៀត", "More")} close={closeDialog}>
          <div className="morelist">
            {(["economy", "accounts", "lessons", "brokers", "settings"] as const).map((r) => {
              const [name, , Icon] = pages[r];
              return (
                <a key={r} className={"option" + (here === r ? " active" : "")} href={"#" + r} onClick={closeDialog}>
                  <Icon /> {name}
                </a>
              );
            })}
            <a className="option" href="/account">
              <CircleUserRound /> {t("គណនីរបស់ខ្ញុំ", "My account")}
            </a>
            <button className="option" onClick={() => setDialog("help")}>
              <CircleQuestionMark /> {help}
            </button>
          </div>
        </Modal>
      )}
      {(dialog === "watch" || dialog === "symbol") && (
        <SymbolPicker sym={sym} t={t} symbols={symbols} setSymbols={storeSymbols} select={select} manage={dialog === "watch"} close={closeDialog} />
      )}
      {dialog === "feed" && (
        <Modal title={t("ប្រភពទិន្នន័យ", "Chart source")} close={closeDialog}>
          <button className="option" onClick={() => choose("public")}>
            <ChartNoAxesCombined />
            <span>
              {t("ទីផ្សារសាធារណៈ", "Public market")}
              <small>{t("ក្រាហ្វ TradingView ផ្លូវការ (OANDA) មិនចាំបាច់ចូលគណនី", "Official TradingView chart (OANDA), no sign-in needed")}</small>
            </span>
            {source === "public" && <Check />}
          </button>
          <button className="option" disabled={!!session && !hasCharts(session)} onClick={() => (session ? choose("mt5") : setDialog("connect"))}>
            <Monitor />
            <span>
              {t("គណនី MT5 របស់ខ្ញុំ", "My MT5")}
              <small>
                {session && !hasCharts(session)
                  ? t("ការភ្ជាប់នេះអានតែប្រវត្តិ P&L មិនមានតម្លៃក្រាហ្វទេ", "This connection reads P&L history only, not chart prices")
                  : session
                    ? [session.broker, session.account, session.currency].filter(Boolean).join(" · ")
                    : t("ភ្ជាប់គណនីជាមុនសិន (អានតែប៉ុណ្ណោះ)", "Connect your account first (read-only)")}
              </small>
            </span>
            {source === "mt5" && <Check />}
          </button>
          <button className="option" onClick={() => choose("demo")}>
            <FlaskConical />
            <span>
              {t("ហាត់គូសក្រាហ្វ", "Demo practice")}
              <small>{t("តម្លៃគំរូ មិនមែនទីផ្សារពិត", "Simulated prices, not the real market")}</small>
            </span>
            {source === "demo" && <Check />}
          </button>
          {session && <small>{t("ការប្ដូរប្រភពមិនផ្តាច់គណនី MT5 ទេ។ P&L នៅតែធ្វើសមកាលកម្ម។", "Switching source keeps MT5 connected. P&L sync continues.")}</small>}
        </Modal>
      )}
      {(dialog === "connect" || dialog === "reconnect") && <Connect t={t} reconnect={dialog === "reconnect"} session={session} close={closeDialog} set={connected} />}
      {dialog === "help" && (
        <Modal title={t("របៀបប្រើប្រាស់", "Quick guide")} close={closeDialog}>
          <p>
            {t(
              "ចុចលើស្លាកទិន្នន័យនៅខាងលើក្រាហ្វ ដើម្បីប្ដូររវាងទីផ្សារសាធារណៈ គណនី MT5 របស់អ្នក និងការហាត់។",
              "Use the source menu above the chart to switch between Public market, My MT5 and Demo practice.",
            )}
          </p>
          <p>
            {t(
              "ជ្រើសឧបករណ៍ ហើយចុចពីរចំណុច ឬអូសលើក្រាហ្វ។ ចុចលើគំនូរដើម្បីផ្លាស់ទី ប្ដូរពណ៌ ឬលុប។ ចុច Esc ដើម្បីបោះបង់ និង Ctrl + Z ដើម្បីត្រឡប់ក្រោយ។",
              "Select a drawing tool, then drag or click two points on the chart. Select a drawing to move, recolor or delete it. Esc cancels and Ctrl + Z undoes.",
            )}
          </p>
          <p>{t("ទិន្នន័យសាកល្បងសម្រាប់ហាត់ប៉ុណ្ណោះ។ គេហទំព័រនេះមិនផ្ញើបញ្ជាទិញឬលក់ទេ។", "Demo prices are for practice. This site cannot place orders.")}</p>
          <button className="option" onClick={() => setDialog("connect")}>
            <Monitor /> {t("របៀបភ្ជាប់ MT5", "How to connect MT5")}
          </button>
          <small>
            TradingView Lightweight Charts™ © 2025–2026{" "}
            <a href="https://www.tradingview.com/" target="_blank" rel="noopener">
              TradingView, Inc.
            </a>
          </small>
        </Modal>
      )}
    </main>
  );
}
