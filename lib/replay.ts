// Bar Replay: the clock, and what may be seen at it. No browser and no chart in here, so every rule can be tested alone.
//
// The clock stands at a moment of the trade server's time. A candle is shown only when it had closed by then, so nothing of the future can
// be on the chart. Only the broker's own candles are shown: the feed has no old ticks, so the replay goes from candle to candle and the way
// a price took inside one is never made up.
import type { Bar } from "./data";
import { STEP, type Tf } from "./market/candles.ts";

export const SPEEDS = [0.5, 1, 2, 3, 5, 10, 20] as const; // 1x: one candle in a second
export const isSpeed = (v: unknown): v is number => (SPEEDS as readonly unknown[]).includes(v);
/** So many candles should stand before the clock, for the indicators and to look back. */
export const WARM = 500;
/** So long the clock waits while nothing at all arrives. Then it says so, or goes on with the charts that have candles. */
export const PATIENCE = 8000;

/** The moment a candle closes: the opening of the next period of the server's clock. Months differ in length. */
export function closeOf(tf: Tf, time: number) {
  if (tf !== "MN1") return time + STEP[tf];
  const d = new Date(time * 1e3);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) / 1e3;
}
/** The opening time of the period that holds a moment. MT5 counts from midnight, weeks from Sunday, months from the first. */
export function openOf(tf: Tf, time: number) {
  if (tf === "MN1") {
    const d = new Date(time * 1e3);
    return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) / 1e3;
  }
  const from = tf === "W1" ? 3 * 86400 : 0; // 1970-01-04 was a Sunday
  return Math.floor((time - from) / STEP[tf]) * STEP[tf] + from;
}

/**
 * The candles of a chart that a replay may use at all. The newest one may still be running, and a running candle has no final prices, so it
 * is never part of a replay. This is the number of the others that had closed at a moment. They are in the order of time.
 */
