"use client";
import {
  Camera,
  ChartArea,
  ChartCandlestick,
  ChartColumn,
  ChartNoAxesCombined,
  Check,
  ChevronDown,
  Clock3,
  Eye,
  EyeOff,
  Keyboard,
  LayoutGrid,
  Layers,
  Lock,
  LockOpen,
  Magnet,
  Maximize,
  Minimize,
  PanelRight,
  Redo2,
  Repeat,
  RotateCcw,
  Settings2,
  SlidersHorizontal,
  Star,
  Trash2,
  TriangleAlert,
  Undo2,
  WifiOff,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { paintOf } from "@/lib/chartLook";
import { type Drawings, mark } from "@/lib/drawings";
import { CAN } from "@/lib/drawingStyle";
import { shareSync, type SyncState } from "@/lib/drawingSync";
import { GROUPS, toolOf, type Group } from "@/lib/draw/tools";
import { keysOf, keyText } from "@/lib/shortcuts";
import type { Cursor, Prefs } from "@/lib/toolPrefs";
import type { Look } from "@/lib/chartLook";
import { createEngine, DEFAULT_TOOLS, type ChartOptions, type Cross, type Engine, type ToolState } from "@/lib/chartEngine";
import { demoBars, fmt, INTERVALS, inkOn, load, mergeBars, mt5Get, save, signed, SYMBOLS, type Bar, type Quote, type Session } from "@/lib/data";
import { lengthOf, STUDIES, type StudyId } from "@/lib/indicators";
import { MAIN_TIMEFRAMES, ordered, STEP, TIMEFRAMES, type Tf } from "@/lib/market/candles";
import { warningOf } from "@/lib/feedWarning";
import { closesIn, stateOf, type Feed, type MarketFeed } from "@/lib/marketFeed";
import { closeOf, cut, type Replay, type Shown } from "@/lib/replay";
import type { ChartTheme } from "@/lib/themes";
import { AngleButton, AppearanceSettings, DrawingSettings, SymbolSettings } from "./ChartStyle";
import { DrawingBar, MagnetButton, ManyBar } from "./DrawBar";
import { ContextMenu, CURSORS, CursorMenu, FavoritesBar, groupTools, Library, MagnetMenu, ObjectManager, RAIL, ShortcutGuide, ToolMenu, toolName, type Menu } from "./DrawTools";
import { ScaleSettings } from "./LookParts";
import { Segments } from "./Parts";
import { frameName, TimeframeList, useFit, type Kept } from "./Timeframes";
import { Asset, DrawIcon, Modal, Pop, type T } from "./ui";
import { useSlide } from "./motion";
import { ToolIcon } from "./ToolIcon";
import { ICT_NAME, IctSettingsDialog } from "./IctSettings";
import type { Place } from "./useBoards";
import { useReplay } from "./useReplay";

/** The tool behind each button of the toolbar until another one of its group is used. */
const FIRST: Record<Group, string> = { lines: "trend", channels: "channel", fib: "fib", shapes: "rect", notes: "text", measure: "measure", patterns: "vwap" };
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

// The app's names of the timeframes that the range buttons use, and MT5's own names.
const MT5_TF: Record<string, Tf> = { "15m": "M15", "1h": "H1", "4h": "H4", "1D": "D1", "1W": "W1" };
const khTime = (ms: number) => new Date(ms + 252e5).toISOString().slice(11, 19);

function Clock({ zone, label, onClick }: { zone: number; label?: string; onClick: () => void }) {
  const [now, setNow] = useState("");
  useEffect(() => {
    const tick = () => setNow(new Date(Date.now() + zone * 36e5).toISOString().slice(11, 19));
    tick();
    const id = setInterval(tick, 1e3);
    return () => clearInterval(id);
  }, [zone]);
  return (
    <button onClick={onClick} className="clock" title="Change timezone">
      {now} <span>{label ?? "UTC" + (zone ? "+7" : "")}</span>
    </button>
  );
}

/** What a native chart shows to the workspace around it, so the charts beside it can go with it. */
export type Hand = {
  engine: () => Engine | null;
  tools: () => ToolState;
  place: () => Place | null; // whose candles are on it
  paint: () => void; // the candles of another chart have changed, and this one may show a part of them
};
/** What the workspace (components/Charts.tsx) gives to each native chart. They are up to six, on one price connection. */
export type Host = {
  i: number;
  multi: boolean; // it stands beside others
  active: boolean; // the toolbars belong to it
  isActive: () => boolean;
  market: MarketFeed;
  feed: Feed;
  favorites: [Tf[], (next: Tf[]) => void, Kept];
  serverZone: boolean; // the axis shows the trade server's clock, like the MT5 terminal
  setServerZone: (on: boolean) => void;
  slots: { top: HTMLElement; rail: HTMLElement; foot: HTMLElement; over: HTMLElement | null };
  style?: CSSProperties; // its place among the others
  buttons: ReactNode; // of the workspace, in the toolbar
  corner?: ReactNode; // of the workspace, on the chart
  replay: Replay | null;
  bar: ReactNode; // the controls of the replay, or null
  landing: { current: { to: number; left: Set<number> } | null }; // after a replay these charts go to where it was
  beside: () => Shown[]; // the charts that follow the same clock
  join: (hand: Hand) => () => void;
  press: () => void; // it was pressed: it is the one in use now
  held: () => void; // the pointer is on it: what it shows, the others may follow
  cross: (at: Cross | null) => void;
  moved: (to: number) => void;
  fresh: () => void; // its candles are new
  everywhere?: () => void; // its look, for all charts
};

export type Props = {
  theme: ChartTheme;
  quote?: Quote;
  feed: ReactNode;
  favorite: boolean;
  star: () => void;
  t: T;
  sym: string;
  tf: string;
  session: Session | null;
  /** Whose drawings are shown: an opaque name of the signed-in person, or "guest". null until the server has said it. */
  workspace: string | null;
  choose: (dialog: string) => void;
  setTF: (tf: string) => void;
  full: boolean;
  expand: () => void;
  watch?: () => void;
  /** The native chart: the owner's broker feed over a WebSocket, never mixed with another source. */
  native?: boolean;
  select?: (sym: string) => void;
};
/** What is kept for the person, and where. */
export type Mine = {
  opts: ChartOptions;
  setOpts: (next: ChartOptions) => void;
  look: Look;
  setLook: (next: Look) => void;
  prefs: Prefs;
  setPrefs: (next: Prefs) => void;
  board: (place: Place, replay?: boolean) => Drawings;
};
const NO_FEED: Feed = { link: "connecting", status: null, lag: null };
/** The same object for as long as nothing in it has changed. */
function useSame<V>(value: V): V {
  const kept = useRef(value);
  if (kept.current !== value && JSON.stringify(kept.current) !== JSON.stringify(value)) kept.current = value;
  return kept.current;
}

const since = (t: T, priced?: number) => (priced ? " · " + t("តម្លៃចុងក្រោយម៉ោង", "last new price") + " " + khTime(priced) + " (UTC+7)" : "");
/** The reason behind old prices, when MT5 or the bridge gave one. */
const reason = (t: T, problem?: string | null) =>
  ({
    "not-connected": t("MT5 បាត់ការភ្ជាប់ទៅ Broker", "MT5 lost its broker"),
    "terminal-unavailable": t("កម្មវិធី MT5 មិនឆ្លើយតប", "The MT5 terminal does not answer"),
    "symbol-missing": t("Broker មិនមានគូនេះ", "The broker does not have this symbol"),
  })[problem ?? ""] ?? t("ទិន្នន័យចាស់ · កំពុងភ្ជាប់ឡើងវិញ", "Stale data · reconnecting");

/** What stands in the way of live prices, in words. With candles on screen the small warning above the chart says it instead. The candles on screen are always the broker's last verified ones. */
function NativeNotice({ t, feed, state, sym, tf, bars, loading, priced, select, source }: { source: () => void; tf: Tf; t: T; feed: Feed; state: ReturnType<typeof stateOf>; sym: string; bars: boolean; loading: boolean; priced?: number; select?: (s: string) => void }) {
  const offered = feed.status?.symbols ?? [];
  const box = (text: ReactNode, extra?: ReactNode) => (
    <div className={"loading " + (bars ? "stale" : "notice")} role="status">
      <span>{text}</span>
      {extra}
    </div>
  );
  const other = (
    <button className="btn-flat" onClick={source}>
      {t("ប្រភពផ្សេង", "Other chart source")}
    </button>
  );
  if (feed.link === "signin")
    return box(
      t("សូមចូលគណនី ដើម្បីមើលទិន្នន័យ Broker។", "Sign in to see the broker's prices."),
      <>
        <a className="primary" href="/signin-with-chatgpt?return_to=%2F%23chart">{t("ចូលគណនី", "Sign in")}</a>
        {other}
      </>,
    );
  if (feed.link === "denied") return box(t("ទិន្នន័យនេះនៅឯកជន។ គណនីរបស់អ្នកមិនទាន់មានសិទ្ធិមើលទេ។", "This feed is private. Your account may not watch it yet."), other);
  if (feed.link === "off") return box(t("ម៉ាស៊ីនទិន្នន័យទីផ្សារមិនទាន់បានដំឡើងទេ។", "The market data server is not set up yet."), other);
  if (feed.link === "busy") return box(t("មានអ្នកមើល ឬផ្ទាំងក្រាហ្វច្រើនពេកនៅពេលនេះ។ វានឹងសាកម្ដងទៀតដោយខ្លួនឯង។", "Too many charts are open right now. It tries again by itself."));
  if (offered.length && !offered.some((s) => s.symbol === sym))
    return box(
      sym + " " + t("មិនមានក្នុងទិន្នន័យ Broker នេះទេ។", "is not in this broker feed."),
      offered.slice(0, 3).map((s) => (
        <button key={s.symbol} className="primary" onClick={() => select?.(s.symbol)}>
          {s.symbol}
        </button>
      )),
    );
  if (feed.status && !(feed.status.timeframes ?? MAIN_TIMEFRAMES).includes(tf))
    return box(tf + " " + t("មិនទាន់មានទេ។ ត្រូវធ្វើបច្ចុប្បន្នភាពកម្មវិធី Market Data នៅ VPS ជាមុនសិន។", "is not available yet. The market data program on the VPS has to be updated first."));
  if (bars) return null;
  if (state === "disconnected") return box(t("ផ្តាច់ការភ្ជាប់ · កំពុងភ្ជាប់ឡើងវិញ", "Disconnected · reconnecting") + since(t, priced));
  if (state === "stale") return box(reason(t, feed.status?.problem) + since(t, priced));
  if (state === "empty") return box(t("មិនទាន់ទទួលទិន្នន័យពី MT5 Terminal នៅ VPS ទេ។", "Nothing received yet from the MT5 terminal on the VPS."));
  return (loading || state === "connecting") ? box(t("កំពុងទាញទិន្នន័យ…", "Loading…")) : null;
}

export default function Chart({ theme, quote, feed, favorite, star, t, sym, tf, session, workspace, choose, setTF, full, expand, watch, native = false, select, host, opts: given, setOpts, look, setLook, prefs, setPrefs, board: boardOf }: Props & Mine & { host?: Host }) {
  const opts = useSame(given);
  const [tools, setTools] = useState<ToolState>(DEFAULT_TOOLS);
  const [dialog, setDialog] = useState("");
  const [used, setUsed] = useState(FIRST); // the last tool of each group
  const [list, setList] = useState<{ of: Group | "cursor" | "magnet"; top: number } | null>(null); // the list of a group is open, at this height
  const [menu, setMenu] = useState<Menu | null>(null);
  const [tab, setTab] = useState<string>(); // of the settings of a drawing
  const [mine, setMine] = useState<Drawings>(); // the drawings on screen
  const [saved, setSaved] = useState<SyncState>("off");
  const align = useRef<boolean | null>(null); // angle alignment stays on until it is switched off, also after a reload
  const [status, setStatus] = useState("loading");
  const [last, setLast] = useState<Bar | null>(null);
  const [hover, setHover] = useState<Bar | null>(null);
  const [digits, setDigits] = useState(SYMBOLS[sym][5]);
  const [range, setRange] = useState("");
  const [brokerSym, setBrokerSym] = useState("");
  const [updated, setUpdated] = useState(0);
  const [choices, setChoices] = useState<string[]>([]);
  const [picked, setPicked] = useState(0); // bumps after the user resolves an ambiguous broker symbol
  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;
  const paint = useMemo(() => paintOf(look, theme), [look, theme]);
  const paintRef = useRef(paint);
  const [part, setPart] = useState<"general" | "symbol" | "scene" | "scale">("general"); // of the chart settings
  const who = workspace ?? "?";
  const plot = useRef<HTMLDivElement>(null);
  const engine = useRef<Engine | null>(null);
  const textDone = useRef<(s: string) => void>(() => {});
  const pendingFit = useRef<number | undefined>(undefined);
  const place = useRef<Place | null>(null); // whose candles are on screen
  const replay = host?.replay ?? null;
  const past = useReplay(replay, (s) => s.at !== null) ?? false; // the chart shows an earlier moment and not the market
  const choosing = !!replay && !past; // the next click says where the replay starts
  const board = () => (place.current ? boardOf(place.current, past) : undefined);
  useEffect(() => {
    if (!engine.current) return;
    const mine = board();
    if (mine) engine.current.attach(mine, past ? false : undefined);
    setMine(mine);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspace, boardOf]);
  useEffect(() => (mine ? shareSync(mine, setSaved) : undefined), [mine]);
  // The magnet and the cursor as the person left them, also when their account answers after the chart is there.
  useEffect(() => {
    const e = engine.current;
    if (!e) return;
    if (tools.magnet !== prefs.magnet || tools.pull !== prefs.pull) e.action("magnet", prefs.magnet ? prefs.pull : "off");
    if (tools.keep !== prefs.keep) e.action("keep");
    if (tools.cursor !== prefs.cursor) e.action("cursor", prefs.cursor);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefs, mine]);

  // ---------- native chart ----------
  const ntf = tf as Tf;
  const market = host?.market;
  const feedNow = host?.feed ?? NO_FEED;
  const serverZone = host?.serverZone ?? true;
  const [favorites, setFavorites, kept] = host?.favorites ?? [MAIN_TIMEFRAMES, () => {}, "guest" as Kept];
  const [values, setValues] = useState<Partial<Record<StudyId, (number | null)[]>>>({});
  const hostRef = useRef(host);
  hostRef.current = host;
  const toolsRef = useRef(tools);
  toolsRef.current = tools;
  const replayRef = useRef(replay);
  replayRef.current = replay;
  const choosingRef = useRef(choosing);
  choosingRef.current = choosing;
  /** While the start of a replay is chosen, a click takes a candle: it is the last one that is shown then. */
  const aim = () => engine.current?.pick(choosingRef.current ? (b) => replayRef.current?.seek(closeOf(ntf, b.time), true) : null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(aim, [choosing, ntf]);
  const [growing, setPartial] = useState(false); // the newest candle of a replay had not closed at that moment
  const painting = useRef(() => {});
  const looks = useRef(new Map<string, Drawings["tools"]>()); // what the tools of this chart look like, for each symbol
  const keyNow = useRef("");
  const view = useRef<{ key: string; view: ReturnType<Engine["view"]> } | null>(null);
  const instrument = feedNow.status?.symbols.find((s) => s.symbol === sym);
  const offset = feedNow.status?.offset ?? null;
  const localZone = native && !serverZone && offset !== null ? 7 - offset / 3600 : null;
  const offered = feedNow.status?.symbols ?? [];
  const state = native ? stateOf(feedNow, sym) : null;
  const bar = useFit();
  useEffect(() => host?.join({ engine: () => engine.current, tools: () => toolsRef.current, place: () => place.current, paint: () => painting.current() }), [host?.join]);
  // A dialog with prices of the feed keeps them new.
  const [, beat] = useState(0);
  useEffect(() => {
    if (!native || (dialog !== "source" && dialog !== "offered")) return;
    const id = setInterval(() => beat((n) => n + 1), 500);
    return () => clearInterval(id);
  }, [native, dialog]);

  useEffect(() => {
    paintRef.current = paint;
    engine.current?.recolor(paint); // the same chart, view and price stream
  }, [paint]);
  // "Dlow ICT Liquidity & FVG": a change of its settings is painted on the same chart; nothing is loaded again.
  const ictNow = prefs.ict.on && prefs.ict.shown ? prefs.ict.s : null;
  const [, ictPainted] = useState(0); // a new picture of what it found, for its settings
  useEffect(() => {
    engine.current?.ict(ictNow);
    ictPainted((n) => n + 1);
  }, [ictNow]);
  const ict = (patch: Partial<typeof prefs.ict>) => setPrefs({ ...prefs, ict: { ...prefs.ict, ...patch } });
  const askText = (done: (s: string) => void) => {
    textDone.current = done;
    setDialog("text");
  };
  const closeDialog = () => setDialog("");
  const openDrawing = (tab?: string) => {
    setTab(tab);
    setDialog("drawing");
  };
  const openSettings = (p: typeof part = "general") => {
    setPart(p);
    setDialog("settings");
  };

  useEffect(() => {
    let dead = false;
    let timer: ReturnType<typeof setTimeout>;
    let polls = 0;
    let bars: Bar[] = [];
    const abort = new AbortController();
    let stop = () => {};
    const info = () => market?.feed.status?.symbols.find((s) => s.symbol === sym);
    setLast(null);
    setHover(null);
    setStatus("loading");
    setBrokerSym("");
    setUpdated(0);
    setChoices([]);
    // Per-account choice when several broker instruments match (for example XAUUSD and XAUUSDc).
    const step = native ? STEP[ntf] : INTERVALS[tf];
    const choiceKey = session ? "mt5sym:" + session.kind + ":" + session.account + ":" + sym : "";
    const chosen = choiceKey ? load<string>(choiceKey, "") : "";
    const sourceKey = () =>
      native ? "Native:" + (market!.feed.status?.source?.fixture ? "FIXTURE:" : "") + market!.feed.status?.source?.server : session ? "MT5:" + session.kind + ":" + session.account : "Demo";
    const viewKey = (resolved: string) => sourceKey() + ":" + resolved + ":" + tf + (past ? ":REPLAY" : "");
    function show(next: Bar[], d: number, resolved: string, reset = false, closed = false) {
      if (dead) return;
      if (!next.length) throw Error();
      if (engine.current) engine.current.update(next, reset, closed);
      else {
        // Drawings are scoped by person, source and exact symbol, never by timeframe. An account number is not written beside them.
        place.current = {
          source: session && !native ? "MT5:" + session.kind + ":" + mark(session.account) : sourceKey(),
          symbol: resolved,
          old: { source: sourceKey(), frames: native ? [...TIMEFRAMES] : Object.keys(INTERVALS) },
        };
        engine.current = createEngine(
          plot.current!,
          viewKey(resolved),
          d,
          step,
          next,
          native ? { ...opts, zone: localZone ?? 0 } : opts,
          setTools,
          setHover,
          askText,
          () => setDialog("storage"),
          paintRef.current,
          {
            align: (align.current ??= load<unknown>("align", false) === true),
            credit: native, // the Credits page and Chart settings name TradingView and link to it
            onEdge: native ? () => market!.older(sym, ntf) : undefined,
            onValues: setValues,
            magnet: prefsRef.current.magnet,
            pull: prefsRef.current.pull,
            keep: prefsRef.current.keep,
            cursor: prefsRef.current.cursor,
            looks: (type) => prefsRef.current.defaults[type],
            ict: prefsRef.current.ict.on && prefsRef.current.ict.shown ? prefsRef.current.ict.s : null,
            point: info()?.point,
            onSettings: () => openDrawing(),
            onMenu: (at, id) => setMenu({ ...at, id }),
            onHelp: () => setDialog("keys"),
            drawings: board(),
            tf: native ? ntf : tf,
            shutAtWeekends: !["BTCUSD", "ETHUSD"].includes(sym),
            view: view.current?.key === viewKey(resolved) ? view.current.view : null, // another setting, the same candles
            ...(host && {
              closed,
              memory: looks.current.get(resolved + past) ?? looks.current.set(resolved + past, {}).get(resolved + past),
              active: () => hostRef.current!.isActive(),
              still: () => choosingRef.current,
              onCross: (at) => hostRef.current!.cross(at),
              onMove: (to) => hostRef.current!.moved(to),
            }),
          },
        );
        keyNow.current = viewKey(resolved);
        setMine(board());
        if (pendingFit.current) engine.current.fit(pendingFit.current);
        const land = host?.landing.current;
        if (land && !past && land.left.delete(host!.i)) engine.current.moveTo(land.to); // back from a replay, at the same place in time
        aim();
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
    /** The candles that had closed at the clock of the replay, and the traded part of the next one where smaller candles tell it. */
    let was: { at: number; jumped: number; n: number } | null = null;
    function repaint(reset: boolean) {
      const { at, jumped } = replay!.state;
      const c = market!.peek(sym, ntf);
      const about = info();
      if (dead || at === null || !c || !about) return;
      const cutting = cut(c, at, host!.beside());
      if (!cutting.bars.length) {
        // The history of this timeframe does not reach back so far. Nothing is shown rather than something else.
        engine.current?.dispose();
        engine.current = was = null;
        setLast(null);
        setHover(null);
        return setStatus(cutting.state === "loading" || !c.bars.length ? "loading" : "early");
      }
      const n = cutting.bars.length;
      const near = !!was && was.at <= at && (was.n === n || was.n + 1 === n); // one candle further, or a larger part of the same one
      const jump = engine.current ? was?.jumped !== jumped : view.current?.key !== viewKey(about.broker);
      was = { at, jumped, n };
      show(cutting.bars, about.digits, about.broker, reset || !near, cutting.closed === n);
      setPartial(cutting.closed < n);
      const seen = jump && engine.current!.view();
      // A start, or a jump: the clock is on the right, with a little room for what comes.
      if (seen) {
        const wide = Math.min(400, Math.max(20, seen.to - seen.from));
        engine.current!.place({ from: -wide * 0.8, to: wide * 0.2 });
      }
    }
    if (native) {
      const offs = [
        market!.watch(sym, ntf, (c) => {
          const at = info();
          if (!past && at) {
            if (c.bars.length) show(c.bars, at.digits, at.broker, c.reset);
            else setStatus(c.synced ? "missing" : "loading");
          }
          replayRef.current?.look();
          if (!c.reset) return; // a new price changes nothing of the past
          if (past) repaint(true);
          hostRef.current?.fresh();
        }),
      ];
      if (past) {
        repaint(true);
        painting.current = () => repaint(false);
        offs.push(
          replay!.watch(() => {
            const { at, jumped } = replay!.state;
            if (at !== was?.at || jumped !== was?.jumped) repaint(false);
          }),
        );
      } else setPartial(false);
      stop = () => {
        for (const off of offs) off();
        painting.current = () => {};
      };
    } else if (session) poll();
    else show(demoBars(sym, tf), SYMBOLS[sym][5], sym);
    return () => {
      dead = true;
      clearTimeout(timer);
      abort.abort();
      stop();
      if (engine.current) view.current = { key: keyNow.current, view: engine.current.view() };
      engine.current?.dispose();
      engine.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, sym, tf, opts, picked, native, localZone, past ? replay : null, market]);

  useEffect(() => {
    setRange("");
    pendingFit.current = undefined;
  }, [sym, session]);

  const setOption = (patch: Partial<ChartOptions>) => setOpts({ ...opts, ...patch });
  const act = (name: string, value?: string) => engine.current?.action(name, value);
  const shown = hover || last;
  const up = !!shown && shown.close >= shown.open;
  const goto = (nextTf: string, count?: number, label = "") => {
    pendingFit.current = count;
    setRange(label);
    if (native) {
      const n = MT5_TF[nextTf] ?? (nextTf as Tf);
      view.current = null;
      if (n === ntf) engine.current?.fit(count);
      else setTF(n);
    } else if (nextTf === tf) engine.current?.fit(count);
    else setTF(nextTf);
  };
  const toggleAlign = () => {
    save("align", (align.current = !tools.align));
    act("align");
  };
  const angle = <AngleButton t={t} on={tools.align || tools.held} click={toggleAlign} />;
  const setMagnet = (v: "off" | "weak" | "strong") => setPrefs({ ...prefs, magnet: v !== "off", ...(v !== "off" && { pull: v }) });
  const toggleMagnet = () => setMagnet(tools.magnet ? "off" : tools.pull);
  const magnet = <MagnetButton t={t} on={tools.magnet !== tools.flip} click={toggleMagnet} />;
  useEffect(() => {
    if (!list) return;
    const away = (e: Event) => !(e.target as Element).closest?.(".toolmenu, .opener") && setList(null);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setList(null);
    window.addEventListener("pointerdown", away, true);
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("pointerdown", away, true);
      window.removeEventListener("keydown", esc);
    };
  }, [list]);
  const drawing = toolOf(tools.tool); // what is being drawn now
  const group = drawing?.group;
  useEffect(() => {
    if (group) setUsed((u) => (u[group] === tools.tool ? u : { ...u, [group]: tools.tool })); // also when it came from a key or the library
  }, [group, tools.tool]);
  const take = (id: string) => {
    setList(null);
    if (tools.tool !== id) act("tool", id);
  };
  // Beside other charts, what floats over this one floats over all of them: a small chart has no room for a list.
  const over = host?.multi ? host.slots.over : null;
  const height = (e: { currentTarget: Element }) => e.currentTarget.getBoundingClientRect().top - (over ?? plot.current!).getBoundingClientRect().top;
  const takeCursor = (c: Cursor | "eraser") => {
    setList(null);
    if (c === "eraser") return act("tool", "eraser");
    act("tool", "cross");
    if (prefs.cursor !== c) setPrefs({ ...prefs, cursor: c });
  };
  function clear() {
    if (tools.locked) return;
    if (tools.ids.length) act("delete");
    else setDialog("clear");
  }
  const menuPoint = () => {
    const r = plot.current!.getBoundingClientRect();
    return menu ? `${menu.x - r.left},${menu.y - r.top}` : "";
  };
  const now = native ? ntf : tf;
  const times = useSlide<HTMLDivElement>(".chosen", now);
  // Native: the starred timeframes, and the one in use. Others: a fixed choice.
  const quick: string[] = native ? ordered([...favorites, ntf]) : ["1m", "5m", "15m", "1h", "4h", "1D"];
  if (!quick.includes(now)) quick.splice(3, 0, now);
  const ticks = market?.quotes ?? {};
  const tick = ticks[sym];
  const shownState = {
    live: t("ផ្ទាល់", "Live"),
    closed: t("ទីផ្សារបិទ", "Market closed"),
    quiet: t("រង់ចាំតម្លៃថ្មី", "Waiting for a new price"),
    stale: t("ទិន្នន័យចាស់", "Stale data"),
    disconnected: t("ផ្តាច់ការភ្ជាប់", "Disconnected"),
    empty: t("មិនទាន់មានទិន្នន័យ", "No data yet"),
    connecting: t("កំពុងភ្ជាប់", "Connecting"),
  };
  const priced = feedNow.status?.priced[sym];
  const spread = tick && instrument ? Math.round((tick[2] - tick[1]) / instrument.point) : null;
  const late = state && !past ? warningOf(feedNow, state) : null; // the past does not get old
  const warning = late && {
    text: late.kind === "delayed" ? t("យឺត", "Delayed") + " " + late.seconds + " s" : shownState[late.kind],
    detail: {
      delayed: t("តម្លៃមកដល់យឺត", "Prices arrive late"),
      disconnected: t("ផ្តាច់ការភ្ជាប់ · កំពុងភ្ជាប់ឡើងវិញ", "Disconnected · reconnecting"),
      empty: t("មិនទាន់មានទិន្នន័យពី MT5", "Nothing received yet from MT5"),
      stale: reason(t, feedNow.status?.problem),
    }[late.kind],
  };
  const chooseSource = () => {
    closeDialog();
    choose("feed");
  };
  const selected = tools.drawing;
  useEffect(() => {
    if (!selected) setDialog((d) => (d === "drawing" ? "" : d)); // deleted in another tab
  }, [selected]);
  const grips = () => {
    const all = engine.current?.grips() ?? [];
    if (!over || !plot.current) return all;
    const [a, b] = [plot.current.getBoundingClientRect(), over.getBoundingClientRect()];
    return all.map((g) => ({ x: g.x + a.left - b.left, y: g.y + a.top - b.top }));
  };
  const cursorNow = tools.tool === "eraser" ? "eraser" : tools.cursor;
  const [, cursorIcon, cursorKm, cursorEn] = CURSORS.find(([id]) => id === cursorNow)!;
  // The figures above the candles stay readable when the chart has another background than the website.
  const legendColors = (paint.theme === theme ? undefined : { "--panel": paint.theme.canvas, "--text": paint.theme.text, "--muted": paint.theme.axis, "--up": paint.theme.up, "--down": paint.theme.down }) as CSSProperties | undefined;
  const left = native && !past && state === "live" && last && look.count !== false ? closesIn(ntf, last.time, offset) : null;
  const styles: [ChartOptions["style"], string, ReactNode][] = [
    ["candle", t("ទៀនតម្លៃ", "Candles"), <ChartCandlestick key="c" />],
    ["line", t("ខ្សែបន្ទាត់", "Line"), <ChartNoAxesCombined key="l" />],
    ["area", t("ផ្ទៃ", "Area"), <ChartArea key="a" />],
  ];
  const price = quote?.price ?? last?.close;
  const priceDigits = quote?.digits ?? digits;
  const change = quote?.prev && price !== undefined ? price - quote.prev : undefined;

  const bars = () => (
    <>
      <div className="symbolbar">
        <button className="pair" onClick={() => (native && offered.length ? setDialog("offered") : choose("symbol"))} title="Choose symbol">
          <Asset sym={sym} large />
          <span className="pairtext" title={SYMBOLS[sym][0]}>
            <strong>
              {instrument?.broker || brokerSym || sym}
              <ChevronDown size={17} />
            </strong>
            <small>{SYMBOLS[sym][0]}</small>
          </span>
        </button>
        {!native && <button
          className={"ic pin " + (favorite ? "favorite" : "")}
          aria-pressed={favorite}
          title={favorite ? t("ដកពីបញ្ជីតាមដាន", "Remove from watchlist") : t("បន្ថែមទៅបញ្ជីតាមដាន", "Add to watchlist")}
          onClick={star}
        >
          <Star fill={favorite ? "currentColor" : "none"} />
        </button>}
        {!native && <div className="quoteHeadline">
          <strong>{price == null ? "—" : fmt(price, priceDigits)}</strong>
          {change !== undefined && quote && (
            <span className={change >= 0 ? "pos" : "neg"}>
              {signed(change, priceDigits)} <b>({signed((change / quote.prev!) * 100)}%)</b>
            </span>
          )}
        </div>}
        <div className="grow" />
        {warning && last && (
          <button className="feedwarn" role="status" onClick={() => setDialog("source")} title={warning.detail + since(t, priced)}>
            <TriangleAlert size={16} />
            <span>{warning.text}</span>
          </button>
        )}
        {feed}
        {!full && watch && (
          <button className="ic togglewatch" title="Watchlist" onClick={watch}>
            <PanelRight />
          </button>
        )}
      </div>
      <div className="chartbar" ref={native ? bar : undefined}>
        <div className="times" ref={times}>
          {quick.map((q) => (
            <button key={q} className={q === now ? "chosen" : "opt"} aria-pressed={q === now} title={native ? frameName(q as Tf, t) : undefined} onClick={() => goto(q)}>
              {q}
            </button>
          ))}
          <button className="ic tiny" title="Timeframes" aria-haspopup="dialog" onClick={() => setDialog("time")}>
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
        {host?.buttons}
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
        <button title="Chart settings" className="ic config" onClick={() => openSettings()}>
          <SlidersHorizontal />
        </button>
        <button title="Save PNG" className="ic snap" onClick={() => act("snapshot")}>
          <Camera />
        </button>
        <button className="ic" title={full ? "Exit full screen" : "Full screen"} onClick={expand}>
          {full ? <Minimize /> : <Maximize />}
        </button>
      </div>
    </>
  );
  const rail = () => (
    <div className="draw">
      <div className="tool">
        <button
          type="button"
          className={"opener ic" + (drawing ? "" : " chosen")}
          title={t(cursorKm, cursorEn)}
          aria-label={t(cursorKm, cursorEn)}
          aria-haspopup="menu"
          aria-expanded={list?.of === "cursor"}
          onClick={(e) => {
            // The first click goes back to the pointer; on the pointer it opens its list.
            if (drawing) act("tool", "cross");
            else setList(list?.of === "cursor" ? null : { of: "cursor", top: height(e) });
          }}
        >
          <ToolIcon name={cursorIcon} />
        </button>
      </div>
      {RAIL.map((g) => {
        const id = used[g];
        const on = tools.tool === id;
        const keys = keysOf("tool", id);
        return (
          <div key={g} className={"tool" + (g === "lines" || g === "notes" ? " divided" : "")}>
            <button
              type="button"
              data-group={g}
              className={"opener ic" + (on ? " chosen" : "")}
              title={toolName(t, id) + (keys ? ` (${keyText(keys)})` : "")}
              aria-label={toolName(t, id)}
              aria-haspopup="menu"
              aria-expanded={list?.of === g}
              onClick={(e) => {
                setList(on ? null : { of: g, top: height(e) });
                act("tool", on ? "cross" : id);
              }}
            >
              <ToolIcon name={id} />
            </button>
          </div>
        );
      })}
      <div className="tool">
        <button type="button" className="ic" title={t("ឧបករណ៍ទាំងអស់", "All drawing tools")} aria-label={t("ឧបករណ៍ទាំងអស់", "All drawing tools")} onClick={() => setDialog("library")}>
          <LayoutGrid />
        </button>
      </div>
      <div className="tool divided">
        <button
          type="button"
          className={"opener ic" + (tools.magnet ? " chosen" : "")}
          title={t("ឆក់ជាប់តម្លៃ", "Magnet") + (tools.magnet ? " · " + (tools.pull === "weak" ? t("ខ្សោយ", "Weak") : t("ខ្លាំង", "Strong")) : "")}
          aria-label={t("ឆក់ជាប់តម្លៃ", "Magnet")}
          aria-pressed={tools.magnet}
          aria-haspopup="menu"
          aria-expanded={list?.of === "magnet"}
          onClick={(e) => {
            setList(tools.magnet ? null : { of: "magnet", top: height(e) });
            toggleMagnet();
          }}
        >
          <Magnet />
        </button>
      </div>
      <div className="tool">
        <button type="button" className={"ic" + (tools.locked ? " chosen" : "")} title={t("ចាក់សោគំនូរ", "Lock drawings")} aria-label={t("ចាក់សោគំនូរ", "Lock drawings")} aria-pressed={tools.locked} onClick={() => act("locked")}>
          {tools.locked ? <Lock /> : <LockOpen />}
        </button>
      </div>
      <div className="tool">
        <button type="button" className={"ic" + (tools.hidden ? " chosen" : "")} title={t("លាក់គំនូរ", "Hide drawings")} aria-label={t("លាក់គំនូរ", "Hide drawings")} aria-pressed={tools.hidden} onClick={() => act("hidden")}>
          {tools.hidden ? <EyeOff /> : <Eye />}
        </button>
      </div>
      <div className="tool">
        <button type="button" className="ic" title={t("បញ្ជីគំនូរ", "Object manager")} aria-label={t("បញ្ជីគំនូរ", "Object manager")} onClick={() => setDialog("objects")}>
          <Layers />
        </button>
      </div>
      <div className="tool divided">
        <button type="button" className="ic" title={tools.ids.length ? t("លុបគំនូរដែលបានជ្រើស", "Delete selected") : t("លុបគំនូរ", "Remove drawings")} aria-label={t("លុបគំនូរ", "Remove drawings")} disabled={tools.locked} onClick={clear}>
          <Trash2 />
        </button>
      </div>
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
  );
  const area = () => (
    <div className="plotarea" style={{ background: paint.theme.canvas }} onPointerDownCapture={host?.press} onPointerEnter={host?.held} onPointerMove={host?.held} onWheelCapture={host?.held}>
      <div className={"plot " + (tools.tool === "cross" ? "" : "marking")} ref={plot} />
      {host?.multi && (
        <div className="celltitle" style={legendColors}>
          <strong>{instrument?.broker || sym}</strong>
          <span>{tf}</span>
        </div>
      )}
      {shown && (
        <div className="legend" style={legendColors}>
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
            {past && <span className="replaymark">REPLAY</span>}
            {opts.volume && (
              <span>
                Vol <b className={up ? "pos" : "neg"}>{fmt(shown.volume, 0)}</b>
              </span>
            )}
            {STUDIES.filter((x) => opts[x.id]).map((x) => (
              <span key={x.id} style={{ color: paint.theme[x.lines.at(-1)!.color] }}>
                {x.short} {x.fixed ?? lengthOf(x, opts.lengths)}
                {values[x.id]?.some((v) => v !== null) && <b> {values[x.id]!.map((v) => (v === null ? "—" : fmt(v, x.id === "rsi" ? 2 : digits))).join("  ")}</b>}
              </span>
            ))}
            {prefs.ict.on && (
              <span className="ictchip">
                <button type="button" className="ictname" title={t("ការកំណត់", "Settings") + ": " + ICT_NAME} onClick={() => setDialog("ict")}>
                  ICT Liq & FVG
                </button>
                <button type="button" aria-pressed={!prefs.ict.shown} aria-label={(prefs.ict.shown ? t("លាក់", "Hide") : t("បង្ហាញ", "Show")) + ": " + ICT_NAME} title={prefs.ict.shown ? t("លាក់", "Hide") : t("បង្ហាញ", "Show")} onClick={() => ict({ shown: !prefs.ict.shown })}>
                  {prefs.ict.shown ? <Eye size={13} /> : <EyeOff size={13} />}
                </button>
                <button type="button" aria-label={t("ការកំណត់", "Settings") + ": " + ICT_NAME} title={t("ការកំណត់", "Settings")} onClick={() => setDialog("ict")}>
                  <Settings2 size={13} />
                </button>
                <button type="button" aria-label={t("ដកចេញ", "Remove") + ": " + ICT_NAME} title={t("ដកចេញ", "Remove")} onClick={() => ict({ on: false })}>
                  <X size={13} />
                </button>
              </span>
            )}
            {past && growing && <span title={t("ផ្នែកនៃទៀននេះដែលបានជួញដូររួច នៅពេលនោះ ពីទៀនតូចៗពិតប្រាកដ", "What had been traded of this candle at that moment, from real smaller candles")}>{t("មិនទាន់បិទ", "Not closed yet")}</span>}
            {left !== null && (
              <span title={t("ទៀនបច្ចុប្បន្ននឹងបិទក្នុង", "The running candle closes in")}>
                {left >= 86400 ? Math.floor(left / 86400) + "d " : ""}
                {new Date((left % 86400) * 1e3).toISOString().slice(left % 86400 >= 3600 ? 11 : 14, 19)}
              </span>
            )}
            {session && (
              <span title={session.broker || ""}>
                MT5 {session.account} · {status === "stale" ? t("ចាស់", "Stale") : updated ? t("ផ្ទាល់", "Live") : t("កំពុងភ្ជាប់", "Connecting")}
                {!!updated && " · " + new Date(updated).toLocaleTimeString("en-GB", { timeZone: "Asia/Phnom_Penh" })}
              </span>
            )}
          </div>
        </div>
      )}
      {native && feedNow.status?.source?.fixture && <div className="fixture">FIXTURE · TEST DATA · NOT REAL PRICES</div>}
      {native && !past && <NativeNotice t={t} feed={feedNow} state={state!} sym={sym} tf={ntf} bars={!!last} loading={status === "loading"} priced={priced} select={select} source={chooseSource} />}
      {past && !last && (
        <div className={"loading " + (status === "loading" ? "" : "notice")} role="status">
          {status === "loading" ? t("កំពុងទាញទិន្នន័យ…", "Loading…") : tf + " · " + t("មិនមានទិន្នន័យប្រវត្តិ នៅម៉ោងនេះទេ", "no history at this moment")}
        </div>
      )}
      {host?.corner}
      {!native && status && (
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
      {(!host || host.active) && (over ? createPortal(floats(), over) : floats())}
    </div>
  );
  /** Lists, bars and hints over the chart. */
  const floats = () => (
    <>
      {list?.of === "cursor" && <CursorMenu t={t} top={list.top} now={cursorNow} pick={takeCursor} />}
      {list?.of === "magnet" && (
        <MagnetMenu
          t={t}
          top={list.top}
          on={tools.magnet}
          pull={tools.pull}
          pick={(v) => {
            setMagnet(v);
            setList(null);
          }}
        />
      )}
      {list && list.of !== "cursor" && list.of !== "magnet" && (
        <ToolMenu t={t} title={t(...(GROUPS.find(([g]) => g === list.of)!.slice(1) as [string, string]))} top={list.top} prefs={prefs} change={setPrefs} tools={groupTools(list.of)} now={tools.tool} pick={take} />
      )}
      {prefs.bar && !!prefs.stars.length && <FavoritesBar t={t} prefs={prefs} now={tools.tool} pick={take} hide={() => setPrefs({ ...prefs, bar: false })} />}
      {!tools.ids.length && drawing && (
        <Pop className="drawbar ready" role="toolbar" aria-label={toolName(t, tools.tool)}>
          <div className="barrow">
            {CAN[tools.tool]?.align && angle}
            {magnet}
            <button type="button" className={"ic angle"} aria-pressed={tools.keep} title={t("គូរបន្តដោយឧបករណ៍ដដែល", "Keep drawing with the same tool")} aria-label={t("គូរបន្តដោយឧបករណ៍ដដែល", "Keep drawing with the same tool")} onClick={() => setPrefs({ ...prefs, keep: !prefs.keep })}>
              <Repeat />
            </button>
          </div>
        </Pop>
      )}
      {selected && !dialog && (
        <DrawingBar
          key={selected.id}
          t={t}
          who={who}
          d={selected}
          angle={angle}
          magnet={magnet}
          templates={prefs.templates}
          grips={grips}
          act={act}
          put={(d) => engine.current?.put(d)}
          settings={openDrawing}
          more={(at) => setMenu({ ...at, id: selected.id })}
        />
      )}
      {tools.ids.length > 1 && !dialog && <ManyBar t={t} who={who} s={tools} act={act} grips={grips} edit={(change) => engine.current?.edit(change)} more={(at) => setMenu({ ...at, id: tools.ids[0] })} />}
      {!tools.ids.length && !!tools.unseen && !tools.hidden && tools.tool === "cross" && (
        <button className="unseen" onClick={() => engine.current?.unhide()} title={t("បង្ហាញគំនូរដែលបានលាក់", "Show hidden drawings")}>
          <EyeOff size={15} />
          {tools.unseen} {t("បានលាក់", "hidden")}
        </button>
      )}
      {tools.tool !== "cross" && (
        <div className="toolhint">
          <button type="button" title={t("បោះបង់", "Cancel") + " (Esc)"} onClick={() => act("tool", "cross")}>
            {tools.widening ? t("ចុចដើម្បីកំណត់ទទឹង", "Tap to set the width") : toolName(t, tools.tool)}
            {!tools.widening && tools.step && tools.step[1] !== 1 && <span>{tools.step[1] ? `${tools.step[0]}/${tools.step[1]}` : t("ចំណុច", "point") + " " + tools.step[0]}</span>}
            {"　×"}
          </button>
          {tools.step && !tools.step[1] && tools.step[0] > 2 && (
            <button type="button" className="hintdone" onClick={() => act("finish")}>
              <Check size={16} />
              {t("រួចរាល់", "Done")}
            </button>
          )}
        </div>
      )}
      {tools.multi && (
        <div className="toolhint">
          <button type="button" onClick={() => act("multi")}>
            {t("ជ្រើសច្រើន · ចុចលើគំនូរ", "Select several · tap the drawings")}
            {"　×"}
          </button>
        </div>
      )}
    </>
  );
  const foot = () => (
    <div className="chartfoot">
      {RANGES.map(([label, rtf, count]) => (
        <button key={label} className={range === label ? "gold" : ""} onClick={() => goto(rtf, count, label)}>
          {label}
        </button>
      ))}
      <button title="Reset scale" className="ic" onClick={() => goto(now)}>
        <RotateCcw size={16} />
      </button>
      <div className="grow" />
      {!native ? (
        <Clock zone={opts.zone} onClick={() => openSettings()} />
      ) : offset === null ? (
        <button className="clock" onClick={() => openSettings()}>
          <span>{t("ម៉ោង Server", "Server time")}</span>
        </button>
      ) : (
        <Clock zone={serverZone ? offset / 3600 : 7} label={serverZone ? "Server" : "UTC+7"} onClick={() => openSettings()} />
      )}
      <button title="Settings" className="ic footset" onClick={() => openSettings()}>
        <Settings2 size={17} />
      </button>
    </div>
  );
  const dialogs = () => (
    <>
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
      {dialog === "offered" && (
        <Modal title={t("ជ្រើសរើសគូ", "Choose a symbol")} close={closeDialog}>
          {offered.map((x) => (
            <button
              key={x.symbol}
              className="option"
              aria-pressed={x.symbol === sym}
              onClick={() => {
                select?.(x.symbol);
                closeDialog();
              }}
            >
              {SYMBOLS[x.symbol] && <Asset sym={x.symbol} />}
              <span>
                {x.broker}
                <small>{x.description || SYMBOLS[x.symbol]?.[0]}</small>
              </span>
              <b className="num">{ticks[x.symbol] ? fmt(ticks[x.symbol][1], x.digits) : "—"}</b>
            </button>
          ))}
          <p className="muted">{t("មានតែគូដែល Broker ផ្ដល់ទិន្នន័យមកក្រាហ្វនេះប៉ុណ្ណោះ។", "Only symbols that the broker feed sends to this chart.")}</p>
        </Modal>
      )}
      {dialog === "source" && state && (
        <Modal title={t("ព័ត៌មានគូ", "Symbol information")} close={closeDialog}>
          <dl className="feedfacts">
            {(
              [
                ["Bid", tick ? fmt(tick[1], instrument?.digits ?? digits) : "—"],
                ["Ask", tick ? fmt(tick[2], instrument?.digits ?? digits) : "—"],
                [t("គម្លាត (point របស់ Broker)", "Spread (broker points)"), spread ?? "—"],
                [t("ស្ថានភាព", "Status"), warning?.text ?? shownState[state]],
                ["Broker", feedNow.status?.source ? feedNow.status.source.broker + " · Demo" : "—"],
                ["Server", feedNow.status?.source?.server ?? "—"],
                [t("ឈ្មោះគូនៅ Broker", "Broker symbol"), instrument?.broker ?? "—"],
                [t("តម្លៃទៀន", "Candle price"), instrument ? (instrument.basis === "last" ? "Last" : "Bid") : "—"],
                [t("តម្លៃចុងក្រោយ (ម៉ោង Server)", "Last price (server time)"), tick ? new Date(tick[0]).toISOString().slice(0, 19).replace("T", " ") : "—"],
                [t("តម្លៃថ្មីចុងក្រោយមកដល់ (UTC+7)", "Last new price arrived (UTC+7)"), priced ? new Date(priced + 252e5).toISOString().slice(0, 19).replace("T", " ") : "—"],
                [t("ម៉ោង Server", "Server clock"), offset === null ? t("មិនទាន់វាស់បាន", "Not measured yet") : "UTC" + (offset < 0 ? "" : "+") + offset / 3600],
                [t("ទៅ-មក VPS", "VPS round trip"), feedNow.status?.rtt != null ? feedNow.status.rtt + " ms" : "—"],
                [t("ទៅ-មក Browser", "Browser round trip"), feedNow.lag !== null ? feedNow.lag + " ms" : "—"],
              ] as const
            ).map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </Modal>
      )}
      {dialog === "ind" && (
        <Modal title={t("សូចនាករ", "Indicators")} close={closeDialog}>
          <label className="check">
            Volume{native && " (tick)"}
            <input type="checkbox" checked={opts.volume} onChange={() => setOption({ volume: !opts.volume })} />
          </label>
          {STUDIES.map((x) => (
            <div key={x.id} className="check study">
              <label htmlFor={"study-" + x.id}>
                {x.name}
                {x.fixed && <small> {x.fixed}</small>}
              </label>
              {!x.fixed && opts[x.id] && (
                <input
                  type="number"
                  min={2}
                  max={400}
                  aria-label={x.name + " · " + t("រយៈពេល", "length")}
                  defaultValue={lengthOf(x, opts.lengths)}
                  onChange={(e) => {
                    const n = +e.target.value;
                    if (Number.isInteger(n) && n >= 2 && n <= 400) setOption({ lengths: { ...opts.lengths, [x.id]: n } });
                  }}
                />
              )}
              <input id={"study-" + x.id} type="checkbox" checked={!!opts[x.id]} onChange={() => setOption({ [x.id]: !opts[x.id] })} />
            </div>
          ))}
          <h3 className="studygroup">ICT / Smart Money Concepts</h3>
          <div className="check study">
            <label htmlFor="study-ict">{ICT_NAME}</label>
            {prefs.ict.on && (
              <button type="button" className="ic" aria-label={t("ការកំណត់", "Settings") + ": " + ICT_NAME} title={t("ការកំណត់", "Settings")} onClick={() => setDialog("ict")}>
                <Settings2 size={17} />
              </button>
            )}
            <input id="study-ict" type="checkbox" checked={prefs.ict.on} onChange={() => ict({ on: !prefs.ict.on, shown: true })} />
          </div>
          <p className="muted">{t("សូចនាករផ្ទាល់ខ្លួនរបស់អ្នកនឹងបន្ថែមនៅដំណាក់កាលក្រោយ។", "Your custom indicator is planned for a later phase.")}</p>
        </Modal>
      )}
      {dialog === "time" && (
        <Modal title={native ? t("Timeframe", "Timeframes") : "Timeframe"} close={closeDialog}>
          {native ? (
            <TimeframeList
              t={t}
              now={ntf}
              favorites={favorites}
              change={setFavorites}
              kept={kept}
              offered={feedNow.status ? (feedNow.status.timeframes ?? MAIN_TIMEFRAMES) : null}
              choose={(tf) => {
                closeDialog();
                goto(tf);
              }}
            />
          ) : <div className="choices">
            {Object.keys(INTERVALS).map((k) => (
              <button
                key={k}
                className={k === now ? "chosen" : ""}
                onClick={() => {
                  closeDialog();
                  goto(k);
                }}
              >
                {k}
              </button>
            ))}
          </div>}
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
        <Modal side="right" title={t("ការកំណត់ក្រាហ្វ", "Chart settings")} close={closeDialog}>
          <div className="settabs">
            <Segments label={t("ផ្នែក", "Section")} value={part} change={setPart} choices={[["general", t("ទូទៅ", "General")], ["symbol", t("ទៀន", "Symbol")], ["scene", t("រូបរាង", "Appearance")], ["scale", t("មាត្រដ្ឋាន", "Scales")]]} />
          </div>
          {part === "symbol" && <SymbolSettings t={t} who={who} look={look} change={setLook} site={theme} candles={opts.style === "candle"} />}
          {part === "scene" && <AppearanceSettings t={t} who={who} look={look} change={setLook} site={theme} prefs={prefs} setPrefs={setPrefs} />}
          {part === "scale" && <ScaleSettings t={t} who={who} look={look} change={setLook} auto={() => act("auto")} usual={{ top: (plot.current?.clientWidth ?? 999) < 530 ? 19 : 14, bottom: opts.volume ? 21 : 10 }} />}
          {part !== "general" && host?.everywhere && (
            <button className="outline everywhere" onClick={host.everywhere}>
              {t("ប្រើរូបរាងនេះលើគ្រប់ក្រាហ្វ", "Use this look on all charts")}
            </button>
          )}
          {part === "general" && <div className="chartset">
            <label>
              <ChartColumn />
              <span>{t("បរិមាណ (Volume)", "Volume")}</span>
              <input type="checkbox" checked={opts.volume} onChange={() => setOption({ volume: !opts.volume })} />
            </label>
            <label>
              <Clock3 />
              <span>{t("តំបន់ពេលវេលា", "Timezone")}</span>
              {native ? (
                <select
                  value={serverZone || offset === null ? "server" : "local"}
                  title={serverZone ? undefined : t("ទៀនចាស់ៗអាចខុស ១ ម៉ោង ប្រសិនបើ Broker ប្ដូរម៉ោងរដូវក្ដៅ។", "Older candles can be one hour off when the broker changes to summer time.")}
                  onChange={(e) => host!.setServerZone(e.target.value === "server")}
                >
                  <option value="server">{t("ម៉ោង Server (MT5)", "Server time (MT5)")}</option>
                  <option value="local" disabled={offset === null}>
                    Phnom Penh (UTC+7){offset === null ? t(" · មិនទាន់វាស់បាន", " · not measured yet") : ""}
                  </option>
                </select>
              ) : (
                <select value={opts.zone} onChange={(e) => setOption({ zone: +e.target.value })}>
                  <option value="7">Phnom Penh (UTC+7)</option>
                  <option value="0">UTC</option>
                </select>
              )}
            </label>
            <button onClick={() => setDialog("keys")}>
              <Keyboard />
              <span>{t("គ្រាប់ចុចរហ័ស", "Keyboard shortcuts")}</span>
            </button>
            <button onClick={() => act("snapshot")}>
              <Camera />
              <span>{t("រក្សាទុក PNG", "Save PNG")}</span>
            </button>
            <button
              onClick={() => {
                goto(now);
                closeDialog();
              }}
            >
              <RotateCcw />
              <span>{t("កំណត់ទិដ្ឋភាពឡើងវិញ", "Reset view")}</span>
            </button>
          </div>}
        </Modal>
      )}
      {dialog === "drawing" && selected && (
        <DrawingSettings
          key={selected.id}
          t={t}
          who={who}
          title={selected.name || toolName(t, selected.type)}
          first={tab}
          theme={paint.theme}
          prefs={prefs}
          setPrefs={setPrefs}
          drawing={selected}
          side={engine.current?.middle(selected) === "right" ? "left" : "right"}
          digits={digits}
          zone={native ? (localZone ?? 0) : opts.zone}
          frames={native ? [...TIMEFRAMES] : Object.keys(INTERVALS)}
          preview={(d) => engine.current?.preview(d)}
          done={(d) => {
            if (d) engine.current?.put(d);
            closeDialog();
          }}
        />
      )}
      {menu && (
        <ContextMenu
          t={t}
          at={menu}
          s={tools}
          act={act}
          point={menuPoint()}
          close={() => setMenu(null)}
          settings={() => openDrawing()}
          manager={() => setDialog("objects")}
          help={() => setDialog("keys")}
        />
      )}
      {dialog === "library" && (
        <Library
          t={t}
          prefs={prefs}
          change={setPrefs}
          keep={tools.keep}
          setKeep={() => setPrefs({ ...prefs, keep: !prefs.keep })}
          close={closeDialog}
          help={() => setDialog("keys")}
          pick={(id) => {
            closeDialog();
            take(id);
          }}
        />
      )}
      {dialog === "ict" && (
        <IctSettingsDialog t={t} who={who} prefs={prefs} setPrefs={setPrefs} frames={native ? [...TIMEFRAMES] : Object.keys(INTERVALS)} found={engine.current?.ictResult() ?? null} close={closeDialog} />
      )}
      {dialog === "objects" && (
        <ObjectManager
          t={t}
          s={tools}
          symbol={instrument?.broker || brokerSym || sym}
          saved={saved}
          act={act}
          select={(ids) => engine.current?.select(ids)}
          edit={(change, ids) => engine.current?.edit(change, ids)}
          remove={(ids) => engine.current?.remove(ids)}
          order={(how, ids) => engine.current?.order(how, ids)}
          settings={() => openDrawing()}
          close={closeDialog}
        />
      )}
      {dialog === "keys" && <ShortcutGuide t={t} close={closeDialog} />}
      {dialog === "color" && (
        <Modal title={t("ពណ៌គំនូរ", "Drawing color")} close={closeDialog}>
          <div className="choices colors">
            {[paint.theme.accent, "#e8a221", "#099575", "#ec4759", paint.theme.text, "#865ce0"].map((c) => (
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
        <Modal title={t("លុបគំនូរទាំងអស់របស់គូនេះ លើគ្រប់ Timeframe?", "Clear all drawings of this symbol, on every timeframe?")} close={closeDialog}>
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
            <textarea
              required
              name="txt"
              rows={2}
              maxLength={300}
              autoFocus
              aria-label={t("អក្សរ", "Text")}
              placeholder={t("Shift+Enter សម្រាប់បន្ទាត់ថ្មី", "Shift+Enter for a new line")}
              onKeyDown={(e) => {
                if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }}
            />
            <button className="primary">{t("បន្ថែម", "Add")}</button>
          </form>
        </Modal>
      )}
      {dialog === "storage" && (
        <Modal title="Storage" close={closeDialog}>
          {t("មិនអាចរក្សាគំនូរក្នុង Browser នេះបានទេ។", "Browser storage unavailable. Drawings are temporary.")}
        </Modal>
      )}
    </>
  );

  if (!host)
    return (
      <section className="workspace" aria-label="Chart">
        {bars()}
        <div className="chartframe">
          {rail()}
          <div className="plotcol">
            {area()}
            {foot()}
          </div>
        </div>
        {dialogs()}
      </section>
    );
  // Of several charts only the one in use has the toolbars, so there is one of each on the page.
  return (
    <div className={"cell" + (host.active ? " active" : "")} style={host.style} role={host.multi ? "group" : undefined} aria-label={host.multi ? `${sym} ${tf}` : undefined}>
      {host.active && createPortal(bars(), host.slots.top)}
      {host.active && createPortal(rail(), host.slots.rail)}
      {area()}
      {host.active && createPortal(host.bar ?? foot(), host.slots.foot)}
      {dialogs()}
    </div>
  );
}
