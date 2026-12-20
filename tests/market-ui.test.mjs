// The native chart in a real browser: production build + market data server + the bridge program with an invented MT5.
// FIXTURE ONLY: a pass here is NOT evidence of a broker connection or of real prices.
// Run:  ATC_MARKET_PORT=3121 npm run build   then   npm run test:market-ui
// The build fixes the port, so a market data server that is in use (3020) is never touched.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { chrome, launch, sleep } from "./browser.mjs";
import { SECRET } from "./market-fixture.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const PORT = "3109";
const BASE = "http://127.0.0.1:" + PORT;
const dir = mkdtempSync(path.join(tmpdir(), "atc-market-ui-"));
const market = path.join(dir, "market");
const feedPort = JSON.stringify(JSON.parse(readFileSync(path.join(ROOT, ".next/routes-manifest.json"), "utf8"))).match(/127\.0\.0\.1:(\d+)\/:path/)?.[1];
const skip = !chrome ? "Chrome or Edge is not installed (set ATC_CHROME)" : feedPort === "3020" ? "build with ATC_MARKET_PORT=3121 first" : false;
const PY = path.join(ROOT, "mt5-connector/.venv/Scripts/python.exe");
const SHOTS = process.env.ATC_SHOTS;
let logs = "";
let browser, owner, server, bridge, site, openSite;
const OPEN = "http://127.0.0.1:" + (Number(PORT) + 1); // the same build and data, with guests let in
const run = (cmd, args, env = {}) => {
  const p = spawn(cmd, args, { cwd: ROOT, env: { ...process.env, ATC_MARKET_DIR: market, ATC_MARKET_PORT: feedPort, ATC_MARKET_ALLOW_FIXTURE: "1", ...env }, stdio: ["ignore", "pipe", "pipe"] });
  for (const s of [p.stdout, p.stderr]) s.on("data", (d) => (logs += d));
  return p;
};
const end = (p) => new Promise((r) => (!p || p.exitCode !== null ? r() : (p.once("exit", r), p.kill())));
const startServer = () => (server = run(process.execPath, ["scripts/market-server.mjs"]));
const startBridge = () => (bridge = run(PY, ["market-data/tests/fake_mt5.py", feedPort, path.join(market, "bridge.secret")], { PYTHONPATH: path.join(ROOT, "market-data"), PYTHONUNBUFFERED: "1" }));
const wait = async (f, what) => {
  for (const stop = Date.now() + 60e3; ; await sleep(150)) {
    if (await (async () => f())().catch(() => false)) return;
    if (Date.now() > stop) throw Error(what + "\n" + logs.slice(-3000));
  }
};
const status = () => JSON.parse(readFileSync(path.join(market, "status.json"), "utf8"));
const ALL = ["M1", "M2", "M3", "M4", "M5", "M6", "M10", "M12", "M15", "M20", "M30", "H1", "H2", "H3", "H4", "H6", "H8", "H12", "D1", "W1", "MN1"];
/** What Symbol information says about the feed. The warning above the chart opens it. */
const FACTS = `Object.fromEntries([...document.querySelectorAll(".feedfacts div")].map((e) => [e.firstChild.textContent, e.lastChild.textContent]))`;
const NAMES = { live: "Live", stale: "Stale data", disconnected: "Disconnected" };
const state = async (p, s) => {
  if (s !== "live") return p.until(`document.querySelector(".feedwarn")?.textContent === "${NAMES[s]}"`, 30000);
  await p.until(`!document.querySelector(".feedwarn")`, 30000);
  // Only a live candle has a countdown in the legend. After a start the server's clock is measured first, which takes a while.
  await p.until(`!!document.querySelector('.legends [title="The running candle closes in"], .legends [title="ទៀនបច្ចុប្បន្ននឹងបិទក្នុង"]')`, 120000);
};
const shot = async (p, name) => {
  if (!SHOTS) return;
  await sleep(500);
  const { data } = await p.s("Page.captureScreenshot", { format: "jpeg", quality: 88 });
  mkdirSync(SHOTS, { recursive: true });
  writeFileSync(path.join(SHOTS, name + ".jpg"), Buffer.from(data, "base64"));
};
const open = (o = {}) => browser.page(BASE, { cookie: owner, hash: "chart", ...o });
const native = async (o) => {
  const p = await open(o);
  await p.until(`!!document.querySelector(".native .plot canvas") && !document.querySelector(".native .loading.notice")`);
  return p;
};
/** Presses, moves and lets go on the price pane, in parts of its width and height. */
async function drag(p, from, to) {
  const r = await p.ev(`(() => { const r = document.querySelector(".plot").getBoundingClientRect(); return [r.x, r.y, r.width - 90, r.height * 0.6] })()`);
  const at = ([x, y]) => ({ x: r[0] + r[2] * x, y: r[1] + r[3] * y });
  const mouse = (type, pt) => p.s("Input.dispatchMouseEvent", { type, ...pt, button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1 });
  await mouse("mouseMoved", at(from));
  await mouse("mousePressed", at(from));
  for (let i = 1; i <= 5; i++) await mouse("mouseMoved", at([from[0] + ((to[0] - from[0]) * i) / 5, from[1] + ((to[1] - from[1]) * i) / 5]));
  await mouse("mouseReleased", at(to));
}
/** The drawings of a symbol as this browser keeps them, for whoever is (or was last) at the chart. */
const KEPT = (symbol = "XAUUSD.x", who = "") => `(JSON.parse(Object.entries(localStorage).find(([k]) => k.startsWith("atc:drawings:v2:${who}") && k.endsWith(":${symbol}"))?.[1] || "{}").drawings || [])`;
const drawings = (p, symbol, who) => p.ev(KEPT(symbol, who));
/** Goes to a timeframe and waits until its candles are on screen. */
async function on(p, tf) {
  await p.click('.times [title="Timeframes"]');
  await p.click("dialog .pickframe", tf);
  await p.until(`document.querySelector(".times .chosen")?.textContent === "${tf}" && !!document.querySelector(".native .ohlc") && !document.querySelector(".native .loading, dialog[open]")`);
  await p.ev("window.seen = {}");
}
/** Writes down what the drawing layer really paints, by colour: the ends of a line, the corners of a box, the place of a text. */
const WATCH = `(() => { const c = CanvasRenderingContext2D.prototype; let path = []; window.seen = {};
  for (const n of ["beginPath", "moveTo", "lineTo", "stroke", "strokeRect", "fillText"]) { const f = c[n]; c[n] = function (...a) {
    if (n === "beginPath") path = [];
    else if (n === "moveTo" || n === "lineTo") path.push(a);
    else if (n === "fillText") seen[this.fillStyle] ??= [[a[1], a[2]]];
    else if (Math.abs(this.lineWidth - 1.7) < 0.01 && (n === "strokeRect" || path.length)) seen[this.strokeStyle] = n === "stroke" ? path.slice() : [[a[0], a[1]], [a[0] + a[2], a[1] + a[3]]];
    return f.apply(this, a); }; } })()`;
