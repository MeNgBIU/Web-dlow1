// Where a moment stands on the time axis of any timeframe. A drawing keeps its own moments; only their place on the screen
// is calculated here, again for each timeframe. Nothing here changes a drawing and nothing here makes a candle.

const DAY = 86400;
const WEEK = 7 * DAY;
const MONDAY = 4 * DAY; // 1970-01-05, the first Monday of the clock

/** Seconds from a fixed Monday, without Saturdays and Sundays; and the way back. */
const open = (t: number) => Math.floor((t - MONDAY) / WEEK) * 5 * DAY + Math.min(5 * DAY, (((t - MONDAY) % WEEK) + WEEK) % WEEK);
const opened = (s: number) => MONDAY + Math.floor(s / (5 * DAY)) * WEEK + (((s % (5 * DAY)) + 5 * DAY) % (5 * DAY));
const same = (t: number) => t;

export type TimeAxis = {
  /** The place of a moment, counted in candles: 12 is candle 12, 12.5 is half way to the next one. */
  place: (time: number) => number;
  /** The moment at a place. */
  moment: (place: number) => number;
  /** True when the place is an estimate, because the candles of that time are not loaded. */
  estimated: (time: number) => boolean;
};

/**
 * Between loaded candles a moment has an exact place, also when it is not the opening time of one (10:15 on H4), when a
 * candle is missing, or when the market was shut. Before the oldest loaded candle the place is estimated from what the
 * loaded candles show: how many there are in an hour, and whether there are any at weekends. `shutAtWeekends` answers only
 * when no weekend is loaded. After the newest candle the time goes on evenly, as the empty part of the chart does.
 */
export function timeAxis(bars: { time: number }[], step: number, shutAtWeekends = false): TimeAxis {
  const last = bars.length - 1;
  const from = bars[0].time;
  const to = bars[last].time;
  const seen = open(to) - open(from) !== to - from; // a part of a weekend lies between the loaded candles
  const shut = step <= DAY && (seen ? !bars.some((b) => open(b.time + 1) === open(b.time)) : shutAtWeekends);
  const [count, back] = shut ? [open, opened] : [same, same];
  const span = count(to) - count(from);
  const rate = last > 0 && span > 0 ? last / span : 1 / step; // candles in one second of an open market
  return {
    place(time) {
      if (time >= to) return last + (time - to) / step;
      if (time < from) return (count(time) - count(from)) * rate;
      let lo = 0;
      let hi = last;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (bars[mid].time <= time) lo = mid;
        else hi = mid;
      }
      return lo + (time - bars[lo].time) / (bars[hi].time - bars[lo].time);
    },
    moment(place) {
      if (place >= last) return Math.round(to + (place - last) * step);
      if (place < 0) return Math.round(back(count(from) + place / rate));
      const n = Math.floor(place);
      return place === n ? bars[n].time : Math.round(bars[n].time + (place - n) * (bars[n + 1].time - bars[n].time));
    },
    estimated: (time) => time < from,
  };
}

/** The part of a line that lies inside the box, or null. A line may start millions of pixels away on a small timeframe. */
export function clip(x1: number, y1: number, x2: number, y2: number, left: number, top: number, right: number, bottom: number): [number, number, number, number] | null {
  let a = 0;
  let b = 1;
  const dx = x2 - x1;
  const dy = y2 - y1;
  for (const [p, q] of [[-dx, x1 - left], [dx, right - x1], [-dy, y1 - top], [dy, bottom - y1]]) {
    if (p === 0) {
      if (q < 0) return null;
    } else if (p < 0) a = Math.max(a, q / p);
    else b = Math.min(b, q / p);
  }
  return a > b ? null : [x1 + a * dx, y1 + a * dy, x1 + b * dx, y1 + b * dy];
}
