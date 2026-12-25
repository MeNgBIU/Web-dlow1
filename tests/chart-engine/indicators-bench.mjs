// Measures the indicators of a chart: node tests/chart-engine/indicators-bench.mjs [folder of an older version with lib/]
// INVENTED PRICES (a repeatable walk), headless Chrome on this PC. With an older version: the same seven indicators on both, one of each.
// Then many of them on the version of this folder. Times are of the script alone; the drawing of a frame is measured with the frames.
import { launch, sleep } from "../browser.mjs";
import { serve } from "./serve.mjs";

const older = process.argv[2];
const browser = await launch();
const BARS = 5000;
const mid = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
const ONE = ["sma", "ema", "bb", "rsi", "macd", "atr"];
async function measure(name, root, count) {
  const site = await serve(root);
  const p = await browser.page(site.base, { width: 1440, height: 900, hash: null });
  await p.s("Page.navigate", { url: site.base + "/" });
  await p.until("window.ready === true && !!window.ictLib");
  await p.s("Performance.enable");
  const busy = async () => (await p.s("Performance.getMetrics")).metrics.find((m) => m.name === "TaskDuration").value;
  await p.ev(`(() => { window.old = !engineHas(); function engineHas() { return !!window.indLib?.cleanList; }
    const one = ${JSON.stringify(ONE)}; window.list = old ? [] : ["vol", ...one, "ict", ...one, ...one].slice(0, ${count}).map((type, i) => ({ id: type + i, type, ...(i > 7 && !["atr", "macd"].includes(type) && { set: { length: 10 + i * 7 } }) }));
    window.flags = Object.fromEntries(one.map((id) => [id, true]));
    window.build = (lengths) => old ? make(data, { opts: { ...flags, lengths }, ict: ictLib.ICT_DEFAULTS, onValues: (v) => (values = v) }) : make(data, { opts: { inds: list }, onValues: (v) => (values = v) });
    window.data = walk(${BARS}); })()`);
  const timed = (code, times) => p.ev(`(async () => { const all = []; for (let n = 0; n < ${times}; n++) { const t = performance.now(); ${code}; all.push(performance.now() - t); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); } return all; })()`);
  const load = mid(await timed("build()", 9));
  // The length of one is changed: the older version makes the chart again.
  const length = mid(await timed(`old ? build({ ema: 20 + n }) : engine.indicators((list = indLib.setParam(list, "ema2", { length: 21 + n })))`, 15));
  const color = await p.ev("old") ? null : mid(await timed(`engine.indicators((list = indLib.setStyle(list, "ema2", "ema", { color: "#1234" + (10 + n) })))`, 15));
  const tick = mid(await timed(`{ const b = data.at(-1); data = [...data.slice(0, -1), { ...b, close: b.close + (n % 2 ? 0.05 : -0.05) }]; for (let k = 0; k < 20; k++) engine.update(data); }`, 60)) / 20;
  const close = mid(await timed(`{ const b = data.at(-1); data = [...data, { ...b, time: b.time + 60, open: b.close, close: b.close + 0.1 }]; engine.update(data); }`, 60));
  await sleep(200);
  // A price in every frame while the pointer moves: what a frame costs in all.
  const [t0, n] = [await busy(), 150];
  const moving = p.ev(`new Promise((ok) => { let n = 0; const f = () => { const b = data.at(-1); data = [...data.slice(0, -1), { ...b, close: b.close + (n % 2 ? 0.05 : -0.05) }]; engine.update(data); ++n < ${n} ? requestAnimationFrame(f) : ok(1); }; f(); })`);
  for (let i = 0; i < 60; i++) await p.s("Input.dispatchMouseEvent", { type: "mouseMoved", x: 200 + i * 12, y: 300, button: "none" });
  await moving;
  const frame = ((await busy()) - t0) / n * 1e3;
  console.log(`${name.padEnd(34)} | whole chart ${load.toFixed(1)} ms | one length ${length.toFixed(2)} ms | one colour ${color === null ? "(chart made again)" : color.toFixed(2) + " ms"} | price ${(tick * 1e3).toFixed(0)} µs | candle closes ${(close * 1e3).toFixed(0)} µs | frame ${frame.toFixed(2)} ms | errors ${p.errors.length}`);
  await p.close();
  site.close();
}
console.log(`${BARS} candles`);
for (let round = 1; round <= 2; round++) {
  if (older) await measure(`${round}. older, 1 of each (8)`, older, 8);
  await measure(`${round}. this version, 1 of each (8)`, undefined, 8);
  await measure(`${round}. this version, 20`, undefined, 20);
}
await browser.close();