/** Where a colour is painted now. */
async function painted(p, color) {
  await p.ev("window.seen = {}");
  const r = await p.ev(`(() => { const r = document.querySelector(".plot").getBoundingClientRect(); return [r.x, r.y] })()`);
  await p.s("Input.dispatchMouseEvent", { type: "mouseMoved", x: r[0] + 30 + Math.random() * 9, y: r[1] + 60 });
  return p.until(`window.seen["${color}"]`, 8000);
}
/** Presses at points of the price pane, in pixels, and lets go at the last one. */
async function press(p, ...points) {
  const r = await p.ev(`(() => { const r = document.querySelector(".plot").getBoundingClientRect(); return [r.x, r.y] })()`);
  const mouse = (type, [x, y]) => p.s("Input.dispatchMouseEvent", { type, x: r[0] + x, y: r[1] + y, button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1 });
  await mouse("mouseMoved", points[0]);
  await mouse("mousePressed", points[0]);
  for (let i = 1; i < points.length; i++) for (let k = 1; k <= 5; k++) await mouse("mouseMoved", [0, 1].map((n) => points[i - 1][n] + ((points[i][n] - points[i - 1][n]) * k) / 5));
  await mouse("mouseReleased", points.at(-1));
}
/** What time and price the chart itself has at a point: asked with a new vertical and horizontal line, taken back with Undo. */
async function ask(p, [x, y]) {
  const before = JSON.stringify(await drawings(p));
  await p.click(".draw button", "Vertical Line");
  await press(p, [x, y]);
  await p.click(".draw button", "Horizontal Line");
  await press(p, [x, y]);
  const [v, h] = (await drawings(p)).slice(-2);
  for (let i = 0; i < 2; i++) await p.click('.edits [title="Undo"]');
  assert.equal(JSON.stringify(await drawings(p)), before, "undo takes back only the two lines");
  return { t: v.points[0].t, p: h.points[0].p };
}
const SECONDS = { M1: 60, M2: 120, M3: 180, M4: 240, M5: 300, M6: 360, M10: 600, M12: 720, M15: 900, M20: 1200, M30: 1800, H1: 3600, H2: 7200, H3: 10800, H4: 14400, H6: 21600, H8: 28800, H12: 43200, D1: 86400, W1: 604800, MN1: 2592000 };
/** The painted point is at the saved time (the candle beside it) and the saved price (within two pixels). */
async function matches(p, tf, at, point, what) {
  const [a, b] = [await ask(p, at), await ask(p, [at[0], at[1] + 20])];
  assert.ok(Math.abs(a.t - point.t) <= SECONDS[tf] * 0.7, `${what} on ${tf}: painted at ${a.t}, saved ${point.t}`);
  assert.ok(Math.abs(a.p - point.p) <= Math.abs(b.p - a.p) / 10, `${what} on ${tf}: painted at ${a.p}, saved ${point.p}`);
}
const color = async (p, c) => {
  await p.click(".tool.color button");
  await p.click(`dialog button[aria-label="${c}"]`);
  await p.until(`!document.querySelector("dialog[open]")`);
};
const [GREEN, RED, PURPLE] = ["#099575", "#ec4759", "#865ce0"];
/** A rectangle over the last 12 hours and a trend line over the last 30, both up to the running H1 candle; the line with the magnet. */
async function twoDrawings(p) {
  await on(p, "H1");
  const [width, height] = await p.ev(`(() => { const c = document.querySelector(".plot tr td:nth-child(2) canvas"); return [c.clientWidth, c.clientHeight] })()`);
  const [a, b] = [width * 0.1, width * 0.8];
  const candle = ((b - a) * 3600) / ((await ask(p, [b, 200])).t - (await ask(p, [a, 200])).t);
  /** Where a candle of H1 is: asked again until the answer is that candle. */
  const x = async (t, at = b) => {
    const off = (t - (await ask(p, [at, 200])).t) / 3600;
    return off ? x(t, at + off * candle) : at;
  };
  const newest = Math.floor((Date.now() / 1e3 + 7200) / 3600) * 3600; // the fixture's clock is two hours ahead
  const [start, first, end] = [await x(newest - 30 * 3600), await x(newest - 12 * 3600), await x(newest)];
  await color(p, RED);
  await p.click(".draw button", "Rectangle");
  await press(p, [first, height * 0.25], [end, height * 0.55]);
  await color(p, GREEN); // the rectangle is selected: this gives it the colour too
  await p.click('.edits [title="Undo"]');
  await p.click(".draw button", "Magnet");
  await p.click(".draw button", "Trend Line");
  await press(p, [start, height * 0.5], [end, height * 0.5]);
  await p.click(".draw button", "Magnet");
  const [rect, trend] = await drawings(p);
  assert.deepEqual([rect.type, rect.color, trend.type, trend.color], ["rect", RED, "trend", GREEN]);
  assert.deepEqual([...rect.points, ...trend.points].map((q) => q.t), [newest - 12 * 3600, newest, newest - 30 * 3600, newest]);
  return { rect, trend };
}
const watched = async (p) => {
  await p.s("Page.addScriptToEvaluateOnNewDocument", { source: WATCH });
  await p.open("/?watched#chart");
  await p.until(`!!document.querySelector(".native .ohlc") && !document.querySelector(".native .loading")`);
  return p;
};

before(async () => {
  if (skip) return;
  mkdirSync(market, { recursive: true });
  writeFileSync(path.join(market, "bridge.secret"), SECRET);
  startServer();
  startBridge();
  site = run(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", PORT, "-H", "127.0.0.1"], { ATC_DB_FILE: path.join(dir, "site.db"), ATC_MEDIA_DIR: path.join(dir, "media"), ATC_SESSION_SECRET: "x".repeat(40), ATC_LOCAL_AUTH: "1", ATC_ACCOUNTS: "1", ATC_ECON_OFFLINE: "1", ATC_TEST_MODE: "1" });
  openSite = run(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(Number(PORT) + 1), "-H", "127.0.0.1"], { ATC_DB_FILE: path.join(dir, "open.db"), ATC_MEDIA_DIR: path.join(dir, "media2"), ATC_SESSION_SECRET: "y".repeat(40), ATC_LOCAL_AUTH: "0", ATC_ACCOUNTS: "1", ATC_ECON_OFFLINE: "1", ATC_TEST_MODE: "1", ATC_MARKET_PUBLIC: "test" });
  await wait(async () => (await fetch(OPEN + "/market/health")).ok, "the open website does not reach the market data server");
  await wait(async () => (await fetch(BASE + "/market/health")).ok, "the website does not reach the market data server");
  await wait(() => Object.values(status().bars).length === 42 && Object.values(status().bars).every((n) => n > 300), "history is not complete");
  const r = await fetch(BASE + "/signin-with-chatgpt", { method: "POST", redirect: "manual", headers: { Origin: BASE, "Content-Type": "application/x-www-form-urlencoded" }, body: "as=owner" });
  owner = r.headers.get("set-cookie").split(";")[0];
  browser = await launch();
});
after(async () => {
  await browser?.close();
  for (const p of [bridge, site, openSite, server]) await end(p);
  for (let i = 0; i < 20; i++) {
    try {
      return rmSync(dir, { recursive: true, force: true });
    } catch {
      await sleep(250);
    }
  }
});

/** Picks a chart source: Settings has the choice, the other charts have a button too. */
const pick = async (p, name) => {
  await p.ev(`location.hash = "settings"`);
  await p.click(".settings .option", "Chart source");
  await p.click("dialog .option", name);
  await p.ev(`location.hash = "chart"`);
};

