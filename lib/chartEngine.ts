// Lightweight Charts 5.4.0 engine with the V4 drawing layer (ported from the published bundle).
// Drawings are anchored to {t: time, p: price} so zoom and resize keep them aligned.
import {
  AreaSeries,
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  HistogramSeries,
  LineSeries,
  LineStyle,
  TickMarkType,
  createChart,
  type IChartApi,
  type ISeriesApi,
  type SeriesType,
  type Time,
} from "lightweight-charts";
import { fmt, inkOn, load, save, type Bar } from "./data";
import { lengthOf, STUDIES, type Machine, type StudyId } from "./indicators";
import type { ChartTheme } from "./themes";

export type Point = { t: number; p: number };
export type Drawing = { type: string; points: Point[]; color: string; text?: string };
export type ChartOptions = { style: "candle" | "line" | "area"; grid: boolean; zone: number; volume: boolean; lengths?: Partial<Record<StudyId, number>> } & Partial<Record<StudyId, boolean>>;
/** What only the native chart needs. */
export type EngineExtras = {
  credit?: boolean; // the website has the notice and the link to TradingView on its Credits page and in Chart settings, so the logo on the chart is not needed
  onEdge?: () => void; // the person is near the oldest candle
  onValues?: (values: Partial<Record<StudyId, (number | null)[]>>) => void; // indicator values under the pointer, or the newest
  view?: View | null;
};
/** The part of the chart on screen, counted from the newest candle. */
export type View = { from: number; to: number };
export type ToolState = {
  tool: string;
  color: string;
  hidden: boolean;
  locked: boolean;
  magnet: boolean;
  selected: number;
  canUndo: boolean;
  canRedo: boolean;
};
export const FIB_LEVELS = [0, 0.236, 0.382, 0.5, 0.618, 0.705, 0.79, 1];
export const DEFAULT_TOOLS: ToolState = {
  tool: "cross",
  color: "#2166ee",
  hidden: false,
  locked: false,
  magnet: false,
  selected: -1,
  canUndo: false,
  canRedo: false,
};

const SINGLE = ["level", "vline"]; // drawings with one point
type XY = { x: number; y: number };
const dist = (a: XY, b: XY) => Math.hypot(a.x - b.x, a.y - b.y);
function nearSegment(p: XY, a: XY, b: XY) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const k = Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
  return dist(p, { x: a.x + k * dx, y: a.y + k * dy }) < 7;
}

