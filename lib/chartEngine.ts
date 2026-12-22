// Lightweight Charts 5.4.0 engine: the candles, the indicators and the scales, with the drawing layer on top.
// Drawings are anchored to {t: time, p: price} (lib/drawings.ts). Their place is calculated for the candles on screen, so zoom,
// resize and another timeframe keep them aligned. The layer itself is in lib/draw: place (screen and anchors), parts (what a drawing looks
// like and where it can be taken), canvas (painting), hands (pointer, keys, selecting).
import {
  AreaSeries,
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  HistogramSeries,
  LineSeries,
  LineStyle,
  PriceScaleMode,
  TickMarkType,
  createChart,
  type ISeriesApi,
  type SeriesType,
  type Time,
} from "lightweight-charts";
import { hex } from "./color";
import type { Paint } from "./chartLook";
import { timeAxis } from "./chartTime";
import { fmt, inkOn, type Bar } from "./data";
import { cleanLooks, type Dash, type XY } from "./drawingStyle";
import { Drawings, shownOn, type Drawing } from "./drawings";
import { paintFrame, paintGrips, paintParts } from "./draw/canvas";
import { hands, type HandExtras, type Order, type ToolState } from "./draw/hands";
import { gripsOf, inkOf, ON_BARS, partsOf, type Env, type Part } from "./draw/parts";
import { placing } from "./draw/place";
import { ictMachine, ictVisible, type IctResult, type IctSettings } from "./ict";
import { paintGaps, paintLevels, type IctView } from "./ictPaint";
import { lengthOf, STUDIES, type Machine, type StudyId } from "./indicators";
export { DEFAULT_TOOLS, type ToolState } from "./draw/hands";

export type ChartOptions = { style: "candle" | "line" | "area"; zone: number; volume: boolean; lengths?: Partial<Record<StudyId, number>> } & Partial<Record<StudyId, boolean>>;
/** What not every chart needs. */
export type EngineExtras = HandExtras & {
  credit?: boolean; // the website has the notice and the link to TradingView on its Credits page and in Chart settings, so the logo on the chart is not needed
  onEdge?: () => void; // the person is near the oldest candle
  onValues?: (values: Partial<Record<StudyId, (number | null)[]>>) => void; // indicator values under the pointer, or the newest
  view?: View | null;
  drawings?: Drawings; // the drawings of this symbol, the same for all its timeframes. Without it they are temporary
  shutAtWeekends?: boolean; // what to expect of this symbol when no weekend is among the loaded candles
  point?: number; // the broker's smallest price step
  ict?: IctSettings | null; // "Dlow ICT Liquidity & FVG", when it is on the chart
  closed?: boolean; // the last candle has closed (a replay). Live, it is still running
  // For charts beside each other. Moments and prices, never pixels.
  onCross?: (at: Cross | null) => void; // where the person points in this chart
  onMove?: (to: number) => void; // the moment at the right edge, when what is on screen has changed
};
/** A moment and a price that another chart points at. Without a price (another symbol) only the moment is shown. */
export type Cross = { t: number; p: number | null };
/** The part of the chart on screen, counted from the newest candle. */
export type View = { from: number; to: number };

const CROSS: Record<Dash, LineStyle> = { solid: LineStyle.Solid, dashed: LineStyle.LargeDashed, dotted: LineStyle.Dotted };
const NONE = "rgba(0, 0, 0, 0)";
/** The six colours of the candles, as the library wants them. */
const candles = (c: Paint) => ({
  upColor: c.body.on ? c.body.up : NONE,
  downColor: c.body.on ? c.body.down : NONE,
  borderVisible: c.border.on,
  borderUpColor: c.border.up,
  borderDownColor: c.border.down,
  wickVisible: c.wick.on,
  wickUpColor: c.wick.up,
  wickDownColor: c.wick.down,
});

