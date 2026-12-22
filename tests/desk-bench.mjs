// Measures 1, 2, 4 and 6 charts in the built website: CPU, memory, frames and network. Takes about a minute.
//   ATC_MARKET_PORT=3121 npm run build   then   node tests/desk-bench.mjs
// INVENTED PRICES from the fixture bridge (both symbols change four times a second), headless Chrome on this PC, 1440 x 900. Headless Chrome paints
// without a graphics card, so these numbers compare the layouts with each other. They are not a promise for another computer or a real phone.
import { execFileSync } from "node:child_process";
import { launch, sleep } from "./browser.mjs";
import { begin, chart, choose, option, serverNow, skip, start } from "./desk-site.mjs";

if (skip) throw Error(skip);
const SECONDS = 4;
const layouts = (process.argv[2] ?? "1,2c,4,6").split(",");
/** CPU seconds and private memory of processes, as Windows counts them. */
const processes = (ids) => {
  const out = execFileSync("powershell", ["-NoProfile", "-Command", `Get-Process -Id ${ids.join(",")} -ErrorAction SilentlyContinue | ForEach-Object { "$($_.Id) $([long]($_.CPU * 1000)) $($_.PrivateMemorySize64)" }; exit 0`], { encoding: "utf8" });
  return out.trim().split(/\r?\n/).map((l) => l.trim().split(" ").map(Number)).map(([id, cpu, bytes]) => ({ id, cpu, bytes }));
};
const s = await start();
const rows = [];
let open;
try {
  for (const layout of layouts) {
    s.clean();
    const browser = await launch();
    open = browser;
    const p = await chart({ ...s, browser });
    if (layout !== "1") await choose(p, layout);
    await p.s("Performance.enable");
    const cpu = async () => (await browser.send("SystemInfo.getProcessInfo")).processInfo.reduce((n, x) => n + x.cpuTime, 0);
    const metric = async (name) => (await p.s("Performance.getMetrics")).metrics.find((m) => m.name === name).value;
    async function measure(work) {
      await p.ev(`(() => { window.frames = []; const run = (window.going = {}); let last = performance.now(); const f = (t) => { frames.push(t - last); last = t; if (going === run) requestAnimationFrame(f); }; requestAnimationFrame(f); wire.got = wire.bytes = 0; })()`);
      const [c0, m0, t0] = [await cpu(), await metric("TaskDuration"), Date.now()];
      await work();
      const wall = (Date.now() - t0) / 1e3;
      const [c1, m1] = [await cpu(), await metric("TaskDuration")];
      const r = await p.ev(`(() => { window.going = null; return { f: frames.slice(1).sort((a, b) => a - b), got: wire.got, bytes: wire.bytes }; })()`);
      return { fps: Math.round(r.f.length / wall), p95: +r.f[Math.floor(r.f.length * 0.95)].toFixed(1), worst: +r.f.at(-1).toFixed(0), chrome: Math.round(((c1 - c0) / wall) * 100), page: Math.round(((m1 - m0) / wall) * 100), messages: +(r.got / wall).toFixed(1), kb: +(r.bytes / wall / 1024).toFixed(1) };
    }
    const area = await p.ev(`(() => { const r = document.querySelector(".cell .plot").getBoundingClientRect(); return [r.x, r.y, r.width - 80, r.height - 40]; })()`);
    const away = () => p.s("Input.dispatchMouseEvent", { type: "mouseMoved", x: 5, y: 5 });
    await sleep(1500);
    const [server] = processes([s.feed]);
    const live = await measure(() => sleep(SECONDS * 1e3));
    const serverCpu = +(((processes([s.feed])[0].cpu - server.cpu) / 1e3 / SECONDS) * 100).toFixed(1);
    const pointer = await measure(async () => {
      for (let i = 0; i < 200; i++) await p.s("Input.dispatchMouseEvent", { type: "mouseMoved", x: area[0] + area[2] * (0.5 + 0.45 * Math.sin(i / 15)), y: area[1] + area[3] * (0.5 + 0.4 * Math.cos(i / 11)) });
    });
    const pan = await measure(async () => {
      const at = (type, i) => p.s("Input.dispatchMouseEvent", { type, x: area[0] + area[2] * (0.5 + 0.3 * Math.sin(i / 19)), y: area[1] + area[3] * 0.5, button: "left", buttons: 1, clickCount: 1 });
      await at("mousePressed", 0);
      for (let i = 0; i < 200; i++) await at("mouseMoved", i);
      await at("mouseReleased", 199);
    });
    await away();
    const back = { 1: 200, "2c": 100, "2r": 100, 3: 100, 4: 40, 6: 20 }[layout]; // hours: enough candles of the smallest timeframe for 20 a second
    await begin(p, Math.floor(serverNow() / 3600) * 3600 - back * 3600);
    await option(p, "Speed", 20);
    await p.click('.replay [aria-label="Play"]');
    const replay = await measure(() => sleep(SECONDS * 1e3));
    await p.click('.replay [aria-label="Pause"]');
    await p.s("HeapProfiler.collectGarbage");
    const memory = processes((await browser.send("SystemInfo.getProcessInfo")).processInfo.filter((x) => x.type === "renderer").map((x) => x.id));
    const row = { layout, live, pointer, pan, replay, serverCpu, heap: Math.round((await metric("JSHeapUsedSize")) / 1048576), renderer: Math.round(Math.max(...memory.map((x) => x.bytes)) / 1048576), sockets: await p.ev("wire.sockets.filter((x) => x.readyState === 1).length"), errors: p.errors };
    rows.push(row);
    const say = (n, m) => `${n} ${m.fps} fps, p95 ${m.p95} ms, worst ${m.worst} ms, main thread ${m.page}%, all of Chrome ${m.chrome}%`;
    console.log(`layout ${layout} | ${row.sockets} WebSocket, ${live.messages} messages/s, ${live.kb} KB/s, server ${serverCpu}% | memory: page ${row.renderer} MB, JavaScript ${row.heap} MB`);
    console.log(`   ${[["live", live], ["pointer", pointer], ["pan", pan], ["replay 20x", replay]].map(([n, m]) => say(n, m)).join("\n   ")}`);
    await browser.close();
    open = null;
  }
  console.log("JSON " + JSON.stringify(rows));
} finally {
  await open?.close();
  await s.close();
}
