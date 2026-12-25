// The chart engine alone in a real browser: no website, no market data server. The TypeScript files are translated on the way, so what
// runs is the project's own code. The candles are INVENTED (a repeatable walk) and never leave this test page.
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import ts from "typescript";

const ROOT = path.resolve(import.meta.dirname, "../..");
const VENDOR = {
  "/vendor/real.mjs": "node_modules/lightweight-charts/dist/lightweight-charts.standalone.production.mjs",
};
// The library itself, and the chart that was made last, so a test can look at its panes and lines.
const LIBRARY = `export * from "/vendor/real.mjs"; import * as real from "/vendor/real.mjs"; export const createChart = (...a) => (window.lwc = real.createChart(...a));`;
const PAGE = `<!doctype html><meta charset="utf-8"><title>Chart engine test page · INVENTED PRICES</title>
<style>html,body{margin:0;height:100%}#plot{width:100%;height:100%;touch-action:none}</style><div id="plot"></div>
<script type="importmap">{"imports":{"lightweight-charts":"/vendor/lightweight-charts.mjs"}}</script>
<script type="module">
import { createEngine } from "/lib/chartEngine.ts";
import { Drawings } from "/lib/drawings.ts";
import { paintOf, DEFAULT_LOOK } from "/lib/chartLook.ts";
import { THEMES } from "/lib/themes.ts";
Object.assign(window, { createEngine, Drawings, paintOf, DEFAULT_LOOK, THEMES });
// The ICT indicator, where this version of lib/ has it (an older version measured on the same page does not).
window.ictLib = await import("/lib/ict.ts").catch(() => null);
window.indLib = await Promise.all([import("/lib/indicators.ts"), import("/lib/instances.ts")]).then((m) => Object.assign({}, ...m)).catch(() => null);
window.walk = (n, step = 60, seed = 7) => { let x = seed, p = 1000; const r = () => ((x = (x * 48271) % 2147483647) / 2147483647); const from = Math.floor(1790000000 / step) * step - n * step;
  return Array.from({ length: n }, (_, i) => { const o = p, c = Math.round((o + (r() - 0.5) * 2) * 100) / 100; p = c; return { time: from + i * step, open: o, close: c, high: Math.round((Math.max(o, c) + r()) * 100) / 100, low: Math.round((Math.min(o, c) - r()) * 100) / 100, volume: 10 + Math.floor(r() * 90) }; }); };
window.make = (bars, { step = 60, opts = {}, ...extras } = {}) => { window.engine?.dispose(); window.store = extras.drawings ?? new Drawings(); window.state = null; window.failed = 0;
  return (window.engine = createEngine(document.getElementById("plot"), "TEST:WALK:M1", 2, step, bars, { style: "candle", zone: 0, volume: true, inds: [{ id: "vol", type: "vol" }], ...opts }, (s) => (window.state = s), () => {}, (done) => (window.say = done), () => failed++, paintOf(DEFAULT_LOOK, THEMES.light), { credit: true, drawings: store, ...extras })); };
window.ready = true;
</script>`;

/** `root`: where lib/ is read from, so an older version can be measured on the same page. `patch`: another text for one of its files. */
export function serve(root = ROOT, patch = (url, text) => text) {
  const done = new Map();
  const server = createServer((req, res) => {
    const url = new URL(req.url, "http://x").pathname;
    const send = (type, body) => res.writeHead(200, { "Content-Type": type, "Cache-Control": "no-store" }).end(body);
    try {
      if (url === "/") return send("text/html", PAGE);
      if (url === "/vendor/lightweight-charts.mjs") return send("text/javascript", LIBRARY);
      if (VENDOR[url]) return send("text/javascript", readFileSync(path.join(ROOT, VENDOR[url])));
      if (url.startsWith("/lib/") && !url.includes("..")) {
        const file = path.join(root, /\.ts$/.test(url) ? url : url + ".ts");
        if (!done.has(file)) done.set(file, ts.transpileModule(patch(url, readFileSync(file, "utf8")), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, verbatimModuleSyntax: false } }).outputText);
        return send("text/javascript", done.get(file));
      }
    } catch (e) {
      console.error(String(e));
    }
    res.writeHead(404).end();
  });
  return new Promise((ok) => server.listen(0, "127.0.0.1", () => ok({ base: "http://127.0.0.1:" + server.address().port, close: () => server.close() })));
}
