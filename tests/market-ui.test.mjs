// The native chart in a real browser: production build + market data server + the bridge program with an invented MT5.
// FIXTURE ONLY: a pass here is NOT evidence of a broker connection or of real prices.
// Run:  ATC_MARKET_PORT=3121 npm run build   then   npm run test:market-ui
// The build fixes the port, so a market data server that is in use (3020) is never touched.
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, afterEach, before, test } from "node:test";
import { chrome, launch, sleep } from "./browser.mjs";
import { SECRET } from "./market-fixture.mjs";
import { TOOLS } from "../lib/draw/tools.ts";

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
const pages = []; // opened by the test that runs now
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
/** A short video from recorded frames, each shown as long as it was on the screen (only with ATC_SHOTS; needs ffmpeg). */
const video = async (frames, name) => {
  if (!SHOTS || !frames?.length) return;
  const dir = path.join(SHOTS, name + "-frames");
  mkdirSync(dir, { recursive: true });
  const list = frames.map((f, i) => {
    writeFileSync(path.join(dir, i + ".jpg"), Buffer.from(f.data, "base64"));
    const seconds = Math.min(2, Math.max(0.02, (frames[i + 1]?.t ?? f.t + 1) - f.t));
    return `file '${i}.jpg'\nduration ${seconds.toFixed(3)}`;
  });
  writeFileSync(path.join(dir, "list.txt"), list.join("\n") + `\nfile '${frames.length - 1}.jpg'\n`);
  const args = ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", "list.txt", "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2,fps=30", "-pix_fmt", "yuv420p", "-movflags", "+faststart", path.resolve(SHOTS, name + ".mp4")];
  const r = spawnSync("ffmpeg", args, { cwd: dir, encoding: "utf8" });
  if (r.status !== 0) console.log("no video: ffmpeg " + (r.error?.message ?? r.stderr));
  rmSync(dir, { recursive: true, force: true });
};
const shot = async (p, name) => {
  if (!SHOTS) return;
  await sleep(500);
  const { data } = await p.s("Page.captureScreenshot", { format: "jpeg", quality: 88 });
  mkdirSync(SHOTS, { recursive: true });
  writeFileSync(path.join(SHOTS, name + ".jpg"), Buffer.from(data, "base64"));
};
const open = (o = {}) => browser.page(BASE, { cookie: owner, hash: "chart", ...o });
/** Drawings, the tool settings (magnet, cursor, ...) and the chart workspace (timeframe, indicators, ...) follow the account. A test that opens a new page begins with none and with the usual ones. */
const clean = async () => {
  const db = new (await import("node:sqlite")).DatabaseSync(path.join(dir, "site.db"));
  for (const sql of ["DELETE FROM chart_drawings", "DELETE FROM user_settings WHERE key IN ('chart-tools', 'chart-desk')"]) {
    try {
      db.exec(sql);
    } catch {} // the tables are made on the first request
  }
  db.close();
};
const native = async (o) => {
  if (!o?.beside) await clean();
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
/** Chooses a drawing tool from the list of its group, as a person does. `press`: how a button is pressed. */
async function pick(p, name, press = p.click) {
  const { group } = Object.values(TOOLS).find((x) => x.en === name || x.km === name);
  await press(`.draw [data-group="${group}"]`);
  await press(`.toolmenu [role="menuitemradio"]`, name);
  await p.until(`!document.querySelector(".toolmenu:not(.leaving)")`);
}
/** The drawings of a symbol as this browser keeps them, for whoever is (or was last) at the chart. */
const KEPT = (symbol = "XAUUSD.x", who = "") => `(JSON.parse(Object.entries(localStorage).find(([k]) => k.startsWith("atc:drawings:v2:${who}") && k.endsWith(":${symbol}"))?.[1] || "{}").drawings || [])`;
const drawings = (p, symbol, who) => p.ev(KEPT(symbol, who));
/** What lies over the label that says the prices are invented. It must stay readable, so the answer must be empty. */
const COVERED = `(() => { const f = document.querySelector(".fixture"); if (!f) return ["no FIXTURE label"]; const a = f.getBoundingClientRect();
  return [...document.querySelectorAll(".toolhint, .drawbar:not(.leaving), .unseen")].filter((e) => { const b = e.getBoundingClientRect(); return b.width && b.left < a.right && b.right > a.left && b.top < a.bottom && b.bottom > a.top }).map((e) => e.className) })()`;
/** Goes to a timeframe and waits until its candles are on screen. */
async function on(p, tf) {
  await p.click('.times [title="Timeframes"]');
  await p.click("dialog .pickframe", tf);
  await p.until(`document.querySelector(".times .chosen")?.textContent === "${tf}" && !!document.querySelector(".native .ohlc") && !document.querySelector(".native .loading, dialog[open]")`);
  await p.ev("window.seen = {}");
}
/** Writes down what the drawing layer really paints, by colour: the ends of a line, the corners of a box, the place of a text. */
const WATCH = `(() => { const c = CanvasRenderingContext2D.prototype; let path = []; window.seen = {};
  for (const n of ["beginPath", "moveTo", "lineTo", "ellipse", "stroke", "strokeRect", "fillText"]) { const f = c[n]; c[n] = function (...a) {
    if (n === "beginPath") path = [];
    else if (n === "moveTo" || n === "lineTo") path.push(a);
    else if (n === "ellipse") path.push([a[0] - a[2], a[1] - a[3]], [a[0] + a[2], a[1] + a[3]]);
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
  await pick(p, "Vertical Line");
  await press(p, [x, y]);
  await pick(p, "Horizontal Line");
  await press(p, [x, y]);
  const [v, h] = (await drawings(p)).slice(-2);
  for (let i = 0; i < 2; i++) await p.click('.edits [title="Undo"]');
  assert.equal(JSON.stringify(await drawings(p)), before, "undo takes back only the two lines");
  return { t: v.points[0].t, p: h.points[0].p };
}
const SECONDS = { M1: 60, M2: 120, M3: 180, M4: 240, M5: 300, M6: 360, M10: 600, M12: 720, M15: 900, M20: 1200, M30: 1800, H1: 3600, H2: 7200, H3: 10800, H4: 14400, H6: 21600, H8: 28800, H12: 43200, D1: 86400, W1: 604800, MN1: 2592000 };
/** The painted point is at the saved time (the candle beside it) and the saved price (within two pixels). */
async function matches(p, tf, at, point, what) {
  const height = await p.ev(`document.querySelector(".plot tr td:nth-child(2) canvas").clientHeight`);
  if (at[1] < 0 || at[1] > height) {
    // The invented price has moved on, so on this timeframe the point lies above or below the screen: it must be on that side.
    const edge = await ask(p, [at[0], at[1] < 0 ? 2 : height - 2]);
    assert.ok(Math.abs(edge.t - point.t) <= SECONDS[tf] * 0.7 && (at[1] < 0 ? point.p > edge.p : point.p < edge.p), `${what} on ${tf}: outside the screen on the wrong side: ${JSON.stringify({ at, height, edge, point })}`);
    return;
  }
  const [a, b] = [await ask(p, at), await ask(p, [at[0], at[1] + 20])];
  assert.ok(Math.abs(a.t - point.t) <= SECONDS[tf] * 0.7, `${what} on ${tf}: painted at ${a.t}, saved ${point.t}`);
  assert.ok(Math.abs(a.p - point.p) <= Math.abs(b.p - a.p) / 10, `${what} on ${tf}: painted at ${a.p}, saved ${point.p}`);
}
/** The same for a drawing on screen. Between reading the picture and asking the chart a minute can end or a price can move the scale: then both are done again. */
async function stands(p, tf, color, n, point, what) {
  for (let i = 0; ; i++) {
    try {
      return await matches(p, tf, (await painted(p, color)).at(n), point, what);
    } catch (e) {
      if (i === 2) throw e;
    }
  }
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
  await pick(p, "Rectangle");
  await press(p, [first, height * 0.25], [end, height * 0.55]);
  await color(p, GREEN); // the rectangle is selected: this gives it the colour too
  await p.click('.edits [title="Undo"]');
  await p.click(".draw button", "Magnet");
  await pick(p, "Trend Line");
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
  const page = browser.page;
  browser.page = async (...o) => {
    const p = await page(...o);
    pages.push(p);
    return p;
  };
});
// A test that fails leaves its page open. That page would still send its last drawing to the account, into the next test, and count as a viewer.
afterEach(async () => {
  for (const p of pages.splice(0)) await p.close();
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
const pickSource = async (p, name) => {
  await p.ev(`location.hash = "settings"`);
  await p.click(".settings .option", "Chart source");
  await p.click("dialog .option", name);
  await p.ev(`location.hash = "chart"`);
};

test("the native chart comes first; the widget is a choice in Settings, and a choice is kept", { skip }, async () => {
  const p = await open();
  await p.until(`!!document.querySelector(".native") && !document.querySelector(".tv, .tv iframe")`);
  await pickSource(p, "Public Market Widget");
  await p.until(`!!document.querySelector(".tv iframe") && !document.querySelector(".native")`);
  await p.open("/?again#chart");
  await p.until(`!!document.querySelector(".tv") && !document.querySelector(".native")`);
  await pickSource(p, "Native Chart");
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
  const labels = { en: ["Volume", "Timezone", "Keyboard shortcuts", "Save PNG", "Reset view"], km: ["បរិមាណ (Volume)", "តំបន់ពេលវេលា", "គ្រាប់ចុចរហ័ស", "រក្សាទុក PNG", "កំណត់ទិដ្ឋភាពឡើងវិញ"] };
  for (const [lang, width, height] of [["en", 1440, 900], ["km", 1440, 900], ["en", 390, 844], ["km", 390, 844], ["km", 360, 740]]) {
    const p = await native({ lang, width, height });
    await p.until(`!!document.querySelector(".legends [title]")`); // live: the server clock is known, so both timezones can be chosen
    await p.click(".config");
    assert.deepEqual(await p.ev(`[...document.querySelectorAll("dialog .chartset span")].map((e) => e.textContent)`), labels[lang]);
    assert.deepEqual(await p.ev(`[document.querySelectorAll("dialog button").length, document.querySelectorAll("dialog input").length, document.querySelectorAll("dialog select").length, document.querySelectorAll("dialog a, dialog p, dialog small").length, document.querySelectorAll("dialog .chartset svg").length]`), [8, 1, 1, 0, 5], "four sections, and what was there before");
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
  const member = (await form("/account/register", { name: "Stars", email: "stars@example.test", password: "a-long-test-phrase-8", confirm: "a-long-test-phrase-8" })).headers.get("set-cookie").split(";")[0];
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
    await pick(p, label);
    await drag(p, from, to);
  }
  await pick(p, "Text");
  await drag(p, [0.3, 0.12], [0.3, 0.12]);
  await p.type('dialog textarea[name="txt"]', "Note");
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
  await pick(p, "Trend Line");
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
    const line = await painted(p, GREEN);
    await stands(p, tf, GREEN, -1, trend.points[1], "end of the trend line");
    await stands(p, tf, RED, 1, rect.points[1], "corner of the rectangle");
    if (["M30", "H4", "D1", "H1"].includes(tf)) {
      await stands(p, tf, GREEN, 0, trend.points[0], "start of the trend line");
      await stands(p, tf, RED, 0, rect.points[0], "first corner of the rectangle");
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
  await pick(p, "Horizontal Line");
  await drag(p, [0.5, 0.5], [0.5, 0.5]);
  const now = Math.floor(Date.now() / 1e3 + 7200);
  const [from, to] = [now - 2400, now - 600]; // on M1 both ends are on screen
  await p.s("Input.dispatchMouseEvent", { type: "mouseMoved", x: 400, y: 20 }); // off the chart, or the price is that of the candle under the pointer
  await sleep(1200); // the next price has come
  const price = await p.ev(`+document.querySelector(".native .ohlc").innerText.match(/C\\s*([\\d,.]+)/)[1].replace(",", "")`);
  const points = [{ t: from, p: price + 1 }, { t: to, p: price - 1 }];
  const tools = ["trend", "ray", "arrow", "level", "vline", "fib", "rect", "measure", "text", "brush", "channel", "ellipse", "circle"].map((type, i) => ({ id: "t" + i, type, color: "#0a0b" + (16 + i).toString(16), points: ["level", "vline", "text"].includes(type) ? points.slice(0, 1) : type === "brush" ? [points[0], { t: from + 777, p: price }, points[1]] : type === "channel" ? [...points, { t: from, p: price + 2 }] : points, ...(type === "text" && { text: "Note" }) }));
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
  await pick(p, "Horizontal Line");
  await drag(p, [0.5, 0.5], [0.5, 0.5]);
  assert.deepEqual([(await drawings(p, "EURUSD.x")).length, (await drawings(p)).length], [1, 2]);
  await symbol("XAUUSD.x");
  await painted(p, GREEN);
  assert.deepEqual(await drawings(p), [rect, trend]);

  const q = await watched(await native({ beside: p }));
  await on(q, "H4");
  await painted(q, GREEN);
  await pick(q, "Horizontal Line");
  await drag(q, [0.5, 0.3], [0.5, 0.3]);
  await p.s("Page.bringToFront"); // a browser does not paint a tab that lies behind another one
  await color(p, PURPLE);
  await pick(p, "Vertical Line");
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
  await on(p, "M1"); // the timeframe the drawings are looked at on below, so their price is on screen
  await pick(p, "Horizontal Line");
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

// ---------- customization: drawing styles and texts, candles, appearance ----------
const KEPT_LOOK = (who = "") => `(JSON.parse(Object.entries(localStorage).find(([k]) => k.startsWith("atc:look:${who}"))?.[1] || "{}").look)`;
/** Writes down what is painted: words with their font, colour, place and angle; and by colour the width, dashes and ends of lines, and filled boxes. */
const PAINT = `(() => { const c = CanvasRenderingContext2D.prototype; window.words = {}; window.lines = {}; window.ends = {}; window.fills = {};
  const { beginPath, moveTo, lineTo, fillText, stroke, strokeRect, fillRect } = c; let path = [];
  c.beginPath = function () { path = []; return beginPath.call(this) };
  c.moveTo = function (x, y) { path.push([x, y]); return moveTo.call(this, x, y) };
  c.lineTo = function (x, y) { path.push([x, y]); return lineTo.call(this, x, y) };
  c.fillText = function (s, x, y) { const m = this.getTransform(); words[s] = { font: this.font, color: this.fillStyle, x: m.e + x * m.a + y * m.c, y: m.f + x * m.b + y * m.d, angle: Math.atan2(m.b, m.a), opacity: this.globalAlpha, align: this.textAlign }; return fillText.apply(this, arguments) };
  const note = (t) => (lines[t.strokeStyle] = { width: t.lineWidth, dash: t.getLineDash(), opacity: t.globalAlpha });
  c.stroke = function () { if (path.length > 1) { note(this); ends[this.strokeStyle] = path.slice() } return stroke.apply(this, arguments) };
  c.strokeRect = function () { note(this); return strokeRect.apply(this, arguments) };
  c.fillRect = function (...a) { fills[this.fillStyle] = a; return fillRect.apply(this, a) }; })()`;
const custom = async (p) => {
  await p.s("Page.addScriptToEvaluateOnNewDocument", { source: PAINT });
  return watched(p);
};
/** Forgets what was painted and asks for a new picture. Behind an open dialog the next price brings it. */
const repaint = async (p) => {
  await p.ev("words = {}, lines = {}, ends = {}, fills = {}, seen = {}");
  const r = await p.ev(`(() => { const r = document.querySelector(".plot").getBoundingClientRect(); return [r.x, r.y] })()`);
  await p.s("Input.dispatchMouseEvent", { type: "mouseMoved", x: r[0] + 30 + Math.random() * 9, y: r[1] + 60 });
  await sleep(120);
};
const said = async (p, text) => {
  await repaint(p);
  return p.until(`words[${JSON.stringify(text)}]`, 8000);
};
/** The ends of the line with this colour, on screen. */
const lineAt = async (p, c) => {
  await repaint(p);
  return p.until(`ends["${c}"]`, 8000);
};
const halfway = ([a, b]) => [(Math.max(0, a[0]) + b[0]) / 2, (a[1] + b[1]) / 2];
const section = (p, name) => p.click("dialog .settabs button", name);
const swatch = async (p, label, c) => {
  await p.click(`dialog .swatch[aria-label="${label}"]`);
  await p.type('dialog [aria-label="HEX"]', c);
  await p.click(`dialog .swatch[aria-label="${label}"]`);
};
const fill = (p, find, value, type = "HTMLInputElement") =>
  p.ev(`(() => { const e = ${find}; Object.getOwnPropertyDescriptor(${type}.prototype, "value").set.call(e, ${JSON.stringify(String(value))}); e.dispatchEvent(new Event("input", { bubbles: true })) })()`);
const range = (p, label, v) => fill(p, `[...document.querySelectorAll("dialog .setrange")].find((x) => x.textContent.includes("${label}")).querySelector("input")`, v);
const select = (p, label, v) =>
  p.ev(`(() => { const e = document.querySelector('dialog select[aria-label="${label}"]'); e.value = "${v}"; e.dispatchEvent(new Event("change", { bubbles: true })) })()`);
const closed = (p) => p.until(`!document.querySelector("dialog[open]")`);
const done = async (p) => {
  await p.click("dialog .primary");
  await closed(p);
};
const twice = async (p, at) => {
  await press(p, at);
  await press(p, at);
  await p.until(`!!document.querySelector("dialog.side .setlist")`);
};
const tabsOf = (p) => p.ev(`[...document.querySelectorAll("dialog .settabs button")].map((b) => b.textContent).join()`);
const away = (p) => p.s("Input.dispatchMouseEvent", { type: "mouseMoved", x: 400, y: 20 });

test("a trend line: opened with two clicks; colour, width, dashes, opacity and its own words, the same on every timeframe", { skip }, async () => {
  const p = await custom(await native());
  const { rect, trend } = await twoDrawings(p);
  await p.ev(`(() => { const W = WebSocket; window.sockets = 0; window.WebSocket = class extends W { constructor(...a) { super(...a); sockets++ } } })()`);
  await twice(p, halfway(await lineAt(p, GREEN)));
  assert.equal(await p.ev(`document.querySelector("dialog h2").textContent`), "Trend Line");
  assert.equal(await tabsOf(p), "Style,Text,Coordinates,Visibility,Presets");
  assert.equal(await p.ev(`document.querySelector("dialog").innerText.includes("Fill")`), false, "a line has no fill");
  await swatch(p, "Line color", "#0A0B21");
  await p.click('dialog .segments[aria-label="Width"] button', "4");
  await p.click('dialog .segments[aria-label="Line style"] button:nth-child(2)');
  await range(p, "Drawing opacity", 80);
  await repaint(p);
  const BLUE = "#0a0b21";
  const dashed = { width: 4, dash: [12, 11], opacity: 0.8 };
  assert.deepEqual(await p.until(`lines["${BLUE}"]`), dashed, "on the chart while the dialog is open");
  assert.deepEqual(await drawings(p), [rect, trend], "not saved yet");
  await shot(p, "c1-style");
  await section(p, "Text");
  await p.type("dialog textarea", "Support");
  await swatch(p, "Text color", "#c2185b");
  await select(p, "Font size", "18");
  await p.click('dialog .ic[aria-label="Bold"]');
  await p.click('dialog .ic[aria-label="Italic"]');
  let w = await said(p, "Support");
  assert.deepEqual([w.color, /italic (700|bold) 18px/.test(w.font), w.align], ["#c2185b", true, "center"], w.font);
  await shot(p, "c2-text");
  await done(p);
  const look = { style: { width: 4, dash: "dashed", opacity: 0.8 }, label: { color: "#c2185b", size: 18, bold: true, italic: true }, text: "Support" };
  // `edited` is the moment of the change, so only it may be new.
  const [, now] = await drawings(p);
  assert.deepEqual(await drawings(p), [rect, { ...trend, color: BLUE, ...look, edited: now.edited }], "the anchors are untouched");
  assert.ok(now.edited >= trend.edited);
  await away(p);
  await shot(p, "c3-trend-text");

  // Above, on and below the line.
  const places = {};
  for (const v of ["Above", "On line", "Below"]) {
    await p.click('.drawbar [aria-label="Settings"]');
    await section(p, "Text");
    await p.click('dialog .segments[aria-label="Vertical"] button', v);
    places[v] = (await said(p, "Support")).y;
    await done(p);
  }
  assert.ok(places.Above < places["On line"] && places["On line"] < places.Below, JSON.stringify(places));
  for (let i = 0; i < 2; i++) await p.click('.edits [title="Undo"]');
  assert.deepEqual((await drawings(p))[1].label, { ...look.label, v: "top" }, "each visit of the dialog is one step");

  // It is moved and one end is dragged: the words go along.
  const line = (await drawings(p))[1];
  w = await said(p, "Support");
  const at = await lineAt(p, BLUE);
  await press(p, halfway(at), [halfway(at)[0], halfway(at)[1] - 50]);
  const up = await said(p, "Support");
  assert.ok(Math.abs(w.y - up.y - 50) <= 2 && Math.abs(up.x - w.x) <= 2, "moved with the line: " + JSON.stringify([w, up]));
  const [, end] = await lineAt(p, BLUE);
  await press(p, end, [end[0], end[1] + 90]);
  const turned = await said(p, "Support");
  assert.ok(turned.angle > up.angle + 0.05, "turned with the line");
  const edited = (await drawings(p))[1];
  assert.deepEqual([edited.id, edited.style, edited.text, edited.points.map((q) => q.t)], [line.id, line.style, "Support", line.points.map((q) => q.t)]);

  const saved = JSON.stringify(await drawings(p));
  for (const tf of ["M15", "M30", "H1", "H4", "D1"]) {
    await on(p, tf);
    const s = await said(p, "Support");
    assert.deepEqual([s.color, /italic (700|bold) 18px/.test(s.font), s.opacity], ["#c2185b", true, 0.8], tf);
    assert.deepEqual(await p.ev(`lines["${BLUE}"]`), dashed, tf);
    if (tf === "M30") await shot(p, "c3-trend-text-M30");
  }
  assert.equal(JSON.stringify(await drawings(p)), saved, "a change of timeframe changes nothing");
  assert.equal(await p.ev("sockets"), 0, "the price stream was never opened again");
  await on(p, "H1");
  await p.open("/?again#chart");
  await p.until(`!!document.querySelector(".native .ohlc")`);
  await said(p, "Support");
  assert.equal(JSON.stringify(await drawings(p)), saved, "found again after a reload");
  assert.equal(await p.ev(`Object.keys(localStorage).filter((k) => k.startsWith("atc:drawings:v2:")).length`), 1);
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("a rectangle: border, fill, extended sides, words in it and beside it; words are never read as HTML", { skip }, async () => {
  const p = await custom(await native());
  const { rect } = await twoDrawings(p);
  const [a, b] = await painted(p, RED);
  await twice(p, [a[0] + 25, (a[1] + b[1]) / 2 - 30]);
  assert.match(await p.ev(`document.querySelector("dialog").innerText`), /Border[\s\S]*Border width[\s\S]*Background[\s\S]*Fill opacity/);
  await swatch(p, "Fill color", "#2a7de1");
  await range(p, "Fill opacity", 25);
  await p.click('dialog .segments[aria-label="Width"] button', "3");
  await p.click('dialog .segments[aria-label="Line style"] button:nth-child(3)');
  await p.click("dialog label.setrow", "Extend right");
  await repaint(p);
  const box = await p.until(`Object.entries(fills).find(([c]) => /^rgba\\(42, 125, 225, 0\\.25/.test(c))?.[1]`);
  assert.ok(box[0] + box[2] > (await p.ev(`document.querySelector(".plot").offsetWidth`)) - 100, "up to the price scale: " + box);
  assert.deepEqual(await p.ev(`[lines["${RED}"].width, lines["${RED}"].dash.length]`), [3, 2]);
  await p.click("dialog label.setrow", "Extend right");
  await section(p, "Text");
  const words = "Order Block <img src=x onerror=window.hacked=1>";
  await p.type("dialog textarea", words);
  const at = {};
  for (const v of ["Top", "Middle", "Bottom"]) {
    await p.click('dialog .segments[aria-label="Vertical"] button', v);
    at[v] = (await said(p, words)).y;
  }
  assert.ok(a[1] < at.Top && at.Top < at.Middle && at.Middle < at.Bottom && at.Bottom < b[1], JSON.stringify([a, at, b]));
  await p.click('dialog .segments[aria-label="Text position"] button', "Outside");
  assert.ok((await said(p, words)).y > b[1], "under the box");
  await p.click('dialog .segments[aria-label="Vertical"] button', "Top");
  assert.ok((await said(p, words)).y < a[1], "above the box");
  await p.click('dialog .segments[aria-label="Text position"] button', "Inside");
  await p.click('dialog .segments[aria-label="Horizontal"] button:nth-child(1)');
  assert.equal((await said(p, words)).align, "left");
  assert.equal(await p.ev("window.hacked"), undefined);
  await p.type("dialog textarea", "Order Block");
  await p.click('dialog .segments[aria-label="Vertical"] button', "Middle");
  await p.click('dialog .segments[aria-label="Horizontal"] button:nth-child(2)');
  await done(p);
  await away(p);
  await shot(p, "c4-rectangle-text");
  const [kept] = await drawings(p);
  assert.deepEqual([kept.points, kept.style, kept.text, kept.label], [rect.points, { fill: "#2a7de1", fillOpacity: 0.25, width: 3, dash: "dotted", right: false }, "Order Block", { v: "middle", out: false, h: "center" }]);

  // Cancel leaves everything as it was.
  await p.click('.drawbar [aria-label="Settings"]');
  await swatch(p, "Border color", "#0a0b23");
  await section(p, "Coordinates");
  assert.equal(await p.ev(`document.querySelectorAll('dialog input[type="number"], dialog input[type="datetime-local"]').length`), 4);
  await p.type("dialog fieldset input", "1");
  await p.click("dialog .outline", "Cancel");
  await closed(p);
  assert.deepEqual((await drawings(p))[0], kept);
  // A price and a time typed by hand.
  await p.click('.drawbar [aria-label="Settings"]');
  await section(p, "Coordinates");
  const price = Math.round(rect.points[0].p + 2);
  await p.type("dialog fieldset input", String(price));
  await fill(p, `document.querySelector('dialog input[type="datetime-local"]')`, new Date((rect.points[0].t - 3600) * 1e3).toISOString().slice(0, 16));
  await done(p);
  assert.deepEqual((await drawings(p))[0].points, [{ t: rect.points[0].t - 3600, p: price }, rect.points[1]]);
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("the bar of the selected drawing: colour, style, width, lock, hide, delete; visibility by timeframe", { skip }, async () => {
  const p = await custom(await native());
  const { rect, trend } = await twoDrawings(p);
  const line = async () => (await drawings(p)).find((d) => d.id === trend.id);
  const tool = (name) => p.click(`.drawbar .ic[aria-label="${name}"]`);
  const INK = "#0a0b24";
  // Still drawings are painted with the candles, not with the crosshair: wait for a whole picture (more than the crosshair) before looking.
  const visible = async () => (await repaint(p), await p.until("Object.keys(lines).length > 1", 8000), p.ev(`!!lines["${INK}"]`));
  assert.deepEqual(await p.ev(`[...document.querySelectorAll(".drawbar .ic")].map((b) => b.getAttribute("aria-label"))`), ["Move the bar", "Color", "Text", "Line style", "Line width", "Angle alignment 45°", "Magnet", "Settings", "Duplicate", "Lock", "Hide", "Delete", "More"]);
  await tool("Color");
  await p.click(`.drawbar .colordot[aria-label="${PURPLE}"]`);
  await p.type('.drawbar [aria-label="HEX"]', INK);
  await p.until(`document.querySelector('.drawbar .recent .colordot')?.getAttribute("aria-label") === "${INK}"`);
  await shot(p, "c10-bar-color");
  await tool("Line style");
  await tool("Dotted");
  await tool("Line width");
  await tool("6px");
  assert.deepEqual([(await line()).color, (await line()).style], [INK, { dash: "dotted", width: 6 }]);
  await tool("Lock");
  const before = await line();
  assert.equal(before.locked, true);
  assert.equal(await p.ev(`document.querySelector('.drawbar [aria-label="Delete"]').disabled`), true);
  await p.key("Delete");
  let at = halfway(await lineAt(p, INK));
  await press(p, at, [at[0], at[1] + 60]);
  assert.deepEqual(await line(), before, "a locked drawing stays");
  await on(p, "H4");
  assert.equal((await line()).locked, true, "locked on every timeframe");
  await on(p, "H1");
  await p.key("Escape");
  await p.until(`!document.querySelector(".drawbar")`);
  await press(p, halfway(await lineAt(p, INK)));
  await tool("Unlock");
  await tool("Hide");
  assert.equal((await line()).hidden, true);
  await p.key("Escape");
  await p.until(`document.querySelector(".unseen")?.textContent.includes("1")`);
  assert.equal(await visible(), false);
  await on(p, "M30");
  assert.equal(await visible(), false, "hidden on every timeframe");
  await p.click(".unseen");
  assert.equal(await visible(), true);
  assert.equal((await line()).hidden, undefined);

  await on(p, "H1");
  await press(p, halfway(await lineAt(p, INK)));
  await tool("Settings");
  await section(p, "Visibility");
  await shot(p, "c8-visibility");
  await p.click("dialog .framechips button", "H4");
  await done(p);
  assert.deepEqual((await line()).off, ["H4"]);
  for (const [tf, there] of [["H4", false], ["M30", true], ["H1", true]]) {
    await on(p, tf);
    assert.equal(await visible(), there, tf + " " + (await p.ev(`JSON.stringify(Object.keys(lines))`)));
  }
  await press(p, halfway(await lineAt(p, INK)));
  await tool("Delete");
  assert.deepEqual(await drawings(p), [rect]);
  await p.click('.edits [title="Undo"]');
  assert.equal((await drawings(p)).length, 2);

  // Every tool has settings of its own kind only.
  const all = "Style,Text,Coordinates,Visibility,Presets";
  const tabs = { Ray: all, Arrow: all, "Horizontal Line": all, "Vertical Line": all, "Fibonacci Retracement": "Style,Coordinates,Visibility,Presets", Brush: "Style,Visibility,Presets", Measure: "Style,Coordinates,Visibility,Presets" };
  for (const [name, list] of Object.entries(tabs)) {
    await pick(p, name);
    await drag(p, [0.3, 0.75], [0.45, 0.9]);
    await tool("Settings");
    assert.equal(await tabsOf(p), list, name);
    if (list.includes("Text")) {
      await section(p, "Text");
      await p.type("dialog textarea", name + " text");
      await said(p, name + " text");
    }
    await done(p);
    await p.click('.draw [title="Delete selected"]');
  }
  assert.equal((await drawings(p)).length, 2);
  await pick(p, "Text");
  await drag(p, [0.3, 0.15], [0.3, 0.15]);
  await p.type('dialog textarea[name="txt"]', "Liquidity");
  await done(p);
  const t = await said(p, "Liquidity");
  await twice(p, [t.x + 10, t.y - 5]);
  assert.equal(await tabsOf(p), "Text,Coordinates,Visibility,Presets");
  await select(p, "Font size", "28");
  await fill(p, `document.querySelector("dialog textarea")`, "", "HTMLTextAreaElement");
  await done(p);
  assert.deepEqual([(await drawings(p)).at(-1).text, (await drawings(p)).at(-1).label], ["Liquidity", { size: 28 }], "a text is never left without words");
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("candles and appearance: six colours, backgrounds, light, dark, custom, default; the chart, its view and the stream stay", { skip }, async () => {
  const p = await custom(await native());
  await on(p, "H1");
  const CANVAS = `document.querySelector(".plot tr td:nth-child(2) canvas")`;
  await p.ev(`(() => { const W = WebSocket; window.sockets = 0; window.WebSocket = class extends W { constructor(...a) { super(...a); sockets++ } }; window.canvas0 = ${CANVAS}; })()`);
  /** How many pixels of exactly this colour the candle canvas has. */
  const pixels = (c) =>
    p.ev(`new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => { const k = ${CANVAS}, d = k.getContext("2d").getImageData(0, 0, k.width, k.height).data, w = [1, 3, 5].map((i) => parseInt("${c}".slice(i, i + 2), 16)); let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] === w[0] && d[i + 1] === w[1] && d[i + 2] === w[2]) n++; ok(n) })))`);
  const places = async () => {
    const r = [];
    for (const x of [200, 700]) r.push((await ask(p, [x, 200])).t);
    return r;
  };
  const back = (rgb) => p.until(`getComputedStyle(document.querySelector(".plotarea")).backgroundColor === "rgb(${rgb})"`);
  const before = await places();
  await p.click(".config");
  await section(p, "Symbol");
  const six = { "Body · Bullish": "#12a150", "Body · Bearish": "#d0021b", "Borders · Bullish": "#0b3d91", "Borders · Bearish": "#7a1fa2", "Wicks · Bullish": "#ff8c00", "Wicks · Bearish": "#5d4037" };
  assert.equal(await p.ev(`document.querySelector('dialog .swatch[aria-label="Borders · Bullish"]').disabled`), true, "borders are off at first, as before");
  await p.click("dialog .setcheck", "Borders");
  for (const [name, c] of Object.entries(six)) await swatch(p, name, c);
  for (const [name, c] of Object.entries(six)) assert.ok((await pixels(c)) > 20, name + " is on the chart");
  const recent = () => p.ev(`JSON.parse(Object.entries(localStorage).find(([k]) => k.startsWith("atc:colors:"))[1]).join()`);
  assert.equal(await recent(), Object.values(six).reverse().join(), "the colours used last come first");
  await p.click('dialog .swatch[aria-label="Body · Bullish"]');
  await shot(p, "c5-symbol");
  await p.click('dialog .swatch[aria-label="Body · Bullish"]');
  await p.click("dialog .setcheck", "Wicks");
  assert.equal(await pixels(six["Wicks · Bullish"]), 0);
  await p.click("dialog .setcheck", "Body");
  assert.equal(await pixels(six["Body · Bullish"]), 0);
  assert.ok((await pixels(six["Borders · Bullish"])) > 20);
  assert.equal(await p.ev(`[...document.querySelectorAll("dialog .setcheck input")].map((e) => e.disabled).join()`), "false,true,false", "the last part cannot be switched off");
  await p.click("dialog .setcheck", "Wicks");
  await p.click("dialog .setcheck", "Body");
  await p.key("Escape");
  await closed(p);
  await away(p);
  await shot(p, "c7-candles");
  assert.deepEqual(await places(), before, "the view did not move");

  await p.click(".config");
  await section(p, "Appearance");
  const theme = (n) => p.click('dialog .segments[aria-label="Chart theme"] button', n);
  await theme("Dark");
  await back("17, 28, 48");
  assert.ok((await pixels("#111c30")) > 1e5);
  const edge = () => p.ev(`(() => { const c = [...document.querySelectorAll(".plot table tr:last-child canvas")][0], d = c.getContext("2d").getImageData(20, 0, 1, 1).data; return [d[0], d[1], d[2]].join() })()`);
  assert.equal(await edge(), "32,47,70", "the edge of the time scale too");
  assert.ok((await pixels(six["Body · Bullish"])) > 20, "one's own candle colours stay");
  await shot(p, "c6-dark");
  await theme("Light");
  assert.ok((await pixels("#ffffff")) > 1e5 && (await pixels("#111c30")) === 0);
  await swatch(p, "Background", "#fff8e1");
  assert.equal(await p.ev(`document.querySelector('dialog .segments[aria-label="Chart theme"] [aria-pressed="true"]').textContent`), "Custom");
  assert.ok((await pixels("#fff8e1")) > 1e5);
  await swatch(p, "Vertical grid", "#0a0b31");
  await swatch(p, "Horizontal grid", "#0a0b32");
  assert.ok((await pixels("#0a0b31")) > 300 && (await pixels("#0a0b32")) > 300);
  await p.click('dialog input[aria-label^="Vertical grid"]');
  assert.deepEqual([await pixels("#0a0b31"), (await pixels("#0a0b32")) > 300], [0, true], "each grid by itself");
  await swatch(p, "Price scale text", "#0a0b33");
  await swatch(p, "Time scale text", "#0a0b34");
  await swatch(p, "Crosshair", "#0a0b35");
  await select(p, "Crosshair style", "solid");
  await p.key("Escape");
  await closed(p);
  await repaint(p);
  await p.until(`["#0a0b33", "#0a0b34"].every((c) => Object.values(words).some((w) => w.color === c))`);
  assert.deepEqual((await p.until(`lines["#0a0b35"]`)).dash, []);
  assert.deepEqual([await p.ev("sockets"), await p.ev(`canvas0 === ${CANVAS}`)], [0, true], "the same chart and the same stream");
  assert.deepEqual(await places(), before);

  const look = await p.ev(KEPT_LOOK());
  assert.deepEqual([look.v, look.theme, look.custom, look.vert, look.horz, look.cross], [1, "custom", { canvas: "#fff8e1", vert: "#0a0b31", horz: "#0a0b32", price: "#0a0b33", time: "#0a0b34", cross: "#0a0b35" }, false, true, "solid"]);
  await p.until(`fetch("/api/market/look").then((r) => r.json()).then((j) => j.look?.cross === "solid")`);
  const visits = [
    () => on(p, "M15"),
    () => p.open("/?again#chart"),
    async () => (await p.ev(`location.hash = "news"`), await sleep(300), await p.ev(`location.hash = "chart"`)),
    async () => (await p.click(".pair"), await p.click("dialog .option", "EURUSD.x")),
  ];
  for (const [i, go] of visits.entries()) {
    await go();
    await p.until(`!!document.querySelector(".native .ohlc") && !document.querySelector(".native .loading")`);
    await back("255, 248, 225");
    const n = [await pixels("#fff8e1"), await pixels(six["Body · Bullish"])];
    assert.ok(n[0] > 1e5 && n[1] > 20, `visit ${i}: ${n}`);
  }
  assert.deepEqual(await p.ev(KEPT_LOOK()), look);

  // The same person in another browser has the same look.
  const q = await custom(await native());
  await q.until(`getComputedStyle(document.querySelector(".plotarea")).backgroundColor === "rgb(255, 248, 225)"`);
  await q.close();

  await p.click(".config");
  await section(p, "Appearance");
  await p.click("dialog .btn-flat", "Reset to default");
  await back("255, 255, 255");
  assert.ok((await pixels(six["Body · Bullish"])) > 20, "the candles have their own button");
  await section(p, "Symbol");
  await p.click("dialog .btn-flat", "Reset to default");
  assert.ok((await pixels("#00a485")) > 20 && (await pixels(six["Body · Bullish"])) === 0);
  assert.deepEqual(await p.ev(KEPT_LOOK()), { v: 1, theme: "site", custom: {}, vert: true, horz: true, cross: "dashed", body: { on: true }, border: { on: false }, wick: { on: true } });
  await p.until(`fetch("/api/market/look").then((r) => r.json()).then((j) => j.look.theme === "site" && !j.look.border.on)`);
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("the look belongs to one person: guests in this browser, members in their account; a stranger's page cannot write it", { skip }, async () => {
  const p = await custom(await guestPage());
  const dark = `getComputedStyle(document.querySelector(".plotarea")).backgroundColor === "rgb(17, 28, 48)"`;
  const light = `getComputedStyle(document.querySelector(".plotarea")).backgroundColor === "rgb(255, 255, 255)"`;
  const reload = async () => {
    await p.open("/?look" + Math.random() + "#chart");
    await p.until(`!!document.querySelector(".native .ohlc") && !document.querySelector(".native .loading")`);
  };
  const choose = async (n) => {
    await p.click(".config");
    await section(p, "Appearance");
    await p.click('dialog .segments[aria-label="Chart theme"] button', n);
    await p.key("Escape");
    await closed(p);
  };
  await choose("Dark");
  assert.equal(await p.ev(`Object.keys(localStorage).filter((k) => k.startsWith("atc:look:")).join()`), "atc:look:guest");
  await reload();
  await p.until(dark);
  const form = (path, body) => p.ev(`fetch("${path}", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: ${JSON.stringify(body)} }).then((r) => r.ok)`);
  assert.ok(await form("/account/register", "name=Look&email=look%40example.test&password=a-long-test-phrase-7&confirm=a-long-test-phrase-7"));
  await reload();
  await p.until(light);
  await sleep(600);
  assert.ok(await p.ev(light), "a member does not get the guest's look");
  const put = (body, h = { "X-Angkor": "look" }) => p.ev(`fetch("/api/market/look", { method: "PUT", headers: ${JSON.stringify(h)}, body: ${JSON.stringify(JSON.stringify(body))} }).then((r) => r.status)`);
  const me = await p.ev(`fetch("/api/market/look").then((r) => r.json()).then((j) => j.workspace)`);
  const look = { v: 1, theme: "dark" };
  assert.deepEqual([await put({ workspace: me, look }, {}), await put({ workspace: "guest", look }), await put({ workspace: me, look: 3 }), await put({ workspace: me, look: { ...look, custom: { canvas: "url(https://elsewhere.example)" }, extra: "x" } })], [403, 409, 400, 200]);
  assert.doesNotMatch(await p.ev(`fetch("/api/market/look").then((r) => r.text())`), /elsewhere|extra/);
  await choose("Light");
  assert.ok(await form("/account/logout", ""));
  await reload();
  await p.until(dark);
  assert.equal(await p.ev(`fetch("/api/market/look").then((r) => r.status)`), 401);
  assert.doesNotMatch(await p.ev(`Object.entries(localStorage).filter(([k]) => /^atc:(look|colors)/.test(k)).flat().join()`), /example\.test|password/);
  assert.deepEqual(p.errors, []);
  await p.close();
});

const ANGLE = "Angle alignment 45°";
/** Presses at the first point, goes to the others and lets go, in pixels of the price pane. `shift`: with the Shift key down. `touch`: with a finger. */
async function sweep(p, points, { shift = false, touch = false, end = true } = {}) {
  const r = await p.ev(`(() => { const r = document.querySelector(".plot").getBoundingClientRect(); return [r.x, r.y] })()`);
  const at = ([x, y]) => ({ x: r[0] + x, y: r[1] + y });
  const path = points.flatMap((q, i) => (i ? [0.2, 0.5, 0.8, 1].map((k) => [0, 1].map((n) => points[i - 1][n] + (q[n] - points[i - 1][n]) * k)) : []));
  if (touch) {
    const send = (type, q) => p.s("Input.dispatchTouchEvent", { type, touchPoints: q ? [at(q)] : [] });
    await send("touchStart", points[0]);
    for (const q of path) await send("touchMove", q);
    return end && send("touchEnd");
  }
  const send = (type, q) => p.s("Input.dispatchMouseEvent", { type, ...at(q), button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1, modifiers: shift ? 8 : 0 });
  await p.s("Input.dispatchMouseEvent", { type: "mouseMoved", ...at(points[0]), modifiers: shift ? 8 : 0 });
  await send("mousePressed", points[0]);
  for (const q of path) await send("mouseMoved", q);
  if (end) await send("mouseReleased", points.at(-1));
}
const shiftKey = (p, type) => p.s("Input.dispatchKeyEvent", { type, key: "Shift", code: "ShiftLeft", windowsVirtualKeyCode: 16, modifiers: type === "keyDown" ? 8 : 0 });
const angleOn = (p) => p.ev(`document.querySelector('.drawbar [aria-label="${ANGLE}"]')?.getAttribute("aria-pressed") ?? "no button"`);
const angle = async (p, on) => {
  await p.click(`.drawbar [aria-label="${ANGLE}"]`);
  await p.until(`document.querySelector('.drawbar [aria-label="${ANGLE}"]')?.getAttribute("aria-pressed") === "${on}"`);
};
const newest = async (p) => (await drawings(p)).at(-1);
/** The newest drawing as it is painted: from its first point to its last, to the right and down. */
async function reachOf(p) {
  const s = await painted(p, (await newest(p)).color);
  return [s.at(-1)[0] - s[0][0], s.at(-1)[1] - s[0][1]];
}
const close = (a, b, what, by = 0.75) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a} is not ${b}`);
/** Where an anchor of the newest drawing is on the screen: the middle of its painted handle. */
async function spotOf(p, d, n) {
  await p.ev(`(() => { const c = CanvasRenderingContext2D.prototype; if (window.knobs) return (knobs.length = 0); window.knobs = []; const f = c.arc; c.arc = function (...a) { if (a[2] === 4 || a[2] === 6) knobs.push([a[0], a[1]]); return f.apply(this, a) } })()`);
  const r = await p.ev(`(() => { const r = document.querySelector(".plot").getBoundingClientRect(); return [r.x, r.y] })()`);
  await p.s("Input.dispatchMouseEvent", { type: "mouseMoved", x: r[0] + 30 + Math.random() * 9, y: r[1] + 60 });
  await p.until(`knobs.length >= ${d.points.length}`);
  return p.ev(`knobs.slice(-${d.points.length})[${n}]`);
}
/** Open, high, low and close of the candle at a place, as the chart shows them under the pointer. */
async function candleAt(p, [x, y]) {
  const legend = `document.querySelector(".ohlc")?.textContent`;
  const before = await p.ev(legend);
  const r = await p.ev(`(() => { const r = document.querySelector(".plot").getBoundingClientRect(); return [r.x, r.y] })()`);
  await p.s("Input.dispatchMouseEvent", { type: "mouseMoved", x: r[0] + x, y: r[1] + y });
  const text = await p.until(`(() => { const t = ${legend}; return t !== ${JSON.stringify(before)} && t })()`);
  return [...text.matchAll(/[OHLC]\s*([\d,]+\.\d\d)/g)].map((q) => Number(q[1].replace(/,/g, "")));
}
const shapeTool = async (p, name) => {
  await pick(p, name);
};

