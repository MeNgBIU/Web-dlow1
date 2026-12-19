"use client";
import {
  Brush,
  Camera,
  ChartArea,
  ChartCandlestick,
  ChartNoAxesCombined,
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  Lock,
  LockOpen,
  Magnet,
  Maximize,
  Minimize,
  PanelRight,
  Redo2,
  RotateCcw,
  Ruler,
  Settings2,
  SlidersHorizontal,
  Square,
  Star,
  Trash2,
  Type,
  Undo2,
  WifiOff,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createEngine, DEFAULT_TOOLS, type ChartOptions, type Engine, type ToolState } from "@/lib/chartEngine";
import { demoBars, fmt, INTERVALS, inkOn, load, mergeBars, mt5Get, save, signed, SYMBOLS, type Bar, type Quote, type Session } from "@/lib/data";
import type { ChartTheme } from "@/lib/themes";
import { Asset, DrawIcon, Modal, type T } from "./ui";

const TOOLS = ["cross", "trend", "level", "fib", "rect", "brush", "text", "measure", "magnet", "locked", "hidden", "clear"];
const DEFAULT_OPTIONS: ChartOptions = { style: "candle", grid: true, zone: 7, volume: true, sma: false, ema: false };
// Range button, timeframe, bars to show
const RANGES: [string, string, number][] = [
  ["1D", "15m", 96],
  ["5D", "1h", 120],
  ["1M", "4h", 132],
  ["3M", "1D", 65],
  ["6M", "1D", 130],
  ["1Y", "1D", 260],
  ["All", "1W", 5e3],
];

function Clock({ zone, onClick }: { zone: number; onClick: () => void }) {
  const [now, setNow] = useState("");
  useEffect(() => {
    const tick = () => setNow(new Date(Date.now() + zone * 36e5).toISOString().slice(11, 19));
    tick();
    const id = setInterval(tick, 1e3);
    return () => clearInterval(id);
  }, [zone]);
  return (
    <button onClick={onClick} className="clock" title="Change timezone">
      {now} <span>UTC{zone ? "+7" : ""}</span>
    </button>
  );
}

type Props = {
  theme: ChartTheme;
  quote?: Quote;
  feed: ReactNode;
  favorite: boolean;
  star: () => void;
  t: T;
  sym: string;
  tf: string;
  session: Session | null;
  choose: (dialog: string) => void;
  setTF: (tf: string) => void;
  full: boolean;
  expand: () => void;
  watch: () => void;
};

