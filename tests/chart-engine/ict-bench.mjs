// Measures "Dlow ICT Liquidity & FVG": node tests/chart-engine/ict-bench.mjs   INVENTED PRICES (a repeatable walk), headless Chrome on this PC.
// 1. Reading the whole history (a new symbol, timeframe or setting) and one closed candle.
// 2. The chart with and without the indicator: the pointer, dragging the chart, prices of the running candle, candles that close.
import { launch, sleep } from "../browser.mjs";
import { serve } from "./serve.mjs";

const site = await serve();
const browser = await launch();
const p = await browser.page(site.base, { width: 1440, height: 900, hash: null });
await p.s("Page.navigate", { url: site.base + "/" });
await p.until("window.ready === true && !!window.ictLib");
await p.s("Performance.enable");
const metric = async (n) => (await p.s("Performance.getMetrics")).metrics.find((m) => m.name === n).value;
async function measure(work) {
  await p.ev(`(() => { window.frames = []; window.long = []; const run = (window.going = {}); window.watcher?.disconnect(); window.watcher = new PerformanceObserver((l) => long.push(...l.getEntries().map((e) => e.duration))); watcher.observe({ entryTypes: ["longtask"] });
    let last = performance.now(); const f = (t) => { frames.push(t - last); last = t; if (going === run) requestAnimationFrame(f); }; requestAnimationFrame((t) => ((last = t), requestAnimationFrame(f))); })()`);
  const t0 = await metric("TaskDuration");
  await work();
  const busy = (await metric("TaskDuration")) - t0;
  await p.ev("window.going = null");
  const r = await p.ev(`({ f: frames.slice(1).sort((a, b) => a - b), long })`);
  const q = (k) => +(r.f[Math.min(r.f.length - 1, Math.floor(r.f.length * k))] ?? 0).toFixed(1);
  return { fps: Math.round((1e3 * r.f.length) / r.f.reduce((x, y) => x + y, 0)), p95: q(0.95), worst: q(1), busy: +((busy / r.f.length) * 1e3).toFixed(2), long: r.long.length };
}
const mouse = (type, x, y, buttons = 0) => p.s("Input.dispatchMouseEvent", { type, x, y, button: buttons || type !== "mouseMoved" ? "left" : "none", buttons, clickCount: 1 });
const s = (m) => `${m.fps} fps, busy ${m.busy} ms/frame, p95 ${m.p95}, worst ${m.worst}, long ${m.long}`;
const rows = [];
for (const bars of [1000, 5000, 10000]) {
  // 1. The calculation alone: the median of 7 runs of the whole history, and the mean cost of one closed candle over the last 500.
  const calc = await p.ev(`(() => { const { calcIct, ictMachine, ICT_DEFAULTS } = ictLib; const data = walk(${bars}); const s = { ...ICT_DEFAULTS, lookback: 10000 };
    const runs = []; let found; for (let i = 0; i < 7; i++) { const t = performance.now(); found = calcIct(data, s, 0.01); runs.push(performance.now() - t); } runs.sort((a, b) => a - b);
    const m = ictMachine(s, 0.01); for (const b of data.slice(0, -500)) m.push(b); const t = performance.now(); for (const b of data.slice(-500)) { m.push(b); m.result(); } const one = (performance.now() - t) / 500;
    return { all: +runs[3].toFixed(2), one: +(one * 1000).toFixed(1), levels: found.levels.length, gaps: found.gaps.length, small: found.filtered.small, weak: found.filtered.weak }; })()`);
  const row = { bars, calc };
  for (const on of [false, true]) {
    await p.ev(`(() => { window.data = walk(${bars}); window.withIct = (set) => [{ id: "vol", type: "vol" }, { id: "ict", type: "ict", set: { ...ictLib.ICT_DEFAULTS, lookback: 10000, ...set } }]; make(data, ${on} ? { opts: { inds: withIct() } } : {}); })()`);
    await sleep(300);
    const hover = await measure(async () => { for (let i = 0; i < 120; i++) await mouse("mouseMoved", 200 + i * 8, 300 + 120 * Math.sin(i / 9)); });
    await mouse("mouseMoved", 700, 845);
    const pan = await measure(async () => { await mouse("mousePressed", 700, 60, 1); for (let i = 0; i < 120; i++) await mouse("mouseMoved", 700 + 200 * Math.sin(i / 19), 60, 1); await mouse("mouseReleased", 700, 60); });
    const ticks = await measure(() => p.ev(`new Promise((ok) => { let n = 0; const f = () => { const last = data.at(-1); data = [...data.slice(0, -1), { ...last, close: last.close + (n % 2 ? 0.05 : -0.05) }]; engine.update(data); ++n < 120 ? requestAnimationFrame(f) : ok(); }; f(); })`));
    // A new candle on every frame: far more than any market gives, so the cost of one closed candle shows.
    const closes = await measure(() => p.ev(`new Promise((ok) => { let n = 0; const f = () => { const last = data.at(-1); data = [...data, { time: last.time + 60, open: last.close, high: last.close + 0.4, low: last.close - 0.4, close: last.close + (n % 3 - 1) * 0.3, volume: 20 }]; engine.update(data); ++n < 120 ? requestAnimationFrame(f) : ok(); }; f(); })`));
    // New settings: the whole history again, painted on the same chart.
    const settings = on ? await p.ev(`(() => { const t = performance.now(); engine.indicators(withIct({ mitigation: "half", equal: true, tol: 3 })); return +(performance.now() - t).toFixed(2); })()`) : null;
    row[on ? "with" : "without"] = { hover, pan, ticks, closes, settings };
  }
  rows.push(row);
  console.log(`${bars} bars | whole history ${calc.all} ms, one closed candle ${calc.one} µs (${calc.levels} levels, ${calc.gaps} gaps kept; ${calc.small} small, ${calc.weak} weak left out)`);
  for (const k of ["without", "with"]) {
    const r = row[k];
    console.log(`   ${k.padEnd(7)} | move ${s(r.hover)} | pan ${s(r.pan)} | ticks ${s(r.ticks)} | closes ${s(r.closes)}${r.settings !== null ? ` | new settings ${r.settings} ms` : ""}`);
  }
}
console.log("JSON " + JSON.stringify(rows));
console.log("errors", p.errors);
await browser.close();
site.close();
