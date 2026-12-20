"use client";
import { ChevronDown, ChevronsUpDown, ExternalLink, Maximize, Minimize, PanelRight, PanelRightClose, PencilLine, Plus, Search, Star } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { demoQuotes, fmt, mt5Get, signed, SYMBOLS, type Quote, type Session, type Source } from "@/lib/data";
import type { ChartTheme } from "@/lib/themes";
import { useMedia } from "./Parts";
import { Asset, Modal, type T } from "./ui";

/** Symbol search (Ctrl/Cmd+K) and watchlist editor. */
export function SymbolPicker({
  t,
  sym,
  symbols,
  setSymbols,
  select,
  manage,
  close,
}: {
  t: T;
  sym: string;
  symbols: string[];
  setSymbols: (s: string[]) => void;
  select: (s: string) => void;
  manage: boolean;
  close: () => void;
}) {
  const [q, setQ] = useState("");
  const found = Object.keys(SYMBOLS).filter((s) =>
    [s, SYMBOLS[s][0]].join(" ").toLowerCase().includes(q.toLowerCase().trim().replaceAll("/", "")),
  );
  return (
    <Modal title={manage ? t("កែបញ្ជីតាមដាន", "Edit watchlist") : t("ស្វែងរកគូរូបិយប័ណ្ណ", "Find symbol")} close={close}>
      <div className="finder">
        <Search size={18} />
        <input type="search" autoFocus placeholder={t("ស្វែងរក…", "Search…")} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="picklist">
        {found.map((s) => {
          const listed = symbols.includes(s);
          const toggle = () => setSymbols(listed ? symbols.filter((x) => x !== s) : symbols.concat(s));
          return (
            <div key={s} className={"pickrow " + (sym === s ? "active" : "")}>
              <button
                className="pickasset"
                onClick={
                  manage
                    ? toggle
                    : () => {
                        select(s);
                        close();
                      }
                }
              >
                <Asset sym={s} />
                <span>
                  {s}
                  <small>{SYMBOLS[s][0]}</small>
                </span>
              </button>
              <button title={listed ? "Remove from watchlist" : "Add to watchlist"} className={"ic " + (listed ? "gold" : "")} onClick={toggle}>
                <Star fill={listed ? "currentColor" : "none"} />
              </button>
            </div>
          );
        })}
        {!found.length && <p className="muted">{t("រកមិនឃើញ", "No matches")}</p>}
      </div>
      {manage && (
        <button className="primary" onClick={close}>
          {t("រួចរាល់", "Done")}
        </button>
      )}
    </Modal>
  );
}

function Spark({ data, mini = false }: { data: number[]; mini?: boolean }) {
  const pts = mini ? data.slice(-24) : data;
  const lo = Math.min(...pts);
  const span = Math.max(...pts) - lo || 1;
  const d = pts
    .map((v, i) => [((i * 260) / Math.max(pts.length - 1, 1)).toFixed(2), (70 - (64 * (v - lo)) / span).toFixed(2)])
    .map(([x, y], i) => (i ? "L" : "M") + x + " " + y)
    .join(" ");
  return (
    <svg className={mini ? "mini" : "spark"} width="100%" viewBox="0 0 260 82" preserveAspectRatio="none" aria-hidden="true">
      {!mini && (
        <>
          <defs>
            <linearGradient id="spark" x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="currentColor" stopOpacity=".26" />
              <stop offset="1" stopColor="currentColor" stopOpacity=".015" />
            </linearGradient>
          </defs>
          <path d={d + " V82 H0 Z"} fill="url(#spark)" />
        </>
      )}
      <path
        d={d}
        fill="none"
        stroke="currentColor"
        strokeWidth={mini ? 1.55 : 2.1}
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/**
 * Quotes for the selected source only: simulated quotes in Demo, MT5 quotes (bridge ~3.5 s, cloud 10 s,
 * 12 s while hidden) in My MT5, and none at all beside the public TradingView widget.
 */
export function useQuotes(sym: string, symbols: string[], session: Session | null, source: Source, active: boolean) {
  const demo = useMemo(() => demoQuotes(), []);
  const [live, setLive] = useState<Record<string, Quote>>({});
  const [problem, setProblem] = useState(false);
  useEffect(() => {
    setLive({});
    setProblem(false);
    if (!session || source !== "mt5" || !active) return;
    let dead = false;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const r = await mt5Get(session, "quotes?symbols=" + [...new Set([sym, ...symbols])].join(","));
        if (dead) return;
        setLive(r);
        setProblem(false);
      } catch {
        if (!dead) {
          setProblem(true);
          setLive({}); // never fall back to sample prices while MT5 is selected
        }
      }
      if (!dead) timer = setTimeout(poll, document.hidden ? 12e3 : session.kind === "cloud" ? 1e4 : 3500);
    };
    poll();
    return () => {
      dead = true;
      clearTimeout(timer);
    };
  }, [session, symbols, sym, source, active]);
  return { quotes: source === "demo" ? demo : source === "mt5" && session ? live : {}, problem: source === "mt5" && problem };
}