export function closedAt(bars: { time: number }[], tf: Tf, at: number) {
  let lo = 0;
  let hi = Math.max(0, bars.length - 1);
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (closeOf(tf, bars[mid].time) <= at) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** The candles of one chart: all that are loaded (the newest may be running), and whether the server has older ones. */
export type Shown = { symbol: string; tf: Tf; bars: Bar[]; more: boolean };
export type Cut = {
  bars: Bar[]; // what may be drawn
  closed: number; // so many of them have closed; one more is the part of a candle that was running at that moment
  state: "ready" | "loading" | "missing"; // loading: older candles have to come first. missing: the server has none of that time
};

/**
 * The part of a larger candle that had been traded at a moment, put together from real smaller candles of the same symbol that had closed
 * by then. Null when it cannot be shown truthfully: when the smaller candles do not reach back to its opening, or when the broker has no
 * such candle.
 */
export function partOf(tf: Tf, bars: Bar[], at: number, small: Shown): Bar | null {
  if (STEP[small.tf] >= STEP[tf] || STEP[tf] % STEP[small.tf]) return null; // a week can lie in two months, an M3 in two M4
  const n = closedAt(small.bars, small.tf, at);
  if (!n) return null;
  const start = openOf(tf, small.bars[n - 1].time);
  if (closeOf(tf, start) <= at) return null; // it has closed: the broker's own candle is shown
  if (small.bars[0].time >= start) return null; // the beginning of it is not loaded
  if (!bars.some((b) => b.time === start)) return null;
  let i = n - 1;
  while (i > 0 && small.bars[i - 1].time >= start) i--;
  const parts = small.bars.slice(i, n);
  return {
    time: start,
    open: parts[0].open,
    high: Math.max(...parts.map((b) => b.high)),
    low: Math.min(...parts.map((b) => b.low)),
    close: parts[parts.length - 1].close,
    volume: parts.reduce((sum, b) => sum + b.volume, 0),
  };
}

/** What a chart may show at a moment. `others`: the charts beside it, for the part of its running candle. */
export function cut({ symbol, tf, bars, more }: Shown, at: number, others: Shown[] = []): Cut {
  const n = closedAt(bars, tf, at);
  const state = more && n < WARM ? "loading" : n ? "ready" : "missing";
  if (!n) return { bars: [], closed: 0, state };
  const small = others.filter((o) => o.symbol === symbol && STEP[o.tf] < STEP[tf]).sort((a, b) => STEP[a.tf] - STEP[b.tf]);
  for (const o of small) {
    const part = partOf(tf, bars, at, o);
    if (part && part.time > bars[n - 1].time) return { bars: [...bars.slice(0, n), part], closed: n, state };
  }
  return { bars: bars.slice(0, n), closed: n, state };
}

/** The charts whose candles the clock follows: those of the timeframe asked for, or of the smallest one on screen. Only where the clock has history. */
export function steppers(charts: Shown[], step: Tf | "auto", at: number | null = null): Shown[] {
  const some = charts.filter((c) => at === null || closedAt(c.bars, c.tf, at) > 0);
  const tf = some.some((c) => c.tf === step) ? step : some.map((c) => c.tf).sort((a, b) => STEP[a] - STEP[b])[0];
  return some.filter((c) => c.tf === tf);
}
/** The moment the next candle closes, or null at the end of the history. */
export function after(charts: Shown[], at: number): number | null {
  const times = charts.flatMap((c) => {
    const n = closedAt(c.bars, c.tf, at);
    return n < c.bars.length - 1 ? [closeOf(c.tf, c.bars[n].time)] : [];
  });
  return times.length ? Math.min(...times) : null;
}
/** The newest close at or before a moment, or null when there is none. */
export function until(charts: Shown[], at: number): number | null {
  const times = charts.flatMap((c) => {
    const n = closedAt(c.bars, c.tf, at);
    return n ? [closeOf(c.tf, c.bars[n - 1].time)] : [];
  });
  return times.length ? Math.max(...times) : null;
}
/** The moment before the last candle closed, or null when no candle would be left. */
export function before(charts: Shown[], at: number): number | null {
  const now = until(charts, at);
  return now === null ? null : until(charts, now - 1);
}

export type ReplayState = {
  at: number | null; // the clock, or null while a start is being chosen
  start: number;
  playing: boolean;
  waiting: boolean; // older candles are on their way
  ended: boolean; // no closed candle is left
  speed: number;
  step: Tf | "auto";
  jumped: number; // counts the moves that were not one candle, so a chart knows when to show the clock again
  /** Why the moment asked for cannot be shown. old: before the history. empty: no candles at all. late: older ones should be there, but did not come. */
  problem: { kind: "old" | "empty" | "late"; oldest: number | null } | null;
};
type World = {
  charts: () => Shown[]; // those that follow this clock
  older: (c: Shown) => void; // asks for older candles of one of them
  now?: () => number;
  later?: (f: () => void, ms: number) => unknown;
  stop?: (id: any) => void;
  hidden?: () => boolean; // nobody looks at the page: the clock waits
};

/** One replay: its clock and what the person can do with it. Everything that shows it listens with `watch`. */
export class Replay {
  state: ReplayState;
  private world: Required<World>;
  private readers = new Set<() => void>();
  private timer: unknown = null;
  private due = 0;
  private wish: number | null = null; // a moment that was asked for, while its candles are being loaded

  constructor(world: World, first: Partial<Pick<ReplayState, "speed" | "step" | "at" | "start" | "ended">> = {}) {
    this.world = { now: () => performance.now(), later: (f, ms) => setTimeout(f, ms), stop: (id) => clearTimeout(id), hidden: () => typeof document !== "undefined" && document.hidden, ...world };
    this.state = { at: null, start: 0, playing: false, waiting: false, ended: false, speed: 1, step: "auto", jumped: 0, problem: null, ...first };
  }
  watch(read: () => void) {
    this.readers.add(read);
    return () => void this.readers.delete(read);
  }
  private set(patch: Partial<ReplayState>) {
    this.state = { ...this.state, ...patch };
    for (const read of [...this.readers]) read();
  }
  private followed(at = this.state.at) {
    return steppers(this.world.charts(), this.state.step, at);
  }

  /**
   * Goes to a moment: the last candle that had closed by then is the newest one on the chart. `begin`: the replay starts here. Candles that
   * are not loaded yet are asked for first, page by page, for as long as the server has older ones.
   */
  seek(at: number, begin = false) {
    this.wish = at;
    this.tired = false;
    this.begin ||= begin || this.state.at === null;
    this.look();
  }
  private begin = false;
  /** The timeframes on screen, the one to step by first, then from the smallest to the largest. */
  private groups(charts: Shown[]) {
    const first = steppers(charts, this.state.step);
    const rest = [...new Set(charts.map((c) => c.tf))].filter((tf) => tf !== first[0]?.tf).sort((a, b) => STEP[a] - STEP[b]);
    return [first, ...rest.map((tf) => charts.filter((c) => c.tf === tf))];
  }
  private patience: unknown = null;
  private tired = false; // nothing came for too long
  private known = ""; // which candles there were at the last look
  /** While the clock waits, it counts how long nothing has come. */
  private patient(waiting: boolean) {
    if (waiting && !this.tired) return void (this.patience ??= this.world.later(() => this.give(), PATIENCE));
    this.world.stop(this.patience);
    this.patience = null;
  }
  private give() {
    this.patience = null;
    this.tired = true;
    this.look();
  }
  /** The charts have other candles now (a page came, another timeframe was chosen): what was waiting for them goes on. */
  look() {
    const charts = this.world.charts();
    const known = charts.map((c) => [c.symbol, c.tf, c.bars.length, c.more].join()).join("|");
    if (known !== this.known) {
      this.known = known;
      this.tired = false;
      this.patient(false);
    }
    if (this.wish === null) {
      const { at } = this.state;
      if (at === null) return;
      const waiting = this.fill(charts, at);
      this.patient(waiting);
      const ended = !waiting && after(this.followed(), at) === null;
      if (waiting !== this.state.waiting || ended !== this.state.ended) this.set({ waiting, ended });
      return;
    }
    // The small candles reach back less far than the large ones. Where they do not reach, the clock follows the next larger ones.
    let found: number | null = null;
    for (const some of this.groups(charts)) {
      found = until(some, this.wish);
      if (found !== null) break;
      if (this.tired || !some.some((c) => c.more || !c.bars.length)) continue;
      for (const c of some) if (c.more) this.world.older(c);
      if (!this.state.waiting || this.state.problem) this.set({ waiting: true, problem: null });
      this.patient(true);
      return;
    }
    const begin = this.begin;
    this.wish = null;
    this.begin = false;
    if (found === null) {
      const some = charts.filter((c) => c.bars.length > 1);
      const kind = !some.length ? "empty" : some.some((c) => c.more) ? "late" : "old";
      this.pause();
      this.patient(false);
      this.set({ waiting: false, problem: { kind, oldest: kind === "old" ? Math.min(...some.map((c) => closeOf(c.tf, c.bars[0].time))) : null } });
      return;
    }
    this.set({ at: found, ...(begin && { start: found }), problem: null, jumped: this.state.jumped + 1, waiting: this.fill(charts, found), ended: after(this.followed(found), found) === null });
    this.patient(this.state.waiting);
  }
  /** Asks for older candles where the clock has too few before it. True: some are on their way that the clock has to wait for. */
  private fill(charts: Shown[], at: number) {
    let wait = false;
    for (const c of charts) {
      if (!c.bars.length) wait ||= !this.tired;
      else if (c.more && closedAt(c.bars, c.tf, at) < WARM) {
        this.world.older(c);
        if (closedAt(c.bars, c.tf, at) < 1) wait ||= !this.tired;
      }
    }
    return wait;
  }

  /** One candle further. False: there is none, or it has to be loaded first. */
  next() {
    const { at, waiting } = this.state;
    if (at === null || waiting) return false;
    const to = after(this.followed(), at);
    if (to === null) {
      this.pause();
      this.set({ ended: true });
      return false;
    }
    this.set({ at: to, ended: after(this.followed(to), to) === null });
    if (this.state.ended) this.pause();
    return true;
  }
  previous() {
    this.pause();
    if (this.state.at === null) return false;
    const to = before(this.followed(), this.state.at);
    if (to === null) return false;
    this.set({ at: to, ended: false, waiting: this.fill(this.world.charts(), to) });
    this.patient(this.state.waiting);
    return true;
  }
  restart() {
    this.pause();
    if (this.state.at !== null) this.set({ at: this.state.start, ended: false, problem: null, jumped: this.state.jumped + 1 });
    this.look();
  }
  play() {
    if (this.state.at === null || this.state.playing || this.state.ended) return;
    this.set({ playing: true });
    this.due = this.world.now() + this.gap();
    this.wait();
  }
  pause() {
    this.world.stop(this.timer);
    this.timer = null;
    if (this.state.playing) this.set({ playing: false });
  }
  speed(speed: number) {
    this.set({ speed });
    if (!this.state.playing) return;
    this.world.stop(this.timer);
    this.due = this.world.now() + this.gap();
    this.wait();
  }
  step(step: Tf | "auto") {
    this.set({ step });
    this.look();
  }
  dismiss() {
    if (this.state.problem) this.set({ problem: null });
  }
  /** The replay is over. Nothing of it may run any more. */
  end() {
    this.pause();
    this.patient(false);
    this.wish = null;
    this.readers.clear();
  }

  private gap() {
    return 1000 / this.state.speed;
  }
  private wait() {
    this.timer = this.world.later(() => this.beat(), Math.max(0, this.due - this.world.now()));
  }
  /** Each beat shows one candle. A late beat is made up for by the next one coming sooner, but no candle is ever left out. */
  private beat() {
    this.timer = null;
    if (!this.state.playing) return;
    if (this.world.hidden() || this.state.waiting) this.due = this.world.now() + this.gap();
    else {
      this.next();
      if (!this.state.playing) return;
      this.due = Math.max(this.due + this.gap(), this.world.now() - this.gap());
    }
    this.wait();
  }
}
