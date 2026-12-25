// The indicators on one chart: one runner for each instance of the list (lib/instances.ts). A runner owns everything that its instance has on
// the chart (its lines and their guides, or what it has worked out to paint) and its running calculation, and touches nothing of another
// one. When the list changes, only the runners whose instance has changed do something; the candles and the view are never touched.
import { HistogramSeries, LineSeries, LineStyle, type IChartApi, type IPriceLine, type ISeriesApi, type SeriesType } from "lightweight-charts";
import type { Paint } from "./chartLook";
import type { Bar } from "./data";
import type { Dash, XY } from "./drawingStyle";
import { settingsOf, studyOf, type Line, type Machine, type Painted, type Study } from "./indicators";
import type { PaintView } from "./ictPaint";
import { inkOf, isOn, paneOf, type Instance } from "./instances";

/** The values of each instance under the pointer, or the newest ones, by its id. */
export type Values = Record<string, (number | null)[]>;
export type Ground = {
  chart: IChartApi;
  main: ISeriesApi<SeriesType>;
  look: () => Paint;
  digits: number;
  point: number;
  step: number; // seconds of one candle
  frame?: string; // the timeframe, by MT5's name
  bars: () => Bar[];
  closed: () => boolean; // the last candle has closed too (a replay)
  screen: (t: number, p: number) => XY;
  onValues?: (values: Values) => void;
  onPlaces: () => void; // the volume below the candles or a pane has come or gone
};
type Runner = {
  x: Instance;
  study: Study;
  all: (bars: Bar[]) => void; // the whole history
  tail: (bars: Bar[], rolled: boolean) => void; // the running candle, and the one that has just closed
  style: () => void;
  guides?: (seen: Set<number>) => void;
  series: ISeriesApi<SeriesType>[];
  now: (number | null)[];
  paint?: { layers: Painted["layers"]; shown: () => unknown; s: unknown; result: () => unknown };
  dispose: () => void;
};

const DASH: Record<Dash, LineStyle> = { solid: LineStyle.Solid, dashed: LineStyle.Dashed, dotted: LineStyle.Dotted };
/** The candles always have at least half of the height, however many panes there are. */
const share = (panes: number) => Math.max(3.2, panes);