export type Engine = {
  /** `closed`: whether the last candle has closed; without it, as the chart was made. */
  update: (bars: Bar[], reset?: boolean, closed?: boolean) => void;
  action: (name: string, value?: string) => void;
  fit: (bars?: number) => void;
  /** New colours for the same chart: the candles, the view and the price stream are not touched. */
  recolor: (paint: Paint) => void;
  /** Shows a drawing as it would look, without saving it. null: as it is saved. */
  preview: (d: Drawing | null) => void;
  /** Saves a changed drawing, as one step of undo. */
  put: (d: Drawing) => void;
  /** The same change for several drawings, as one step. Without `ids`: the selected ones. */
  edit: (change: (d: Drawing) => Drawing, ids?: string[]) => void;
  select: (ids: string[]) => void;
  remove: (ids: string[]) => void;
  order: (how: Order, ids: string[]) => void;
  /** Where the handles of the selected drawings are on the chart, so a toolbar can stay out of their way. */
  grips: () => XY[];
  /** The half of the chart that has most of a drawing, so its settings can open on the other one. */
  middle: (d: Drawing) => "left" | "right";
  /** Shows every drawing that was hidden one by one. */
  unhide: () => void;
  view: () => View | null;
  /** The website now knows whose drawings these are. What was drawn until then, without an owner, is added to them; not with `bring` false. */
  attach: (drawings: Drawings, bring?: boolean) => void;
  /** "Dlow ICT Liquidity & FVG": new settings, or null to take it off. The chart itself stays as it is. */
  ict: (s: IctSettings | null) => void;
  /** What the indicator found, or null when it is off or not shown on this timeframe. */
  ictResult: () => IctResult | null;
  /** Shows this part of the chart, counted from the newest candle. */
  place: (view: View) => void;
  /** Moves the chart until this moment is at its right edge; the zoom stays. */
  moveTo: (t: number) => void;
  /** The moment at the right edge. */
  edge: () => number | null;
  /** Where another chart is pointed at. null: nowhere. */
  cross: (at: Cross | null) => void;
  /** The next click chooses a candle: what lies after the pointer is covered. null: not any more. */
  pick: (done: ((b: Bar) => void) | null) => void;
  dispose: () => void;
};

/**
 * Create the chart. `key` is "<feed>:<symbol>:<tf>", the name of a saved picture. Drawings belong to the symbol: `extras.drawings`.
 */
