"use client";
import {
  CalendarDays,
  ChartCandlestick,
  ChartNoAxesCombined,
  Check,
  ChevronDown,
  CircleQuestionMark,
  Earth,
  FlaskConical,
  GraduationCap,
  Landmark,
  Monitor,
  Newspaper,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRight,
  PlugZap,
  Search,
  Settings,
  Unplug,
} from "lucide-react";
import { useEffect, useState } from "react";
import { DEFAULT_WATCHLIST, hasCharts, INTERVALS, load, ROUTES, save, SYMBOLS, type Session, type Source } from "@/lib/data";
import { THEMES, themeId, type ThemeId } from "@/lib/themes";
import Brokers from "./Brokers";
import Chart from "./Chart";
import { Appearance, Connect, ThemeIcon } from "./Connect";
import Sections from "./Sections";
import { Modal } from "./ui";
import { SymbolPicker, TradingViewChart, useQuotes, Watch } from "./Watch";

export default function App() {
  const [tab, setTab] = useState(0);
  const [khmer, setKhmer] = useState(true);
  const [sym, setSym] = useState("XAUUSD");
  const [tf, setTf] = useState("1h");
  // Chart source. A fresh visit opens the public market chart; Demo is only ever an explicit choice.
  const [source, setSource] = useState<Source>("public");
  const tradingView = source === "public";
  const [fold, setFold] = useState(false);
  const [dialog, setDialog] = useState("");
  const [full, setFull] = useState(false);
  const [watchOpen, setWatchOpen] = useState(true);
  const [drawer, setDrawer] = useState(false);
  const [symbols, setSymbols] = useState(DEFAULT_WATCHLIST);
  // MT5 connection: a bridge session lives in tab memory only; a cloud session is held server-side.
  const [session, setSession] = useState<Session | null>(null);
  const [themeKey, setThemeKey] = useState<ThemeId>("light");
  const theme = THEMES[themeKey];
  const { quotes, problem } = useQuotes(sym, symbols, session, source, tab === 0 && !tradingView);
  const t = (km: string, en: string) => (khmer ? km : en);
  const titles = [
    t("ក្រាហ្វតម្លៃ", "Charts"),
    t("មេរៀនវីដេអូ", "Lessons"),
    t("ព័ត៌មានទីផ្សារ", "Market News"),
    t("ប្រតិទិន P&L", "P&L Calendar"),
    t("ណែនាំ Broker", "Brokers"),
  ];
  const captions = [t("ក្រាហ្វ", "Chart"), t("មេរៀន", "Lessons"), t("ព័ត៌មាន", "News"), t("ប្រតិទិន", "Calendar"), "Broker"];
  const icons = [ChartCandlestick, GraduationCap, Newspaper, CalendarDays, Landmark];
  const closeDialog = () => setDialog("");

  useEffect(() => {
    const route = () => {
      if (location.hash === "#tradingview") setSource("public");
      setTab(Math.max((ROUTES as readonly string[]).indexOf(location.hash.slice(1)), 0));
      setDrawer(false);
      setFull(false);
      closeDialog();
    };
    route();
    window.addEventListener("hashchange", route);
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
        if (c?.state === "verified")
          setSession((s) => s ?? { kind: "cloud", token: "", account: c.account, currency: c.currency, broker: c.broker, server: c.server, provider: c.provider, simulated: c.simulated });
      })
      .catch(() => {});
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
      window.removeEventListener("hashchange", route);
      window.removeEventListener("keydown", keys);
    };
  }, []);
  useEffect(() => {
    document.documentElement.lang = khmer ? "km" : "en";
  }, [khmer]);
  // Never fall back to Demo: without a connection the private source returns to Public.
  useEffect(() => {
    if (!hasCharts(session) && source === "mt5") setSource("public");
  }, [session, source]);

  function select(s: string) {
    setSym(s);
    save("sym", s);
    setDrawer(false);
    if (tab !== 0) location.hash = "chart";
  }
  function chooseTheme(id: ThemeId) {
    setThemeKey(id);
    save("appearance", id);
    closeDialog();
  }
  function storeSymbols(list: string[]) {
    setSymbols(list);
    save("symbols", list);
  }
  const star = () => storeSymbols(symbols.includes(sym) ? symbols.filter((s) => s !== sym) : [sym, ...symbols]);
  function toggleLanguage() {
    save("khmer", !khmer);
    setKhmer(!khmer);
  }
  const toggleWatch = () => (window.innerWidth <= 1050 ? setDrawer(true) : setWatchOpen(!watchOpen));
  useEffect(() => {
    const mq = matchMedia("(min-width: 1051px)");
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
  const mt5Live = source === "mt5" && !!session;
  const sourceName =
    source === "public" ? t("ទីផ្សារសាធារណៈ", "Public Market") : source === "mt5" ? t("គណនី MT5 របស់ខ្ញុំ", "My MT5") : t("ហាត់ · ទិន្នន័យសាកល្បង", "Demo · practice");
  const feed = (
    <button className={"feed " + (mt5Live ? "connected" : "")} title={t("ប្រភពទិន្នន័យ", "Chart source")} onClick={() => setDialog("feed")}>
      <i />
      <span>{sourceName}</span>
      <span className="short">{source === "mt5" ? "MT5" : source === "public" ? "TradingView" : "Demo"}</span>
      <ChevronDown size={14} />
    </button>
  );
  const section = (heading: string) => (
    <Sections tab={tab} route={ROUTES[tab]} heading={heading} theme={theme} t={t} session={session} connect={() => setDialog(session ? "reconnect" : "connect")} />
  );

  return (
    <main
      data-theme={themeKey}
      className={"app " + (khmer ? "kh " : "en ") + (fold ? "fold " : "") + (full ? "full " : "") + (watchOpen ? "" : "nowatch ") + (drawer ? "narrow " : "")}
    >
      {drawer && <button aria-label="Close menu" className="veil" onClick={() => setDrawer(false)} />}
      <header className="masthead">
        <a className="brand" href="#chart">
          <img src="/favicon.svg" alt="" />
          <span>
            <b>ANGKOR</b>
            <small>TRADING COMMUNITY</small>
          </span>
        </a>
        <button className="searchbox" aria-label="Search symbols" onClick={() => setDialog("symbol")}>
          <Search size={18} />
          <span>{t("ស្វែងរកគូរូបិយប័ណ្ណ", "Search symbols")}</span>
          <kbd>Ctrl K</kbd>
        </button>
        <div className="grow" />
        <button className="themeToggle" title="Theme" aria-label={t("ប្ដូរពណ៌", "Change theme")} onClick={() => setDialog("theme")}>
          <ThemeIcon id={themeKey} />
          <span>{theme.name}</span>
          <ChevronDown size={14} />
        </button>
        <button className="lang" title="Language" aria-label={khmer ? "ខ្មែរ" : "EN"} onClick={() => setDialog("lang")}>
          <img alt="" src={khmer ? "/flags/kh.svg" : "/flags/gb.svg"} />
          {khmer ? "ខ្មែរ" : "EN"}
          <ChevronDown size={14} />
        </button>
        <i className="sep" />
        <button className={session ? "outline linked" : "primary connect"} onClick={() => setDialog("connect")}>
          {session ? <Unplug size={17} /> : <PlugZap size={18} />}
          <span>{session ? session.account : t("ភ្ជាប់ MT5", "Connect MT5")}</span>
          <span className="short">MT5</span>
        </button>
        <button className="ic mobilePrefs" title="Settings" onClick={() => setDialog("prefs")}>
          <Settings />
        </button>
      </header>
      <aside className="sidebar">
        <nav>
          {titles.map((title, i) => {
            const Icon = icons[i];
            return (
              <a
                key={i}
                href={"#" + ROUTES[i]}
                title={title}
                aria-label={title}
                className={tab === i ? "active" : ""}
                aria-current={tab === i ? "page" : undefined}
              >
                <Icon size={23} />
                <span>{captions[i]}</span>
              </a>
            );
          })}
        </nav>
        <div className="grow" />
        <div className="utility">
          <button title="Help" onClick={() => setDialog("help")}>
            <CircleQuestionMark />
            <span>{t("ជំនួយ", "Help")}</span>
          </button>
          <button title="Settings" onClick={() => setDialog("prefs")}>
            <Settings />
            <span>{t("ការកំណត់", "Settings")}</span>
          </button>
          <button
            className="collapse"
            aria-label="Toggle navigation"
            title={t("ប្ដូរទំហំម៉ឺនុយ", "Resize menu")}
            onClick={() => {
              setFold(!fold);
              save("fold", !fold);
            }}
          >
            {fold ? <PanelLeftOpen /> : <PanelLeftClose />}
          </button>
        </div>
      </aside>
      <div className="content">
        {tab === 0 ? (
          <div className="terminal">
            {tradingView ? (
              <TradingViewChart
                sym={sym}
                tf={tf}
                choose={() => setDialog("symbol")}
                t={t}
                full={full}
                theme={theme}
                feed={feed}
                expand={() => setFull(!full)}
                watch={toggleWatch}
              />
            ) : (
              <>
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
              </>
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
                    if (innerWidth > 1050) setWatchOpen(false);
                  }}
                />
            )}
          </div>
        ) : tab === 4 ? (
          <Brokers t={t}>{section(t("តំណ Broker ផ្ទាល់ខ្លួន", "My private broker links"))}</Brokers>
        ) : (
          section(titles[tab])
        )}
      </div>

      {dialog === "theme" && <Appearance t={t} id={themeKey} close={closeDialog} choose={chooseTheme} />}
      {(dialog === "watch" || dialog === "symbol") && (
        <SymbolPicker sym={sym} t={t} symbols={symbols} setSymbols={storeSymbols} select={select} manage={dialog === "watch"} close={closeDialog} />
      )}
      {dialog === "lang" && (
        <Modal title="ភាសា · Language" close={closeDialog}>
          {[true, false].map((km) => (
            <button
              key={String(km)}
              className="option"
              onClick={() => {
                if (khmer !== km) toggleLanguage();
                closeDialog();
              }}
            >
              <img width="22" style={{ borderRadius: "100%" }} src={km ? "/flags/kh.svg" : "/flags/gb.svg"} alt="" />
              {km ? "ខ្មែរ" : "English"}
              {khmer === km && <Check />}
            </button>
          ))}
        </Modal>
      )}
      {dialog === "feed" && (
        <Modal title={t("ប្រភពទិន្នន័យ", "Chart source")} close={closeDialog}>
          <button className="option" onClick={() => choose("public")}>
            <ChartNoAxesCombined />
            <span>
              {t("ទីផ្សារសាធារណៈ", "Public Market")}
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
      {(dialog === "connect" || dialog === "reconnect") && (
        <Connect
          t={t}
          reconnect={dialog === "reconnect"}
          session={session}
          close={closeDialog}
          set={(s) => {
            setSession(s);
            // Connected: show the private feed for the same symbol and interval. Disconnected: back to Public.
            // The self-hosted server has history only, so the chart keeps the source it already shows.
            if (!s) setSource((x) => (x === "mt5" ? "public" : x));
            else if (hasCharts(s)) {
              setSource("mt5");
              leaveTradingViewRoute();
            }
            closeDialog();
          }}
        />
      )}
      {dialog === "prefs" && (
        <Modal title={t("ការកំណត់", "Settings")} close={closeDialog}>
          <button className="option" onClick={() => setDialog("theme")}>
            <Palette /> {t("រូបរាង និងពណ៌", "Appearance")} · {theme.name}
          </button>
          <button className="option" onClick={() => setDialog("help")}>
            <CircleQuestionMark /> {t("របៀបប្រើប្រាស់", "Help & guide")}
          </button>
          <button className="option" onClick={toggleLanguage}>
            <Earth />
            {khmer ? "Switch to English" : "ប្ដូរទៅភាសាខ្មែរ"}
          </button>
          <button className="option" onClick={() => setDialog("connect")}>
            <PlugZap /> {session ? session.account : t("ភ្ជាប់ MT5", "Connect MT5")}
          </button>
          <button className="option" onClick={() => setDialog("feed")}>
            <ChartCandlestick /> {t("ប្រភពទិន្នន័យ", "Chart source")} · {sourceName}
          </button>
          <button className="option" onClick={() => setDialog("watch")}>
            <PanelRight /> {t("កែបញ្ជីតាមដាន", "Edit watchlist")}
          </button>
          <p className="muted">
            {t(
              "កំណត់ត្រាផ្ទាល់ខ្លួនរបស់អ្នកត្រូវបានរក្សាទុកតាមគណនី។ ទិន្នន័យពី Bridge បង្ហាញតែក្នុងកម្មវិធីរុករកនេះ។",
              "Your entries are saved to your account. Bridge data stays in this browser session.",
            )}
          </p>
        </Modal>
      )}
      {dialog === "help" && (
        <Modal title={t("របៀបប្រើប្រាស់", "Quick guide")} close={closeDialog}>
          <p>
            {t(
              "ចុចលើស្លាកទិន្នន័យនៅខាងលើក្រាហ្វ ដើម្បីប្ដូររវាងទីផ្សារសាធារណៈ គណនី MT5 របស់អ្នក និងការហាត់។",
              "Use the source menu above the chart to switch between Public Market, My MT5 and Demo practice.",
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