export function studyLayer(g: Ground) {
  const { chart, main } = g;
  const runners = new Map<string, Runner>();
  let list: Instance[] = [];
  let hovering = false;
  let panes = 0;
  let most = 0; // the height that the pane of the candles was given here; the person can drag it to another one
  const tall = new Map<string, number>(); // how high each pane was, for when its indicator is made again
  let request = () => {};

  // ---------- an instance with lines ----------
  function lined(x: Instance, study: Study): Runner {
    const s = settingsOf(study, x.set);
    const own = paneOf(x);
    const beside = own && [...runners.values()].find((r) => r.series.length && paneOf(r.x) === own);
    const pane = !own ? 0 : beside ? beside.series[0].getPane().paneIndex() : chart.panes().length;
    const strip = study.unit === "volume" && !own; // at the foot of the candles, on a scale of its own
    const digits = study.digits ?? g.digits;
    const bar = (l: Line) => l.kind === "histogram";
    const inks = () => study.lines.map((l) => inkOf(l, r.x.look?.[l.key], g.look()));
    let ink: ReturnType<typeof inks>;
    let machine: Machine;
    let lines: IPriceLine[] = [];
    let drawn = ""; // the guides that are there
    const styleOf = (l: Line, i: number) => {
      const own = r.x.look?.[l.key];
      return { color: ink[i].up, visible: !own?.off, ...(!bar(l) && { lineWidth: (own?.width ?? l.width ?? 2) as 1 | 2 | 3 | 4, lineStyle: DASH[own?.dash ?? "solid"] }) };
    };
    const pointOf = (i: number, value: number, b: Bar): any => {
      const l = study.lines[i];
      return bar(l) ? { time: b.time, value, color: (l.by === "candle" ? b.close >= b.open : value >= 0) ? ink[i].up : ink[i].down } : { time: b.time, value };
    };
    const r: Runner = {
      x,
      study,
      series: [],
      now: [],
      all(bars) {
        machine = study.make!(s);
        const out = bars.map((b, i) => (i < bars.length - 1 ? machine.push(b) : machine.peek(b)));
        r.series.forEach((line, n) => line.setData(out.flatMap((v, i) => (v[n] === null ? [] : [pointOf(n, v[n]!, bars[i])]))));
        r.now = out.at(-1) ?? [];
      },
      tail(bars, rolled) {
        const put = (b: Bar, v: (number | null)[]) => r.series.forEach((line, n) => v[n] !== null && line.update(pointOf(n, v[n]!, b)));
        if (rolled) put(bars.at(-2)!, machine.push(bars.at(-2)!));
        put(bars.at(-1)!, (r.now = machine.peek(bars.at(-1)!)));
      },
      style() {
        const was = ink;
        ink = inks();
        r.series.forEach((line, i) => line.applyOptions(styleOf(study.lines[i], i)));
        // Each bar of a histogram carries its colour.
        if (study.lines.some((l, i) => bar(l) && JSON.stringify(was[i]) !== JSON.stringify(ink[i]))) r.all(g.bars());
        drawn = "";
      },
      guides(seen) {
        const mine = [...new Set(study.guides?.(s) ?? [])].filter((p) => !seen.has(p) && seen.add(p));
        if (mine.join() === drawn) return;
        drawn = mine.join();
        for (const l of lines) r.series[0].removePriceLine(l);
        lines = mine.map((price) => r.series[0].createPriceLine({ price, color: g.look().theme.cross, lineWidth: 1, lineStyle: LineStyle.Dotted, axisLabelVisible: true, title: "" }));
      },
      dispose() {
        if (own) tall.set(own, r.series[0].getPane().getStretchFactor());
        for (const line of r.series) chart.removeSeries(line); // a pane goes with the last line in it
      },
    };
    ink = inks();
    r.series = study.lines.map((l, i) =>
      chart.addSeries(
        bar(l) ? HistogramSeries : LineSeries,
        {
          ...styleOf(l, i),
          priceLineVisible: false,
          lastValueVisible: false,
          ...(!bar(l) && { crosshairMarkerVisible: false }),
          ...(strip && { priceScaleId: "vol:" + x.id }),
          priceFormat: study.unit === "volume" ? { type: "volume" as const } : { type: "price" as const, precision: digits, minMove: 10 ** -digits },
        },
        pane,
      ),
    );
    if (own && !beside) r.series[0].getPane().setStretchFactor(tall.get(own) ?? 1);
    if (strip) r.series[0].priceScale().applyOptions({ scaleMargins: { top: 0.85, bottom: 0 } });
    else if (own) r.series[0].priceScale().applyOptions({ scaleMargins: { top: 0.16, bottom: study.unit === "volume" ? 0 : 0.1 } });
    return r;
  }

  // ---------- an instance that paints for itself ----------
  function painted(x: Instance, study: Study, how: Painted): Runner {
    const s = settingsOf(study, x.set);
    let run: ReturnType<Painted["machine"]>;
    let result: unknown;
    let picked: { result: unknown; price: number | null; shown: unknown } | null = null;
    const r: Runner = {
      x,
      study,
      series: [],
      now: [],
      // It reads closed candles only: the newest one is taken as the running one, unless it is said to have closed.
      all(bars) {
        run = how.machine(s, g.point);
        for (const b of (g.closed() ? bars : bars.slice(0, -1)).slice(-how.lookback(s))) run.push(b);
        result = run.result();
      },
      tail(bars, rolled) {
        const some = [...(rolled ? [bars.at(-2)!] : []), ...(g.closed() ? [bars.at(-1)!] : [])];
        if (!some.length) return;
        for (const b of some) run.push(b); // one that it has read already changes nothing
        result = run.result();
      },
      style() {},
      paint: {
        layers: how.layers,
        s,
        result: () => result,
        // Chosen again only when the result or the latest price has changed.
        shown() {
          const price = g.bars().at(-1)?.close ?? null;
          if (picked?.result !== result || picked?.price !== price) picked = { result, price, shown: how.pick(result, s, price, g.point) };
          return picked!.shown;
        },
      },
      dispose() {},
    };
    return r;
  }
  type Target = { useMediaCoordinateSpace: (f: (scope: { context: CanvasRenderingContext2D; mediaSize: { width: number; height: number } }) => void) => void };
  const layer = (zOrder: "bottom" | "normal") => ({
    zOrder: () => zOrder,
    renderer: () => ({
      draw: (target: Target) => {
        const some = list.flatMap((x) => runners.get(x.id)?.paint ?? []);
        if (!some.length) return;
        target.useMediaCoordinateSpace(({ context, mediaSize: { width: w, height: h } }) => {
          const view: PaintView = { w, h, at: g.screen, lastTime: g.bars().at(-1)!.time, step: g.step, digits: g.digits };
          for (const p of some) for (const l of p.layers) if (l.zOrder === zOrder) l.paint(context, p.shown(), p.s, view);
        });
      },
    }),
  });
  const views = [layer("bottom"), layer("normal")];
  main.attachPrimitive({
    attached: (p: { requestUpdate: () => void }) => {
      request = p.requestUpdate;
    },
    paneViews: () => views,
  } as any);

  // ---------- all of them together ----------
  /** Panes and lines stand in the order of the list, also after one was hidden for a while. */
  function arrange() {
    const live = list.flatMap((x) => runners.get(x.id) ?? []).filter((r) => r.series.length);
    const groups = new Map<string, Runner[]>();
    for (const r of live) groups.set(paneOf(r.x), [...(groups.get(paneOf(r.x)) ?? []), r]);
    const below = [...groups].filter(([key]) => key).map(([, some]) => some);
    below.forEach((some, i) => {
      const pane = some[0].series[0].getPane();
      if (pane.paneIndex() !== i + 1) pane.moveTo(i + 1);
    });
    if (below.length !== panes) {
      panes = below.length;
      const first = chart.panes()[0];
      if (!most || first.getStretchFactor() === most) first.setStretchFactor((most = share(panes)));
    }
    const price = groups.get("") ?? [];
    const order = (some: ISeriesApi<SeriesType>[]) => some.forEach((s, i) => s.seriesOrder() !== i && s.setSeriesOrder(i));
    order([main, ...price.filter((r) => r.study.unit === "volume"), ...price.filter((r) => r.study.unit !== "volume")].flatMap((r) => ("series" in r ? r.series : [r])));
    for (const some of below) {
      order(some.flatMap((r) => r.series));
      // Two in one pane with the same level: one line for both. It stays when one of them goes.
      const seen = new Set<number>();
      for (const r of some) r.guides?.(seen);
    }
    g.onPlaces();
  }
  const say = (pick: (r: Runner) => (number | null)[]) => g.onValues?.(Object.fromEntries([...runners.values()].filter((r) => r.series.length).map((r) => [r.x.id, r.study.lines.flatMap((l, i) => (r.x.look?.[l.key]?.off ? [] : [pick(r)[i] ?? null]))])));
  const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);

  /** The indicators from now on. What has not changed is not worked out or painted again. */
  function set(next: Instance[]) {
    const was = list.map((x) => x.id).join();
    list = next;
    const want = new Map(next.filter((x) => isOn(x, g.frame)).map((x) => [x.id, x]));
    let moved = was !== next.map((x) => x.id).join();
    for (const [id, r] of runners) {
      const x = want.get(id);
      if (x && x.type === r.x.type && paneOf(x) === paneOf(r.x) && same(x.set, r.x.set)) continue;
      r.dispose();
      runners.delete(id);
      moved = true;
    }
    for (const x of want.values()) {
      const r = runners.get(x.id);
      if (r) {
        const look = same(x.look, r.x.look);
        r.x = x;
        if (!look) r.style(), (moved = true);
        continue;
      }
      const study = studyOf(x.type);
      const made = study.painted ? painted(x, study, study.painted) : lined(x, study);
      runners.set(x.id, made);
      made.all(g.bars());
      moved = true;
    }
    if (!moved) return;
    arrange();
    if (!hovering) say((r) => r.now);
    request();
  }
  return {
    set,
    /** Other candles, or more of them. */
    all(bars: Bar[]) {
      for (const r of runners.values()) r.all(bars);
      if (!hovering) say((r) => r.now);
    },
    tail(bars: Bar[], rolled: boolean) {
      for (const r of runners.values()) r.tail(bars, rolled);
      if (!hovering) say((r) => r.now);
    },
    /** The colours of the chart have changed. */
    recolor() {
      for (const r of runners.values()) r.style();
      arrange();
      if (!hovering) say((r) => r.now);
    },
    /** The pointer is on a candle, or (null) on none. */
    hover(data: Map<unknown, unknown> | null) {
      hovering = !!data;
      say((r) => (data ? r.series.map((l) => (data.get(l) as { value?: number } | undefined)?.value ?? null) : r.now));
    },
    /** What an indicator that paints for itself has found, or null when it is not on the chart now. */
    result: (id: string) => runners.get(id)?.paint?.result() ?? null,
    panes: () => panes,
    /** The volume stands below the candles and needs room there. */
    strip: () => [...runners.values()].some((r) => r.study.unit === "volume" && !paneOf(r.x)),
  };
}