export function Watch({
  sym,
  symbols,
  t,
  quotes,
  problem,
  select,
  manage,
  hide,
  source = "demo",
}: {
  source?: Source;
  sym: string;
  symbols: string[];
  t: T;
  quotes: Record<string, Quote>;
  problem: boolean;
  select: (s: string) => void;
  manage: () => void;
  hide: () => void;
}) {
  const [sort, setSort] = useState(0);
  const [hours, setHours] = useState(64);
  const q = quotes[sym];
  const named = source === "public"; // beside the provider widget: symbols only, never prices
  const chg = (s: string) => (quotes[s]?.prev ? (quotes[s].price / quotes[s].prev! - 1) * 100 : 0);
  return (
    <aside className="watch">
      <section className="watchcard">
        <div className="watchhead">
          <h2>{t("បញ្ជីតាមដាន", "Watchlist")}</h2>
          <div className="grow" />
          <button className="ic" title="Edit watchlist" onClick={manage}>
            <Plus />
          </button>
          <button className="ic" title="Hide watchlist" onClick={hide}>
            <PanelRightClose />
          </button>
        </div>
        <div className="wlrow wlhead">
          <span>Symbol</span>
          {!named && (
            <>
              <span className="trendtitle">24h</span>
              <span>Last</span>
              <button title="Sort by change" onClick={() => setSort(sort === 0 ? 1 : sort === 1 ? -1 : 0)}>
                Chg% <ChevronsUpDown size={13} />
              </button>
            </>
          )}
        </div>
        <div className="watchscroll">
          {problem && <p className="muted">MT5 · {t("ផ្តាច់ការភ្ជាប់", "Offline")}</p>}
          {(sort ? [...symbols].sort((a, b) => sort * (chg(b) - chg(a))) : symbols).map((s) => (
            <button key={s} onClick={() => select(s)} className={"wlrow ticker " + (s === sym ? "active" : "")}>
              <span className="tickername">
                <Asset sym={s} />
                {s}
              </span>
              {!named && (
                <>
                  <span className={"trend " + (chg(s) >= 0 ? "pos" : "neg")}>
                    {(quotes[s]?.history?.length ?? 0) > 1 && <Spark data={quotes[s].history!} mini />}
                  </span>
                  <span>{quotes[s] ? fmt(quotes[s].price, quotes[s].digits) : "—"}</span>
                  <span className={"change " + (chg(s) >= 0 ? "pos" : "neg")}>{quotes[s]?.prev ? signed(chg(s)) + "%" : "—"}</span>
                </>
              )}
            </button>
          ))}
          {!symbols.length && (
            <button onClick={manage} className="option">
              <Plus size={18} />
              {t("បញ្ចូលគូរូបិយប័ណ្ណ", "Add symbols")}
            </button>
          )}
        </div>
      </section>
      <section className="quote">
        <div className="instrument">
          <h2>{q?.brokerSymbol || sym}</h2>
          <div className="grow" />
          {(q?.history?.length ?? 0) > 1 && (
            <div className="chartPeriods">
              {[24, 64].map((h) => (
                <button key={h} aria-pressed={h === hours} onClick={() => setHours(h)} title={h + " hourly bars"}>
                  {h}H
                </button>
              ))}
            </div>
          )}
        </div>
        {q ? (
          <>
            <div className="summaryname">{SYMBOLS[sym][0]}</div>
            {(q.history?.length ?? 0) > 1 && <Spark data={q.history!.slice(-hours)} />}
            <div className="marketstats">
              <div>
                <span>{t("តម្លៃបើក", "Open")}</span>
                <b>{fmt(q.open, q.digits)}</b>
              </div>
              <div>
                <span>{t("តម្លៃបិទមុន", "Prev. close")}</span>
                <b>{q.prev ? fmt(q.prev, q.digits) : "—"}</b>
              </div>
            </div>
            <div className="range">
              <div className="rangetop">
                <span>Low</span>
                {t("ចន្លោះតម្លៃប្រចាំថ្ងៃ", "Day range")}
                <span>High</span>
              </div>
              <div className="scale">
                <i style={{ left: Math.min(100, Math.max(0, ((q.price - q.low) / (q.high - q.low || 1)) * 100)) + "%" }} />
              </div>
              <div className="rangeval">
                <span>{fmt(q.low, q.digits)}</span>
                <span>{fmt(q.high, q.digits)}</span>
              </div>
            </div>
          </>
        ) : named ? (
          <p className="muted">
            {t("តម្លៃបង្ហាញក្នុងក្រាហ្វ TradingView ដោយផ្ទាល់ពីអ្នកផ្ដល់ទិន្នន័យ។", "Prices are shown inside the TradingView chart, straight from the provider.")}
          </p>
        ) : (
          <p className="muted">{t("មិនមានតម្លៃពី MT5", "No quote from MT5")}</p>
        )}
      </section>
    </aside>
  );
}