export default function Chart({ theme, quote, feed, favorite, star, t, sym, tf, session, choose, setTF, full, expand, watch }: Props) {
  const names = [
    t("ទ្រនិច", "Crosshair"),
    "Trend Line",
    "Horizontal Line",
    "Fibonacci Retracement",
    t("ចតុកោណ", "Rectangle"),
    t("ជក់", "Brush"),
    t("អក្សរ", "Text"),
    t("វាស់ចម្ងាយ", "Measure"),
    t("ឆក់ជាប់តម្លៃ", "Magnet"),
    t("ចាក់សោគំនូរ", "Lock drawings"),
    t("លាក់គំនូរ", "Hide drawings"),
    t("លុបគំនូរ", "Remove drawings"),
  ];
  const [opts, setOpts] = useState<ChartOptions>(DEFAULT_OPTIONS);
  const [tools, setTools] = useState<ToolState>(DEFAULT_TOOLS);
  const [dialog, setDialog] = useState("");
  const [status, setStatus] = useState("loading");
  const [last, setLast] = useState<Bar | null>(null);
  const [hover, setHover] = useState<Bar | null>(null);
  const [digits, setDigits] = useState(SYMBOLS[sym][5]);
  const [range, setRange] = useState("");
  const [brokerSym, setBrokerSym] = useState("");
  const [updated, setUpdated] = useState(0);
  const [choices, setChoices] = useState<string[]>([]);
  const [picked, setPicked] = useState(0); // bumps after the user resolves an ambiguous broker symbol
  const themeRef = useRef(theme);
  const plot = useRef<HTMLDivElement>(null);
  const engine = useRef<Engine | null>(null);
  const textDone = useRef<(s: string) => void>(() => {});
  const pendingFit = useRef<number | undefined>(undefined);

  useEffect(() => {
    themeRef.current = theme;
    engine.current?.recolor(theme);
  }, [theme]);
  const askText = (done: (s: string) => void) => {
    textDone.current = done;
    setDialog("text");
  };
  const closeDialog = () => setDialog("");

  useEffect(() => {
    setOpts(load("options", DEFAULT_OPTIONS));
  }, []);

  useEffect(() => {
    let dead = false;
    let timer: ReturnType<typeof setTimeout>;
    let polls = 0;
    let bars: Bar[] = [];
    const abort = new AbortController();
    setLast(null);
    setHover(null);
    setStatus("loading");
    setBrokerSym("");
    setUpdated(0);
    setChoices([]);
    // Per-account choice when several broker instruments match (for example XAUUSD and XAUUSDc).
    const choiceKey = session ? "mt5sym:" + session.kind + ":" + session.account + ":" + sym : "";
    const chosen = choiceKey ? load<string>(choiceKey, "") : "";
    function show(next: Bar[], d: number, resolved: string) {
      if (dead) return;
      if (!next.length) throw Error();
      if (engine.current) engine.current.update(next);
      else {
        engine.current = createEngine(
          plot.current!,
          // Drawings are scoped by source, account, resolved instrument and interval.
          (session ? "MT5:" + session.kind + ":" + session.account : "Demo") + ":" + resolved + ":" + tf,
          d,
          INTERVALS[tf],
          next,
          opts,
          setTools,
          setHover,
          askText,
          () => setDialog("storage"),
          themeRef.current,
        );
        if (pendingFit.current) engine.current.fit(pendingFit.current);
      }
      setLast(next.at(-1)!);
      setBrokerSym(resolved);
      setDigits(d);
      setStatus("");
    }
    // MT5: 1,600 bars first, then the newest bars on a short interval, merged by provider timestamp.
    // Every 120th poll reloads the full history, which also backfills bars missed while offline.
    const every = session?.kind === "cloud" ? 2500 : 900;
    async function poll() {
      if (dead || !session) return;
      try {
        const count = bars.length && polls % 120 != 0 ? 5 : 1600;
        const r = await mt5Get(
          session,
          "bars?symbol=" + sym + "&period=" + tf + "&count=" + count + (chosen ? "&resolved=" + encodeURIComponent(chosen) : ""),
          AbortSignal.any([abort.signal, AbortSignal.timeout(2e4)]),
        );
        if (dead) return;
        if (!Array.isArray(r.bars) || !r.bars.length) throw Error();
        if (count === 5 && bars.at(-1)!.time < r.bars[0].time) {
          polls = 0; // a gap after a reconnect: reload the full history
          timer = setTimeout(poll, 80);
          return;
        }
        bars = count === 5 ? mergeBars(bars, r.bars) : mergeBars([], r.bars);
        show(bars, r.digits, r.symbol);
        setUpdated(Date.now());
        polls++;
        timer = setTimeout(poll, document.hidden ? 5e3 : every);
      } catch (e: any) {
        if (dead) return;
        if (e?.status === 409 && Array.isArray(e.body?.choices)) {
          setChoices(e.body.choices); // the user decides; never substitute silently
          setStatus("choose");
          return;
        }
        setStatus(bars.length ? "stale" : "missing");
        timer = setTimeout(poll, 5e3);
      }
    }
    if (session) poll();
    else show(demoBars(sym, tf), SYMBOLS[sym][5], sym);
    return () => {
      dead = true;
      clearTimeout(timer);
      abort.abort();
      engine.current?.dispose();
      engine.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, sym, tf, opts, picked]);

  useEffect(() => {
    setRange("");
    pendingFit.current = undefined;
  }, [sym, session]);

  const setOption = (patch: Partial<ChartOptions>) => {
    const next = { ...opts, ...patch };
    setOpts(next);
    save("options", next);
  };
  const act = (name: string, value?: string) => engine.current?.action(name, value);
  const shown = hover || last;
  const up = !!shown && shown.close >= shown.open;
  const goto = (nextTf: string, count?: number, label = "") => {
    pendingFit.current = count;
    setRange(label);
    if (nextTf === tf) engine.current?.fit(count);
    else setTF(nextTf);
  };
  const glyph: Record<string, ReactNode> = {
    rect: <Square />,
    brush: <Brush />,
    text: <Type />,
    measure: <Ruler />,
    magnet: <Magnet />,
    locked: tools.locked ? <Lock /> : <LockOpen />,
    hidden: tools.hidden ? <EyeOff /> : <Eye />,
    clear: <Trash2 />,
  };
  function pick(name: string) {
    if (name === "clear") {
      if (tools.locked) return;
      if (tools.selected >= 0) act("delete");
      else setDialog("clear");
    } else if (["magnet", "hidden", "locked"].includes(name)) act(name);
    else act("tool", tools.tool === name ? "cross" : name);
  }
  const quick = ["1m", "5m", "15m", "1h", "4h", "1D"];
  if (!quick.includes(tf)) quick.splice(3, 0, tf);
  const styles: [ChartOptions["style"], string, ReactNode][] = [
    ["candle", t("ទៀនតម្លៃ", "Candles"), <ChartCandlestick key="c" />],
    ["line", t("ខ្សែបន្ទាត់", "Line"), <ChartNoAxesCombined key="l" />],
    ["area", t("ផ្ទៃ", "Area"), <ChartArea key="a" />],
  ];
  const price = quote?.price ?? last?.close;
  const priceDigits = quote?.digits ?? digits;
  const change = quote?.prev && price !== undefined ? price - quote.prev : undefined;

  return (
    <section className="workspace" aria-label="Chart">
      <div className="symbolbar">
        <button className="pair" onClick={() => choose("symbol")} title="Choose symbol">
          <Asset sym={sym} large />
          <span className="pairtext" title={SYMBOLS[sym][0]}>
            <strong>
              {brokerSym || sym}
              <ChevronDown size={17} />
            </strong>
            <small>{SYMBOLS[sym][0]}</small>
          </span>
        </button>
        <button
          className={"ic pin " + (favorite ? "favorite" : "")}
          aria-pressed={favorite}
          title={favorite ? t("ដកពីបញ្ជីតាមដាន", "Remove from watchlist") : t("បន្ថែមទៅបញ្ជីតាមដាន", "Add to watchlist")}
          onClick={star}
        >
          <Star fill={favorite ? "currentColor" : "none"} />
        </button>
        <div className="quoteHeadline">
          <strong>{price == null ? "—" : fmt(price, priceDigits)}</strong>
          {change !== undefined && quote && (
            <span className={change >= 0 ? "pos" : "neg"}>
              {signed(change, priceDigits)} <b>({signed((change / quote.prev!) * 100)}%)</b>
            </span>
          )}
        </div>
        <div className="grow" />
        {feed}
        {!full && (
          <button className="ic togglewatch" title="Watchlist" onClick={watch}>
            <PanelRight />
          </button>
        )}
      </div>
      <div className="chartbar">
        <div className="times">
          {quick.map((q) => (
            <button key={q} className={q === tf ? "chosen" : "opt"} onClick={() => goto(q)}>
              {q}
            </button>
          ))}
          <button className="ic tiny" title="Timeframes" onClick={() => setDialog("time")}>
            <ChevronDown size={15} />
          </button>
        </div>
        <i className="sep" />
        <button className="ic" title="Chart type" onClick={() => setDialog("style")}>
          {styles.find((s) => s[0] === opts.style)?.[2]}
        </button>
        <button aria-label="Indicators" className="btn-flat indicators" onClick={() => setDialog("ind")} title="Indicators">
          <DrawIcon name="fx" />
          <span>Indicators</span>
        </button>
        <i className="sep not-sm" />
        <div className="edits">
          <button title="Undo" className="ic" disabled={!tools.canUndo} onClick={() => act("undo")}>
            <Undo2 />
          </button>
          <button title="Redo" className="ic" disabled={!tools.canRedo} onClick={() => act("redo")}>
            <Redo2 />
          </button>
        </div>
        <div className="grow" />
        <button title="Chart settings" className="ic config" onClick={() => setDialog("settings")}>
          <SlidersHorizontal />
        </button>
        <button title="Save PNG" className="ic snap" onClick={() => act("snapshot")}>
          <Camera />
        </button>
        <button className="ic" title={full ? "Exit full screen" : "Full screen"} onClick={expand}>
          {full ? <Minimize /> : <Maximize />}
        </button>
      </div>
      <div className="chartframe">
        <div className="draw">
          {TOOLS.map((name, i) => (
            <div key={name} className={"tool " + (["magnet", "clear", "rect"].includes(name) ? "divided" : "")}>
              <button
                className={"ic " + (tools.tool === name || (tools as any)[name] === true ? "chosen" : "")}
                title={name === "clear" && tools.selected >= 0 ? "Delete selected" : names[i]}
                aria-label={names[i]}
                onClick={() => pick(name)}
                disabled={name === "clear" && tools.locked}
              >
                {glyph[name] || <DrawIcon name={name} />}
              </button>
            </div>
          ))}
          <div className="tool color">
            <button className="ic" aria-label="Color" title="Color" onClick={() => setDialog("color")}>
              <i style={{ background: tools.color }} />
            </button>
          </div>
          <div className="tool undoMobile">
            <button title="Undo" className="ic" disabled={!tools.canUndo} onClick={() => act("undo")}>
              <Undo2 />
            </button>
          </div>
          <div className="tool undoMobile">
            <button title="Redo" className="ic" disabled={!tools.canRedo} onClick={() => act("redo")}>
              <Redo2 />
            </button>
          </div>
        </div>
        <div className="plotcol">
          <div className="plotarea">
            <div className={"plot " + (tools.tool === "cross" ? "" : "marking")} ref={plot} />
            {shown && (
              <div className="legend">
                <div className={"ohlc " + (up ? "pos" : "neg")}>
                  {(["open", "high", "low", "close"] as const).map((k, i) => (
                    <span key={k}>
                      <em>{"OHLC"[i]}</em>
                      {fmt(shown[k], digits)}
                    </span>
                  ))}
                  <span className="candlechange">
                    {shown.close > shown.open ? "+" : ""}
                    {fmt(shown.close - shown.open, digits)} ({fmt((shown.close / shown.open - 1) * 100, 2)}%)
                  </span>
                </div>
                <div className="legends">
                  {opts.volume && (
                    <span>
                      Vol <b className={up ? "pos" : "neg"}>{fmt(shown.volume, 0)}</b>
                    </span>
                  )}
                  {opts.ema && <span style={{ color: theme.ema }}>EMA 20</span>}
                  {opts.sma && <span style={{ color: theme.sma }}>SMA 50</span>}
                  {session && (
                    <span title={session.broker || ""}>
                      MT5 {session.account} · {status === "stale" ? t("ចាស់", "Stale") : updated ? t("ផ្ទាល់", "Live") : t("កំពុងភ្ជាប់", "Connecting")}
                      {!!updated && " · " + new Date(updated).toLocaleTimeString("en-GB", { timeZone: "Asia/Phnom_Penh" })}
                    </span>
                  )}
                </div>
              </div>
            )}
            {status && (
              <div className={"loading " + status}>
                {status === "loading" ? (
                  t("កំពុងទាញទិន្នន័យ…", "Loading…")
                ) : (
                  <>
                    <WifiOff />
                    {status === "choose"
                      ? t("មានឧបករណ៍ច្រើនដែលត្រូវគ្នា។ សូមជ្រើសរើសមួយ។", "Several broker instruments match. Choose one.")
                      : status === "stale"
                      ? t("ទិន្នន័យចាស់ · កំពុងភ្ជាប់ឡើងវិញ", "Stale data · Reconnecting")
                      : t(
                          "មិនអាចទាញទិន្នន័យបាន។ ពិនិត្យ MT5 Market Watch ឬជ្រើសរើសគូផ្សេង។",
                          "No bars available. Check MT5 Market Watch or select another symbol.",
                        )}
                  </>
                )}
              </div>
            )}
            {tools.tool !== "cross" && (
              <button className="toolhint" onClick={() => act("tool", "cross")}>
                {names[TOOLS.indexOf(tools.tool)]}
                {"　×"}
              </button>
            )}
          </div>
          <div className="chartfoot">
            {RANGES.map(([label, rtf, count]) => (
              <button key={label} className={range === label ? "gold" : ""} onClick={() => goto(rtf, count, label)}>
                {label}
              </button>
            ))}
            <button title="Reset scale" className="ic" onClick={() => goto(tf)}>
              <RotateCcw size={16} />
            </button>
            <div className="grow" />
            <Clock zone={opts.zone} onClick={() => setDialog("settings")} />
            <button title="Settings" className="ic footset" onClick={() => setDialog("settings")}>
              <Settings2 size={17} />
            </button>
          </div>
        </div>
      </div>

      {status === "choose" && session && choices.length > 0 && (
        <Modal title={t("ជ្រើសរើសឧបករណ៍ Broker", "Choose the broker instrument")} close={() => setChoices([])}>
          <p className="muted">
            {t("Broker របស់អ្នកមានឧបករណ៍ច្រើនសម្រាប់", "Your broker lists several instruments for")} {sym}.
          </p>
          {choices.map((c) => (
            <button
              key={c}
              className="option"
              onClick={() => {
                save("mt5sym:" + session.kind + ":" + session.account + ":" + sym, c);
                setChoices([]);
                setPicked((n) => n + 1);
              }}
            >
              <Asset sym={sym} />
              <span>{c}</span>
            </button>
          ))}
        </Modal>
      )}
      {dialog === "ind" && (
        <Modal title={t("សូចនាករ", "Indicators")} close={closeDialog}>
          {(
            [
              ["volume", "Volume"],
              ["ema", "Exponential Moving Average · 20"],
              ["sma", "Simple Moving Average · 50"],
            ] as const
          ).map(([k, label]) => (
            <label key={k} className="check">
              {label}
              <input type="checkbox" checked={opts[k]} onChange={() => setOption({ [k]: !opts[k] })} />
            </label>
          ))}
          <p className="muted">{t("សូចនាករផ្ទាល់ខ្លួនរបស់អ្នកនឹងបន្ថែមនៅដំណាក់កាលក្រោយ។", "Your custom indicator is planned for a later phase.")}</p>
        </Modal>
      )}
      {dialog === "time" && (
        <Modal title="Timeframe" close={closeDialog}>
          <div className="choices">
            {Object.keys(INTERVALS).map((k) => (
              <button
                key={k}
                className={k === tf ? "chosen" : ""}
                onClick={() => {
                  closeDialog();
                  goto(k);
                }}
              >
                {k}
              </button>
            ))}
          </div>
        </Modal>
      )}
      {dialog === "style" && (
        <Modal title={t("ប្រភេទក្រាហ្វ", "Chart type")} close={closeDialog}>
          {styles.map(([k, label, icon]) => (
            <button
              key={k}
              className="option"
              onClick={() => {
                setOption({ style: k });
                closeDialog();
              }}
            >
              {icon}
              {label}
              {opts.style === k && <Check />}
            </button>
          ))}
        </Modal>
      )}
      {dialog === "settings" && (
        <Modal title={t("ការកំណត់ក្រាហ្វ", "Chart settings")} close={closeDialog}>
          <label className="check">
            {t("បន្ទាត់ក្រឡា", "Grid lines")}
            <input type="checkbox" checked={opts.grid} onChange={() => setOption({ grid: !opts.grid })} />
          </label>
          <label className="field">
            {t("តំបន់ពេលវេលា", "Chart timezone")}
            <select value={opts.zone} onChange={(e) => setOption({ zone: +e.target.value })}>
              <option value="7">Phnom Penh (UTC+7)</option>
              <option value="0">UTC</option>
            </select>
          </label>
          <button className="option" onClick={() => act("snapshot")}>
            <Camera size={18} /> Save PNG
          </button>
          <button
            className="option"
            onClick={() => {
              goto(tf);
              closeDialog();
            }}
          >
            <RotateCcw size={18} /> Reset view
          </button>
          <p className="muted">
            {t(
              "គំនូរត្រូវបានរក្សាទុកក្នុង Browser នេះ តាមប្រភពទិន្នន័យ គូរូបិយប័ណ្ណ និង Timeframe។",
              "Drawings are saved on this browser by feed, symbol and timeframe.",
            )}
          </p>
          <small>
            TradingView Lightweight Charts™ © 2025–2026{" "}
            <a target="_blank" rel="noopener" href="https://www.tradingview.com/">
              TradingView, Inc.
            </a>
            {" · "}
            <a href="/lightweight-license.txt" target="_blank">
              Apache 2.0
            </a>
          </small>
        </Modal>
      )}
      {dialog === "color" && (
        <Modal title={t("ពណ៌គំនូរ", "Drawing color")} close={closeDialog}>
          <div className="choices colors">
            {[theme.accent, "#e8a221", "#099575", "#ec4759", theme.text, "#865ce0"].map((c) => (
              <button
                key={c}
                aria-label={c}
                style={{ background: c, color: inkOn(c) }}
                onClick={() => {
                  act("color", c);
                  closeDialog();
                }}
              >
                {tools.color === c && <Check />}
              </button>
            ))}
          </div>
        </Modal>
      )}
      {dialog === "clear" && (
        <Modal title={t("លុបគំនូរទាំងអស់លើក្រាហ្វនេះ?", "Clear all drawings on this chart?")} close={closeDialog}>
          <button
            className="primary"
            onClick={() => {
              act("clear");
              closeDialog();
            }}
          >
            {t("លុបគំនូរ", "Clear drawings")}
          </button>
        </Modal>
      )}
      {dialog === "text" && (
        <Modal title={t("បញ្ចូលអក្សរ", "Add text")} close={closeDialog}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              textDone.current(String(new FormData(e.currentTarget).get("txt")).trim());
              closeDialog();
            }}
          >
            <input required name="txt" maxLength={90} autoFocus />
            <button className="primary">{t("បន្ថែម", "Add")}</button>
          </form>
        </Modal>
      )}
      {dialog === "storage" && (
        <Modal title="Storage" close={closeDialog}>
          {t("មិនអាចរក្សាគំនូរក្នុង Browser នេះបានទេ។", "Browser storage unavailable. Drawings are temporary.")}
        </Modal>
      )}
    </section>
  );
}