test("angle alignment: eight directions, new and existing lines, Shift, and off again; saved anchors never move by themselves", { skip }, async () => {
  const p = await watched(await native());
  await on(p, "H1");
  assert.equal(await angleOn(p), "no button", "only with a drawing or a tool it belongs to");
  await pick(p, "Trend Line");
  assert.equal(await angleOn(p), "false");
  // Free.
  const A = [420, 300];
  await sweep(p, [A, [620, 237]]);
  const free = await newest(p);
  let [dx, dy] = await reachOf(p);
  close(dy / dx, -63 / 200, "a free line has the slope of the hand", 0.04);
  assert.notEqual(free.points[0].p, free.points[1].p);
  // Switching it on moves nothing.
  await angle(p, true);
  assert.deepEqual(await drawings(p), [free]);
  await shot(p, "a1-angle-on");
  await p.still(".drawbar .angle"); // the colour changes softly
  const color = await p.ev(`getComputedStyle(document.querySelector('.drawbar .angle')).backgroundColor`);
  assert.equal(color, "rgb(24, 84, 255)", "filled while it is on");
  // Eight directions, with the hand 12 degrees beside each.
  for (let step = 0; step < 8; step++) {
    const rad = ((step * 45 + 12) * Math.PI) / 180;
    await pick(p, "Trend Line");
    assert.equal(await angleOn(p), "true", "still on for the next drawing");
    await sweep(p, [A, [A[0] + 160 * Math.cos(rad), A[1] - 160 * Math.sin(rad)]]);
    const d = await newest(p);
    [dx, dy] = await reachOf(p);
    const [x, y] = [[1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1], [0, 1], [1, 1]][step];
    const what = step * 45 + " degrees";
    if (!y) assert.equal(d.points[0].p, d.points[1].p, what + ": exactly the same price");
    if (!x) assert.equal(d.points[0].t, d.points[1].t, what + ": exactly the same moment");
    if (x && y) close(Math.abs(dx), Math.abs(dy), what);
    assert.deepEqual([dx, dy].map((n) => Math.sign(Math.round(n)) || 0), [x, y], what);
    assert.ok(Math.hypot(dx, dy) > 100, what + " has a length");
    await p.key("Delete");
    await p.until(`${KEPT()}.length === 1`);
  }
  // The end of the free line, dragged: level, then diagonal. Its other end stays.
  const ends = async () => painted(p, free.color);
  let s = await ends();
  await sweep(p, [s[0]]);
  assert.deepEqual(await drawings(p), [free], "a click on an end moves nothing");
  await sweep(p, [s.at(-1), [s[0][0] + 230, s[0][1] + 25]]);
  let d = await newest(p);
  assert.deepEqual([d.id, d.points[0], d.points[1].p], [free.id, free.points[0], free.points[0].p]);
  await sweep(p, [(await ends()).at(-1), [s[0][0] + 170, s[0][1] + 140]]);
  d = await newest(p);
  [dx, dy] = await reachOf(p);
  close(dx, dy, "edited to 45 degrees");
  assert.deepEqual(d.points[0], free.points[0]);
  // The first end too.
  await sweep(p, [(await ends())[0], [(await ends()).at(-1)[0] + 14, s[0][1] - 40]]);
  const upright = await newest(p);
  assert.deepEqual([upright.points[1], upright.points[0].t], [d.points[1], d.points[1].t]);
  await p.click('.edits [title="Undo"]');
  assert.deepEqual(await newest(p), d, "one step of undo");
  // Moving the whole line is free.
  await sweep(p, [[(s = await ends())[0][0] + dx / 2, s[0][1] + dy / 2], [s[0][0] + dx / 2 + 60, s[0][1] + dy / 2 - 25]]);
  close((await reachOf(p))[0], (await reachOf(p))[1], "moved as it is", 1.5);
  // Other timeframes, another size of the screen and a reload: the mode stays on, the anchors stay.
  const saved = JSON.stringify(await drawings(p));
  for (const tf of ["M5", "H4", "D1", "H1"]) {
    await on(p, tf);
    assert.equal(JSON.stringify(await drawings(p)), saved, tf);
  }
  await p.size(1100, 700);
  await p.size(1440);
  const box = await p.ev(`(() => { const r = document.querySelector(".plot").getBoundingClientRect(); return [r.x + 400, r.y + 200] })()`);
  await p.s("Input.dispatchMouseEvent", { type: "mouseWheel", x: box[0], y: box[1], deltaX: 0, deltaY: -300 });
  assert.equal(JSON.stringify(await drawings(p)), saved, "zoomed and resized");
  await p.open("/?angle#chart");
  await p.until(`!!document.querySelector(".native .ohlc")`);
  assert.equal(JSON.stringify(await drawings(p)), saved);
  await pick(p, "Ray");
  assert.equal(await angleOn(p), "true", "on after a reload");
  await angle(p, false);
  await sweep(p, [[300, 420], [480, 380]]);
  d = await newest(p);
  assert.notEqual(d.points[0].p, d.points[1].p, "free again");
  // Shift: for as long as it is down.
  await pick(p, "Arrow");
  await sweep(p, [[300, 450], [480, 430]], { shift: true });
  d = await newest(p);
  assert.deepEqual([d.type, d.points[0].p], ["arrow", d.points[1].p]);
  await p.s("Input.dispatchMouseEvent", { type: "mouseMoved", x: 900, y: 30 });
  await pick(p, "Trend Line");
  assert.equal(await angleOn(p), "false", "Shift does not switch it on for good");
  await sweep(p, [[300, 480], [480, 440]], { end: false });
  await shiftKey(p, "keyDown");
  assert.equal(await angleOn(p), "true", "shown while Shift is down");
  await p.s("Input.dispatchMouseEvent", { type: "mouseReleased", x: box[0] - 400 + 480, y: box[1] - 200 + 440, button: "left", clickCount: 1, modifiers: 8 });
  await shiftKey(p, "keyUp");
  d = await newest(p);
  assert.deepEqual([d.type, d.points[0].p], ["trend", d.points[1].p], "Shift pressed while the pointer stood still");
  assert.equal(await angleOn(p), "false");
  assert.equal(await p.ev(`localStorage.getItem("atc:align")`), "false");
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("angle alignment of shapes: square, round ellipse, circle, channel; the magnet stays a mode of its own", { skip }, async () => {
  const p = await watched(await native());
  await on(p, "H1");
  for (const [name, type] of [["Ellipse", "ellipse"], ["Circle", "circle"], ["Rectangle", "rect"]]) {
    await shapeTool(p, name);
    await p.until(`document.querySelector('.draw [data-group="shapes"]').getAttribute("aria-label") === ${JSON.stringify(name)}`, 3000).catch(() => {});
  assert.equal(await p.ev(`document.querySelector('.draw [data-group="shapes"]').getAttribute("aria-label")`), name);
    await sweep(p, [[400, 180], [520, 240]]);
    const d = await newest(p);
    assert.equal(d.type, type);
    let [w, h] = (await reachOf(p)).map(Math.abs);
    if (type === "circle") close(w / 2, Math.hypot(120, 60), "the circle goes through the pointer", 8);
    else close(w / h, 2, type + " has the shape of the hand", 0.15);
    await angle(p, true);
    assert.deepEqual(await newest(p), d);
    const corner = type === "circle" ? [400 + 120, 240] : [520, 240];
    await sweep(p, [corner, [550, 300]]);
    const held = await newest(p);
    assert.deepEqual(held.points[0], d.points[0], "its other anchor stays");
    assert.notDeepEqual(held.points[1], d.points[1]);
    [w, h] = (await reachOf(p)).map(Math.abs);
    close(w, h, type + " has equal sides", 1.5);
    if (type === "ellipse") await shot(p, "a2-ellipse");
    if (type === "circle") {
      await sweep(p, [[400, 180], [400, 180]]); // its centre: a click only
      assert.deepEqual(await newest(p), held);
      await p.key("Escape");
      await shapeTool(p, "Circle");
      await sweep(p, [[700, 300], [780, 312]]);
      const flat = await newest(p);
      assert.equal(flat.points[0].p, flat.points[1].p);
      await p.key("Delete");
      await sweep(p, [[400, 180]]);
    }
    await angle(p, false);
    await p.key("Delete");
    await p.until(`${KEPT()}.length === 0`);
  }
  // A channel: its first line, then its width.
  await shapeTool(p, "Parallel Channel");
  await angle(p, true);
  await sweep(p, [[380, 330], [560, 160]]);
  await p.until(`document.querySelector(".toolhint")?.textContent.includes("width")`);
  assert.equal((await drawings(p)).length, 0, "not finished");
  await sweep(p, [[470, 320]]);
  let c = await newest(p);
  assert.deepEqual([c.type, c.points.length, c.points[2].t], ["channel", 3, c.points[0].t]);
  await p.until(`!!document.querySelector(".drawbar")`);
  let [dx, dy] = await reachOf(p);
  close(dx, -dy, "the second line is at 45 degrees as well");
  await shot(p, "a3-channel");
  await p.click('.drawbar [aria-label="Settings"]');
  assert.equal(await tabsOf(p), "Style,Text,Coordinates,Visibility,Presets");
  await section(p, "Text");
  await p.type("dialog textarea", "Channel");
  await section(p, "Coordinates");
  assert.equal(await p.ev(`document.querySelectorAll("dialog fieldset").length`), 3);
  await done(p);
  assert.deepEqual([(await newest(p)).text, (await newest(p)).points], ["Channel", c.points], "words move no anchor");
  // Its second anchor, level: the first one and the width stay, and both lines have one price each.
  const wide = c.points[2].p - c.points[0].p;
  await sweep(p, [await spotOf(p, c, 1), [600, 340]]);
  c = await newest(p);
  assert.equal(c.points[0].p, c.points[1].p);
  assert.ok(Math.abs(c.points[2].p - c.points[0].p - wide) < 1e-9);
  // Upright: the width goes to the side.
  await sweep(p, [await spotOf(p, c, 1), [388, 180]]);
  c = await newest(p);
  assert.equal(c.points[0].t, c.points[1].t);
  assert.ok(c.points[2].t !== c.points[0].t && c.points[2].p === c.points[0].p, "still a channel");
  const all = JSON.stringify(await drawings(p));
  for (const tf of ALL) {
    await on(p, tf);
    if (/^(H|D|W)/.test(tf)) assert.ok((await painted(p, c.color)).length, "painted on " + tf); // on the small ones it lies days before the screen
    assert.equal(JSON.stringify(await drawings(p)), all, tf);
  }
  await on(p, "H1");
  // The magnet: a level line keeps the price of its first anchor, an upright one ends at a price of its candle. Neither mode switches the other.
  await p.click(".draw button", "Magnet");
  await pick(p, "Trend Line");
  assert.deepEqual([await angleOn(p), await p.ev(`document.querySelector('.draw [aria-label="Magnet"]').className.includes("chosen")`)], ["true", true]);
  await sweep(p, [[700, 300], [860, 330]]);
  let m = await newest(p);
  // The strong magnet puts the first anchor on the nearest price of its candle, which can be far above or below the press; the angle is
  // measured from that anchor. So the lines are drawn again from the anchor itself, and the result no longer depends on the invented prices.
  const from = await spotOf(p, m, 0);
  await p.click('.edits [title="Undo"]');
  await p.until(`!${KEPT()}.some((d) => d.id === "${m.id}")`);
  await pick(p, "Trend Line");
  await sweep(p, [from, [from[0] + 160, from[1] + 30]]);
  m = await newest(p);
  assert.equal(m.points[0].p, m.points[1].p);
  assert.equal(m.points[1].t % 3600, 0);
  // Upright, two candles beside the anchor. The end goes to the nearest price of that candle, and a line without a length is not made. So
  // the hand goes to the side where the candle is farther from the anchor: which side that is depends on the invented prices.
  const beside = from[0] + (2 * 160 * 3600) / (m.points[1].t - m.points[0].t);
  await spotOf(p, m, 0); // the pointer is away from that candle now
  const prices = await candleAt(p, [beside, from[1]]);
  const up = Math.max(...prices) - m.points[0].p > m.points[0].p - Math.min(...prices);
  const level = m.id;
  await pick(p, "Trend Line");
  await sweep(p, [from, [beside, from[1] + (up ? -180 : 180)]]);
  m = await newest(p);
  assert.notEqual(m.id, level, "a new line was made");
  assert.equal(m.points[0].t, m.points[1].t);
  assert.ok(prices.includes(m.points[1].p), `ends at a price of the candle: ${m.points[1].p} in ${prices}`);
  await angle(p, false);
  assert.equal(await p.ev(`document.querySelector('.draw [aria-label="Magnet"]').className.includes("chosen")`), true);
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("angle alignment with a finger: phone and tablet sizes, both directions of the tablet", { skip }, async () => {
  for (const [name, width, height, lang] of [["phone", 390, 844, "en"], ["small", 360, 740, "km"], ["tablet", 820, 1180, "en"], ["tablet-wide", 1180, 820, "en"]]) {
    const p = await watched(await native({ width, height, lang }));
    await p.s("Emulation.setTouchEmulationEnabled", { enabled: true });
    const label = lang === "km" ? "តម្រង់មុំ 45°" : ANGLE;
    const pressed = () => p.ev(`document.querySelector('.drawbar [aria-label="${label}"]')?.getAttribute("aria-pressed")`);
    /** A tap in the middle of a button, after making sure that nothing lies on it. */
    const tap = async (selector, text) => {
      await p.until(`!!${p.find(selector, text)}`);
      await p.ev(`${p.find(selector, text)}.scrollIntoView({ block: "nearest" })`);
      await p.still(selector, text);
      const [x, y, free] = await p.ev(`(() => { const e = ${p.find(selector, text)}, r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; return [x, y, e.contains(document.elementFromPoint(x, y))] })()`);
      assert.ok(free, `${selector} ${text ?? ""} is covered at ${width}`);
      await p.s("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
      await p.s("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    };
    const bar = () =>
      p.ev(`(() => { const e = document.querySelector(".drawbar"), area = document.querySelector(".plotarea").getBoundingClientRect(), r = e.getBoundingClientRect(); return [r.left >= area.left, r.right <= area.right, e.scrollWidth <= e.clientWidth + 1, ...[...e.querySelectorAll("button:not(.grab)")].map((b) => b.getBoundingClientRect()).filter((q) => q.width).map((q) => q.width >= 34 && q.height >= 34 && q.right <= r.right && q.left >= r.left)].every(Boolean) })()`);
    await pick(p, lang === "km" ? TOOLS.trend.km : "Trend Line", tap);
    assert.equal(await pressed(), "false");
    assert.ok(await bar(), "the button of the tool at " + width);
    await tap(".drawbar .angle");
    await p.until(`document.querySelector(".drawbar .angle")?.getAttribute("aria-pressed") === "true"`);
    if (name === "phone") await shot(p, "a4-phone-ready");
    const r = await p.ev(`(() => { const c = document.querySelector(".plot tr td:nth-child(2) canvas"); return [c.clientWidth, c.clientHeight] })()`);
    const A = [r[0] * 0.25, r[1] * 0.45];
    const far = r[0] * 0.4;
    const up = Math.min(far, A[1] * 0.8); // how far the end may go up and to the right and stay inside the plot
    await sweep(p, [A, [A[0] + far, A[1] + 14]], { touch: true });
    await p.until(`${KEPT()}.length === 1 && !!document.querySelector(".drawbar .barcolor")`);
    let d = await newest(p);
    assert.equal(d.points[0].p, d.points[1].p, "level at " + width);
    assert.equal(await pressed(), "true");
    assert.ok(await bar(), "the bar of the drawing at " + width);
    assert.deepEqual(await p.ev(COVERED), [], "the FIXTURE label beside the bar of the drawing at " + width);
    await shot(p, "a5-" + name);
    // The end, dragged with a finger: 45 degrees, then upright.
    const first = d.points[0];
    await sweep(p, [await spotOf(p, d, 1), [A[0] + up * 0.8, A[1] - up * 0.7]], { touch: true });
    d = await newest(p);
    const [dx, dy] = await reachOf(p);
    close(dx, -dy, "45 degrees at " + width);
    await sweep(p, [await spotOf(p, d, 1), [A[0] + 6, A[1] - up * 0.7]], { touch: true });
    d = await newest(p);
    assert.deepEqual([d.points[0], d.points[1].t], [first, first.t], "upright at " + width);
    // A channel with three touches: one line, then a tap for the width.
    await tap('.draw [data-group="channels"]');
    assert.deepEqual(await p.ev(`(() => { const r = document.querySelector(".shapes").getBoundingClientRect(), a = document.querySelector(".plotarea").getBoundingClientRect(); return [r.top >= a.top, r.bottom <= a.bottom, r.right <= a.right] })()`), [true, true, true]);
    if (name === "phone") await shot(p, "a6-phone-shapes");
    await tap('.toolmenu [role="menuitemradio"]');
    await sweep(p, [[A[0], A[1] + 40], [A[0] + far, A[1] + 46]], { touch: true });
    await p.until(`!!document.querySelector(".toolhint")`);
    assert.deepEqual(await p.ev(COVERED), [], "the FIXTURE label beside the hint of the tool at " + width);
    if (name === "phone") await shot(p, "a7-phone-hint");
    await sweep(p, [[A[0] + 30, A[1] + 90]], { touch: true });
    await p.until(`${KEPT()}.length === 2`);
    d = await newest(p);
    assert.deepEqual([d.type, d.points[0].p], ["channel", d.points[1].p]);
    // Off: free again.
    await tap(".drawbar .angle");
    await p.until(`document.querySelector(".drawbar .angle")?.getAttribute("aria-pressed") === "false"`);
    await sweep(p, [await spotOf(p, d, 1), [A[0] + far, A[1] + 10]], { touch: true });
    d = await newest(p);
    assert.notEqual(d.points[0].p, d.points[1].p, "free at " + width);
    assert.deepEqual(p.errors, []);
    await p.close();
  }
});

test("on a phone: fingers select, open the settings with two taps and change a drawing; nothing is wider than the screen", { skip }, async () => {
  for (const [width, height, lang] of [[390, 844, "en"], [360, 740, "km"]]) {
    const p = await custom(await native({ width, height, lang }));
    await p.s("Emulation.setTouchEmulationEnabled", { enabled: true });
    const r = await p.ev(`(() => { const r = document.querySelector(".plot").getBoundingClientRect(); return [r.x, r.y, r.width - 80, r.height] })()`);
    const touch = async (...points) => {
      const at = ([x, y]) => [{ x: r[0] + r[2] * x, y: r[1] + r[3] * y }];
      await p.s("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(points[0]) });
      for (const q of points.slice(1)) await p.s("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: at(q) });
      await p.s("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    };
    /** Elements that stick out of the screen or are too small for a finger. */
    const bad = (e) =>
      p.ev(`(() => { const e = document.querySelector("${e}"), r = e.getBoundingClientRect(); const out = [...e.querySelectorAll("button, select, textarea, input:not([type=checkbox])")].filter((b) => { const q = b.getBoundingClientRect(); return q.width && (q.left < -1 || q.right > innerWidth + 1 || q.height < 30) }).map((b) => (b.getAttribute("aria-label") || b.textContent) + " " + JSON.stringify(b.getBoundingClientRect())); if (r.left < 0 || r.right > innerWidth || r.bottom > innerHeight || e.scrollWidth > e.clientWidth + 1) out.push(JSON.stringify(r) + e.scrollWidth); return out })()`);
    await pick(p, lang === "km" ? TOOLS.trend.km : "Trend Line");
    await touch([0.2, 0.3], [0.5, 0.4], [0.8, 0.5]);
    await p.until(`${KEPT()}.length === 1 && !!document.querySelector(".drawbar")`);
    assert.deepEqual(await bad(".drawbar"), [], "the bar at " + width);
    await touch([0.5, 0.4]);
    await touch([0.5, 0.4]);
    await p.until(`!!document.querySelector("dialog.side .setlist")`);
    const tabs = await p.ev(`document.querySelectorAll("dialog .settabs button").length`);
    // The row fits, and no tab is squeezed until its own words are cut.
    assert.deepEqual(await p.ev(`(() => { const e = document.querySelector("dialog .settabs .segments"); return [e.scrollWidth <= e.clientWidth + 1, ...[...e.querySelectorAll("button")].filter((b) => b.scrollWidth > b.clientWidth + 1).map((b) => b.textContent)] })()`), [true], "every tab of the settings fits in one row at " + width + " " + lang);
    for (let i = 1; i <= tabs; i++) {
      await p.click(`dialog .settabs button:nth-child(${i})`);
      assert.deepEqual(await bad("dialog"), [], `section ${i} at ${width}`);
      if (i < 3) await shot(p, `c9-phone-${width}-${i}`);
    }
    await p.click("dialog .settabs button:nth-child(2)");
    await p.type("dialog textarea", "Support");
    await done(p);
    await p.until(`${KEPT()}[0].text === "Support"`);
    const [one] = await drawings(p);
    await touch([0.5, 0.4], [0.5, 0.45], [0.5, 0.55]);
    const [two] = await drawings(p);
    assert.ok(two.points[0].p < one.points[0].p && two.text === "Support", "dragged with a finger");
    await shot(p, "c9-phone-" + width);
    await p.click(".config");
    for (const i of [2, 3]) {
      await p.click(`dialog .settabs button:nth-child(${i})`);
      assert.deepEqual(await bad("dialog"), [], `chart settings ${i} at ${width}`);
      await p.click("dialog .swatch:not(:disabled)");
      assert.deepEqual(await bad("dialog"), [], `colours ${i} at ${width}`);
      await shot(p, `c9-phone-${width}-chart-${i}`);
    }
    assert.deepEqual(p.errors, []);
    await p.close();
  }
});

/** The tool settings kept in the account, as the server has them. */
const PREFS = `fetch("/api/market/tools").then((r) => r.json()).then((r) => r.tools)`;
/** Ctrl (or Command) and a click on the price pane, in pixels. */
async function ctrlPress(p, [x, y]) {
  const r = await p.ev(`(() => { const r = document.querySelector(".plot").getBoundingClientRect(); return [r.x, r.y] })()`);
  for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await p.s("Input.dispatchMouseEvent", { type, x: r[0] + x, y: r[1] + y, button: "left", buttons: type === "mousePressed" ? 1 : 0, clickCount: 1, modifiers: 2 });
}
/** A finger on the price pane, in parts of its width and height. `hold`: milliseconds before it lets go (a long press). */
const fingers = async (p) => {
  await p.s("Emulation.setTouchEmulationEnabled", { enabled: true });
  const r = await p.ev(`(() => { const r = document.querySelector(".plot").getBoundingClientRect(); return [r.x, r.y, r.width - 80, r.height] })()`);
  const at = ([x, y]) => [{ x: r[0] + r[2] * x, y: r[1] + r[3] * y }];
  return async (points, hold = 0) => {
    await p.s("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(points[0]) });
    for (const q of points.slice(1)) await p.s("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: at(q) });
    if (hold) await sleep(hold);
    await p.s("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  };
};
/** Text and icons in these boxes whose colour is too close to the colour behind them (WCAG: 4.5 for text, 3 for icons). Colours a person chose are left out. */
const FAINT = (sel) => `(() => {
  const lum = (c) => { const [r, g, b] = c.match(/[\\d.]+/g).slice(0, 3).map((v) => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b };
  const behind = (e) => { for (; e; e = e.parentElement) { const m = getComputedStyle(e).backgroundColor.match(/[\\d.]+/g); if (m && (m.length < 4 || +m[3] > 0.5)) return getComputedStyle(e).backgroundColor } return "rgb(255, 255, 255)" };
  const out = [];
  for (const box of document.querySelectorAll(${JSON.stringify(sel)}))
    for (const e of box.querySelectorAll("*")) {
      const icon = e.tagName === "svg";
      if (!e.getClientRects().length || e.closest(":disabled, [style*=color], .colordot, .swatch, .recent") || (!icon && ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()))) continue;
      const [a, b] = [lum(getComputedStyle(e).color), lum(behind(e))];
      const r = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      if (r < (icon ? 3 : 4.5)) out.push((icon ? "icon of " + (e.closest("[aria-label]")?.getAttribute("aria-label") || e.parentElement.textContent.trim().slice(0, 24)) : e.textContent.trim().slice(0, 24)) + " " + r.toFixed(2));
    }
  return [...new Set(out)] })()`;
/** Boxes that stick out of the screen, and controls in them that are too small for a finger. */
const OUT = (sel) => `(() => { const out = []; for (const e of document.querySelectorAll(${JSON.stringify(sel)})) { const r = e.getBoundingClientRect(); if (!r.width) continue;
  if (r.left < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || e.scrollWidth > e.clientWidth + 1) out.push(e.className + " " + JSON.stringify(r));
  for (const b of e.querySelectorAll("button, select, input:not([type=checkbox])")) { const q = b.getBoundingClientRect(); if (q.width && (q.left < -1 || q.right > innerWidth + 1 || q.height < 30)) out.push((b.getAttribute("aria-label") || b.textContent.trim()) + " " + Math.round(q.height)) } } return out })()`;

test("the object manager: search, rename, hide, lock, order, delete several with undo", { skip }, async () => {
  const p = await native();
  await pick(p, "Trend Line");
  await press(p, [200, 150], [600, 250]);
  await pick(p, "Rectangle");
  await press(p, [700, 120], [900, 260]);
  await pick(p, "Vertical Line");
  await press(p, [1000, 200]);
  await p.until(`${KEPT()}.length === 3`);
  await p.key("Escape");
  await p.click('.draw [aria-label="Object manager"]');
  await p.until(`document.querySelectorAll("dialog .objlist li").length === 3`);
  const names = () => p.ev(`[...document.querySelectorAll("dialog .objlist .objname b")].map((b) => b.textContent)`);
  const find = (words) => fill(p, `document.querySelector("dialog .toolsearch input")`, words);
  const one = async (type) => (await drawings(p)).find((d) => d.type === type);
  assert.deepEqual(await names(), ["Vertical Line", "Rectangle", "Trend Line"], "the one in front first");
  assert.match(await p.ev(`document.querySelector("dialog .objhead").textContent`), /XAUUSD\.x · 3 drawings/);
  await find("rect");
  assert.deepEqual(await names(), ["Rectangle"], "search");
  await find("nothing like it");
  await p.until(`document.querySelector("dialog").textContent.includes("Nothing found.")`);
  await find("");
  await p.click('dialog [aria-label="Rename: Trend Line"]');
  await p.type("dialog .objlist form input", "Support");
  await p.key("Enter");
  await p.until(`${KEPT()}.find((d) => d.type === "trend")?.name === "Support"`);
  assert.deepEqual(await names(), ["Vertical Line", "Rectangle", "Support"]);
  await p.click('dialog [aria-label="Hide: Rectangle"]');
  await p.until(`${KEPT()}.find((d) => d.type === "rect")?.hidden === true`);
  await p.click('dialog [aria-label="Show: Rectangle"]');
  await p.until(`!${KEPT()}.find((d) => d.type === "rect")?.hidden`);
  await p.click('dialog [aria-label="Lock: Support"]');
  await p.until(`${KEPT()}.find((d) => d.type === "trend")?.locked === true`);
  assert.equal(await p.ev(`document.querySelector('dialog [aria-label="Delete: Support"]').disabled`), true, "a locked drawing cannot be deleted");
  await p.click('dialog [aria-label="Select: Vertical Line"]');
  await p.click('dialog .objbar [aria-label="Send backward"]');
  await p.until(`[...document.querySelectorAll("dialog .objlist .objname b")].map((b) => b.textContent).join() === "Rectangle,Vertical Line,Support"`);
  assert.deepEqual((await drawings(p)).map((d) => d.type), ["trend", "vline", "rect"], "the order is kept with the drawings");
  await shot(p, "e1-object-manager");
  await p.click("dialog .objbar .setcheck input");
  await p.until(`document.querySelector("dialog .objbar .setcheck").textContent.startsWith("3 selected")`);
  await p.click('dialog .objbar [aria-label="Delete selected drawings"]');
  await p.until(`${KEPT()}.length === 1 && document.querySelector("dialog .objundo")?.textContent.includes("Deleted 2")`);
  assert.equal((await one("trend")).locked, true, "the locked one stays");
  await p.click("dialog .objundo button", "Undo");
  await p.until(`${KEPT()}.length === 3 && !document.querySelector("dialog .objundo")`);
  assert.deepEqual((await drawings(p)).map((d) => d.type), ["trend", "vline", "rect"], "undo brings them back in their places");
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("the tool library and favorites: search, star, order, the favorites bar; kept in the account", { skip }, async () => {
  const p = await native();
  await p.click('.draw [aria-label="All drawing tools"]');
  await fill(p, `document.querySelector("dialog .toolsearch input")`, "fib");
  const rows = () => p.ev(`[...document.querySelectorAll("dialog .toolset .toolrow > button:first-child")].map((b) => b.textContent)`);
  const found = await rows();
  assert.ok(found.length >= 5 && found.every((x) => /fib/i.test(x)), "only Fibonacci tools: " + found);
  await p.click('dialog [aria-label="Add to favorites: Fibonacci Retracement"]');
  await fill(p, `document.querySelector("dialog .toolsearch input")`, "");
  await p.click('dialog [aria-label="Add to favorites: Trend Line"]');
  await p.click('dialog [aria-label="Move down: Fibonacci Retracement"]');
  await p.until(`${PREFS}.then((t) => t?.stars.join() === "trend,fib")`);
  await shot(p, "e2-tool-library");
  await p.key("Escape");
  await closed(p);
  const bar = () => p.ev(`[...document.querySelectorAll(".starbar > div button")].map((b) => b.getAttribute("aria-label"))`);
  assert.deepEqual(await bar(), ["Trend Line", "Fibonacci Retracement"], "the bar in the order of the list");
  await p.click('.starbar [aria-label="Fibonacci Retracement"]');
  await p.until(`document.querySelector(".toolhint")?.textContent.includes("Fibonacci Retracement")`);
  await press(p, [300, 120], [700, 300]);
  await p.until(`${KEPT()}.length === 1 && ${KEPT()}[0].type === "fib"`);
  await p.key("Escape");
  await p.click('.starbar [aria-label="Hide the bar"]');
  await p.until(`!document.querySelector(".starbar")`);
  await p.until(`${PREFS}.then((t) => t?.bar === false)`);
  await p.open("/#chart");
  await p.until(`!!document.querySelector(".native .ohlc")`);
  assert.equal(await p.ev(`!!document.querySelector(".starbar")`), false, "hidden after a reload");
  await p.click('.draw [aria-label="All drawing tools"]');
  await p.click("dialog .setrow", "Show the favorites bar");
  await p.key("Escape");
  await closed(p);
  assert.deepEqual(await bar(), ["Trend Line", "Fibonacci Retracement"], "the stars came back from the account");
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("templates of a tool: save, use, rename, the look of new drawings, factory look, delete", { skip }, async () => {
  const p = await native();
  const tool = (name) => p.click(`.drawbar .ic[aria-label="${name}"]`);
  const settings = async () => (await tool("Settings"), await p.until(`!!document.querySelector("dialog.side .setlist")`), await section(p, "Presets"));
  await pick(p, "Trend Line");
  await press(p, [200, 150], [600, 250]);
  await p.until(`${KEPT()}.length === 1 && !!document.querySelector(".drawbar")`);
  await tool("Line style");
  await tool("Dotted");
  await tool("Line width");
  await tool("6px");
  await settings();
  await p.type('dialog [aria-label="Template name"]', "Wide dots");
  await p.click("dialog .setlist button", "Save");
  await p.until(`document.querySelector("dialog .template")?.textContent.includes("Wide dots")`);
  await done(p);
  await tool("Line style");
  await tool("Solid");
  await p.until(`${KEPT()}[0].style?.dash === "solid"`);
  await settings();
  await p.click("dialog .template .btn-flat", "Wide dots");
  await done(p);
  await p.until(`(({ dash, width } = {}) => dash === "dotted" && width === 6)(${KEPT()}[0].style)`);
  await settings();
  await p.click('dialog [aria-label="Rename: Wide dots"]');
  await p.type("dialog .template input", "Dots");
  await p.key("Enter");
  await p.until(`document.querySelector("dialog .template")?.textContent.includes("Dots")`);
  await p.click("dialog .setrow", "Use this look for new drawings");
  await shot(p, "e3-templates");
  await done(p);
  await p.until(`${PREFS}.then((t) => t?.templates.length === 1 && t.templates[0].name === "Dots" && t.defaults.trend?.style?.width === 6)`);
  await p.key("Escape");
  await pick(p, "Trend Line");
  await press(p, [200, 400], [600, 350]);
  await p.until(`${KEPT()}.length === 2`);
  assert.deepEqual((await drawings(p))[1].style, { dash: "dotted", width: 6 }, "a new drawing has the usual look");
  await settings();
  await p.click("dialog .addlevel", "Factory look of this tool");
  await done(p);
  await p.until(`!${KEPT()}[1].style`);
  await p.until(`${PREFS}.then((t) => !t?.defaults.trend)`);
  await p.key("Escape");
  await pick(p, "Trend Line");
  await press(p, [200, 500], [600, 450]);
  await p.until(`${KEPT()}.length === 3`);
  assert.equal((await drawings(p))[2].style, undefined, "after the factory look, new drawings look as at first");
  await settings();
  await p.click('dialog [aria-label="Delete: Dots"]');
  await p.until(`!document.querySelector("dialog .template")`);
  await done(p);
  await p.until(`${PREFS}.then((t) => t?.templates.length === 0)`);
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("Fibonacci levels: the ICT OTE set, a level off, added, removed, prices and reverse; saved with the drawing", { skip }, async () => {
  const p = await native();
  await pick(p, "Fibonacci Retracement");
  await press(p, [300, 120], [700, 300]);
  await p.until(`${KEPT()}.length === 1 && !!document.querySelector(".drawbar")`);
  await p.click('.drawbar .ic[aria-label="Settings"]');
  await p.until(`!!document.querySelector("dialog .levels")`);
  await p.ev(`(() => { const e = document.querySelector('dialog select[aria-label="Level set"]'); e.value = [...e.options].find((o) => o.textContent === "ICT OTE").value; e.dispatchEvent(new Event("change", { bubbles: true })) })()`);
  const values = () => p.ev(`[...document.querySelectorAll("dialog .levelv")].map((e) => e.value)`);
  assert.deepEqual(await values(), ["0", "0.236", "0.382", "0.5", "0.62", "0.705", "0.79", "1"]);
  await p.click('dialog [aria-label="Show level 0.5"]');
  await p.click('dialog [aria-label="Remove level 0.236"]');
  await p.click("dialog .addlevel", "Add level");
  await fill(p, `[...document.querySelectorAll("dialog .levelv")].at(-1)`, "1.272");
  await p.ev(`[...document.querySelectorAll("dialog .levelv")].at(-1).dispatchEvent(new FocusEvent("focusout", { bubbles: true }))`);
  await p.until(`[...document.querySelectorAll("dialog .levelv")].at(-1).value === "1.272"`);
  await p.click("dialog .setrow", "Show prices");
  await p.click("dialog .setrow", "Reverse levels");
  await shot(p, "e4-fib-levels");
  await done(p);
  const [fib] = await drawings(p);
  assert.deepEqual(fib.levels.list.map((x) => [x.v, x.on !== false]), [[0, true], [0.382, true], [0.5, false], [0.62, true], [0.705, true], [0.79, true], [1, true], [1.272, true]]);
  assert.deepEqual([fib.levels.price, fib.levels.back], [true, true]);
  await on(p, "H4");
  assert.deepEqual((await drawings(p))[0].levels, fib.levels, "the same levels on another timeframe");
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("several drawings at once: Ctrl+Click with a mouse, Select several with a finger; group, lock, duplicate, delete", { skip }, async () => {
  const p = await native();
  await pick(p, "Trend Line");
  await press(p, [200, 150], [600, 250]);
  await pick(p, "Trend Line");
  await press(p, [200, 400], [600, 350]);
  await p.until(`${KEPT()}.length === 2`);
  const ids = (await drawings(p)).map((d) => d.id);
  await p.key("Escape");
  await press(p, [400, 200]);
  await ctrlPress(p, [400, 375]);
  await p.until(`document.querySelector(".drawbar .barcount")?.textContent === "2"`);
  const tool = (name) => p.click(`.drawbar .ic[aria-label="${name}"]`);
  await tool("Group");
  await p.until(`(([a, b]) => !!a.group && a.group === b.group)(${KEPT()})`);
  await tool("Lock");
  await p.until(`${KEPT()}.every((d) => d.locked)`);
  assert.equal(await p.ev(`document.querySelector('.drawbar [aria-label="Delete"]').disabled`), true);
  await tool("Unlock");
  await tool("Ungroup");
  await p.until(`${KEPT()}.every((d) => !d.locked && !d.group)`);
  await shot(p, "e5-several");
  await tool("Duplicate");
  await p.until(`${KEPT()}.length === 4`);
  await tool("Delete");
  await p.until(`${KEPT()}.length === 2`);
  assert.deepEqual((await drawings(p)).map((d) => d.id), ids, "the copies were the ones selected and deleted");
  assert.deepEqual(p.errors, []);
  await p.close();

  const f = await native({ width: 390, height: 844 });
  const touch = await fingers(f);
  for (const line of [[[0.2, 0.3], [0.5, 0.4], [0.8, 0.5]], [[0.2, 0.75], [0.5, 0.7], [0.8, 0.65]]]) {
    await pick(f, "Trend Line");
    await touch(line);
  }
  await f.until(`${KEPT()}.length === 2`);
  await f.key("Escape");
  await touch([[0.5, 0.4]], 900);
  await f.until(`!!document.querySelector(".ctxmenu")`);
  assert.deepEqual(await f.ev(OUT(".ctxmenu")), [], "the menu from the bottom fits");
  await f.click(".ctxmenu button", "Select several");
  await f.until(`document.querySelector(".toolhint")?.textContent.includes("Select several")`);
  await touch([[0.5, 0.7]]);
  await f.until(`document.querySelector(".drawbar .barcount")?.textContent === "2"`);
  assert.deepEqual(await f.ev(OUT(".drawbar")), [], "the bar for several at 390");
  assert.deepEqual(await f.ev(COVERED), [], "the FIXTURE label stays readable");
  await shot(f, "e6-several-phone");
  await f.click(".toolhint button", "Select several");
  await f.until(`!document.querySelector(".toolhint")`);
  assert.deepEqual(f.errors, []);
  await f.close();
});

/** Writes down the labels of positions that are really painted, and their zones as [colour, x, y, width, height]. */
const LABELS = `(() => { const c = CanvasRenderingContext2D.prototype, text = c.fillText, rect = c.fillRect; window.trade = { words: new Set(), zones: [] };
  c.fillText = function (s) { if (/^(TP|SL|Entry|R\\/R) /.test(s)) trade.words.add(s); return text.apply(this, arguments) };
  c.fillRect = function (...a) { if (/^rgba\\(.*0\\.16\\d*\\)$/.test(this.fillStyle)) trade.zones.push([this.fillStyle, ...a]); return rect.apply(this, a) }; })()`;
/** What is on the chart from now on. Zones and labels are painted together, so once the zones are there the labels are too, if there are any. */
const trades = async (p, count) => {
  await sleep(150);
  await p.ev("trade.words.clear(), trade.zones.length = 0, 1");
  const r = await p.ev(`(() => { const r = document.querySelector(".plot").getBoundingClientRect(); return [r.x, r.y] })()`);
  await p.s("Input.dispatchMouseEvent", { type: "mouseMoved", x: r[0] + 30 + Math.random() * 9, y: r[1] + 60 });
  await p.until(`new Set(trade.zones.map((z) => z[0] + Math.round(z[1]))).size >= ${2 * count}`, 20000);
  return p.ev("({ words: [...trade.words].sort(), zones: trade.zones })");
};
/** A place in the zone of the position that begins at `x`, away from its handles and its labels. */
const inside = async (p, x, count) => {
  const [, left, top, width, height] = (await trades(p, count)).zones.findLast((z) => Math.abs(Math.min(z[1], z[1] + z[3]) - x) < 12);
  return [left + 0.8 * width, top + height / 2];
};
const TAGS = `${KEPT()}.map((d) => d.tags !== false)`;

test("Long and Short Position: a click hides and shows the labels, each for itself; menu, reload, timeframes, another device", { skip }, async () => {
  const p = await native();
  await p.s("Page.addScriptToEvaluateOnNewDocument", { source: LABELS });
  await p.open("/?labels#chart");
  await p.until(`!!document.querySelector(".native .ohlc") && !document.querySelector(".native .loading")`);
  await on(p, "M15");
  for (const [name, x, y] of [["Long Position", 260, 240], ["Short Position", 600, 300]]) { // other prices, so no two labels read the same
    await pick(p, name);
    await press(p, [x, y]);
  }
  await p.until(`${KEPT()}.length === 2`);
  await p.key("Escape");
  const all = await trades(p, 2);
  assert.equal(all.words.length, 7, all.words.join()); // both say R/R 2.00
  await shot(p, "p1-labels-shown");
  const points = JSON.stringify((await drawings(p)).map((d) => d.points));
  await press(p, await inside(p, 260, 2));
  await p.until(`JSON.stringify(${TAGS}) === "[false,true]"`);
  const one = await trades(p, 2);
  assert.equal(one.words.length, 4);
  assert.ok(one.words.every((w) => all.words.includes(w)), "the other one keeps its own words");
  await press(p, [900, 60]); // beside both
  assert.deepEqual(await p.ev(TAGS), [false, true]);
  await shot(p, "p2-long-hidden");

  // The menu, with the right button.
  const menu = async (at) => {
    const r = await p.ev(`(() => { const r = document.querySelector(".plot").getBoundingClientRect(); return [r.x, r.y] })()`);
    for (const type of ["mousePressed", "mouseReleased"]) await p.s("Input.dispatchMouseEvent", { type, x: r[0] + at[0], y: r[1] + at[1], button: "right", buttons: type === "mousePressed" ? 2 : 0, clickCount: 1 });
    await p.until(`!!document.querySelector(".ctxmenu")`);
    return p.ev(`[...document.querySelectorAll(".ctxmenu button")].map((b) => b.textContent.trim()).filter((x) => /labels/.test(x))`);
  };
  assert.deepEqual(await menu(await inside(p, 260, 2)), ["Show labels"]);
  await shot(p, "p3-menu");
  await p.click(".ctxmenu button", "Show labels");
  await p.until(`JSON.stringify(${TAGS}) === "[true,true]"`);
  assert.deepEqual((await trades(p, 2)).words, all.words);
  assert.deepEqual(await menu(await inside(p, 600, 2)), ["Hide labels"]);
  await p.click(".ctxmenu button", "Hide labels");
  await p.until(`JSON.stringify(${TAGS}) === "[true,false]"`);

  // Every timeframe and a reload keep it, and it is the same drawing at the same place.
  for (const tf of ["M5", "H1", "M30", "M15"]) {
    await on(p, tf);
    assert.deepEqual(await p.ev(TAGS), [true, false], tf);
    if (tf !== "M5") assert.equal((await trades(p, 2)).words.length, 4, tf);
  }
  await p.open("/?again#chart");
  await p.until(`!!document.querySelector(".native .ohlc") && !document.querySelector(".native .loading")`);
  assert.deepEqual(await p.ev(TAGS), [true, false], "after a reload");
  assert.equal((await trades(p, 2)).words.length, 4);
  assert.equal(JSON.stringify((await drawings(p)).map((d) => d.points)), points);
  await sleep(1800); // the change goes to the account about a second later
  const q = await open(); // its own private browser, so only the account can bring the drawings
  await q.until(`JSON.stringify(${TAGS}) === "[true,false]"`, 20000);
  assert.deepEqual([...p.errors, ...q.errors], []);
  await q.close();
  await p.close();
});

test("the labels of a position on a phone: a tap hides and shows them, a long press has the choice in the menu, also in Khmer", { skip }, async () => {
  for (const [width, height, lang, name, hide, show] of [[390, 844, "en", "Long Position", "Hide labels", "Show labels"], [360, 740, "km", TOOLS.short.km, "លាក់ស្លាក", "បង្ហាញស្លាក"]]) {
    const p = await native({ width, height, lang });
    await p.s("Page.addScriptToEvaluateOnNewDocument", { source: LABELS });
    await p.open("/?labels#chart");
    await p.until(`!!document.querySelector(".native .ohlc") && !document.querySelector(".native .loading")`);
    await p.s("Emulation.setTouchEmulationEnabled", { enabled: true });
    const r = await p.ev(`(() => { const r = document.querySelector(".plot").getBoundingClientRect(); return [r.x, r.y] })()`);
    const tap = async ([x, y], ms = 0) => {
      await p.s("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: r[0] + x, y: r[1] + y }] });
      if (ms) await sleep(ms);
      await p.s("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await sleep(500);
    };
    await pick(p, name);
    await tap([70, 220]);
    await p.until(`${KEPT()}.length === 1`);
    assert.equal((await trades(p, 1)).words.length, 4);
    await shot(p, `p4-phone-${width}-shown`);
    await tap(await inside(p, 70, 1));
    assert.deepEqual(await p.ev(TAGS), [false]);
    assert.equal((await trades(p, 1)).words.length, 0);
    await shot(p, `p5-phone-${width}-hidden`);
    await tap(await inside(p, 70, 1));
    assert.deepEqual(await p.ev(TAGS), [true]);
    for (const [word, want] of [[hide, false], [show, true]]) {
      await tap(await inside(p, 70, 1), 800);
      await p.until(`!!document.querySelector(".ctxmenu")`);
      assert.deepEqual(await p.ev(OUT(".ctxmenu")), [], "the menu fits at " + width);
      if (!want) await shot(p, `p6-phone-${width}-menu`);
      await p.click(".ctxmenu button", word);
      await p.until(`${TAGS}[0] === ${want}`);
    }
    assert.deepEqual(p.errors, []);
    await p.close();
  }
});

test("the dark theme on phone sizes: bars, the menu from the bottom, the object list and the library fit and can be read", { skip }, async () => {
  for (const [width, height, lang] of [[390, 844, "en"], [360, 740, "km"]]) {
    const p = await native({ width, height, lang, theme: "midnight" }); // the dark theme of the website
    // The page is really dark: a light page would pass every check below without testing the dark one.
    assert.equal(await p.ev(`document.querySelector(".app")?.dataset.theme`), "midnight", "the page is dark at " + width);
    const t = (km, en) => (lang === "km" ? km : en);
    const touch = await fingers(p);
    const look = async (sel, what) => {
      await p.still(sel); // a sheet from the bottom is measured where it stops
      assert.deepEqual(await p.ev(OUT(sel)), [], `${what} fits at ${width}`);
      assert.deepEqual(await p.ev(FAINT(sel)), [], `${what} can be read at ${width} (dark)`);
    };
    await pick(p, lang === "km" ? TOOLS.trend.km : "Trend Line");
    await look(".drawbar.ready", "the bar of the chosen tool");
    await touch([[0.2, 0.3], [0.5, 0.4], [0.8, 0.5]]);
    await p.until(`${KEPT()}.length === 1 && !!document.querySelector(".drawbar:not(.ready)")`);
    await look(".drawbar", "the bar of the drawing");
    await shot(p, `e7-dark-${width}-bar`);
    await p.key("Escape");
    await touch([[0.5, 0.4]], 900);
    await p.until(`!!document.querySelector(".ctxmenu")`);
    await look(".ctxmenu", "the menu of a drawing");
    await shot(p, `e7-dark-${width}-menu`);
    await p.key("Escape");
    await p.until(`!document.querySelector(".ctxmenu")`);
    await p.click(".draw button", t("បញ្ជីគំនូរ", "Object manager"));
    await p.until(`document.querySelectorAll("dialog .objlist li").length === 1`);
    await look("dialog[open]", "the object list");
    await shot(p, `e7-dark-${width}-objects`);
    await p.key("Escape");
    await closed(p);
    await p.click(".draw button", t("ឧបករណ៍ទាំងអស់", "All drawing tools"));
    await p.until(`!!document.querySelector("dialog .toolset")`);
    await look("dialog[open]", "the tool library");
    await shot(p, `e7-dark-${width}-library`);
    await p.key("Escape");
    await closed(p);
    assert.deepEqual(p.errors, []);
    await p.close();
  }
});

const ICT = "Dlow ICT Liquidity & FVG";
/** What "Dlow ICT Liquidity & FVG" paints now: the words of its labels and its gap colours, read from a whole new picture (the next price). */
const ictMarks = async (p) => {
  await p.ev("words = {}, fills = {}");
  await sleep(2600);
  const [labels, gaps] = await p.ev(`[Object.keys(words).filter((w) => /^(Buyside|Sell Side|FVG)/.test(w)), Object.keys(fills).filter((f) => ["rgba(22, 163, 74, 0.1", "rgba(220, 38, 38, 0.1"].some((c) => f.startsWith(c)))]`);
  return { labels, gaps, levels: labels.filter((w) => !w.startsWith("FVG")) };
};
const addIct = async (p) => {
  await p.click(".indicators");
  await p.click("#study-ict");
  await p.until(`!!document.querySelector(".indchip[data-type=ict]")`);
  await p.key("Escape");
  await closed(p);
};

test("Dlow ICT Liquidity & FVG: added from the menu, painted, changed without a new chart, hidden, other timeframes, kept, removed", { skip }, async () => {
  const p = await custom(await native());
  await on(p, "M5");
  const stop = SHOTS ? await p.record() : null; // a short video of the whole walk through
  const CANVAS = `document.querySelector(".plot tr td:nth-child(2) canvas")`;
  await p.click(".indicators");
  assert.ok(await p.ev(`[...document.querySelectorAll("dialog h3.studygroup")].some((h) => h.textContent === "ICT / Smart Money Concepts") && document.querySelector("#study-ict").textContent === "${ICT}"`), "listed in its own group");
  await p.key("Escape");
  await closed(p);
  let m = await ictMarks(p);
  assert.deepEqual([m.labels, m.gaps], [[], []], "nothing before it is added");
  await addIct(p);
  await p.ev(`window.canvas0 = ${CANVAS}`);
  m = await ictMarks(p);
  assert.ok(m.levels.length > 0, "liquidity levels are painted: " + m.labels);
  assert.ok(m.gaps.length > 0, "gaps are painted");
  await shot(p, "f1-ict-m5");
  await p.until(`${PREFS}.then((t) => t?.ict.on === true)`);

  await p.click(".indchip[data-type=ict] .indname");
  await p.until(`!!document.querySelector("dialog .ictset")`);
  assert.equal(await tabsOf(p), "Inputs,Style,Visibility,General");
  await shot(p, "f2-ict-inputs");
  await p.click("dialog .setrow", "Show buy-side liquidity (BSL)");
  m = await ictMarks(p);
  assert.ok(m.levels.length > 0 && m.levels.every((w) => w.startsWith("Sell Side")), "only Sell Side is left: " + m.levels);
  assert.equal(await p.ev(`window.canvas0 === ${CANVAS}`), true, "the same chart: nothing was made or loaded again");
  await section(p, "Style");
  await p.click("dialog .setrow", "Price beside the label");
  m = await ictMarks(p);
  assert.ok(m.levels.some((w) => /^Sell Side( \(EQL\))? [\d,]+\.\d\d$/.test(w)), "the price beside the label: " + m.levels);
  await shot(p, "f3-ict-style");
  await section(p, "Visibility");
  await p.click("dialog .setrow", "All timeframes");
  await p.click("dialog .framechips button", "M5");
  m = await ictMarks(p);
  assert.deepEqual([m.labels, m.gaps], [[], []], "not shown on M5");
  await section(p, "General");
  await p.click("dialog .addlevel", "Restore defaults");
  m = await ictMarks(p);
  assert.ok(m.levels.some((w) => /^Buyside( \(EQH\))?$/.test(w)) && m.gaps.length > 0, "the usual settings again: " + m.labels);
  // The look of the liquidity lines: solid, 1 px, green Buyside and red Sell Side; the label 600 12 px in the line's colour, right-aligned
  // at the end of its line, Buyside 5 px above it and Sell Side 5 px below; the line ends so many bars past the latest candle.
  await p.ev(`(() => { const c = CanvasRenderingContext2D.prototype; const ft = c.fillText, st = c.stroke, fr = c.fillRect, sr = c.strokeRect; window.texts = []; window.strokes = []; window.boxes = []; window.borders = []; window.fvgs = [];
    const GAP = { "rgba(22, 163, 74": "#16a34a", "rgba(220, 38, 38": "#dc2626" };
    c.fillRect = function (x, y, w, h) { const k = Object.keys(GAP).find((g) => this.fillStyle.startsWith(g + ", 0.1")); if (k) boxes.push({ color: GAP[k], x, y, w, h, fill: this.fillStyle }); return fr.apply(this, arguments) };
    c.strokeRect = function (x, y, w, h) { if (["#16a34a", "#dc2626"].includes(this.strokeStyle)) borders.push({ color: this.strokeStyle, x, y, w, h, width: this.lineWidth, dash: this.getLineDash() }); return sr.apply(this, arguments) };
    c.fillText = function (s, x, y) { if (s === "FVG") fvgs.push({ x, y, w: this.measureText(s).width, font: this.font, color: this.fillStyle, base: this.textBaseline }); if (/^(Buyside|Sell Side)/.test(s)) texts.push({ s, x, y, w: this.measureText(s).width, font: this.font, color: this.fillStyle, base: this.textBaseline, align: this.textAlign }); return ft.apply(this, arguments) };
    c.stroke = function () { const r = st.apply(this, arguments); if (["#16a34a", "#dc2626"].includes(this.strokeStyle)) strokes.push({ color: this.strokeStyle, width: this.lineWidth, dash: this.getLineDash(), path: ends[this.strokeStyle] }); return r }; })()`);
  const looks = async () => {
    await p.ev("texts = [], strokes = [], boxes = [], borders = [], fvgs = []");
    await sleep(2600);
    return p.ev("({ texts, strokes, boxes, borders, fvgs, w: " + CANVAS + ".clientWidth })");
  };
  /** `words`: at least one "FVG" must be there. The test's gaps are thin stripes, too thin to hold the word, until the chart is zoomed in. */
  const ending = async (bars, words = false) => {
    if (bars !== null) await p.ev(`(() => { const i = document.querySelector('dialog input[aria-label="Bars past the latest candle"]'); i.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, "${bars}"); i.blur(); })()`);
    const { texts, strokes, boxes, borders, fvgs, w } = await looks();
    assert.ok(texts.length > 0 && strokes.length > 0, "labels and lines are painted");
    for (const l of strokes) assert.deepEqual([l.width, l.dash], [1, []], "a solid 1 px line");
    for (const t of texts) {
      const buy = t.s.startsWith("Buyside");
      assert.equal(t.font.replace(/ Inter.*/, ""), "600 12px", t.s);
      assert.equal(t.color, buy ? "#16a34a" : "#dc2626", t.s);
      assert.equal(t.base, buy ? "bottom" : "top", t.s);
      // The label's line: the same colour, 5 px below the bottom of Buyside or above the top of Sell Side.
      const line = strokes.find((l) => l.color === t.color && Math.abs(l.path.at(-1)[1] - (buy ? t.y + 5 : t.y - 5)) < 0.01);
      assert.ok(line, "a label 5 px from its line: " + t.s + " " + t.y);
      const end = line.path.at(-1)[0];
      assert.ok(Math.abs(t.x + t.w - Math.min(w - 4, end)) < 0.5, `right-aligned at the end of the line: ${t.x + t.w} ${end}`);
    }
    // Gaps: green or red at 12%, no border (the usual setting), "FVG" 500 11 px in the gap's colour, right-aligned 5 px inside the box and in the
    // middle of its height. Open gaps end where the open liquidity lines end, never at the edge of the chart.
    assert.ok(boxes.length > 0 && borders.length === 0 && (fvgs.length > 0 || !words), `gaps and labels painted, no border: ${boxes.length} ${borders.length} ${fvgs.length}; tallest box ${Math.max(...boxes.map((b) => b.h)).toFixed(1)} px, widest ${Math.max(...boxes.map((b) => b.w)).toFixed(0)} px`);
    for (const b of boxes) assert.match(b.fill, /, 0\.12\d*\)$/, "12% background");
    for (const t of fvgs) {
      assert.deepEqual([t.font.replace(/ Inter.*/, ""), t.base], ["500 11px", "middle"]);
      // The visible right side of the box: a box that goes on past the edge of the chart is cut there.
      const box = boxes.find((b) => b.color === t.color && Math.abs(Math.min(b.x + b.w, w) - 5 - (t.x + t.w)) < 0.5 && Math.abs(b.y + b.h / 2 - t.y) < 0.5);
      assert.ok(box, `"FVG" right-aligned 5 px inside a box of its colour, in the middle: ${JSON.stringify(t)}`);
      assert.ok(box.h >= 15 && box.w >= t.w + 10, "only in a box that holds it");
    }
    const lineEnd = Math.max(...strokes.filter((l) => l.path.at(-1)[0] < w).map((l) => l.path.at(-1)[0]));
    // Both are cut 2 px past the edge when their end is beyond it (zoomed in); otherwise both end inside the chart.
    const boxEnd = Math.max(...boxes.map((b) => b.x + b.w));
    const linesEnd = Math.max(...strokes.map((l) => l.path.at(-1)[0]));
    assert.ok(Math.abs(boxEnd - linesEnd) < 0.5 && (words || boxEnd < w), `open gaps end with the lines, not at the edge: ${boxEnd} ${linesEnd} ${w}`);
    // The ends of the active lines (all at the same place: so many bars past the latest candle).
    return lineEnd;
  };
  const [five, none, three] = [await ending(null), await ending(0), await ending(3)];
  const bar = (five - none) / 5;
  assert.ok(bar > 1 && Math.abs(three - none - 3 * bar) < 1, `5 bars past the latest candle by default, and as set: ${none} ${five} ${three}`);
  await ending(5);
  await shot(p, "f8-ict-liquidity-look");
  await done(p);
  // Zoomed in on the newest candle (at `none` in the pane): the price scale fits fewer candles, so the gaps are taller and "FVG" fits in
  // some. The invented prices follow the clock: at some hours the shown gaps lie above or below these candles, are too thin, or their
  // "FVG" would touch a Buyside or Sell Side label and is left out. Then the chart goes back in time until one is painted, and once more
  // from the newest candle, zoomed in further.
  const left = await p.ev(`document.querySelector(".plot").getBoundingClientRect().x`);
  const wheel = (deltaX, deltaY) => p.s("Input.dispatchMouseEvent", { type: "mouseWheel", x: left + none, y: 480, deltaX, deltaY });
  const word = async (back) => {
    await p.ev("texts = [], fvgs = []");
    if (back) await wheel(-back, 0);
    await sleep(back ? 300 : 2600); // moving the chart paints it at once; standing still, the next price does
    return p.ev("texts.length > 0 && fvgs.length > 0");
  };
  for (const turns of [20, 4]) {
    for (let i = 0; i < turns; i++) await wheel(0, -240);
    let [found, moves] = [await word(0), 0];
    for (; !found && moves < 20; moves++) found = await word(200);
    if (found) break;
    await wheel(200 * moves, 0);
  }
  await ending(null, true);
  await shot(p, "f9-ict-fvg-look");
  assert.equal(await p.ev(`window.canvas0 === ${CANVAS}`), true, "still the same chart");

  await p.click(".indchip[data-type=ict] button", "Hide");
  m = await ictMarks(p);
  assert.deepEqual([m.labels, m.gaps], [[], []], "hidden");
  await p.click(".indchip[data-type=ict] button", "Show");
  await on(p, "H1");
  m = await ictMarks(p);
  assert.ok(m.levels.length > 0, "worked out again from the H1 candles");
  await shot(p, "f4-ict-h1");
  await p.open("/?watched#chart");
  await p.until(`!!document.querySelector(".native .ohlc") && !!document.querySelector(".indchip[data-type=ict]")`);
  await p.click(".indchip[data-type=ict] button", "Remove");
  await p.until(`!document.querySelector(".indchip[data-type=ict]")`);
  m = await ictMarks(p);
  assert.deepEqual([m.labels, m.gaps], [[], []], "removed");
  await p.until(`${PREFS}.then((t) => t?.ict.on === false)`);
  await video(await stop?.(), "f7-ict-desktop");
  assert.deepEqual(p.errors, []);
  await p.close();

  // A guest has it too, kept in this browser.
  const g = await custom(await browser.page(OPEN, { hash: "chart" }));
  await g.until(`!!document.querySelector(".native .plot canvas") && !!document.querySelector(".native .ohlc")`);
  await addIct(g);
  await g.open("/?watched#chart");
  await g.until(`!!document.querySelector(".native .ohlc") && !!document.querySelector(".indchip[data-type=ict]")`);
  assert.ok((await ictMarks(g)).labels.length > 0, "a guest's indicator after a reload");
  assert.deepEqual(g.errors, []);
  await g.close();
});

/** Counts what the indicator paints in the next pictures: its lines, gap boxes, gap borders and words, each kind once by its place (a
 *  picture is painted many times a second). Faint ones are taken lines and filled gaps. */
const ICT_COUNT = `(() => { const c = CanvasRenderingContext2D.prototype; const st = c.stroke, fr = c.fillRect, sr = c.strokeRect, ft = c.fillText, mt = c.moveTo, lt = c.lineTo; let path = [];
  window.ictSeen = { lines: {}, boxes: {}, borders: 0, words: {} };
  c.moveTo = function (x, y) { path = [[x, y]]; return mt.apply(this, arguments) };
  c.lineTo = function (x, y) { path.push([x, y]); return lt.apply(this, arguments) };
  c.stroke = function () { if (["#16a34a", "#dc2626"].includes(this.strokeStyle) && path.length) { const k = this.strokeStyle + "|" + Math.round(path[0][1]) + "|" + this.globalAlpha; ictSeen.lines[k] = 1 } return st.apply(this, arguments) };
  c.fillRect = function (x, y, w, h) { const m = /^rgba\\((22, 163, 74|220, 38, 38), ([\\d.]+)\\)$/.exec(this.fillStyle); if (m) ictSeen.boxes[m[1] + "|" + Math.round(y) + "|" + Math.round(h) + "|" + m[2]] = 1; return fr.apply(this, arguments) };
  c.strokeRect = function () { if (["#16a34a", "#dc2626"].includes(this.strokeStyle)) ictSeen.borders++; return sr.apply(this, arguments) };
  c.fillText = function (s) { if (/^(Buyside|Sell Side|FVG)/.test(s)) ictSeen.words[s + "|" + Math.round(arguments[2])] = 1; return ft.apply(this, arguments) }; })()`;
const ictCount = async (p) => {
  await p.ev("ictSeen.lines = {}, ictSeen.boxes = {}, ictSeen.borders = 0, ictSeen.words = {}");
  await sleep(2600);
  const s = await p.ev("ictSeen");
  const lines = Object.keys(s.lines).map((k) => k.split("|"));
  const boxes = Object.keys(s.boxes).map((k) => k.split("|"));
  return {
    buyside: lines.filter((l) => l[0] === "#16a34a" && Number(l[2]) === 1).length,
    sellside: lines.filter((l) => l[0] === "#dc2626" && Number(l[2]) === 1).length,
    faintLines: lines.filter((l) => Number(l[2]) < 1).length,
    bull: boxes.filter((b) => b[0] === "22, 163, 74" && Number(b[3]) >= 0.12).length,
    bear: boxes.filter((b) => b[0] === "220, 38, 38" && Number(b[3]) >= 0.12).length,
    faintBoxes: boxes.filter((b) => Number(b[3]) < 0.12).length,
    borders: s.borders,
    words: Object.keys(s.words).map((w) => w.split("|")[0]),
  };
};

test("Dlow ICT Liquidity & FVG, clean chart on M1, M5, M15, H1 and H4: at most 3 + 3 lines and 2 + 2 gaps, no history", { skip }, async () => {
  const p = await custom(await native());
  await on(p, "M1");
  await addIct(p);
  await p.ev(ICT_COUNT);
  const counts = {};
  for (const tf of ["M1", "M5", "M15", "H1", "H4"]) {
    if (tf !== "M1") await on(p, tf);
    counts[tf] = await ictCount(p);
    await shot(p, `f10-ict-clean-${tf.toLowerCase()}`);
  }
  console.log("ICT objects painted: " + JSON.stringify(counts));
  for (const [tf, c] of Object.entries(counts)) {
    assert.ok(c.buyside + c.sellside > 0 && c.buyside <= 3 && c.sellside <= 3, `${tf}: at most 3 Buyside and 3 Sell Side lines: ${JSON.stringify(c)}`);
    assert.ok(c.bull <= 2 && c.bear <= 2, `${tf}: at most 2 bullish and 2 bearish gaps: ${JSON.stringify(c)}`);
    assert.deepEqual([c.faintLines, c.faintBoxes, c.borders], [0, 0, 0], `${tf}: no taken lines, no filled gaps, no borders: ${JSON.stringify(c)}`);
  }
  // Before and after on the same candles. "Before" is the look before this change, made again with its settings (history, borders, every
  // level and gap, touched and small gaps); the painter itself was not changed, only what it is given. The two pictures of a timeframe are
  // taken in the same minute, so no candle closed between them (taken again if one did).
  const open = async () => {
    await p.click(".indchip[data-type=ict] .indname");
    await p.until(`!!document.querySelector("dialog .ictset")`);
    await section(p, "General");
  };
  const num = (label, v) => p.ev(`(() => { const i = document.querySelector('dialog input[aria-label="${label}"]'); i.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, "${v}"); i.blur(); })()`);
  await open();
  for (const l of ["Buyside lines shown", "Sell Side lines shown", "Bullish gaps shown", "Bearish gaps shown"]) await num(l, 100);
  await p.click("dialog .setrow", "Hide a gap after its first touch");
  await p.ev(`(() => { const s = document.querySelector('dialog select[aria-label="Smallest gap shown: unit"]'); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set.call(s, "off"); s.dispatchEvent(new Event("change", { bubbles: true })); })()`);
  await p.click("dialog .setrow", "Show history (taken levels and filled gaps)");
  await p.click("dialog .setrow", "Show taken liquidity");
  await p.click("dialog .setrow", "Show filled gaps");
  await section(p, "Style");
  await p.click("dialog .setcheck", "Border");
  await section(p, "General");
  await p.type('dialog [aria-label="Preset name"]', "Before");
  await p.click("dialog .setrow button", "Save");
  await p.click("dialog .addlevel", "Restore defaults");
  await done(p);
  const pairs = {};
  for (const tf of ["M1", "M5", "M15", "H1", "H4"]) {
    await on(p, tf);
    for (let tries = 0; ; tries++) {
      const minute = Math.floor(Date.now() / 60e3);
      const after = await ictCount(p);
      await shot(p, `f11-ict-after-${tf.toLowerCase()}`);
      await open();
      await p.click("dialog .template .btn-flat", "Before");
      await done(p);
      const before = await ictCount(p);
      await shot(p, `f11-ict-before-${tf.toLowerCase()}`);
      await open();
      await p.click("dialog .addlevel", "Restore defaults");
      await done(p);
      pairs[tf] = { before, after, sameMinute: Math.floor(Date.now() / 60e3) === minute };
      if (pairs[tf].sameMinute || tries === 3) break;
    }
  }
  console.log("ICT before and after: " + JSON.stringify(Object.fromEntries(Object.entries(pairs).map(([tf, x]) => [tf, { sameMinute: x.sameMinute, before: x.before.buyside + x.before.sellside + x.before.faintLines + x.before.bull + x.before.bear + x.before.faintBoxes, after: x.after.buyside + x.after.sellside + x.after.bull + x.after.bear }]))));
  for (const [tf, x] of Object.entries(pairs)) {
    assert.ok(x.sameMinute, `${tf}: both pictures in one minute`);
    assert.ok(x.before.faintLines + x.before.faintBoxes + x.before.buyside + x.before.sellside + x.before.bull + x.before.bear >= x.after.buyside + x.after.sellside + x.after.bull + x.after.bear, `${tf}: never more after than before`);
  }
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("Dlow ICT Liquidity & FVG on a phone, dark: the legend and the settings fit and can be read", { skip }, async () => {
  for (const [width, height, lang] of [[390, 844, "en"], [360, 740, "km"]]) {
    const p = await custom(await native({ width, height, lang, theme: "midnight" }));
    await addIct(p);
    assert.ok((await ictMarks(p)).labels.length > 0, "painted at " + width);
    assert.deepEqual(await p.ev(OUT(".indchip[data-type=ict]")), [], "the legend chip at " + width);
    await shot(p, `f5-ict-phone-${width}`);
    await p.click(".indchip[data-type=ict] .indname");
    await p.until(`!!document.querySelector("dialog .ictset")`);
    for (let i = 1; i <= 4; i++) {
      await p.click(`dialog .settabs button:nth-child(${i})`);
      await p.still("dialog[open]");
      assert.deepEqual(await p.ev(OUT("dialog[open]")), [], `tab ${i} fits at ${width}`);
      assert.deepEqual(await p.ev(FAINT("dialog[open]")), [], `tab ${i} can be read at ${width}`);
      if (i < 3) await shot(p, `f6-ict-phone-${width}-${i}`);
    }
    await done(p);
    assert.deepEqual(p.errors, []);
    await p.close();
  }
});

test("indicators with their own panes and lengths", { skip }, async () => {
  const p = await native();
  await p.click(".indicators");
  for (const id of ["sma", "ema", "bb", "rsi", "macd", "atr"]) await p.click("#study-" + id);
  await p.click(".indrow[data-type=rsi] .indname");
  await p.until(`!!document.querySelector('dialog input[aria-label="Length"]')`);
  await p.ev(`(() => { const e = document.querySelector('dialog input[aria-label="Length"]'); e.focus(); e.select() })()`);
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
  const member = (await form("/account/register", { name: "Other", email: "other@example.test", password: "a-long-test-phrase-7", confirm: "a-long-test-phrase-7" })).headers.get("set-cookie").split(";")[0];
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
  for (const route of ["news", "economy", "lessons", "brokers", "settings", "dashboard", "credits", "calendar", "history", "analytics", "accounts"]) {
    await p.ev(`location.hash = "${route}"`);
    await sleep(250);
    assert.equal(await p.ev(asked), false, route + " is open to guests");
  }
  // The P&L pages and the MT5 accounts page are open to a guest; each offers the sign-in where it is needed.
  for (const route of ["calendar", "history", "analytics", "accounts"]) {
    await p.ev(`location.hash = "${route}"`);
    await p.click(route === "accounts" ? ".mt5guest button" : ".pnlbanner button", "Sign in");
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
  await p.click(".pnlbanner button", "Sign in");
  await p.until(asked);
  await p.click("dialog a", "Create an account");
  await p.until(`location.pathname === "/account/register" && !!document.querySelector('input[name="email"]')`);
  for (const [name, value] of [["name", "New person"], ["email", "new@example.test"], ["password", "a-long-test-phrase-9"], ["confirm", "a-long-test-phrase-9"]]) await p.type(`input[name="${name}"]`, value);
  await p.click(".go");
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
    await pick(p, label);
    await drag(p, [0.5, 0.4], [0.7, 0.6]);
  };
  await p.ev(`localStorage.setItem("atc:Native:FIXTURE:Fixture-Demo:XAUUSD.x:H1", '[{"type":"level","color":"#0a0b10","points":[{"t":1765800000,"p":1001}]}]')`);
  await reload();
  await add("Trend Line", GREEN);
  assert.deepEqual((await drawings(p, undefined, "guest")).map((d) => d.type), ["level", "trend"], "the first to open the old drawings has them");
  const join = (name) => p.ev(`fetch("/account/register", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "name=${name}&email=${name.toLowerCase()}-draws%40example.test&password=a-long-test-phrase-5&confirm=a-long-test-phrase-5" }).then((r) => r.ok)`);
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
  for (const id of ["sma", "ema", "bb", "rsi", "macd", "atr"]) if (!(await p.ev(`!!document.querySelector(".indrow[data-type=${id}]")`))) await p.click("#study-" + id);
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
