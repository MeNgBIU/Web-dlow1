// Candles of the native chart. Every bar comes from the broker's own MT5 history or its running bar.
// Nothing is built, filled or estimated here: a missing bar stays missing until the broker sends it.
// Times are the trade server's clock written as epoch seconds, exactly as MT5 gives them.

export type Row = [time: number, open: number, high: number, low: number, close: number, volume: number];
/** All timeframes of MetaTrader 5. The bridge reads each of them from MT5; none is made from another one. */
export const TIMEFRAMES = ["M1", "M2", "M3", "M4", "M5", "M6", "M10", "M12", "M15", "M20", "M30", "H1", "H2", "H3", "H4", "H6", "H8", "H12", "D1", "W1", "MN1"] as const;
export type Tf = (typeof TIMEFRAMES)[number];
/** What a bridge before version 1.1 reads, and the timeframes on the toolbar until a person chooses others. */
export const MAIN_TIMEFRAMES: Tf[] = ["M1", "M5", "M15", "M30", "H1", "H4", "D1", "W1", "MN1"];
export const STEP: Record<Tf, number> = {
  M1: 60, M2: 120, M3: 180, M4: 240, M5: 300, M6: 360, M10: 600, M12: 720, M15: 900, M20: 1200, M30: 1800,
  H1: 3600, H2: 7200, H3: 10800, H4: 14400, H6: 21600, H8: 28800, H12: 43200, D1: 86400, W1: 604800, MN1: 2592000,
}; // prettier-ignore
/** Only known timeframes, each once, in MT5's order. */
export const ordered = (list: unknown[]): Tf[] => TIMEFRAMES.filter((tf) => list.includes(tf));
export const isTf = (v: unknown): v is Tf => typeof v === "string" && Object.hasOwn(STEP, v);
/** Bars kept for each symbol and timeframe. */
export const KEEP = 6000;

/** Does a bar of this timeframe open at this moment of the server clock? MT5 counts minutes and hours from midnight, weeks from Sunday, months from the first. */
export function onBoundary(tf: Tf, time: number) {
  if (!Number.isSafeInteger(time) || time <= 0) return false;
  if (tf === "MN1") return time % 86400 === 0 && new Date(time * 1e3).getUTCDate() === 1;
  if (tf === "W1") return time % 86400 === 0 && new Date(time * 1e3).getUTCDay() === 0;
  return time % STEP[tf] === 0;
}

/** A bar that a broker can have sent: on its boundary, positive prices, high and low around open and close. */
export function sound(tf: Tf, row: unknown): row is Row {
  if (!Array.isArray(row) || row.length !== 6 || !row.every((n) => typeof n === "number" && Number.isFinite(n))) return false;
  const [time, open, high, low, close, volume] = row;
  return onBoundary(tf, time) && low > 0 && low <= Math.min(open, close) && high >= Math.max(open, close) && volume >= 0;
}

/** The candles of one symbol and timeframe. */
export class Series {
  rows: Row[] = [];
  synced = false; // no bar is missing between the newest history and now
  syncedAt = 0;

  /**
   * The running bar, with the bar before it. The earlier one proves that nothing was missed:
   * when neither of them is our newest bar, the broker's history has to be read again.
   */
  live(sent: Row[]): "same" | "update" | "roll" | "gap" | "old" {
    const now = sent.at(-1);
    const last = this.rows.at(-1);
    if (!now || !last) return "gap";
    if (now[0] < last[0]) return "old";
    if (now[0] === last[0]) {
      if (now.every((v, i) => v === last[i])) return "same";
      this.rows[this.rows.length - 1] = now;
      return "update";
    }
    const before = sent.at(-2);
    if (!before || before[0] !== last[0]) {
      this.synced = false;
      return "gap";
    }
    this.rows[this.rows.length - 1] = before; // its last price may have come after our last update
    this.rows.push(now);
    if (this.rows.length > KEEP) this.rows.splice(0, this.rows.length - KEEP);
    return "roll";
  }

  /** A part of the broker's history. The broker's value replaces ours. Returns the rows that were new or different. */
  fill(part: Row[]): Row[] {
    const byTime = new Map(this.rows.map((r) => [r[0], r]));
    const changed = part.filter((r) => !byTime.get(r[0])?.every((v, i) => v === r[i]));
    if (!changed.length) return changed;
    for (const r of changed) byTime.set(r[0], r);
    this.rows = [...byTime.values()].sort((a, b) => a[0] - b[0]).slice(-KEEP);
    return changed;
  }

  /** The newest bars, or the newest ones before a time. `more`: older bars are held too. */
  tail(count: number, before = Infinity) {
    let end = this.rows.length;
    while (end > 0 && this.rows[end - 1][0] >= before) end--;
    const start = Math.max(0, end - count);
    return { rows: this.rows.slice(start, end), more: start > 0 };
  }
}

/**
 * Was the market shut in this hour in each of the last four weeks? Learned from the broker's own H1 bars, so breaks and
 * weekends are the broker's, not a guess. `serverNow` is the server clock. False whenever it cannot be shown.
 */
export function usuallyShut(h1: Row[], serverNow: number) {
  const hour = Math.floor(serverNow / 3600) * 3600;
  const week = 604800;
  if (!h1.length || h1[0][0] > hour - 4 * week) return false;
  const open = new Set(h1.map((r) => r[0]));
  if (open.has(hour)) return false;
  return [1, 2, 3, 4].every((n) => !open.has(hour - n * week));
}