/** Coordinate conversion, hit testing and painting for drawings. */
function geometry(
  chart: IChartApi,
  series: ISeriesApi<SeriesType>,
  bars: () => Bar[],
  step: number,
  digits: number,
  theme: () => ChartTheme,
  when: (time: number) => string,
) {
  const ts = chart.timeScale();
  function logical(time: number) {
    const b = bars();
    const last = b.length - 1;
    if (time >= b[last].time) return last + (time - b[last].time) / step;
    if (time < b[0].time) return (time - b[0].time) / step;
    let lo = 0;
    let hi = last;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (b[mid].time <= time) lo = mid;
      else hi = mid;
    }
    return lo + (time - b[lo].time) / (b[hi].time - b[lo].time);
  }
  function screen(pt: Point): XY {
    return {
      x: ts.logicalToCoordinate(logical(pt.t) as any) ?? -1e4,
      y: series.priceToCoordinate(pt.p) ?? -1e4,
    };
  }
  function price({ x, y }: XY, magnet = false): Point {
    const b = bars();
    const last = b.length - 1;
    let l = Number(ts.coordinateToLogical(x) ?? 0);
    let p = Number(series.coordinateToPrice(y) ?? 0);
    if (magnet) {
      l = Math.round(l);
      const bar = b[l];
      if (bar) p = [bar.high, bar.low, bar.open, bar.close].sort((u, v) => Math.abs(u - p) - Math.abs(v - p))[0];
    }
    const f = Math.floor(l);
    return {
      t: l < 0 ? b[0].time + l * step : l >= last ? b[last].time + (l - last) * step : b[f].time + (l - f) * (b[f + 1].time - b[f].time),
      p,
    };
  }
  function hit(pt: XY, list: Drawing[]) {
    for (let i = list.length - 1; i >= 0; i--) {
      const d = list[i];
      const s = d.points.map(screen);
      const a = s[0];
      const z = s.at(-1)!;
      if (dist(a, pt) < 10) return { i, h: 0 };
      if (dist(z, pt) < 10) return { i, h: s.length - 1 };
      const inBox =
        pt.x >= Math.min(a.x, z.x) - 6 &&
        pt.x <= Math.max(a.x, z.x) + 6 &&
        pt.y >= Math.min(a.y, z.y) - 6 &&
        pt.y <= Math.max(a.y, z.y) + 6;
      if (
        (["rect", "measure"].includes(d.type) && inBox) ||
        (d.type === "fib" && inBox && FIB_LEVELS.some((f) => Math.abs(a.y + (z.y - a.y) * f - pt.y) < 7)) ||
        (d.type === "text" && Math.abs(a.y - pt.y) < 22 && pt.x > a.x - 5 && pt.x < a.x + Math.max(32, (d.text || "").length * 9)) ||
        (d.type === "level" && Math.abs(pt.y - a.y) < 8) ||
        (d.type === "vline" && Math.abs(pt.x - a.x) < 8) ||
        s.some((q, n) => n > 0 && nearSegment(pt, s[n - 1], q))
      )
        return { i, h: -1 };
    }
    return null;
  }
  function draw(ctx: CanvasRenderingContext2D, d: Drawing, selected: boolean, height: number) {
    const s = d.points.map(screen);
    const a = s[0];
    const z = s.at(-1)!;
    const w = z.x - a.x;
    const h = z.y - a.y;
    const th = theme();
    const ink = ["#101f37", "#edf5ff", "#f0f9f5", "#ffffff"].includes(d.color.toLowerCase()) ? th.text : d.color;
    ctx.save();
    ctx.font = '500 13px "Inter Variable","Noto Sans Khmer Variable",sans-serif';
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.lineWidth = 1.7;
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    const line = (x1: number, y1: number, x2: number, y2: number) => {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    };
    switch (d.type) {
      case "level":
        line(0, a.y, ts.width(), a.y);
        ctx.fillText(fmt(d.points[0].p, digits), ts.width() - 80, a.y - 6);
        break;
      case "vline":
        line(a.x, 0, a.x, height);
        ctx.fillText(when(d.points[0].t), a.x + 6, height - 8);
        break;
      case "rect":
      case "measure":
        ctx.fillStyle = ink + "1e";
        ctx.fillRect(a.x, a.y, w, h);
        ctx.strokeRect(a.x, a.y, w, h);
        if (d.type === "measure") {
          const diff = d.points.at(-1)!.p - d.points[0].p;
          const label =
            fmt(diff, digits) +
            " (" +
            fmt((100 * diff) / d.points[0].p) +
            "%)  ·  " +
            Math.abs(Math.round(logical(d.points.at(-1)!.t) - logical(d.points[0].t))) +
            " bars";
          const lw = ctx.measureText(label).width;
          const x = Math.max(4, Math.min(ts.width() - lw - 12, Math.min(a.x, z.x)));
          const y = Math.max(26, Math.min(a.y, z.y) - 6);
          ctx.fillStyle = ink;
          ctx.fillRect(x, y - 22, lw + 12, 23);
          ctx.fillStyle = inkOn(ink);
          ctx.fillText(label, x + 6, y - 6);
        }
        break;
      case "text":
        ctx.font = '600 15px "Inter Variable","Noto Sans Khmer Variable",sans-serif';
        ctx.fillText(d.text || "", a.x, a.y);
        break;
      case "fib":
        ctx.setLineDash([4, 4]);
        line(a.x, a.y, z.x, z.y);
        ctx.setLineDash([]);
        ctx.lineWidth = 1;
        FIB_LEVELS.forEach((f, n) => {
          const y = a.y + h * f;
          ctx.strokeStyle = ctx.fillStyle = (
            theme().dark
              ? ["#929caf", "#e46778", "#d0a955", "#83b9ff", "#21c09c", "#53d9ce", "#c699fc", "#929caf"]
              : ["#52647d", "#c63855", "#986b20", "#205ad5", "#007363", "#007d86", "#733cb2", "#52647d"]
          )[n];
          line(a.x, y, z.x, y);
          ctx.fillText(+(100 * f).toFixed(1) + "%", Math.min(a.x, z.x) + 3, y - 4);
        });
        break;
      default:
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        for (const q of s.slice(1)) ctx.lineTo(q.x, q.y);
        ctx.stroke();
    }
    if (selected)
      for (const q of [a, z]) {
        ctx.beginPath();
        ctx.arc(q.x, q.y, 4, 0, Math.PI * 2);
        ctx.fillStyle = theme().canvas;
        ctx.fill();
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    ctx.restore();
  }
  return { screen, price, hit, draw };
}

export type Engine = {
  update: (bars: Bar[], reset?: boolean) => void;
  action: (name: string, value?: string) => void;
  fit: (bars?: number) => void;
  recolor: (theme: ChartTheme) => void;
  view: () => View | null;
  dispose: () => void;
};