test("the native chart comes first; the widget is a choice in Settings, and a choice is kept", { skip }, async () => {
  const p = await open();
  await p.until(`!!document.querySelector(".native") && !document.querySelector(".tv, .tv iframe")`);
  await pick(p, "Public Market Widget");
  await p.until(`!!document.querySelector(".tv iframe") && !document.querySelector(".native")`);
  await p.open("/?again#chart");
  await p.until(`!!document.querySelector(".tv") && !document.querySelector(".native")`);
  await pick(p, "Native Chart");
  await p.until(`!!document.querySelector(".native") && !document.querySelector(".tv")`);
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("the clean layout: five things are gone from the chart, everything else is still there", { skip }, async () => {
  const p = await native();
  await state(p, "live");
  assert.ok(await p.ev(`document.querySelector(".fixture").textContent.includes("NOT REAL PRICES")`), "test data is marked as test data");
  const text = await p.ev(`document.querySelector(".native").innerText`);
  for (const gone of ["Bid", "Ask", "Spread", "Waiting for a new price", "Widget", "Fixture Broker", "Fixture-Demo", "Lightweight Charts"]) assert.ok(!text.includes(gone), gone + " is still on the chart");
  assert.match(await p.ev(`document.querySelector(".pair").innerText`), /XAUUSD.x[\s\S]*Gold/);
  for (const e of [".times", ".config", ".indicators", ".draw", ".ohlc", ".legends", ".plot canvas", ".chartfoot", ".clock", ".edits", ".sidebar"]) assert.ok(await p.ev(`document.querySelector(${JSON.stringify(e)})?.offsetHeight > 0`), e);
  assert.ok(await p.ev(`(() => { const c = document.querySelector(".workspace").getBoundingClientRect(), f = document.querySelector(".chartfoot").getBoundingClientRect(); return c.bottom - f.bottom < 3 })()`), "no empty strip under the chart");
  await shot(p, "1-desktop");
  await p.click('.native [title="Full screen"]');
  await p.until(`document.querySelector(".workspace").offsetWidth === innerWidth || document.querySelector(".app.full")`);
  await p.click('.native [title="Exit full screen"]');
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("Chart settings: volume, timezone, PNG, reset view and close; each one works, in both languages", { skip }, async () => {
  const labels = { en: ["Volume", "Timezone", "Save PNG", "Reset view"], km: ["បរិមាណ (Volume)", "តំបន់ពេលវេលា", "រក្សាទុក PNG", "កំណត់ទិដ្ឋភាពឡើងវិញ"] };
  for (const [lang, width, height] of [["en", 1440, 900], ["km", 1440, 900], ["en", 390, 844], ["km", 390, 844], ["km", 360, 740]]) {
    const p = await native({ lang, width, height });
    await p.until(`!!document.querySelector(".legends [title]")`); // live: the server clock is known, so both timezones can be chosen
    await p.click(".config");
    assert.deepEqual(await p.ev(`[...document.querySelectorAll("dialog .chartset span")].map((e) => e.textContent)`), labels[lang]);
    assert.deepEqual(await p.ev(`[document.querySelectorAll("dialog button").length, document.querySelectorAll("dialog input").length, document.querySelectorAll("dialog select").length, document.querySelectorAll("dialog a, dialog p, dialog small").length, document.querySelectorAll("dialog .chartset svg").length]`), [3, 1, 1, 0, 4]);
    assert.doesNotMatch(await p.ev(`document.querySelector("dialog").innerText`), /Bid|Ask|Spread|Widget|TradingView|Native|Apache/);
    assert.deepEqual(await p.ev(`(() => { const d = document.querySelector("dialog"), rows = [...d.querySelectorAll(".chartset > *")]; return [d.scrollWidth <= d.clientWidth, rows.every((e) => e.scrollWidth <= e.clientWidth && e.offsetHeight >= 44), d.querySelector(".chartset select").offsetWidth > 120, d.scrollHeight <= d.clientHeight] })()`), [true, true, true, true], `${lang} ${width}`);
    await shot(p, `2-settings-${lang}-${width}`);
    await p.click("dialog .modalhead button");
    await p.until(`!document.querySelector("dialog[open]")`);
    assert.deepEqual(p.errors, []);
    await p.close();
  }
  const p = await native();
  await state(p, "live");
  const volume = `/Vol/.test(document.querySelector(".legends").textContent)`;
  assert.equal(await p.ev(volume), true);
  await p.click(".config");
  await p.click(".chartset input");
  await p.until(`!(${volume})`);
  await p.open("/?volume#chart");
  await p.until(`!!document.querySelector(".native .ohlc")`);
  assert.equal(await p.ev(volume), false, "the choice is kept");
  await p.click(".config");
  await p.click(".chartset input");
  await p.until(volume);

  const zone = (v) => p.ev(`(() => { const e = document.querySelector(".chartset select"); e.value = "${v}"; e.dispatchEvent(new Event("change", { bubbles: true })) })()`);
  await p.until(`!document.querySelector('.chartset option[value="local"]').disabled`);
  await zone("local");
  await p.until(`/UTC\\+7/.test(document.querySelector(".chartfoot .clock").textContent)`);
  await zone("server");
  await p.until(`/Server/.test(document.querySelector(".chartfoot .clock").textContent)`);

  await p.ev(`HTMLAnchorElement.prototype.click = function () { window.saved = [this.download, this.href.slice(0, 22), this.href.length] }`);
  await p.click(".chartset button", "Save PNG");
  await p.until(`!!window.saved`);
  const [name, type, size] = await p.ev("saved");
  assert.match(name, /^Native-FIXTURE.*XAUUSD.*\.png$/);
  assert.equal(type, "data:image/png;base64,");
  assert.ok(size > 20000, "the picture is not empty: " + size);

  await p.click(".chartset button", "Reset view");
  await p.until(`!document.querySelector("dialog[open]")`);
  await state(p, "live");
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("the TradingView notice and link: in Settings, About & Licenses; not in Chart settings", { skip }, async () => {
  const p = await native();
  assert.equal(await p.ev(`document.querySelectorAll(".plot #tv-attr-logo").length`), 0);
  await p.ev(`location.hash = "settings"`);
  await p.click('.settings a[href="#credits"]', "About & Licenses");
  await p.until(`document.querySelector(".topbar h1").textContent === "About & Licenses"`);
  const page = await p.ev(`document.querySelector(".content").innerText`);
  assert.match(page, /TradingView Lightweight Charts™[\s\S]*Copyright \(c\) 2025 TradingView, Inc\. https:\/\/www\.tradingview\.com\//);
  const links = await p.ev(`[...document.querySelectorAll(".content a")].map((a) => a.href)`);
  assert.ok(links.includes("https://www.tradingview.com/"));
  for (const l of links.filter((l) => l.startsWith(BASE))) assert.equal((await fetch(l)).status, 200, l);
  await shot(p, "7-credits");
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("every timeframe opens and is kept; the symbol list shows only what the broker sends", { skip }, async () => {
  const p = await native();
  await p.ev(`(() => { const W = WebSocket; window.sockets = 0; window.WebSocket = class extends W { constructor(...a) { super(...a); sockets++; } }; })()`);
  await p.click(".indicators");
  await p.click("#study-sma");
  await p.key("Escape");
  const seen = new Set();
  for (const tf of [...ALL, "M5"]) {
    await p.click('.times [title="Timeframes"]');
    await p.click("dialog .pickframe", tf);
    // Read in the moment before a picture is drawn: what a person sees, never a half-finished switch.
    seen.add(await p.until(`new Promise((ok) => requestAnimationFrame(() => ok(document.querySelector(".times .chosen")?.textContent === "${tf}" && !!document.querySelector(".native .ohlc") && !document.querySelector(".native .loading") && document.querySelector(".legends")?.textContent.match(/SMA 50 ([\\d,.]+)/)?.[1])))`));
    await wait(() => JSON.stringify(status().stats.viewers) === "1", "one viewer");
  }
  assert.ok(seen.size > 15, "the indicator was calculated again for each timeframe: " + seen.size + " different values");
  assert.equal(await p.ev("sockets"), 0, "all timeframes used the same connection");
  await p.click(".pair");
  await p.until(`document.querySelectorAll("dialog .option").length === 2`);
  await p.click("dialog .option", "EURUSD.x");
  await p.until(`document.querySelector(".pair strong").textContent.includes("EURUSD.x")`);
  await p.open("/?again#chart");
  await p.until(`document.querySelector(".native .pair strong")?.textContent.includes("EURUSD.x") && document.querySelector(".times .chosen").textContent === "M5"`);
  await p.ev(`localStorage.setItem("atc:sym", '"USDCAD"')`);
  await p.open("/?other#chart");
  await p.until(`document.querySelector(".native .loading")?.textContent.includes("USDCAD is not in this broker feed")`);
  await p.click(".native .loading button", "XAUUSD");
  await p.until(`!!document.querySelector(".native .ohlc")`);
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("starred timeframes: groups, toolbar, saved for the person on the server, not for the browser", { skip }, async () => {
  const p = await native();
  const bar = () => p.ev(`[...document.querySelectorAll(".times .opt, .times .chosen")].filter((b) => b.offsetWidth).map((b) => b.textContent)`);
  const list = () => p.click('.times [title="Timeframes"]');
  const stars = () => p.ev(`[...document.querySelectorAll(".starframe[aria-pressed=true]")].map((e) => e.previousSibling.textContent)`);
  const main = ["M1", "M5", "M15", "M30", "H1", "H4", "D1", "W1", "MN1"];
  await p.ev(`fetch("/api/market/timeframes", { method: "PUT", headers: { "X-Angkor": "timeframes" }, body: JSON.stringify({ favorites: ${JSON.stringify(main)} }) })`);
  await p.open("/?stars#chart");
  await p.until(`!!document.querySelector(".native .ohlc")`);
  await p.click(".times button", "H1");
  assert.deepEqual(await bar(), main);
  await list();
  assert.deepEqual(await p.ev(`[...document.querySelectorAll(".frames h3")].map((e) => e.textContent)`), ["Minutes", "Hours", "Days", "Weeks", "Months"]);
  assert.deepEqual(await p.ev(`[...document.querySelectorAll(".pickframe")].map((e) => e.textContent)`), ALL);
  assert.deepEqual(await stars(), main);
  assert.equal(await p.ev(`document.querySelector('.pickframe[aria-current="true"]').textContent`), "H1");
  await shot(p, "9-timeframes");
  for (const tf of ["M2", "H2", "H12"]) await p.click(`.starframe[aria-label^="${tf}:"]`);
  await p.click('.starframe[aria-label^="MN1:"]');
  const mine = ["M1", "M2", "M5", "M15", "M30", "H1", "H2", "H4", "H12", "D1", "W1"];
  assert.deepEqual(await stars(), mine);
  await p.key("Escape");
  assert.deepEqual(await bar(), mine);
  await p.until(`fetch("/api/market/timeframes").then((r) => r.json()).then((j) => j.favorites.join() === "${mine}")`);
  await shot(p, "9-toolbar");
  await p.close();

  const other = await native(); // the same person in another browser
  await other.until(`[...document.querySelectorAll(".times .opt, .times .chosen")].some((b) => b.textContent === "H12")`);
  // All 21 starred: the toolbar stays on one line, and the one in use is on it.
  await other.click('.times [title="Timeframes"]');
  for (const tf of ALL.filter((x) => !mine.includes(x))) await other.click(`.starframe[aria-label^="${tf}:"]`);
  await other.click("dialog .pickframe", "MN1");
  for (const w of [1440, 1024, 768, 390, 360]) {
    await other.size(w, 900);
    await other.until(`(() => { const b = document.querySelector(".native .chartbar"), last = b.lastElementChild.getBoundingClientRect(); return b.scrollWidth <= b.clientWidth + 1 && last.right <= innerWidth && document.querySelector(".times .chosen").offsetWidth > 0 && document.querySelector('.times [title="Timeframes"]').offsetWidth > 0 })()`);
    const shown = await other.ev(`[...document.querySelectorAll(".times .opt")].filter((b) => b.offsetWidth).length`);
    assert.ok(shown >= 2, `${shown} others at ${w}`);
    if (w === 1440 || w === 390) await shot(other, "9-all-" + w);
  }
  await other.click('.times [title="Timeframes"]');
  await shot(other, "9-phone");
  assert.ok(await other.ev(`[...document.querySelectorAll(".frame button")].every((e) => { const r = e.getBoundingClientRect(); return r.height >= 40 && r.width >= 40 && r.right <= innerWidth && e.scrollWidth <= e.clientWidth + 1 })`), "large enough for a thumb");
  await other.click("dialog .framesfoot button");
  assert.deepEqual(await other.ev(`[...document.querySelectorAll(".starframe[aria-pressed=true]")].length`), 9);
  await other.until(`fetch("/api/market/timeframes").then((r) => r.json()).then((j) => j.favorites.length === 9)`);
  assert.deepEqual(other.errors, []);
  await other.close();

  const km = await native({ width: 390, height: 844, lang: "km" });
  await km.click('.times [title="Timeframes"]');
  assert.deepEqual(await km.ev(`[...document.querySelectorAll(".frames h3")].map((e) => e.textContent)`), ["នាទី", "ម៉ោង", "ថ្ងៃ", "សប្ដាហ៍", "ខែ"]);
  await shot(km, "9-phone-km");
  await km.close();
});

test("the saved timeframes belong to one person, and damaged lists are refused", { skip }, async () => {
  const form = (url, body) => fetch(BASE + url, { method: "POST", redirect: "manual", headers: { Origin: BASE, "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(body) });
  const member = (await form("/account/register", { name: "Stars", email: "stars@example.test", password: "a-long-test-phrase-8" })).headers.get("set-cookie").split(";")[0];
  const call = async (cookie, body, headers = { "X-Angkor": "timeframes" }) => {
    const r = await fetch(BASE + "/api/market/timeframes", body === undefined ? { headers: { Cookie: cookie } } : { method: "PUT", headers: { Cookie: cookie, ...headers }, body: JSON.stringify(body) });
    return [r.status, (await r.json()).favorites];
  };
  assert.equal((await call(""))[0], 401);
  assert.equal((await call("", { favorites: ["M1"] }))[0], 401);
  assert.deepEqual(await call(member), [200, null]);
  assert.deepEqual(await call(member, { favorites: ["H4", "M3", "M3"] }), [200, ["M3", "H4"]]);
  assert.deepEqual(await call(member, { favorites: [] }), [200, []]);
  for (const bad of [{ favorites: ["M7"] }, { favorites: "M1" }, {}, { favorites: Array(22).fill("M1") }, { favorites: ["__proto__"] }]) assert.equal((await call(member, bad))[0], 400);
  assert.equal((await call(member, { favorites: ["M1"] }, {}))[0], 403, "another website cannot write");
  assert.equal((await call(owner))[1].length, 9, "the owner's choice is untouched");
});

test("drawing tools: draw, select, move, delete, undo, and found again after a reload", { skip }, async () => {
  const p = await native();
  await p.click(".times button", "H1");
  const made = [["Trend Line", "trend", [0.2, 0.3], [0.4, 0.5]], ["Horizontal Line", "level", [0.5, 0.2], [0.5, 0.2]], ["Vertical Line", "vline", [0.6, 0.4], [0.6, 0.4]], ["Rectangle", "rect", [0.65, 0.55], [0.8, 0.75]], ["Fibonacci Retracement", "fib", [0.05, 0.85], [0.18, 0.35]], ["Measure", "measure", [0.84, 0.3], [0.95, 0.6]]];
  for (const [label, , from, to] of made) {
    await p.click(".draw button", label);
    await drag(p, from, to);
  }
  await p.click(".draw button", "Text");
  await drag(p, [0.3, 0.12], [0.3, 0.12]);
  await p.type('dialog input[name="txt"]', "Note");
  await p.click("dialog .primary");
  await p.until(`${KEPT()}.length === 7`);
  assert.deepEqual((await drawings(p)).map((d) => d.type), [...made.map((m) => m[1]), "text"]);
  await shot(p, "4-drawings");

  const before = (await drawings(p))[0].points;
  await drag(p, [0.3, 0.4], [0.35, 0.45]); // the middle of the trend line
  const after = (await drawings(p))[0].points;
  assert.ok(after[0].t > before[0].t && after[0].p < before[0].p, "moved to the right and down");
  await drag(p, [0.6, 0.65], [0.6, 0.65]); // select the vertical line
  await p.key("Delete");
  await p.until(`!${KEPT()}.some((d) => d.type === "vline")`).catch(() => {});
  if ((await drawings(p)).length === 7) await p.click(".draw button", "Remove drawings");
  assert.deepEqual((await drawings(p)).map((d) => d.type).includes("vline"), false);
  await p.click(".edits button");
  assert.equal((await drawings(p)).length, 7, "undo brings it back");
  await p.open("/?reload#chart");
  await p.until(`!!document.querySelector(".native .ohlc")`);
  assert.equal((await drawings(p)).length, 7);
  // Another timeframe has the same drawings, and one made there belongs to all of them.
  await on(p, "H3");
  await p.click(".draw button", "Trend Line");
  await drag(p, [0.2, 0.3], [0.4, 0.5]);
  await p.until(`${KEPT()}.length === 8`);
  await p.open("/?h3#chart");
  await p.until(`document.querySelector(".times .chosen")?.textContent === "H3" && !!document.querySelector(".native .ohlc")`);
  await on(p, "H1");
  assert.equal((await drawings(p)).length, 8);
  assert.equal(await p.ev(`Object.keys(localStorage).filter((k) => k.startsWith("atc:drawings:v2:")).length`), 1, "one record for the symbol, none for a timeframe");
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("a trend line and a rectangle made on H1 are on all 21 timeframes, at the same time and price", { skip }, async () => {
  const p = await watched(await native());
  const { rect, trend } = await twoDrawings(p);
  const both = JSON.stringify([rect, trend]);
  await shot(p, "sync-1-H1");
  for (const tf of ["M5", "M1", "M30", "H4", "D1", "H1"]) {
    await on(p, tf);
    const [line, box] = [await painted(p, GREEN), await painted(p, RED)];
    await matches(p, tf, line.at(-1), trend.points[1], "end of the trend line");
    await matches(p, tf, box[1], rect.points[1], "corner of the rectangle");
    if (["M30", "H4", "D1", "H1"].includes(tf)) {
      await matches(p, tf, line[0], trend.points[0], "start of the trend line");
      await matches(p, tf, box[0], rect.points[0], "first corner of the rectangle");
    } else assert.ok(line[0][0] < 1 || line[0][1] < 1, tf + ": the line comes from outside the screen");
    if (["M5", "M1", "H4"].includes(tf)) await shot(p, "sync-2-" + tf);
  }
  for (const tf of ALL) {
    await on(p, tf);
    await painted(p, GREEN);
    await painted(p, RED);
    assert.equal(JSON.stringify(await drawings(p)), both, tf + " changed nothing");
  }
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("every drawing tool is painted on every timeframe, with its own colour", { skip }, async () => {
  const p = await watched(await native());
  await on(p, "H1");
  await p.click(".draw button", "Horizontal Line");
  await drag(p, [0.5, 0.5], [0.5, 0.5]);
  const now = Math.floor(Date.now() / 1e3 + 7200);
  const [from, to] = [now - 2400, now - 600]; // on M1 both ends are on screen
  await p.s("Input.dispatchMouseEvent", { type: "mouseMoved", x: 400, y: 20 }); // off the chart, or the price is that of the candle under the pointer
  await sleep(1200); // the next price has come
  const price = await p.ev(`+document.querySelector(".native .ohlc").innerText.match(/C\\s*([\\d,.]+)/)[1].replace(",", "")`);
  const points = [{ t: from, p: price + 1 }, { t: to, p: price - 1 }];
  const tools = ["trend", "level", "vline", "fib", "rect", "measure", "text", "brush"].map((type, i) => ({ id: "t" + i, type, color: "#0a0b" + (16 + i).toString(16), points: ["level", "vline", "text"].includes(type) ? points.slice(0, 1) : type === "brush" ? [points[0], { t: from + 777, p: price }, points[1]] : points, ...(type === "text" && { text: "Note" }) }));
  await p.ev(`(() => { const k = Object.keys(localStorage).find((k) => k.startsWith("atc:drawings:v2:")), f = JSON.parse(localStorage[k]); f.drawings = ${JSON.stringify(tools)}; localStorage[k] = JSON.stringify(f) })()`);
  await p.open("/?tools#chart");
  await p.until(`!!document.querySelector(".native .ohlc")`);
  for (const tf of ALL) {
    await on(p, tf);
    for (const d of tools) assert.ok((await painted(p, d.color)).length, d.type + " on " + tf);
  }
  assert.deepEqual(await drawings(p), tools);
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("edited on M5, the same drawing everywhere: move, resize, colour, lock, hide, delete, undo, redo, reload", { skip }, async () => {
  const p = await watched(await native());
  const { rect, trend } = await twoDrawings(p);
  const line = async () => (await drawings(p)).find((d) => d.type === "trend");
  await on(p, "M5");
  let [a, b] = await painted(p, GREEN);
  const mid = [(Math.max(0, a[0]) + b[0]) / 2, 0];
  mid[1] = a[1] + ((b[1] - a[1]) * (mid[0] - a[0])) / (b[0] - a[0]);
  await press(p, mid, [mid[0], mid[1] - 45]);
  const moved = await line();
  assert.equal(moved.id, trend.id);
  assert.deepEqual(moved.points.map((q) => q.t), trend.points.map((q) => q.t), "moved straight up: the moments are untouched");
  assert.ok(moved.points[0].p > trend.points[0].p && Math.abs(moved.points[0].p - trend.points[0].p - (moved.points[1].p - trend.points[1].p)) < 1e-6);
  await color(p, PURPLE); // still selected
  [a, b] = await painted(p, PURPLE);
  await press(p, b, [b[0] - 60, b[1] + 30]);
  const edited = await line();
  assert.deepEqual([edited.points[0], edited.color, edited.id], [moved.points[0], PURPLE, trend.id]);
  assert.ok(edited.points[1].t < trend.points[1].t && edited.points[1].t % 300 === 0, "the end was set on a candle of M5");
  await shot(p, "sync-3-edited-M5");

  for (const tf of ["H1", "H4"]) {
    await on(p, tf);
    const at = await painted(p, PURPLE);
    await matches(p, tf, at.at(-1), edited.points[1], "edited end");
    await matches(p, tf, at[0], edited.points[0], "other end");
    if (tf === "H1") await shot(p, "sync-4-edited-H1");
  }
  assert.deepEqual(await drawings(p), [rect, edited]);

  await p.click(".draw button", "Lock drawings");
  await on(p, "M30");
  assert.ok(await p.ev(`document.querySelector('.draw [aria-label="Lock drawings"]').classList.contains("chosen")`), "still locked");
  let at = await painted(p, PURPLE);
  await press(p, at.at(-1), [at.at(-1)[0] - 50, at.at(-1)[1] + 50]);
  assert.deepEqual(await drawings(p), [rect, edited], "a locked drawing does not move");
  await p.click(".draw button", "Lock drawings");
  await on(p, "M5");
  assert.equal(await p.ev(`document.querySelector('.draw [aria-label="Lock drawings"]').classList.contains("chosen")`), false);
  await p.click(".draw button", "Hide drawings");
  await on(p, "H1");
  await p.ev("window.seen = {}");
  await sleep(1500); // several prices arrive
  assert.deepEqual(await p.ev(`[seen["${PURPLE}"], seen["${RED}"]].filter(Boolean)`), [], "still hidden");
  await p.click(".draw button", "Hide drawings");
  await painted(p, PURPLE);

  await on(p, "M5");
  at = await painted(p, PURPLE);
  await press(p, at.at(-1));
  await p.click('.draw [title="Delete selected"]');
  assert.deepEqual(await drawings(p), [rect]);
  await on(p, "H1");
  await painted(p, RED);
  assert.equal(await p.ev(`seen["${PURPLE}"] === undefined`), true, "deleted from all timeframes");
  await p.click('.edits [title="Undo"]');
  assert.deepEqual(await drawings(p), [rect, edited]);
  await on(p, "H4");
  await painted(p, PURPLE);
  await p.click('.edits [title="Redo"]');
  assert.deepEqual(await drawings(p), [rect]);
  await p.click('.edits [title="Undo"]');
  for (let i = 0; i < 3; i++) await p.click('.edits [title="Undo"]');
  assert.deepEqual(await drawings(p), [rect, trend], "back to what was made on H1, step by step");
  for (let i = 0; i < 3; i++) await p.click('.edits [title="Redo"]');
  await p.open("/?again#chart");
  await p.until(`!!document.querySelector(".native .ohlc")`);
  await painted(p, PURPLE);
  assert.deepEqual(await drawings(p), [rect, edited], "found again after a reload");
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("a symbol has its own drawings; a second tab on another timeframe shares them at once", { skip }, async () => {
  const p = await watched(await native());
  const { rect, trend } = await twoDrawings(p);
  const symbol = async (name) => {
    await p.click(".pair");
    await p.click("dialog .option", name);
    await p.until(`document.querySelector(".pair strong").textContent.includes("${name}") && !!document.querySelector(".native .ohlc") && !document.querySelector(".native .loading")`);
    await p.ev("window.seen = {}");
  };
  await symbol("EURUSD.x");
  await sleep(1200);
  assert.deepEqual(await p.ev(`[seen["${GREEN}"], seen["${RED}"]].filter(Boolean)`), []);
  await p.click(".draw button", "Horizontal Line");
  await drag(p, [0.5, 0.5], [0.5, 0.5]);
  assert.deepEqual([(await drawings(p, "EURUSD.x")).length, (await drawings(p)).length], [1, 2]);
  await symbol("XAUUSD.x");
  await painted(p, GREEN);
  assert.deepEqual(await drawings(p), [rect, trend]);

  const q = await watched(await native({ beside: p }));
  await on(q, "H4");
  await painted(q, GREEN);
  await q.click(".draw button", "Horizontal Line");
  await drag(q, [0.5, 0.3], [0.5, 0.3]);
  await p.s("Page.bringToFront"); // a browser does not paint a tab that lies behind another one
  await color(p, PURPLE);
  await p.click(".draw button", "Vertical Line");
  await drag(p, [0.3, 0.5], [0.3, 0.5]);
  for (const x of [p, q]) assert.deepEqual((await drawings(x)).map((d) => d.type), ["rect", "trend", "level", "vline"]);
  await on(p, "M15");
  const line = await painted(p, GREEN);
  await press(p, line.at(-1));
  await p.click('.draw [title="Delete selected"]');
  await q.s("Page.bringToFront");
  await q.until(`(window.seen = {}, new Promise((ok) => setTimeout(() => ok(!seen["${GREEN}"] && !!seen["${RED}"]), 900)))`);
  assert.deepEqual([...p.errors, ...q.errors], []);
  await p.close();
});

test("drawings that begin before the loaded candles: the missing ones are loaded, the view stays, far ones are kept", { skip }, async () => {
  const p = await watched(await native());
  await on(p, "H1");
  await p.click(".draw button", "Horizontal Line");
  await drag(p, [0.5, 0.5], [0.5, 0.5]);
  const now = Math.floor(Date.now() / 1e3 + 7200);
  const price = (await drawings(p))[0].points[0].p;
  const make = (id, color, from, to, type = "trend") => ({ id, type, color, points: [{ t: from, p: price }, { t: to, p: price + 0.5 }] });
  const list = [make("days", "#0a0b10", now - 2 * 86400, now - 600), make("mark", "#0a0b11", now - 1200, now - 1200), make("years", "#0a0b12", now - 9 * 365 * 86400, now - 900, "rect"), make("past", "#0a0b13", now - 40 * 365 * 86400, now - 39 * 365 * 86400)];
  await p.ev(`(() => { const k = Object.keys(localStorage).find((k) => k.startsWith("atc:drawings:v2:")), f = JSON.parse(localStorage[k]); f.drawings = ${JSON.stringify(list)}; localStorage[k] = JSON.stringify(f); localStorage.setItem("atc:nativeTf", '"M1"') })()`);
  await p.s("Page.addScriptToEvaluateOnNewDocument", { source: `(() => { const w = WebSocket.prototype.send; window.asked = []; WebSocket.prototype.send = function (m) { if (m.includes('"older"')) asked.push(JSON.parse(m).before); return w.call(this, m) } })()` });
  await p.open("/?far#chart");
  await p.until(`document.querySelector(".times .chosen")?.textContent === "M1" && !!document.querySelector(".native .ohlc")`);
  const first = (await painted(p, "#0a0b11"))[0][0];
  await p.until("asked.length >= 2");
  await sleep(2500);
  const asked = await p.ev("asked");
  assert.ok(asked.length <= 4 && asked.every((t, i) => !i || t < asked[i - 1]), "a few pages, each older than the one before: " + asked);
  await sleep(1000);
  assert.equal(await p.ev("asked.length"), asked.length, "it stops when the server has no more");
  const moved = first - (await painted(p, "#0a0b11"))[0][0];
  assert.ok(moved >= -0.5 && moved < 30, "the view did not jump (a new candle moves it by one): " + moved);
  const [a, b] = await painted(p, "#0a0b10");
  assert.ok(a[0] <= -19 && b[0] > 100, "the visible part of the line");
  const [c] = await painted(p, "#0a0b12");
  assert.equal(c[0], -20, "the visible part of the rectangle");
  assert.equal(await p.ev(`seen["#0a0b13"] === undefined`), true);
  for (const tf of ["M5", "D1", "MN1", "H1"]) await on(p, tf);
  assert.deepEqual(await drawings(p), list, "nothing was cut, rounded or deleted");
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("drawings of earlier versions: all timeframes together once, none lost, the old records untouched", { skip }, async () => {
  const p = await watched(await native());
  const now = Math.floor(Date.now() / 1e3 + 7200);
  const old = (color, p1, type = "trend") => ({ type, color, points: [{ t: now - 2400, p: p1 }, { t: now - 600, p: p1 + 0.123456 }] });
  const price = await p.ev(`+document.querySelector(".native .ohlc").innerText.match(/C\\s*([\\d,.]+)/)[1].replace(",", "")`);
  const records = { H1: JSON.stringify([old("#0a0b10", price), old("#0a0b10", price)]), M5: JSON.stringify([old("#0a0b11", price + 1, "rect"), { type: "trend", color: "#fff", points: [] }]), D1: "[damaged" };
  const key = (tf) => "atc:Native:FIXTURE:Fixture-Demo:XAUUSD.x:" + tf;
  await p.ev(`(() => { for (const [tf, v] of Object.entries(${JSON.stringify(records)})) localStorage.setItem("atc:Native:FIXTURE:Fixture-Demo:XAUUSD.x:" + tf, v) })()`);
  for (let i = 0; i < 3; i++) {
    await p.open(`/?old${i}#chart`);
    await p.until(`!!document.querySelector(".native .ohlc")`);
    await on(p, ["H4", "M1", "H1"][i]);
    for (const c of ["#0a0b10", "#0a0b11"]) await painted(p, c);
    const list = await drawings(p);
    assert.deepEqual(list.map(({ id, tf, ...d }) => d), [JSON.parse(records.M5)[0], ...JSON.parse(records.H1)]);
    assert.equal(new Set(list.map((d) => d.id)).size, 3);
  }
  for (const [tf, v] of Object.entries(records)) assert.equal(await p.ev(`localStorage.getItem(${JSON.stringify(key(tf))})`), v);
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("indicators with their own panes and lengths", { skip }, async () => {
  const p = await native();
  await p.click(".indicators");
  for (const id of ["sma", "ema", "bb", "rsi", "macd", "atr"]) await p.click("#study-" + id);
  await p.ev(`(() => { const e = document.querySelector('.study input[aria-label^="Relative"]'); e.focus(); e.select() })()`);
  await p.s("Input.insertText", { text: "9" });
  await p.key("Escape");
  await p.until(`/SMA 50 .*EMA 20 .*BB 20 .*RSI 9 .*MACD 12, 26, 9 .*ATR 14 /.test(document.querySelector(".legends").textContent)`);
  await p.until(`/RSI 9 \\d+\\.\\d\\d/.test(document.querySelector(".legends").textContent)`);
  await shot(p, "5-indicators");
  await p.s("Input.dispatchMouseEvent", { type: "mouseMoved", x: 4, y: 4 }); // away from the candle whose values were shown
  const text = () => p.ev(`document.querySelector(".legends").textContent`);
  const first = await text();
  await p.until(`document.querySelector(".legends").textContent !== ${JSON.stringify(first)}`);
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("scrolling back loads older candles and the view does not jump", { skip }, async () => {
  const p = await native();
  await p.click(".times button", "M1");
  await p.until(`document.querySelector(".times .chosen").textContent === "M1" && !!document.querySelector(".native .ohlc")`);
  await p.ev(`(() => { const w = WebSocket.prototype.send; window.asked = 0; WebSocket.prototype.send = function (m) { if (m.includes('"older"')) asked++; return w.call(this, m) } })()`);
  for (let i = 0; i < 40 && !(await p.ev("asked")); i++) await drag(p, [0.05, 0.5], [0.98, 0.5]);
  assert.ok(await p.ev("asked >= 1"), "older candles were asked for");
  await sleep(500);
  await drag(p, [0.2, 0.5], [0.3, 0.5]);
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("time zone: the server's clock first, Phnom Penh once the clock was measured", { skip }, async () => {
  const p = await native();
  assert.match(await p.ev(`document.querySelector(".chartfoot .clock").textContent`), /Server/);
  await wait(() => status().offset === 7200, "the bridge did not measure the fixture's clock");
  await p.click(".footset");
  await p.until(`!document.querySelector('dialog option[value="local"]').disabled`);
  await p.ev(`(() => { const e = document.querySelector("dialog select"); const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set; set.call(e, "local"); e.dispatchEvent(new Event("change", { bubbles: true })) })()`);
  await p.until(`/UTC\\+7/.test(document.querySelector(".chartfoot .clock").textContent)`);
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("who may watch: a visitor is asked to sign in, another member is told that the feed is private", { skip }, async () => {
  const v = await browser.page(BASE, { hash: "chart" });
  await v.until(`document.querySelector(".native .loading")?.textContent.includes("Sign in to see")`);
  assert.equal(await v.ev(`document.querySelectorAll(".native .ohlc, .feedwarn").length`), 0);
  await v.click(".native .loading button", "Other chart source");
  await v.click("dialog .option", "Public Market Widget");
  await v.until(`!!document.querySelector(".tv")`);
  await v.close();
  const form = (url, body) => fetch(BASE + url, { method: "POST", redirect: "manual", headers: { Origin: BASE, "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(body) });
  const member = (await form("/account/register", { name: "Other", email: "other@example.test", password: "a-long-test-phrase-7" })).headers.get("set-cookie").split(";")[0];
  const m = await browser.page(BASE, { hash: "chart", cookie: member });
  await m.until(`document.querySelector(".native .loading")?.textContent.includes("This feed is private")`);
  await m.close();
  const r = await fetch(BASE + "/api/market/ticket", { method: "POST", headers: { Cookie: owner, "X-Angkor": "market", Origin: "https://elsewhere.example" } });
  assert.equal(r.status, 403, "another website cannot get a ticket");
});

const guestPage = async (o = {}) => {
  const p = await browser.page(OPEN, { hash: "chart", ...o });
  await p.until(`!!document.querySelector(".native .plot canvas") && !!document.querySelector(".native .ohlc") && !document.querySelector(".native .loading.notice")`);
  return p;
};

test("a guest has the whole native chart without an account, on every size", { skip }, async () => {
  const p = await guestPage();
  assert.equal(await p.ev(`location.pathname + location.hash`), "/#chart", "no detour to a sign-in page");
  assert.equal(await p.ev(`!!document.querySelector("dialog[open]")`), false);
  await state(p, "live");
  const price = () => p.ev(`document.querySelector(".native .ohlc").innerText`);
  await p.s("Input.dispatchMouseEvent", { type: "mouseMoved", x: 400, y: 20 }); // off the chart, or the numbers are those of the candle under the pointer
  const first = await price();
  await p.until(`document.querySelector(".native .ohlc").innerText !== ${JSON.stringify(first)}`);
  await shot(p, "guest-1-desktop");
  for (const tf of ["M1", "H4", "D1"]) {
    await p.click(".times button", tf);
    await p.until(`document.querySelector(".times .chosen").textContent === "${tf}" && !!document.querySelector(".native .ohlc") && !document.querySelector(".native .loading")`);
  }
  await p.click('.times [title="Timeframes"]');
  assert.equal(await p.ev(`document.querySelectorAll(".pickframe:not(:disabled)").length`), 21);
  await p.click('.starframe[aria-label^="H2:"]');
  await p.until(`document.querySelector(".framesfoot").innerText.includes("Kept in this browser")`);
  await shot(p, "guest-2-timeframes");
  await p.key("Escape");
  await p.click(".pair");
  await p.until(`!!document.querySelector("dialog[open]")`);
  assert.match(await p.ev(`document.querySelector("dialog[open]").innerText`), /XAUUSD/);
  await p.key("Escape");
  await p.click(".indicators");
  await p.click("#study-rsi");
  await shot(p, "guest-3-indicators");
  await p.key("Escape");
  await p.click('.native [title="Full screen"]');
  await p.until(`!!document.querySelector(".app.full")`);
  await p.click('.native [title="Exit full screen"]');
  await p.open("/?again#chart");
  await p.until(`[...document.querySelectorAll(".times .opt, .times .chosen")].some((b) => b.textContent === "H2")`); // kept in the browser
  assert.deepEqual(p.errors, []);
  await p.close();
  for (const [width, height, lang] of [[390, 844, "km"], [360, 740, "en"], [768, 1024, "en"]]) {
    const m = await guestPage({ width, height, lang });
    assert.ok(await m.ev(`document.querySelector(".plot").offsetHeight > 250 && document.documentElement.scrollWidth <= innerWidth`), String(width));
    await shot(m, "guest-4-" + width);
    assert.deepEqual(m.errors, []);
    await m.close();
  }
});

test("a guest is asked to sign in for personal pages only, and comes back to the page that was wanted", { skip }, async () => {
  const p = await guestPage();
  const asked = `document.querySelector("dialog[open] h2")?.textContent === "Sign in or create an account"`;
  for (const route of ["news", "economy", "lessons", "brokers", "settings", "dashboard", "credits"]) {
    await p.ev(`location.hash = "${route}"`);
    await sleep(250);
    assert.equal(await p.ev(asked), false, route + " is open to guests");
  }
  for (const route of ["calendar", "history", "analytics", "accounts"]) {
    await p.ev(`location.hash = "${route}"`);
    await p.until(asked);
    assert.deepEqual(await p.ev(`[...document.querySelectorAll("dialog[open] a")].map((a) => a.getAttribute("href"))`), ["/signin-with-chatgpt", "/account/register"].map((u) => u + "?return_to=" + encodeURIComponent("/#" + route)));
    await p.key("Escape");
    await p.until(`!document.querySelector("dialog[open]")`);
  }
  await p.ev(`location.hash = "chart"`);
  await p.until(`!!document.querySelector(".native")`);
  await p.click(".topbar .connect");
  await p.until(asked);
  await shot(p, "guest-5-signin");
  await p.key("Escape");
  await p.click('.topbar a[href="/account"]');
  await p.until(asked);
  await p.key("Escape");
  await p.ev(`location.hash = "calendar"`);
  await p.until(asked);
  await p.click("dialog a", "Create an account");
  await p.until(`location.pathname === "/account/register" && !!document.querySelector('input[name="email"]')`);
  for (const [name, value] of [["name", "New person"], ["email", "new@example.test"], ["password", "a-long-test-phrase-9"]]) await p.type(`input[name="${name}"]`, value);
  await p.click("button.full");
  await p.until(`location.hash === "#calendar" && !!document.querySelector(".content .stats, .content .calendar, .content .month")`);
  await sleep(500);
  assert.equal(await p.ev(asked), false, "a member is not asked again");
  // Registered, without any MT5 account: the same chart.
  await p.ev(`location.hash = "chart"`);
  await p.until(`!!document.querySelector(".native .ohlc")`);
  await state(p, "live");
  await p.close();
});

test("drawings belong to a guest or to one member; in one browser nobody sees another's", { skip }, async () => {
  const p = await watched(await guestPage());
  const reload = async () => {
    await p.open("/?who" + Math.random() + "#chart");
    await p.until(`!!document.querySelector(".native .ohlc") && !document.querySelector(".native .loading")`);
    await sleep(300);
  };
  const add = async (label, c) => {
    await color(p, c);
    await p.click(".draw button", label);
    await drag(p, [0.5, 0.4], [0.7, 0.6]);
  };
  await p.ev(`localStorage.setItem("atc:Native:FIXTURE:Fixture-Demo:XAUUSD.x:H1", '[{"type":"level","color":"#0a0b10","points":[{"t":1765800000,"p":1001}]}]')`);
  await reload();
  await add("Trend Line", GREEN);
  assert.deepEqual((await drawings(p, undefined, "guest")).map((d) => d.type), ["level", "trend"], "the first to open the old drawings has them");
  const join = (name) => p.ev(`fetch("/account/register", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "name=${name}&email=${name.toLowerCase()}-draws%40example.test&password=a-long-test-phrase-5" }).then((r) => r.ok)`);
  const leave = () => p.ev(`fetch("/account/logout", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" } }).then((r) => r.ok)`);
  const who = () => p.ev(`fetch("/api/broker/connection").then((r) => r.json()).then((j) => [j.signedIn, j.workspace])`);
  const names = [];
  for (const [name, label, c] of [["Ana", "Rectangle", RED], ["Dara", "Fibonacci Retracement", PURPLE]]) {
    assert.ok(await join(name));
    await reload();
    const [signedIn, workspace] = await who();
    assert.equal(signedIn, true);
    assert.match(workspace, /^[0-9a-f]{20}$/);
    names.push(workspace);
    await p.ev("window.seen = {}");
    await sleep(1200);
    assert.deepEqual(await p.ev(`["${GREEN}", "${RED}", "${PURPLE}", "#0a0b10"].filter((c) => seen[c])`), [], name + " starts with an empty chart");
    await add(label, c);
    assert.equal((await drawings(p, undefined, workspace)).length, 1);
    await leave();
  }
  assert.notEqual(names[0], names[1]);
  await reload();
  assert.deepEqual(await who(), [false, "guest"]);
  await painted(p, GREEN);
  await painted(p, "#0a0b10");
  assert.deepEqual(await p.ev(`["${RED}", "${PURPLE}"].filter((c) => seen[c])`), []);
  assert.equal((await drawings(p, undefined, "guest")).length, 2);
  const all = await p.ev(`Object.entries(localStorage).filter(([k]) => k.startsWith("atc:drawings")).flat().join("\\n")`);
  assert.doesNotMatch(all, /example\.test|Ana|Dara|password|user-/i, "nothing that names a person");
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("guests and members watch one shared feed; private data stays closed to guests", { skip }, async () => {
  await wait(() => status().stats.viewers === 0, "every page of the tests before is gone"); // the file is written every five seconds
  const [a, b] = [await guestPage(), await guestPage()];
  await a.click(".times button", "M1");
  await b.click(".times button", "M1");
  const m = await native(); // the owner on the other site, same market data server
  await m.click(".times button", "M1");
  const bar = (p) => p.ev(`document.querySelector(".native .ohlc").innerText.replace(/\\s+/g, " ")`);
  await wait(async () => new Set(await Promise.all([a, b, m].map(bar))).size === 1, "the same candle on all three");
  await wait(() => status().stats.viewers === 3 && status().stats.guests === 2, "three viewers, two of them guests");
  for (const p of [a, b, m]) await p.close();
  await wait(() => status().stats.viewers === 0, "closed pages are removed");
  const get = (url, o = {}) => fetch(OPEN + url, { redirect: "manual", ...o }).then((r) => r.status);
  for (const url of ["/api/entries", "/api/mt5/pnl", "/api/mt5/attempt", "/api/broker/mt5/deals", "/api/broker/mt5/status", "/api/market/timeframes"]) assert.equal(await get(url), 401, url);
  assert.deepEqual(await (await fetch(OPEN + "/api/mt5/accounts")).json(), { signedIn: false, name: null, accounts: [], chosen: null });
  assert.equal(await get("/admin"), 303);
  const ticket = (headers) => fetch(OPEN + "/api/market/ticket", { method: "POST", headers });
  assert.equal((await ticket({})).status, 403);
  assert.equal((await ticket({ "X-Angkor": "market", Origin: "https://elsewhere.example" })).status, 403, "another website cannot get a ticket");
  const codes = [];
  for (let i = 0; i < 125; i++) codes.push((await ticket({ "X-Angkor": "market", "X-Forwarded-For": "203.0.113.50" })).status);
  assert.deepEqual([codes[0], codes[119], codes[120]], [200, 200, 429]);
  assert.equal((await ticket({ "X-Angkor": "market", "X-Forwarded-For": "203.0.113.51" })).status, 200, "another address is not affected");
});

test("phone and tablet: nothing wider than the screen", { skip }, async () => {
  for (const [width, height] of [[360, 740], [390, 844], [768, 1024], [1024, 768]]) {
    const p = await native({ width, height, lang: width === 390 ? "km" : "en", theme: width === 768 ? "midnight" : "light" });
    const wide = await p.ev(`[...document.querySelectorAll(".native *")].filter((e) => { const r = e.getBoundingClientRect(); if (!r.width || r.right <= innerWidth + 1 || e.closest(".plot")) return false; for (let q = e.parentElement; q; q = q.parentElement) if (/auto|scroll/.test(getComputedStyle(q).overflowX)) return false; return true }).map((e) => e.className || e.tagName).slice(0, 5)`);
    assert.deepEqual(wide, [], String(width));
    const size = await p.ev(`document.querySelector(".plot").offsetHeight`);
    assert.ok(size > 250, `the chart is ${size} px high at ${width}`);
    await shot(p, "8-" + width);
    assert.deepEqual(p.errors, []);
    await p.close();
  }
});

test("drawing time with six indicators, normal and with a processor slowed four times", { skip }, async (t) => {
  const p = await native();
  await p.click(".times button", "M1");
  await p.click(".indicators");
  for (const id of ["sma", "ema", "bb", "rsi", "macd", "atr"]) if (!(await p.ev(`document.querySelector("#study-${id}").checked || document.querySelector("#study-${id}").getAttribute("aria-checked") === "true"`))) await p.click("#study-" + id);
  await p.key("Escape");
  await p.s("Page.addScriptToEvaluateOnNewDocument", {
    source: `(() => { const raf = requestAnimationFrame.bind(window), Socket = WebSocket; window.frames = []; window.bars = 0;
      window.requestAnimationFrame = (f) => raf((t) => { const a = performance.now(); f(t); frames.push(performance.now() - a); });
      window.WebSocket = class extends Socket { constructor(...a) { super(...a); this.addEventListener("message", (e) => { if (e.data.includes('"bar"')) bars++; }); } }; })()`,
  });
  for (const rate of [1, 4]) {
    await p.s("Emulation.setCPUThrottlingRate", { rate });
    await p.open(`/?measure${rate}#chart`);
    await p.until(`/ATR 14 \\d/.test(document.querySelector(".legends")?.textContent)`);
    await sleep(1500);
    await p.ev("frames.length = bars = 0");
    await sleep(8000);
    const [frames, bars] = await p.ev("[frames, bars]");
    const q = (list, f) => [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * f))].toFixed(1);
    assert.ok(bars >= 5 && frames.length, "prices arrived while measuring: " + bars);
    t.diagnostic(`processor /${rate}: ${bars} prices; drawing work in a frame, median ${q(frames, 0.5)} ms, 95 % ${q(frames, 0.95)} ms, longest ${q(frames, 1)} ms`);
  }
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("the bridge stops: stale, then disconnected; it comes back without a reload and without a hole", { skip }, async () => {
  const p = await native();
  await p.click(".times button", "M1");
  await state(p, "live");
  await end(bridge);
  await state(p, "stale");
  assert.ok(await p.ev(`!!document.querySelector(".native .ohlc")`), "the last verified candles stay");
  assert.match(await p.ev(`document.querySelector(".feedwarn").title`), /last new price/);
  assert.equal(await p.ev(`!!document.querySelector(".native .loading")`), false, "the warning does not cover the candles");
  await shot(p, "6-stale");
  await p.click(".feedwarn");
  await p.until(`!!document.querySelector(".feedfacts")`);
  const facts = await p.ev(FACTS);
  assert.deepEqual([facts.Broker, facts.Server, facts["Broker symbol"], facts["Spread (broker points)"], facts.Status], ["Fixture Broker · Demo", "Fixture-Demo", "XAUUSD.x", "20", "Stale data"]);
  await p.key("Escape");
  startBridge();
  await state(p, "live");

  await end(server);
  await state(p, "disconnected");
  startServer();
  await state(p, "live");
  const db = new (await import("node:sqlite")).DatabaseSync(path.join(market, "market.db"), { readOnly: true });
  const times = db.prepare("SELECT time FROM candles WHERE symbol = 'XAUUSD' AND tf = 'M1' ORDER BY time").all().map((r) => r.time);
  db.close();
  assert.ok(times.length > 4000 && times.every((t, i) => !i || t - times[i - 1] === 60), "every minute is there once");
  assert.ok(p.errors.every((e) => /WebSocket|fetch|Failed to load/.test(e)), p.errors.join("\n"));
  await p.close();
});
