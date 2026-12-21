// Measures the chart engine: node tests/chart-engine/bench.mjs [folder that has lib/]   INVENTED PRICES, headless Chrome on this PC.
import { launch, sleep } from "../browser.mjs";
import { serve } from "./serve.mjs";

const site = await serve(process.argv[2]);
const browser = await launch();
const p = await browser.page(site.base, { width: 1440, height: 900, hash: null });
await p.s("Page.navigate", { url: site.base + "/" });
await p.until("window.ready === true");
await p.s("Performance.enable");
const metric = async (n) => (await p.s("Performance.getMetrics")).metrics.find((m) => m.name === n).value;
/** Frame times and long tasks while `work` runs, and the script and painting time of the page. */
async function measure(work) {
  await p.ev(`(() => { window.frames = []; window.long = []; const run = (window.going = {}); window.watcher?.disconnect(); window.watcher = new PerformanceObserver((l) => long.push(...l.getEntries().map((e) => e.duration))); watcher.observe({ entryTypes: ["longtask"] });
    let last = performance.now(); const f = (t) => { frames.push(t - last); last = t; if (going === run) requestAnimationFrame(f); }; requestAnimationFrame((t) => ((last = t), requestAnimationFrame(f))); })()`);
  const t0 = await metric("TaskDuration");
  await work();
  const busy = (await metric("TaskDuration")) - t0;
  await p.ev("window.going = null");
  const r = await p.ev(`({ f: frames.slice(1).sort((a, b) => a - b), long })`);
  const q = (k) => +(r.f[Math.min(r.f.length - 1, Math.floor(r.f.length * k))] ?? 0).toFixed(1);
  return { frames: r.f.length, fps: Math.round((1e3 * r.f.length) / r.f.reduce((x, y) => x + y, 0)), median: q(0.5), p95: q(0.95), worst: q(1), busy: +((busy / r.f.length) * 1e3).toFixed(2), long: r.long.length };
}
const mouse = (type, x, y, buttons = 0) => p.s("Input.dispatchMouseEvent", { type, x, y, button: buttons || type !== "mouseMoved" ? "left" : "none", buttons, clickCount: 1 });
const rows = [];
for (const [bars, count] of [[1000, 50], [5000, 50], [10000, 50], [5000, 0], [5000, 100], [5000, 250], [10000, 250]]) {
  await p.ev(`(() => { window.data = walk(${bars}); const d = new Drawings(); const types = ["trend", "rect", "fib", "level", "channel", "ellipse", "ray", "brush"]; const list = [];
    for (let i = 0; i < ${count}; i++) { const type = types[i % 8], a = data.at(-5 - ((i * 7) % 110)), b = data.at(-4 - ((i * 13) % 110)); const pts = [{ t: a.time, p: a.low }, { t: b.time, p: b.high }];
      list.push({ id: "b" + i, type, color: ["#2166ee", "#ec4759", "#099575"][i % 3], points: type === "level" ? [pts[0]] : type === "channel" ? [...pts, { t: a.time, p: a.low - 2 }] : type === "brush" ? Array.from({ length: 60 }, (_, k) => ({ t: data.at(-100 + k).time, p: data.at(-100 + k).close })) : pts }); }
    d.change(list); make(data, { drawings: d }); })()`);
  await sleep(300);
  const heap = async () => (await p.s("HeapProfiler.collectGarbage"), +((await metric("JSHeapUsedSize")) / 1e6).toFixed(1));
  const before = await heap();
  // 1. The pointer moves over the chart (crosshair and hit testing). 2. The chart is dragged. 3. A drawing is dragged. 4. Prices arrive.
  const hover = await measure(async () => { for (let i = 0; i < 120; i++) await mouse("mouseMoved", 200 + i * 8, 300 + 120 * Math.sin(i / 9)); });
  await mouse("mouseMoved", 700, 845);
  await p.ev('engine.action("locked")'); // or the press could take a drawing instead of the chart
  const pan = await measure(async () => { await mouse("mousePressed", 700, 60, 1); for (let i = 0; i < 120; i++) await mouse("mouseMoved", 700 + 200 * Math.sin(i / 19), 60, 1); await mouse("mouseReleased", 700, 60); });
  await p.ev('engine.action("locked")');
  let drag = null;
  if (count) {
    drag = await measure(async () => { await mouse("mousePressed", 900, 400, 1); for (let i = 0; i < 120; i++) await mouse("mouseMoved", 900 + 150 * Math.sin(i / 15), 400 + 60 * Math.sin(i / 8), 1); await mouse("mouseReleased", 900, 400); });
  }
  const ticks = await measure(() => p.ev(`new Promise((ok) => { let n = 0; const f = () => { const last = data.at(-1); data = [...data.slice(0, -1), { ...last, close: last.close + (n % 2 ? 0.05 : -0.05) }]; engine.update(data); ++n < 120 ? requestAnimationFrame(f) : ok(); }; f(); })`));
  rows.push({ bars, drawings: count, hover, pan, drag, ticks, heap: before, heapAfter: await heap() });
  const s = (m) => (m ? `${m.fps} fps, busy ${m.busy} ms/frame, p95 ${m.p95}, worst ${m.worst}, long ${m.long}` : "-");
  console.log(`${bars} bars, ${count} drawings | move ${s(hover)} | pan ${s(pan)} | drag ${s(drag)} | ticks ${s(ticks)} | heap ${before} -> ${rows.at(-1).heapAfter} MB`);
}
console.log("JSON " + JSON.stringify(rows));
console.log("errors", p.errors);
await browser.close();
site.close();