export function createEngine(
  el: HTMLElement,
  key: string,
  digits: number,
  step: number,
  initial: Bar[],
  opts: ChartOptions,
  onTools: (s: ToolState) => void,
  onHover: (b: Bar | null) => void,
  askText: (done: (text: string) => void) => void,
  onStorageFail: () => void,
  look: Paint,
  extras: EngineExtras = {},
): Engine {
  let th = look.theme;
  const point = extras.point || 10 ** -digits;
  let trial: Drawing | null = null; // a drawing as the settings would have it, not saved
  let bars = initial;
  let axis = timeAxis(bars, step, extras.shutAtWeekends);
  let round = 0; // counts the changes of the time axis
  let reach: ReturnType<typeof setTimeout> | undefined;
  let request = () => {};
  /* "Dlow ICT Liquidity & FVG" (painted further down). It reads closed candles only: the newest candle is taken as the running one. Each
     candle that closes is read once (ictPush); the whole history only when the candles or the settings change (ictAll). */
  let ict: IctSettings | null = extras.ict ?? null;
  let ictRun: ReturnType<typeof ictMachine> | null = null;
  let ictOut: IctResult | null = null;
  let over = !!extras.closed; // the last candle has closed too, so it is read as well
  const ictHere = () => !!ict && (!ict.frames || !extras.tf || ict.frames.includes(extras.tf));
  function ictAll(list = bars) {
    ictRun = ictHere() ? ictMachine(ict!, point) : null;
    if (ictRun) for (const b of (over ? list : list.slice(0, -1)).slice(-ict!.lookback)) ictRun.push(b);
    ictOut = ictRun?.result() ?? null;
  }
  function ictPush(...some: Bar[]) {
    if (!ictRun || !some.length) return;
    for (const b of some) ictRun.push(b); // one that it has read already changes nothing
    ictOut = ictRun.result();
  }
  const local = (t: number | Time) => new Date((Number(t) + opts.zone * 3600) * 1e3);
  const dayMonth = (d: Date) => d.getUTCDate() + " " + d.toLocaleString("en", { month: "short", timeZone: "UTC" });
  const hhmm = (d: Date) => d.toISOString().slice(11, 16);

  function ground() {
    return look.sky ? { type: ColorType.VerticalGradient as const, topColor: look.sky, bottomColor: th.canvas } : { type: ColorType.Solid as const, color: th.canvas };
  }
  function margins() {
    const [top, bottom] = [look.top ?? (el.clientWidth < 530 ? 0.186 : 0.144), look.bottom ?? (opts.volume ? 0.205 : 0.1)];
    return { top, bottom };
  }
  /** A plain arrow and a dot have no lines. The dot and the arrow themselves are the cursor of the page (native.css). */
  function crossLine() {
    const visible = (hand?.state().cursor ?? extras.cursor ?? "cross") === "cross";
    return { color: look.cross, style: CROSS[look.crossStyle], labelBackgroundColor: "#323a47", visible, labelVisible: visible && look.labels };
  }
  let hand: ReturnType<typeof hands> | undefined;

  const chart = createChart(el, {
    autoSize: true,
    layout: {
      background: ground(),
      textColor: look.time,
      fontFamily: '"Inter Variable", sans-serif',
      fontSize: look.size,
      attributionLogo: !extras.credit,
      panes: { separatorColor: th.grid, separatorHoverColor: th.accent + "33" },
    },
    grid: { horzLines: look.horz, vertLines: look.vert },
    localization: {
      locale: "en-US",
      priceFormatter: (p: number) => fmt(p, digits),
      timeFormatter: (t: Time) => dayMonth(local(t)) + " " + hhmm(local(t)),
    },
    rightPriceScale: {
      borderColor: th.grid,
      textColor: look.price,
      scaleMargins: margins(),
      mode: look.log ? PriceScaleMode.Logarithmic : PriceScaleMode.Normal,
      minimumWidth: 76,
      autoScale: true,
    },
    timeScale: {
      timeVisible: step < 86400,
      secondsVisible: false,
      borderColor: th.grid,
      barSpacing: 7,
      rightOffset: 6,
      minimumHeight: 33,
      minBarSpacing: 1.3,
      tickMarkFormatter: (t: Time, type: TickMarkType) => {
        const d = local(t);
        return type === TickMarkType.Month || type === TickMarkType.Year
          ? d.toLocaleString("en", { month: "short", timeZone: "UTC", year: type === TickMarkType.Year ? "2-digit" : undefined })
          : step >= 86400 || type === TickMarkType.DayOfMonth
            ? dayMonth(d)
            : hhmm(d);
      },
    },
    crosshair: {
      mode: CrosshairMode.Normal,
      vertLine: crossLine(),
      horzLine: crossLine(),
    },
  });
  const common = {
    priceLineStyle: LineStyle.Dashed,
    priceLineWidth: 1 as const,
    priceLineVisible: look.line,
    lastValueVisible: look.last,
    priceFormat: { type: "price" as const, precision: digits, minMove: 10 ** -digits },
  };
  /** The label of the last price has the colour of the candle's body. Without a body it takes the border or the wick. */
  function priceColor(b = bars.at(-1)!) {
    if (look.body.on) return "";
    const c = look.border.on ? look.border : look.wick;
    return b.close >= b.open ? c.up : c.down;
  }
  const main: ISeriesApi<SeriesType> =
    opts.style === "line"
      ? chart.addSeries(LineSeries, { ...common, color: th.accent, lineWidth: 2 })
      : opts.style === "area"
        ? chart.addSeries(AreaSeries, { ...common, topColor: th.accent + "44", bottomColor: th.accent + "00", lineColor: th.accent, lineWidth: 2 })
        : chart.addSeries(CandlestickSeries, {
            ...common,
            ...candles(look),
            priceLineColor: priceColor(),
          });
  const volume = chart.addSeries(HistogramSeries, {
    priceLineVisible: false,
    lastValueVisible: false,
    priceScaleId: "vol",
    priceFormat: { type: "volume" },
    visible: opts.volume,
  });
  volume.priceScale().applyOptions({ scaleMargins: { top: 0.85, bottom: 0 } });
  const paint = (color: string) => th[color as "sma"];
  let panes = 0;
  const studies = STUDIES.filter((x) => opts[x.id]).map((study) => {
    const pane = study.pane === "own" ? ++panes : 0;
    const precision = study.id === "rsi" ? 2 : digits;
    const lines = study.lines.map((l) =>
      chart.addSeries(
        l.kind === "histogram" ? HistogramSeries : LineSeries,
        {
          color: paint(l.color),
          priceLineVisible: false,
          lastValueVisible: false,
          crosshairMarkerVisible: false,
          ...(l.kind === "histogram" ? {} : { lineWidth: (study.id === "bb" ? 1 : 2) as 1 | 2 }),
          priceFormat: { type: "price" as const, precision, minMove: 10 ** -precision },
        },
        pane,
      ),
    );
    const guides = (study.guides ?? []).map((price) => lines[0].createPriceLine({ price, color: th.cross, lineWidth: 1, lineStyle: LineStyle.Dotted, axisLabelVisible: true, title: "" }));
    if (pane) lines[0].priceScale().applyOptions({ scaleMargins: { top: 0.16, bottom: 0.1 } });
    return { study, lines, guides, machine: null as unknown as Machine, now: [] as (number | null)[] };
  });
  if (panes) chart.panes().forEach((p, i) => p.setStretchFactor(i ? 1 : 3.2));
  const studyPoint = (n: number, value: number, time: number, kind?: string): any =>
    kind === "histogram" ? { time, value, color: (value >= 0 ? th.up : th.down) + "99" } : { time, value };
  const studyValues = (pick: (x: (typeof studies)[number]) => (number | null)[]) => extras.onValues?.(Object.fromEntries(studies.map((x) => [x.study.id, pick(x)])));
  let hovering = false;
  function studyAll(next: Bar[]) {
    for (const x of studies) {
      x.machine = x.study.make(lengthOf(x.study, opts.lengths));
      const out = next.map((b, i) => (i < next.length - 1 ? x.machine.push(b) : x.machine.peek(b)));
      x.lines.forEach((l, n) => l.setData(out.flatMap((v, i) => (v[n] === null ? [] : [studyPoint(n, v[n]!, next[i].time, x.study.lines[n].kind)]))));
      x.now = out.at(-1)!;
    }
    if (!hovering) studyValues((x) => x.now);
  }
  /** Only the running candle, and the one that has just closed. */
  function studyTail(next: Bar[], rolled: boolean) {
    for (const x of studies) {
      const put = (b: Bar, v: (number | null)[]) => x.lines.forEach((l, n) => v[n] !== null && l.update(studyPoint(n, v[n]!, b.time, x.study.lines[n].kind)));
      if (rolled) put(next.at(-2)!, x.machine.push(next.at(-2)!));
      put(next.at(-1)!, (x.now = x.machine.peek(next.at(-1)!)));
    }
    if (!hovering) studyValues((x) => x.now);
  }
  const dataOf = (b: Bar): any => (opts.style === "candle" ? { ...b, time: b.time } : { time: b.time, value: b.close });
  const vol = (b: Bar): any => ({ time: b.time, value: b.volume, color: b.close >= b.open ? look.vol.up : look.vol.down });
  const ts = chart.timeScale();

  /** Incremental update: only the last one or two bars change on a tick, so the viewport is kept. */
  function update(next: Bar[], reset = false, closed = over) {
    if (!next.length) return;
    over = closed;
    const prevLast = bars.at(-1)!;
    const last = next.at(-1)!;
    const rolled = !reset && next.length >= 2 && next.at(-2)!.time === prevLast.time;
    const before = reset && bars !== next ? ts.getVisibleLogicalRange() : null;
    const old = bars;
    if (!reset && (last.time === prevLast.time || rolled)) {
      for (const b of rolled ? next.slice(-2) : [last]) {
        main.update(dataOf(b));
        volume.update(vol(b));
      }
      studyTail(next, rolled);
      if (rolled || over) ictPush(...(rolled ? [next.at(-2)!] : []), ...(over ? [last] : []));
    } else {
      main.setData(next.map(dataOf));
      volume.setData(next.map(vol));
      studyAll(next);
      ictAll(next);
      if (before) {
        // Older candles were added on the left, or missed ones on the right: the same candles stay in the same place.
        const edge = before.to >= old.length - 1;
        const i = next.findIndex((b) => b.time >= prevLast.time); // -1: the newest ones were taken away, by a step back in a replay
        const shift = edge ? next.length - old.length : i < 0 ? Math.max(0, next.findIndex((b) => b.time >= old[0].time)) : i - (old.length - 1);
        ts.setVisibleLogicalRange({ from: before.from + shift, to: before.to + shift });
      }
    }
    // On a tick only the running candle changes, not where the moments are.
    if (reset || rolled || next.length !== old.length || next[0].time !== old[0].time || bars === next) {
      axis = timeAxis(next, step, extras.shutAtWeekends);
      round++;
    }
    bars = next;
    if (opts.style === "candle" && main.options().priceLineColor !== priceColor()) main.applyOptions({ priceLineColor: priceColor() });
    if (reset) early();
  }
  /**
   * A drawing that begins before the oldest loaded candle and reaches into the loaded ones needs the candles between. They are
   * asked for page by page, slowly enough for the server's limit when a person clicks through the timeframes; it keeps 6,000.
   */
  function early() {
    clearTimeout(reach);
    const from = bars[0].time;
    if (!extras.onEdge || !hand || hand.state().hidden || !hand.store().list.some((d) => !["level", "pinned"].includes(d.type) && shownOn(d, extras.tf) && d.points.some((q) => q.t < from) && d.points.some((q) => q.t >= from))) return;
    reach = setTimeout(extras.onEdge, 400);
  }
  update(bars, true);

  function fit(count?: number) {
    chart.priceScale("right").applyOptions({ autoScale: true });
    const auto = Math.max(42, Math.min(133, Math.round((el.clientWidth - 76) / 7.75)));
    const n = Math.min(bars.length, count || auto);
    ts.setVisibleLogicalRange({ from: bars.length - n, to: bars.length - 1 + Math.max(3, n * 0.06) });
  }
  fit();
  if (extras.view) ts.setVisibleLogicalRange({ from: bars.length + extras.view.from, to: bars.length + extras.view.to });
  if (extras.onEdge) ts.subscribeVisibleLogicalRangeChange((r) => r && r.from < 60 && extras.onEdge!());
  if (extras.onMove) ts.subscribeVisibleLogicalRangeChange((r) => r && extras.onMove!(axis.moment(r.to)));

  const geo = placing({ chart, series: main, bars: () => bars, axis: () => axis, digits, point, theme: () => th, log: () => look.log, when: (t) => dayMonth(local(t)) + (step < 86400 ? " " + hhmm(local(t)) : "") });

  // ---------- the drawing layer ----------
  type Kept = { d: Drawing; stamp: string; bar: Bar | undefined; parts: Part[]; grips: XY[] };
  const cache = new Map<string, Kept>(); // the parts of each drawing for the view that is on screen
  let env: Env | null = null;
  let stamp = "";
  let paints = 0; // a new look: every colour has to be worked out again
  function refresh() {
    env = geo.env();
    stamp = geo.stamp() + "|" + round + "|" + paints;
    return env;
  }
  function work(d: Drawing): Kept {
    const was = cache.get(d.id);
    const bar = ON_BARS.includes(d.type) ? bars.at(-1) : undefined;
    if (was && was.d === d && was.stamp === stamp && was.bar === bar) return was;
    const s = geo.anchors(d);
    const now = { d, stamp, bar, parts: partsOf(d, s, env!), grips: gripsOf(d, s, env!) };
    cache.set(d.id, now);
    return now;
  }
  function paintOne(ctx: CanvasRenderingContext2D, d: Drawing, mode: "" | "on" | "many", faint = false, big = false) {
    const x = work(d);
    paintParts(ctx, d, x.parts, env!, faint);
    if (!mode) return;
    if (d.type === "ellipse" && mode === "on" && x.grips.length > 1) paintFrame(ctx, x.grips[0], x.grips[1], inkOf(d, env!), env!);
    if (mode === "many" && x.grips.length) {
      const [xs, ys] = [x.grips.map((q) => q.x), x.grips.map((q) => q.y)];
      paintFrame(ctx, { x: Math.min(...xs) - 8, y: Math.min(...ys) - 8 }, { x: Math.max(...xs) + 8, y: Math.max(...ys) + 8 }, inkOf(d, env!), env!);
    }
    paintGrips(ctx, d, x.grips, env!, false, big);
  }
  type Media = { context: CanvasRenderingContext2D };
  type Bits = Media & { horizontalPixelRatio: number; verticalPixelRatio: number; bitmapSize: { width: number; height: number } };
  type Scene = ReturnType<NonNullable<typeof hand>["scene"]>;
  const asNow = (s: Scene, d: Drawing) => (!s.copying && s.moving.get(d.id)) || (trial?.id === d.id ? trial : d);
  /**
   * The drawings that stand still, as they were painted last. While the view is the same too (a new price, the crosshair, another drawing
   * that is being dragged), many of them are put back as one picture. While the chart itself moves they are painted directly.
   */
  let settled = { stamp: "", list: [] as Drawing[], bar: null as Bar | null, picture: null as HTMLCanvasElement | null };
  function paintSettled(target: any, s: Scene) {
    const list = s.list.filter((d) => !s.picked.includes(d.id)).map((d) => asNow(s, d));
    const all = (ctx: CanvasRenderingContext2D) => list.forEach((d) => paintOne(ctx, d, "", !s.seen(d)));
    const bar = list.some((d) => ON_BARS.includes(d.type)) ? bars.at(-1)! : null;
    const same = settled.stamp === stamp && settled.bar === bar && settled.list.length === list.length && list.every((d, i) => d === settled.list[i]);
    if (!same) settled = { stamp, list, bar, picture: null };
    if (!same || list.length < 20) return target.useMediaCoordinateSpace(({ context }: Media) => all(context));
    target.useBitmapCoordinateSpace(({ context, horizontalPixelRatio: h, verticalPixelRatio: v, bitmapSize: { width, height } }: Bits) => {
      let { picture } = settled;
      if (!picture || picture.width !== width || picture.height !== height) {
        picture = settled.picture = Object.assign(document.createElement("canvas"), { width, height });
        const ctx = picture.getContext("2d")!;
        ctx.scale(h, v);
        all(ctx);
      }
      context.drawImage(picture, 0, 0);
    });
  }
  /** Drawings that stand still are painted with the candles, so moving the crosshair costs nothing. What is chosen or moves lies on top. */
  const layer = (zOrder: "normal" | "top") => ({
    zOrder: () => zOrder,
    renderer: () => ({
      draw: (target: any) => {
        const s = hand?.scene();
        if (!s || s.hidden) return;
        if (zOrder === "normal" || !env) refresh();
        if (zOrder === "normal") return paintSettled(target, s);
        target.useMediaCoordinateSpace(({ context: ctx }: Media) => {
          const many = s.picked.length > 1;
          for (const d of s.list) {
            if (s.picked.includes(d.id)) paintOne(ctx, asNow(s, d), many ? "many" : "on", !s.seen(d), s.touch); // a hidden one stays faintly visible until something else is selected, so it can be shown again at once
            else if (s.hover === d.id) paintGrips(ctx, d, work(d).grips, env!, true);
          }
          if (s.copying) for (const d of s.moving.values()) paintOne(ctx, { ...d, id: "copy" }, "");
          if (s.draft) paintOne(ctx, { ...s.draft, id: "draft" }, "on", false, s.touch);
        });
      },
    }),
  });
  const views = [layer("normal"), layer("top")];
  /** The prices and moments of a drawing on the scales, when the person wants them there. */
  function marks(which: "prices" | "times") {
    const s = hand?.scene();
    if (!s || s.hidden) return [];
    return s.list.flatMap((saved) => {
      const d = s.moving.get(saved.id) ?? (trial?.id === saved.id ? trial : saved);
      if (!d.style?.[which] || d.spot) return [];
      const back = hex(d.color) ?? th.accent;
      return d.points.slice(0, 6).map((q) => ({
        coordinate: () => (which === "prices" ? geo.screen(q).y : geo.screen(q).x),
        text: () => (which === "prices" ? fmt(q.p, digits) : dayMonth(local(q.t)) + (step < 86400 ? " " + hhmm(local(q.t)) : "")),
        textColor: () => inkOn(back),
        backColor: () => back,
      }));
    });
  }
  // "Dlow ICT Liquidity & FVG": its two layers.
  // What is shown of the result: chosen again only when the result, the settings or the latest price change (lib/ict.ts, ictVisible).
  let ictPicked: { r: IctResult; s: IctSettings; price: number | null; shown: IctResult } | null = null;
  const ictShown = () => {
    const price = bars.at(-1)?.close ?? null;
    if (!ictPicked || ictPicked.r !== ictOut || ictPicked.s !== ict || ictPicked.price !== price) ictPicked = { r: ictOut!, s: ict!, price, shown: ictVisible(ictOut!, ict!, price, point) };
    return ictPicked.shown;
  };
  const ictView = (w: number, h: number): IctView => ({ w, h, at: (t, p) => geo.screen({ t, p }), lastTime: bars.at(-1)!.time, step, digits });
  const ictLayer = (zOrder: "bottom" | "normal") => ({
    zOrder: () => zOrder,
    renderer: () => ({
      draw: (target: any) => {
        if (!ictOut || !ict) return;
        const shown = ictShown();
        target.useMediaCoordinateSpace(({ context: ctx, mediaSize }: Media & { mediaSize: { width: number; height: number } }) =>
          (zOrder === "bottom" ? paintGaps : paintLevels)(ctx, shown, ict!, ictView(mediaSize.width, mediaSize.height)),
        );
      },
    }),
  });
  const ictViews = [ictLayer("bottom"), ictLayer("normal")];
  let ictRequest = () => {};
  main.attachPrimitive({
    attached: (p: any) => {
      ictRequest = p.requestUpdate;
    },
    paneViews: () => ictViews,
  } as any);
  ictAll();
  main.attachPrimitive({
    attached: (p: any) => {
      request = p.requestUpdate;
    },
    paneViews: () => views,
    priceAxisViews: () => marks("prices"),
    timeAxisViews: () => marks("times"),
  } as any);
  // ---------- for charts beside each other, and for the start of a replay ----------
  let cross: Cross | null = null; // where another chart is pointed at
  let picking: ((b: Bar) => void) | null = null;
  let aim: number | null = null; // the candle under the pointer while one is chosen
  /** The candle that holds a moment, counted; after the newest one the place goes on evenly. */
  const candleAt = (t: number) => Math.floor(axis.place(t) + 1e-6);
  const guide = {
    zOrder: () => "top" as const,
    renderer: () => ({
      draw: (target: any) => {
        if (!cross && !(picking && aim !== null)) return;
        target.useMediaCoordinateSpace(({ context: ctx, mediaSize: { width, height } }: Media & { mediaSize: { width: number; height: number } }) => {
          const line = (x1: number, y1: number, x2: number, y2: number) => {
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
          };
          ctx.save();
          if (cross) {
            ctx.strokeStyle = look.cross;
            ctx.lineWidth = 1;
            ctx.setLineDash([5, 4]);
            const x = Math.round(geo.place(candleAt(cross.t))) + 0.5;
            if (x > 0 && x < width) line(x, 0, x, height);
            const y = cross.p === null ? -1 : Math.round(geo.screen({ t: cross.t, p: cross.p }).y) + 0.5;
            if (y > 0 && y < height) line(0, y, width, y);
          }
          if (picking && aim !== null) {
            const x = geo.place(aim);
            const right = x + geo.spacing() / 2;
            ctx.globalAlpha = 0.72;
            ctx.fillStyle = th.canvas;
            ctx.fillRect(right, 0, Math.max(0, width - right), height);
            ctx.globalAlpha = 1;
            ctx.setLineDash([]);
            ctx.strokeStyle = th.accent;
            ctx.lineWidth = 2;
            line(x, 0, x, height);
          }
          ctx.restore();
        });
      },
    }),
  };
  const guides = [guide];
  let guideRequest = () => {};
  main.attachPrimitive({
    attached: (p: any) => {
      guideRequest = p.requestUpdate;
    },
    paneViews: () => guides,
  } as any);
  const onClick = (e: { logical?: unknown; point?: unknown }) => {
    const b = picking && e.point ? bars[Math.min(bars.length - 1, Math.max(0, Number(e.logical)))] : undefined;
    if (b) picking!(b);
  };
  chart.subscribeClick(onClick as any);
  chart.subscribeCrosshairMove((e) => {
    const i = Number(e.logical);
    if (picking) {
      aim = e.point ? Math.min(bars.length - 1, Math.max(0, i)) : null;
      guideRequest();
    }
    if (extras.onCross) {
      const y = e.point && !e.paneIndex ? main.coordinateToPrice(e.point.y) : null;
      extras.onCross(e.point && Number.isFinite(i) ? { t: axis.moment(i), p: y === null ? null : Number(y) } : null);
    }
    hovering = !!(e.point && bars[i]);
    onHover(hovering ? bars[i] : null);
    studyValues((x) => (hovering ? x.lines.map((l) => (e.seriesData.get(l) as any)?.value ?? null) : x.now));
  });

  let cursor = "";
  hand = hands({
    el,
    geo,
    key: extras.drawings?.key || key.split(":").slice(0, -1).join(":"),
    store: extras.drawings ?? new Drawings(),
    accent: () => th.accent,
    partsFor: (d) => {
      refresh();
      return work(d).parts;
    },
    request: () => request(),
    onTools: (s) => {
      if (cursor !== s.cursor) {
        cursor = el.dataset.cursor = s.cursor;
        if (hand) chart.applyOptions({ crosshair: { vertLine: crossLine(), horzLine: crossLine() } });
      }
      if (cache.size > s.list.length + 40) cache.clear();
      onTools(s);
    },
    askText,
    onStorageFail,
    saved: early,
    extras,
  });
  hand.emit();
  early();
  // Widths that were measured before the fonts had loaded are those of another font.
  document.fonts?.ready.then(() => {
    geo.fresh();
    paints++;
    request();
  });

  function action(name: string, value?: string) {
    if (hand!.act(name, value)) return;
    if (name === "fit") fit();
    else if (name === "auto") chart.priceScale("right").applyOptions({ autoScale: true });
    else if (name === "snapshot") {
      const canvas = chart.takeScreenshot(true);
      const ctx = canvas.getContext("2d")!;
      ctx.font = "bold " + 16 * devicePixelRatio + "px Inter, sans-serif";
      ctx.fillStyle = th.text;
      ctx.fillText(key.replaceAll(":", " · "), 16 * devicePixelRatio, 32 * devicePixelRatio);
      const a = document.createElement("a");
      a.download = key.replaceAll(":", "-") + ".png";
      a.href = canvas.toDataURL();
      a.click();
    }
    request();
  }

  /** Text of the price scale in the other panes too. */
  const scales = () => chart.panes().forEach((_, i) => chart.priceScale("right", i).applyOptions({ textColor: look.price, borderColor: th.grid }));
  if (panes) scales();
  function recolor(next: Paint) {
    if (next === look) return;
    const was = th;
    const before = look;
    const keepAccent = hand!.state().color === th.accent;
    look = next;
    th = next.theme;
    paints++;
    chart.applyOptions({
      layout: { background: ground(), textColor: look.time, fontSize: look.size },
      grid: { horzLines: look.horz, vertLines: look.vert },
      timeScale: { borderColor: th.grid },
      crosshair: { vertLine: crossLine(), horzLine: crossLine() },
    });
    main.applyOptions({ priceLineVisible: look.line, lastValueVisible: look.last });
    if (before.log !== look.log || before.top !== look.top || before.bottom !== look.bottom)
      chart.priceScale("right").applyOptions({ mode: look.log ? PriceScaleMode.Logarithmic : PriceScaleMode.Normal, scaleMargins: margins() });
    if (before.vol.up !== look.vol.up || before.vol.down !== look.vol.down) volume.setData(bars.map(vol));
    scales();
    if (opts.style === "candle") main.applyOptions({ ...candles(look), priceLineColor: priceColor() });
    if (JSON.stringify(was) === JSON.stringify(th)) return request(); // only lines, scales or candles: the indicators stay
    if (opts.style === "area") main.applyOptions({ topColor: th.accent + "44", bottomColor: th.accent + "00", lineColor: th.accent } as any);
    if (opts.style === "line") main.applyOptions({ color: th.accent } as any);
    chart.applyOptions({ layout: { panes: { separatorColor: th.grid, separatorHoverColor: th.accent + "33" } } });
    for (const x of studies) {
      x.lines.forEach((l, n) => l.applyOptions({ color: paint(x.study.lines[n].color) }));
      x.guides.forEach((g) => g.applyOptions({ color: th.cross }));
    }
    studyAll(bars);
    hand!.emit(keepAccent ? { color: th.accent } : {});
  }
  return {
    update,
    action,
    fit,
    recolor,
    preview: (d) => {
      trial = d;
      request();
    },
    put: (d) => {
      trial = null;
      hand!.put(() => cleanLooks(d), [d.id]);
    },
    edit: (change, ids) => hand!.put(change, ids),
    select: (ids) => hand!.select(ids),
    remove: (ids) => hand!.remove(ids),
    order: (how, ids) => hand!.order(how, ids),
    grips: () => {
      refresh();
      return hand!.store().list.filter((d) => hand!.state().ids.includes(d.id)).flatMap((d) => work(d).grips);
    },
    middle: (d) => {
      const s = geo.anchors(d);
      const x = [s[0], d.type === "channel" ? s[1] : s.at(-1)!].map((q) => Math.min(ts.width(), Math.max(0, q.x)));
      return (x[0] + x[1]) / 2 > ts.width() / 2 ? "right" : "left";
    },
    unhide: () => hand!.put(({ hidden, ...d }) => d, hand!.store().list.filter((d) => d.hidden).map((d) => d.id)),
    view: () => {
      const r = ts.getVisibleLogicalRange();
      return r && { from: r.from - bars.length, to: r.to - bars.length };
    },
    attach: (drawings, bring) => hand!.attach(drawings, bring),
    ict: (next) => {
      ict = next;
      ictAll();
      ictRequest();
    },
    ictResult: () => ictOut,
    place: (v) => ts.setVisibleLogicalRange({ from: bars.length + v.from, to: bars.length + v.to }),
    moveTo: (t) => {
      const r = ts.getVisibleLogicalRange();
      const to = axis.place(t);
      if (r && Math.abs(to - r.to) > 0.01) ts.setVisibleLogicalRange({ from: to - (r.to - r.from), to });
    },
    edge: () => {
      const r = ts.getVisibleLogicalRange();
      return r && axis.moment(r.to);
    },
    cross: (at) => {
      if (at === cross || (at && cross && at.t === cross.t && at.p === cross.p)) return;
      cross = at;
      guideRequest();
    },
    pick: (done) => {
      picking = done;
      aim = null;
      el.classList.toggle("picking", !!done);
      guideRequest();
    },
    dispose: () => {
      clearTimeout(reach);
      hand!.dispose();
      chart.remove();
    },
  };
}
