// Bar Replay: the clock, what may be seen at it, and every button. INVENTED PRICES, no browser.
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Bar } from "../lib/data.ts";
import { calcIct, ictMachine, ICT_DEFAULTS } from "../lib/ict.ts";
import { settingsOf, STUDIES } from "../lib/indicators.ts";
import { onBoundary, STEP, TIMEFRAMES, type Tf } from "../lib/market/candles.ts";
import { after, before, closedAt, closeOf, cut, openOf, partOf, PATIENCE, Replay, SPEEDS, steppers, until, WARM, type Shown } from "../lib/replay.ts";

const at = (s: string) => Date.parse(s + "Z") / 1e3;
/** One made-up price for every minute; every timeframe is put together from it, as a broker does. Saturdays and Sundays have none. */
const price = (t: number) => Math.round((1000 + 12 * Math.sin(t / 5400) + 5 * Math.sin(t / 700) + 3 * Math.sin(t / 97)) * 100) / 100;
const minute = (t: number): Bar => {
  const p = [0, 15, 30, 45, 59].map((s) => price(t + s));
  return { time: t, open: p[0], close: p[4], high: Math.max(...p), low: Math.min(...p), volume: 5 };
};
const trades = (t: number) => ![0, 6].includes(new Date(t * 1e3).getUTCDay());
function candles(tf: Tf, from: number, to: number): Bar[] {
  const out: Bar[] = [];
  for (let t = openOf(tf, from); t < to; t += 60) {
    if (!trades(t)) continue;
    const m = minute(t);
    const time = openOf(tf, t);
    const last = out.at(-1);
    if (last?.time !== time) out.push({ ...m, time });
    else [last.high, last.low, last.close, last.volume] = [Math.max(last.high, m.high), Math.min(last.low, m.low), m.close, last.volume + m.volume];
  }
  return out;
}
const NOW = at("2026-12-17T10:37:00"); // a Thursday; the candles of that minute are running
const chart = (tf: Tf, from: string, more = false, symbol = "XAUUSD"): Shown => ({ symbol, tf, bars: candles(tf, at(from), NOW), more });
const M1 = chart("M1", "2026-12-16T00:00:00");
const M5 = chart("M5", "2026-12-15T00:00:00");
const M15 = chart("M15", "2026-12-10T00:00:00");
const H1 = chart("H1", "2026-11-20T00:00:00");
/** A replay with a clock and a timer of its own. `run(ms)` lets time pass. */
function world(charts: () => Shown[], first = {}) {
  let now = 0;
  let id = 0;
  const jobs = new Map<number, { at: number; f: () => void }>();
  const w = {
    asked: [] as Shown[],
    away: false,
    replay: null as unknown as Replay,
    jobs,
    run(ms: number) {
      const end = now + ms;
      for (;;) {
        const next = [...jobs].filter(([, j]) => j.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
        if (!next) break;
        jobs.delete(next[0]);
        now = Math.max(now, next[1].at);
        next[1].f();
      }
      now = end;
    },
    late: (ms: number) => void (now += ms),
  };
  w.replay = new Replay({ charts, older: (c) => w.asked.push(c), now: () => now, later: (f, ms) => (jobs.set(++id, { at: now + ms, f }), id), stop: (n) => jobs.delete(n), hidden: () => w.away }, first);
  return w;
}

test("a candle closes when the next period of the server's clock opens, in all 21 timeframes", () => {
  for (const tf of TIMEFRAMES) {
    const open = openOf(tf, at("2026-12-16T13:47:21"));
    assert.ok(onBoundary(tf, open), tf);
    assert.ok(onBoundary(tf, closeOf(tf, open)), tf);
    assert.ok(open <= at("2026-12-16T13:47:21") && closeOf(tf, open) > at("2026-12-16T13:47:21"), tf);
    if (tf !== "MN1") assert.equal(closeOf(tf, open) - open, STEP[tf]);
  }
  assert.equal(closeOf("MN1", at("2026-02-01T00:00:00")), at("2026-03-01T00:00:00"), "28 days");
  assert.equal(closeOf("MN1", at("2026-12-01T00:00:00")), at("2027-01-01T00:00:00"));
});

test("no future candle, at any minute of a day and on any timeframe", () => {
  const all = [M1, M5, M15, H1];
  for (let t = at("2026-12-16T00:01:00"); t <= at("2026-12-17T10:36:00"); t += 60)
    for (const c of all) {
      const { bars, closed } = cut(c, t, all);
      for (const b of bars.slice(0, closed)) assert.ok(closeOf(c.tf, b.time) <= t);
      if (closed < c.bars.length - 1) assert.ok(closeOf(c.tf, c.bars[closed].time) > t, "the next one had not closed");
      assert.deepEqual(bars.slice(0, closed), c.bars.slice(0, closed), "the broker's own candles, untouched");
      assert.ok(bars.length - closed <= 1);
    }
});

test("the higher timeframe's candle that is still running is never shown whole", () => {
  const t = at("2026-12-17T09:20:00");
  const whole = H1.bars.find((b) => b.time === at("2026-12-17T09:00:00"))!;
  assert.equal(cut(H1, t).bars.at(-1)!.time, at("2026-12-17T08:00:00"), "alone: the last one that had closed");
  const part = cut(H1, t, [M1, M5, H1]).bars.at(-1)!;
  assert.equal(part.time, whole.time);
  assert.equal(part.open, whole.open, "its opening is the broker's");
  const seen = M1.bars.filter((b) => b.time >= whole.time && b.time < t);
  assert.equal(seen.length, 20);
  assert.deepEqual(part, { time: whole.time, open: seen[0].open, high: Math.max(...seen.map((b) => b.high)), low: Math.min(...seen.map((b) => b.low)), close: seen.at(-1)!.close, volume: 100 });
  assert.notDeepEqual(part, whole);
  assert.deepEqual(cut(H1, at("2026-12-17T10:00:00"), [M1]).bars.at(-1), whole, "when it closes, the broker's own candle takes its place, and it is the same as its parts");
});

test("a part of a candle is only made of real candles that reach back to its opening", () => {
  const t = at("2026-12-17T09:20:00");
  const late = { ...M1, bars: M1.bars.filter((b) => b.time >= at("2026-12-17T09:05:00")) };
  assert.equal(partOf("H1", H1.bars, t, late), null, "the first five minutes are not loaded");
  assert.equal(partOf("H1", H1.bars, t, { ...M1, bars: M1.bars.filter((b) => b.time >= at("2026-12-17T09:00:00")) }), null, "it cannot be told whether something came before");
  assert.equal(partOf("H1", H1.bars.filter((b) => b.time !== at("2026-12-17T09:00:00")), t, M1), null, "the broker has no such candle");
  assert.equal(cut(H1, t, [{ ...M1, symbol: "EURUSD" }]).bars.at(-1)!.time, at("2026-12-17T08:00:00"), "never from another symbol");
  assert.equal(partOf("M5", M5.bars, t, H1), null, "never from larger ones");
  assert.equal(partOf("M4", candles("M4", at("2026-12-17T00:00:00"), NOW), t, { ...M1, tf: "M3", bars: candles("M3", at("2026-12-17T00:00:00"), NOW) }), null, "an M3 can lie in two M4");
  assert.equal(partOf("M5", M5.bars, at("2026-12-17T09:20:00"), M1), null, "nothing has been traded in the new one yet");
});

test("the newest candle of the feed may still be running, so it is never part of a replay", () => {
  assert.equal(M1.bars.at(-1)!.time, at("2026-12-17T10:36:00"));
  assert.equal(closedAt(M1.bars, "M1", NOW + 1e6), M1.bars.length - 1);
  assert.equal(after([M1], at("2026-12-17T10:36:00")), null);
  assert.equal(until([M1], NOW + 1e6), at("2026-12-17T10:36:00"));
});

test("next and previous go candle by candle, also over a weekend, and stop at both ends", () => {
  const w = world(() => [M15]);
  const r = w.replay;
  r.seek(at("2026-12-11T23:31:00"), true); // a Friday
  assert.equal(r.state.at, at("2026-12-11T23:30:00"), "the last candle that had closed by then");
  assert.ok(r.next() && r.next());
  assert.equal(r.state.at, at("2026-12-12T00:00:00"));
  assert.ok(r.next());
  assert.equal(r.state.at, at("2026-12-14T00:15:00"), "Monday");
  assert.ok(r.previous());
  assert.equal(r.state.at, at("2026-12-12T00:00:00"));
  r.restart();
  assert.equal(r.state.at, at("2026-12-11T23:30:00"));
  r.seek(at("2026-12-10T00:20:00"));
  assert.equal(r.state.at, at("2026-12-10T00:15:00"));
  assert.equal(r.state.start, at("2026-12-11T23:30:00"), "a jump does not move the start");
  assert.equal(r.previous(), false, "one candle is left");
  let n = 0;
  while (r.next()) n++;
  assert.equal(n, M15.bars.length - 2, "every candle once, and never the running one");
  assert.ok(r.state.ended);
  assert.equal(r.next(), false);
});

test("play: one candle a beat at every speed, none is left out, pause stops at once", () => {
  for (const speed of SPEEDS) {
    const w = world(() => [M1]);
    const r = w.replay;
    r.seek(at("2026-12-16T10:00:00"), true);
    r.speed(speed);
    const seen: number[] = [];
    r.watch(() => r.state.at !== seen.at(-1) && seen.push(r.state.at!));
    r.play();
    w.run(4001); // a third of a second is not a whole number
    assert.equal(seen.length - 1, 4 * speed, speed + "x");
    assert.deepEqual(seen, Array.from({ length: seen.length }, (_, i) => at("2026-12-16T10:00:00") + i * 60));
    r.pause();
    w.run(5000);
    assert.equal(seen.length - 1, 4 * speed);
    assert.equal(w.jobs.size, 0, "no timer is left");
    r.play();
    w.run(1000 / speed + 1);
    assert.equal(r.state.at, seen[0] + (4 * speed + 1) * 60, "it goes on where it was");
    r.end();
    assert.equal(w.jobs.size, 0);
  }
});

test("a slow computer makes it late, never jump; a page that nobody sees waits", () => {
  const w = world(() => [M1]);
  const r = w.replay;
  r.seek(at("2026-12-16T10:00:00"), true);
  r.speed(10);
  r.play();
  const seen: number[] = [];
  r.watch(() => seen.push(r.state.at!));
  w.late(1000); // the page was busy for a second
  w.run(1);
  assert.ok(seen.length <= 3, "it does not rush through what was missed: " + seen.length);
  w.run(1000);
  assert.ok(seen.every((t, i) => !i || t - seen[i - 1] === 60));
  const n = seen.length;
  w.away = true;
  w.run(5000);
  assert.equal(seen.length, n);
  w.away = false;
  w.run(1000);
  assert.ok(seen.length >= n + 8);
  r.end();
});

test("the end of the history pauses; a candle that closes in the live market meanwhile goes on it", () => {
  let c = M1;
  const w = world(() => [c]);
  const r = w.replay;
  r.seek(at("2026-12-17T10:34:00"), true);
  r.speed(1);
  r.play();
  w.run(10e3);
  assert.deepEqual([r.state.at, r.state.ended, r.state.playing], [at("2026-12-17T10:36:00"), true, false]);
  c = { ...M1, bars: [...M1.bars, minute(NOW)] };
  r.look();
  assert.equal(r.state.ended, false);
  assert.equal(r.state.at, at("2026-12-17T10:36:00"), "but the clock does not move by itself");
  assert.ok(r.next());
  assert.equal(r.state.at, NOW);
});

test("live prices that come in while a replay stands change nothing of what is shown", () => {
  const t = at("2026-12-17T10:30:00");
  const shown = cut(M1, t, [M1]);
  const running = { ...M1.bars.at(-1)!, high: 9999, close: 9999 };
  assert.deepEqual(cut({ ...M1, bars: [...M1.bars.slice(0, -1), running] }, t), shown);
  assert.deepEqual(cut({ ...M1, bars: [...M1.bars, minute(NOW), minute(NOW + 60)] }, t), shown);
});

test("several timeframes share one clock: the smallest one gives the step, or the one the person chose", () => {
  const all = [M1, M5, M15, H1];
  const w = world(() => all);
  const r = w.replay;
  r.seek(at("2026-12-17T08:58:30"), true);
  assert.equal(r.state.at, at("2026-12-17T08:58:00"));
  const last = (c: Shown) => cut(c, r.state.at!, all);
  assert.deepEqual(all.map((c) => last(c).bars.at(-1)!.time).map((t) => new Date(t * 1e3).toISOString().slice(11, 16)), ["08:57", "08:55", "08:45", "08:00"]);
  r.next();
  r.next();
  assert.deepEqual(all.map((c) => last(c).bars.length - last(c).closed), [0, 0, 0, 0], "at nine o'clock all of them have closed");
  r.step("M15");
  r.next();
  assert.equal(r.state.at, at("2026-12-17T09:15:00"));
  r.step("H1");
  r.next();
  assert.equal(r.state.at, at("2026-12-17T10:00:00"));
  r.previous();
  assert.equal(r.state.at, at("2026-12-17T09:00:00"));
  r.step("auto");
  r.next();
  assert.equal(r.state.at, at("2026-12-17T09:01:00"));
  assert.deepEqual(steppers(all, "H4").map((c) => c.tf), ["M1"], "a timeframe that is not on screen cannot lead");
});

test("two symbols of one timeframe: the clock stops at the closes of both", () => {
  const holes = { ...M5, symbol: "EURUSD", bars: M5.bars.filter((b) => b.time !== at("2026-12-17T09:00:00")) };
  assert.equal(after([holes], at("2026-12-17T09:00:00")), at("2026-12-17T09:10:00"));
  assert.equal(after([M5, holes], at("2026-12-17T09:00:00")), at("2026-12-17T09:05:00"));
  assert.equal(before([M5, holes], at("2026-12-17T09:10:00")), at("2026-12-17T09:05:00"));
});

test("older candles are asked for page by page; until they are there the clock waits", () => {
  let c: Shown = { ...M1, bars: M1.bars.slice(-700), more: true };
  const w = world(() => [c]);
  const r = w.replay;
  const wish = at("2026-12-16T12:00:00");
  r.seek(wish, true);
  assert.deepEqual([r.state.at, r.state.waiting, w.asked.length], [null, true, 1]);
  r.play();
  assert.equal(r.state.playing, false, "there is nothing to play yet");
  c = { ...M1, bars: M1.bars.slice(-1000), more: true };
  r.look();
  assert.equal(w.asked.length, 2);
  c = { ...M1, bars: M1.bars.slice(-1500), more: true };
  r.look();
  assert.deepEqual([r.state.at, r.state.waiting], [wish, false]);
  assert.equal(w.asked.length, 3, "more of them for the indicators");
  assert.equal(cut(c, wish).state, "loading");
  assert.ok(r.next(), "but the clock can go already");
  assert.ok(closedAt(M1.bars, "M1", wish) >= WARM && cut(M1, wish).state === "ready");
});

test("a time before the history: a clear answer with the oldest moment, and no invented candle", () => {
  const w = world(() => [M1]);
  const r = w.replay;
  r.seek(at("2026-01-05T00:00:00"), true);
  assert.equal(r.state.at, null);
  assert.deepEqual(r.state.problem, { kind: "old", oldest: at("2026-12-16T00:01:00") });
  assert.deepEqual(cut(M1, at("2026-01-05T00:00:00")), { bars: [], closed: 0, state: "missing" });
  r.seek(r.state.problem!.oldest!);
  assert.deepEqual([r.state.at, r.state.start, r.state.problem], [at("2026-12-16T00:01:00"), at("2026-12-16T00:01:00"), null]);
  const none = world(() => [{ symbol: "XAUUSD", tf: "M1", bars: [], more: false }]);
  none.replay.seek(NOW, true);
  assert.deepEqual([none.replay.state.waiting, none.replay.state.problem], [true, null], "nothing has come yet: it waits");
});

test("where the small candles do not reach back, the clock follows the larger ones", () => {
  const all = [M1, H1];
  const w = world(() => all);
  const r = w.replay;
  r.seek(at("2026-12-01T12:30:00"), true);
  assert.equal(r.state.at, at("2026-12-01T12:00:00"));
  assert.equal(cut(M1, r.state.at!, all).state, "missing");
  r.next();
  assert.equal(r.state.at, at("2026-12-01T13:00:00"), "one hour, and not to the first M1 two weeks later");
});

test("indicators at the clock are those of that moment: the same as if later candles did not exist", () => {
  for (const study of STUDIES) {
    if (!study.make) continue; // the ICT indicator has its own test below
    const make = () => study.make!(settingsOf(study));
    const all = make();
    const values = M15.bars.map((b) => all.push(b));
    for (const t of [at("2026-12-14T10:15:00"), at("2026-12-16T18:00:00")]) {
      const { bars } = cut(M15, t);
      const m = make();
      const now = bars.map((b, i) => (i < bars.length - 1 ? m.push(b) : m.peek(b)));
      assert.deepEqual(now, values.slice(0, bars.length), study.id);
    }
  }
});

test("ICT liquidity and gaps in a replay: forward, backward and at once give the same, and nothing later is in it", () => {
  const s = { ...ICT_DEFAULTS, history: true, hideConsumed: false, hideMitigated: false };
  const run = ictMachine(s, 0.01);
  let n = 0;
  for (let t = at("2026-12-10T00:15:00"); t < at("2026-12-17T10:30:00"); t += 900) {
    const { bars, closed } = cut(M15, t);
    if (closed === n) continue;
    for (const b of bars.slice(n, closed)) run.push(b);
    n = closed;
    const now = calcIct(bars.slice(0, closed), s, 0.01);
    assert.deepEqual(run.result(), now);
    for (const l of now.levels) assert.ok(l.confirmed <= bars[closed - 1].time && (l.consumed ?? 0) <= bars[closed - 1].time);
    for (const g of now.gaps) assert.ok(g.confirmed <= bars[closed - 1].time && (g.mitigated ?? 0) <= bars[closed - 1].time);
  }
  assert.ok(n > 400 && run.result().levels.length > 5, "there was something to find");
});

test("no candles come: after a while it says so, a chart without any holds up nobody, and a late page still counts", () => {
  const none: Shown = { symbol: "GBPUSD", tf: "M1", bars: [], more: false };
  const noon = at("2026-12-16T12:00:00");
  // Nothing at all: a sign-in is missing, or the broker does not send this symbol.
  const a = world(() => [none]);
  a.replay.seek(noon, true);
  assert.equal(a.replay.state.waiting, true);
  a.run(PATIENCE - 1);
  assert.equal(a.replay.state.waiting, true);
  a.run(1);
  assert.deepEqual([a.replay.state.waiting, a.replay.state.at, a.replay.state.problem], [false, null, { kind: "empty", oldest: null }]);
  a.replay.seek(noon, true); // asked again: it waits again
  assert.deepEqual([a.replay.state.waiting, a.replay.state.problem], [true, null]);
  // Older ones should be there, but the connection is gone: not the same as "there is no history that far back".
  let m5 = chart("M5", "2026-12-17T00:00:00", true);
  const b = world(() => [m5]);
  b.replay.seek(noon, true);
  b.run(PATIENCE);
  assert.deepEqual(b.replay.state.problem, { kind: "late", oldest: null });
  b.replay.seek(noon, true);
  b.run(PATIENCE - 100);
  m5 = chart("M5", "2026-12-16T18:00:00", true); // a page, not old enough: the waiting begins anew
  b.replay.look();
  b.run(PATIENCE - 100);
  assert.equal(b.replay.state.waiting, true);
  m5 = chart("M5", "2026-12-15T00:00:00");
  b.replay.look();
  assert.deepEqual([b.replay.state.at, b.replay.state.waiting, b.replay.state.problem], [noon, false, null]);
  // Four charts, one of them without candles: the others go on.
  const c = world(() => [none, M1, M5]);
  c.replay.seek(noon, true);
  c.run(PATIENCE);
  assert.deepEqual([c.replay.state.at, c.replay.state.waiting], [noon, false]);
  assert.equal(c.replay.next(), true);
  assert.equal(c.replay.state.at, noon + 60);
  c.replay.end();
  assert.equal(c.jobs.size, 0, "no timer is left");
});