/**
 * Create the chart. `key` is "<feed>:<symbol>:<tf>"; drawings are stored under it.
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
  initialTheme: ChartTheme,
  extras: EngineExtras = {},
): Engine {
  let th = initialTheme;
  let bars = initial;
  let state: ToolState = { ...DEFAULT_TOOLS, color: th.accent };
  let drawings: Drawing[] = load<Drawing[]>(key, []);
  let undo: Drawing[][] = [];
  let redo: Drawing[][] = [];
  let draft: Drawing | null = null;
  let drag: { i: number; h: number; origin: XY; orig: Drawing } | null = null;
  let down: XY | null = null;
  let clickMode = false;
  let request = () => {};
  let moved = false;
  let pointer = -1;
  const local = (t: number | Time) => new Date((Number(t) + opts.zone * 3600) * 1e3);
  const dayMonth = (d: Date) => d.getUTCDate() + " " + d.toLocaleString("en", { month: "short", timeZone: "UTC" });
  const hhmm = (d: Date) => d.toISOString().slice(11, 16);

  const chart = createChart(el, {
    autoSize: true,
    layout: {
      background: { color: th.canvas, type: ColorType.Solid },
      textColor: th.axis,
      fontFamily: '"Inter Variable", sans-serif',
      fontSize: 12,
      attributionLogo: !extras.credit,
      panes: { separatorColor: th.grid, separatorHoverColor: th.accent + "33" },
    },
    grid: { horzLines: { color: th.grid, visible: opts.grid }, vertLines: { color: th.grid, visible: opts.grid } },
    localization: {
      locale: "en-US",
      priceFormatter: (p: number) => fmt(p, digits),
      timeFormatter: (t: Time) => dayMonth(local(t)) + " " + hhmm(local(t)),
    },
    rightPriceScale: {
      borderColor: th.grid,
      scaleMargins: { top: el.clientWidth < 530 ? 0.186 : 0.144, bottom: opts.volume ? 0.205 : 0.1 },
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
      vertLine: { color: th.cross, labelBackgroundColor: "#323a47" },
      horzLine: { color: th.cross, labelBackgroundColor: "#323a47" },
    },
  });
  const common = {
    priceLineStyle: LineStyle.Dashed,
    priceLineWidth: 1 as const,
    priceFormat: { type: "price" as const, precision: digits, minMove: 10 ** -digits },
  };
  const main: ISeriesApi<SeriesType> =
    opts.style === "line"
      ? chart.addSeries(LineSeries, { ...common, color: th.accent, lineWidth: 2 })
      : opts.style === "area"
        ? chart.addSeries(AreaSeries, { ...common, topColor: th.accent + "44", bottomColor: th.accent + "00", lineColor: th.accent, lineWidth: 2 })
        : chart.addSeries(CandlestickSeries, {
            ...common,
            upColor: th.up,
            downColor: th.down,
            wickUpColor: th.up,
            wickDownColor: th.down,
            borderVisible: false,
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
  const point = (b: Bar): any => (opts.style === "candle" ? { ...b, time: b.time } : { time: b.time, value: b.close });
  const vol = (b: Bar): any => ({ time: b.time, value: b.volume, color: (b.close >= b.open ? th.up : th.down) + (th.dark ? "80" : "58") });
  const ts = chart.timeScale();

  /** Incremental update: only the last one or two bars change on a tick, so the viewport is kept. */
  function update(next: Bar[], reset = false) {
    if (!next.length) return;
    const prevLast = bars.at(-1)!;
    const last = next.at(-1)!;
    const rolled = !reset && next.length >= 2 && next.at(-2)!.time === prevLast.time;
    const before = reset && bars !== next ? ts.getVisibleLogicalRange() : null;
    const old = bars;
    if (!reset && (last.time === prevLast.time || rolled)) {
      for (const b of rolled ? next.slice(-2) : [last]) {
        main.update(point(b));
        volume.update(vol(b));
      }
      studyTail(next, rolled);
    } else {
      main.setData(next.map(point));
      volume.setData(next.map(vol));
      studyAll(next);
      if (before) {
        // Older candles were added on the left, or missed ones on the right: the same candles stay in the same place.
        const edge = before.to >= old.length - 1;
        const shift = edge ? next.length - old.length : next.findIndex((b) => b.time >= prevLast.time) - (old.length - 1);
        ts.setVisibleLogicalRange({ from: before.from + shift, to: before.to + shift });
      }
    }
    bars = next;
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

  const geo = geometry(chart, main, () => bars, step, digits, () => th, (t) => dayMonth(local(t)) + (step < 86400 ? " " + hhmm(local(t)) : ""));
  const views = [
    {
      zOrder: () => "top" as const,
      renderer: () => ({
        draw: (target: any) =>
          target.useMediaCoordinateSpace(({ context, mediaSize }: { context: CanvasRenderingContext2D; mediaSize: { height: number } }) => {
            if (state.hidden) return;
            drawings.forEach((d, i) => geo.draw(context, drag?.i === i && draft ? draft : d, state.selected === i, mediaSize.height));
            if (draft && !drag) geo.draw(context, draft, true, mediaSize.height);
          }),
      }),
    },
  ];
  main.attachPrimitive({
    attached: (p: any) => {
      request = p.requestUpdate;
    },
    paneViews: () => views,
  } as any);
  chart.subscribeCrosshairMove((e) => {
    const i = Number(e.logical);
    hovering = !!(e.point && bars[i]);
    onHover(hovering ? bars[i] : null);
    studyValues((x) => (hovering ? x.lines.map((l) => (e.seriesData.get(l) as any)?.value ?? null) : x.now));
  });

  function emit(patch: Partial<ToolState> = {}) {
    state = { ...state, ...patch, canUndo: undo.length > 0, canRedo: redo.length > 0 };
    onTools(state);
    request();
  }
  function commit(next: Drawing[], history = true, selected = -1) {
    if (history) {
      undo = [...undo.slice(-48), drawings];
      redo = [];
    }
    drawings = next;
    if (!save(key, next)) onStorageFail();
    emit({ selected });
  }
  function reset() {
    down = null;
    drag = null;
    draft = null;
    clickMode = false;
    moved = false;
    pointer = -1;
  }
  function action(name: string, value?: string) {
    reset();
    if (name === "undo") {
      if (undo.length) {
        redo.push(drawings);
        commit(undo.pop()!, false);
      }
    } else if (name === "redo") {
      if (redo.length) {
        undo.push(drawings);
        commit(redo.pop()!, false);
      }
    } else if (name === "clear" && !state.locked) commit([]);
    else if (name === "delete" && !state.locked && state.selected >= 0) commit(drawings.filter((_, i) => i !== state.selected));
    else if (name === "color") {
      if (state.selected >= 0 && !state.locked)
        commit(
          drawings.map((d, i) => (i === state.selected ? { ...d, color: value! } : d)),
          true,
          state.selected,
        );
      emit({ color: value });
    } else if (name === "magnet") emit({ magnet: !state.magnet });
    else if (name === "locked" || name === "hidden") emit({ [name]: !state[name], tool: "cross", selected: -1 });
    else if (name === "tool") emit({ tool: value, selected: -1, hidden: value === "cross" ? state.hidden : false });
    else if (name === "fit") fit();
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
  const pos = (e: PointerEvent): XY => {
    const r = el.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const stop = (e: Event) => {
    e.preventDefault();
    e.stopPropagation();
  };
  function onDown(e: PointerEvent) {
    if (e.button !== 0 || !e.isPrimary || pointer !== -1) return;
    const p = pos(e);
    if (p.x > ts.width() || p.y > chart.panes()[0].getHeight()) return; // drawings belong to the price pane
    if (state.tool === "cross") {
      const h = !state.locked && !state.hidden ? geo.hit(p, drawings) : null;
      emit({ selected: h?.i ?? -1 });
      if (!h) return;
      drag = { ...h, origin: p, orig: drawings[h.i] };
      draft = { ...drag.orig };
      if (draft.type === "brush") drag.h = -1;
    } else {
      const at = geo.price(p, state.magnet);
      if (state.tool === "text") {
        stop(e);
        const color = state.color;
        action("tool", "cross");
        askText((text) => {
          if (text) commit([...drawings, { type: "text", points: [at], text, color }]);
        });
        return;
      }
      if (draft) {
        clickMode = true;
        draft.points[1] = at;
      } else draft = { type: state.tool, points: [at], color: state.color };
    }
    down = p;
    pointer = e.pointerId;
    el.setPointerCapture(e.pointerId);
    stop(e);
    request();
  }
  function onMove(e: PointerEvent) {
    const p = pos(e);
    if (!draft) {
      if (e.pointerType === "mouse" && state.tool === "cross")
        el.classList.toggle("target", !!(!state.hidden && !state.locked && geo.hit(p, drawings)));
      return;
    }
    if (pointer !== -1 && e.pointerId !== pointer) return;
    const at = geo.price(p, state.magnet);
    if (down && Math.hypot(p.x - down.x, p.y - down.y) > 4) moved = true;
    if (drag) {
      const g = drag;
      if (g.h === -1)
        draft.points = g.orig.points.map((q) => {
          const s = geo.screen(q);
          return geo.price({ x: s.x + p.x - g.origin.x, y: s.y + p.y - g.origin.y });
        });
      else draft.points = g.orig.points.map((q, i) => (i === g.h ? at : q));
    } else if (draft.type === "brush") {
      if (draft.points.length < 2e3) draft.points.push(at);
    } else if (SINGLE.includes(draft.type)) draft.points[0] = at;
    else draft.points[1] = at;
    if (pointer !== -1) stop(e);
    request();
  }
  function onUp(e: PointerEvent) {
    if (!draft || pointer !== e.pointerId) return;
    stop(e);
    if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    pointer = -1;
    if (drag) {
      const i = drag.i;
      const d = draft;
      reset();
      if (JSON.stringify(d) !== JSON.stringify(drawings[i]))
        commit(
          drawings.map((x, n) => (n === i ? d : x)),
          true,
          i,
        );
      else request();
      return;
    }
    // A plain click starts a two-click drawing; the second click finishes it.
    if (!clickMode && !moved && ![...SINGLE, "brush"].includes(draft.type)) {
      down = null;
      return;
    }
    if (draft.type !== "brush" && !SINGLE.includes(draft.type)) draft.points[1] = geo.price(pos(e), state.magnet);
    const done = draft;
    reset();
    if (done.type !== "brush" || done.points.length > 1) commit([...drawings, done], true, drawings.length);
    emit({ tool: "cross" });
  }
  const cancel = () => {
    reset();
    emit({ tool: "cross", selected: -1 });
  };
  const onKey = (e: KeyboardEvent) => {
    if (document.querySelector("dialog[open]") || /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement)?.tagName)) return;
    if (e.key === "Escape") cancel();
    if (e.key === "Delete" || e.key === "Backspace") action("delete");
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
      e.preventDefault();
      action(e.shiftKey ? "redo" : "undo");
    }
  };
  el.addEventListener("pointerdown", onDown, true);
  el.addEventListener("pointermove", onMove, true);
  el.addEventListener("pointerup", onUp, true);
  el.addEventListener("pointercancel", cancel, true);
  // While drawing, keep the chart from panning (also stops accidental drawing during touch pan).
  const guard = (e: Event) => {
    if (pointer !== -1 || state.tool !== "cross") stop(e);
  };
  el.addEventListener("mousedown", guard, true);
  el.addEventListener("touchstart", guard, { capture: true, passive: false });
  window.addEventListener("keydown", onKey);
  emit();

  function recolor(next: ChartTheme) {
    if (next === th) return;
    const keepAccent = state.color === th.accent;
    th = next;
    chart.applyOptions({
      layout: { background: { type: ColorType.Solid, color: th.canvas }, textColor: th.axis },
      grid: { horzLines: { color: th.grid }, vertLines: { color: th.grid } },
      rightPriceScale: { borderColor: th.grid },
      timeScale: { borderColor: th.grid },
      crosshair: { vertLine: { color: th.cross }, horzLine: { color: th.cross } },
    });
    if (opts.style === "candle") main.applyOptions({ upColor: th.up, downColor: th.down, wickUpColor: th.up, wickDownColor: th.down } as any);
    else if (opts.style === "area") main.applyOptions({ topColor: th.accent + "44", bottomColor: th.accent + "00", lineColor: th.accent } as any);
    else main.applyOptions({ color: th.accent } as any);
    chart.applyOptions({ layout: { panes: { separatorColor: th.grid, separatorHoverColor: th.accent + "33" } } });
    for (const x of studies) {
      x.lines.forEach((l, n) => l.applyOptions({ color: paint(x.study.lines[n].color) }));
      x.guides.forEach((g) => g.applyOptions({ color: th.cross }));
    }
    studyAll(bars);
    volume.setData(bars.map(vol));
    if (keepAccent) emit({ color: next.accent });
    else request();
  }
  return {
    update,
    action,
    fit,
    recolor,
    view: () => {
      const r = ts.getVisibleLogicalRange();
      return r && { from: r.from - bars.length, to: r.to - bars.length };
    },
    dispose: () => {
      window.removeEventListener("keydown", onKey);
      el.removeEventListener("pointerdown", onDown, true);
      el.removeEventListener("pointermove", onMove, true);
      el.removeEventListener("pointerup", onUp, true);
      el.removeEventListener("pointercancel", cancel, true);
      el.removeEventListener("mousedown", guard, true);
      el.removeEventListener("touchstart", guard, true);
      chart.remove();
    },
  };
}