/** TradingView symbol for the public widget: OANDA for FX and metals, Coinbase for crypto. */
export const tvSymbol = (sym: string) => (["BTCUSD", "ETHUSD"].includes(sym) ? "COINBASE:" : "OANDA:") + sym;
/** App interval to TradingView widget interval. */
export const tvInterval = (tf: string) => ({ "1h": "60", "4h": "240", "1D": "D", "1W": "W" } as Record<string, string>)[tf] || tf.replace("m", "");

/**
 * Public Market renderer: the official TradingView Advanced Chart widget. It renders, times and labels its
 * own data. The app never reads, scrapes or relays its prices and never draws its own layer on top of it.
 */
export function TradingViewChart({
  sym,
  tf,
  t,
  choose,
  full,
  expand,
  theme,
  feed,
  watch,
  watching,
  symbols,
  select,
}: {
  watch?: () => void;
  watching?: boolean;
  symbols: string[];
  select: (s: string) => void;
  sym: string;
  tf: string;
  t: T;
  choose: () => void;
  full: boolean;
  expand: () => void;
  theme: ChartTheme;
  feed: ReactNode;
}) {
  const [host, setHost] = useState(""); // the widget is mounted in the browser only
  useEffect(() => setHost(location.hostname), []);
  const phone = useMedia("(max-width: 760px)");
  const [draw, setDraw] = useState(false); // on a phone the drawing tools would take a sixth of the chart
  const symbol = tvSymbol(sym);
  const link = "https://www.tradingview.com/chart/?symbol=" + encodeURIComponent(symbol);
  const config = JSON.stringify({
    autosize: true,
    symbol,
    interval: tvInterval(tf),
    timezone: "Asia/Bangkok",
    theme: theme.dark ? "dark" : "light",
    style: "1",
    locale: "en",
    backgroundColor: theme.canvas,
    allow_symbol_change: true,
    hide_side_toolbar: phone && !draw,
    hide_top_toolbar: false,
    save_image: true,
    calendar: false,
    hide_volume: false,
    withdateranges: true,
    width: "100%",
    height: "100%",
    utm_source: host,
    utm_medium: "widget_new",
    utm_campaign: "advanced-chart",
  });
  const src = "https://www.tradingview-widget.com/embed-widget/advanced-chart/?locale=en#" + encodeURIComponent(config);
  return (
    <div className="tv">
      <div className="chartbar">
        <button className="symbolnow" aria-haspopup="dialog" onClick={choose}>
          <Asset sym={sym} />
          {sym} <ChevronDown size={16} />
        </button>
        <div className="quickpicks" role="group" aria-label={t("បញ្ជីតាមដាន", "Watchlist")}>
          {symbols.map((s) => (
            <button key={s} aria-pressed={s === sym} onClick={() => select(s)}>
              {s}
            </button>
          ))}
        </div>
        {feed}
        <a href={link} target="_blank" rel="noopener noreferrer" className="ic external" title={t("បើកនៅ TradingView", "Open on TradingView")}>
          <ExternalLink size={18} />
        </a>
        <button className="ic drawtoggle" title={t("ឧបករណ៍គូស", "Drawing tools")} aria-label={t("ឧបករណ៍គូស", "Drawing tools")} aria-pressed={draw} onClick={() => setDraw(!draw)}>
          <PencilLine />
        </button>
        <button title={t("ពេញអេក្រង់", "Full screen")} aria-label={t("ពេញអេក្រង់", "Full screen")} aria-pressed={full} className="ic" onClick={expand}>
          {full ? <Minimize /> : <Maximize />}
        </button>
        {watch && !full && (
          <button className="ic" title={t("បញ្ជីតាមដាន", "Watchlist")} aria-label={t("បញ្ជីតាមដាន", "Watchlist")} aria-pressed={watching} onClick={watch}>
            <PanelRight />
          </button>
        )}
      </div>
      {host && (
      <iframe
        key={src}
        sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms allow-downloads"
        src={src}
        referrerPolicy="origin"
        title="TradingView Advanced Chart"
        allowFullScreen
      />
      )}
      <a href={link} className="tvlink" target="_blank" rel="noopener nofollow">
        {sym} chart by TradingView <span>· {t("ទិន្នន័យអាចយឺត", "data may be delayed")}</span>
      </a>
    </div>
  );
}
