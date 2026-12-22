// Bar Replay and several charts beside each other, in a real browser: production build + market data server + the bridge program with an
// invented MT5. FIXTURE ONLY: a pass here is NOT evidence of a broker connection or of real prices.
// Run:  ATC_MARKET_PORT=3121 npm run build   then   npm run test:desk-ui      (ATC_SHOTS=folder keeps pictures)
// The build fixes the port, so a market data server that is in use (3020) is never touched.
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { after, afterEach, before, test } from "node:test";
import { closeOf } from "../lib/replay.ts";
import { sleep } from "./browser.mjs";
import { BASE, begin, chart, choose, COUNTS, fill, option, READY, serverNow, skip, start, when } from "./desk-site.mjs";

const SHOTS = process.env.ATC_SHOTS;
let site;
const pages = [];
const shot = async (p, name) => {
  if (!SHOTS) return;
  await sleep(500);
  const { data } = await p.s("Page.captureScreenshot", { format: "jpeg", quality: 88 });
  mkdirSync(SHOTS, { recursive: true });
  writeFileSync(path.join(SHOTS, name + ".jpg"), Buffer.from(data, "base64"));
};
before(async () => {
  if (!skip) site = await start();
});
afterEach(async () => {
  for (const p of pages.splice(0)) await p.close();
});
after(() => site?.close());

/** A page with the native chart. Nothing of an earlier test is in the account, unless `kept`. */
async function open({ kept = false, layout, ...o } = {}) {
  if (!kept) site.clean();
  const p = await chart(site, o);
  pages.push(p);
  if (layout) await choose(p, layout);
  return p;
}
const sync = async (p, what, on) => {
  await p.click(".layoutbtn");
  if ((await p.ev(`document.querySelector('dialog [data-sync="${what}"] input').checked`)) !== on) await p.click(`dialog [data-sync="${what}"]`);
  await p.click('dialog [aria-label="Close"]');
  await p.until(`!document.querySelector("dialog[open]")`);
};
const cells = (p) => p.ev(`[...document.querySelectorAll(".cell")].map((c) => ({ sym: c.querySelector(".celltitle strong")?.textContent, tf: c.querySelector(".celltitle span")?.textContent, active: c.classList.contains("active"), ohlc: [...c.querySelectorAll(".ohlc span:not(.candlechange)")].map((e) => Number(e.lastChild.textContent.replace(/,/g, ""))), replay: !!c.querySelector(".legends .replaymark"), text: c.querySelector(".plotarea").innerText }))`);
const press = async (p, cell, x = 0.4, y = 0.55) => {
  const at = await p.ev(`(() => { const r = document.querySelectorAll(".cell .plot")[${cell}].getBoundingClientRect(); return [r.x + (r.width - 80) * ${x}, r.y + (r.height - 40) * ${y}] })()`);
  for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await p.s("Input.dispatchMouseEvent", { type, x: at[0], y: at[1], button: type === "mouseMoved" ? "none" : "left", clickCount: type === "mouseMoved" ? 0 : 1 });
  return at;
};
const frame = async (p, tf) => {
  await p.click('.times [title="Timeframes"]');
  await p.click("dialog .pickframe", tf);
  await p.until(`document.querySelector(".times .chosen")?.textContent === "${tf}" && !document.querySelector("dialog[open]") && [...document.querySelectorAll(".cell")].every((c) => c.querySelector(".ohlc")) && !document.querySelector(".native .loading")`, 30e3);
};
/** The broker's own candles of the fixture, asked for on a connection of its own. */
const candles = (p, symbol, tf) =>
  p.ev(`(async () => { const { ticket } = await (await fetch("/api/market/ticket", { method: "POST", headers: { "X-Angkor": "market" } })).json();
    const n = wire.sockets.length, ws = new WebSocket("ws://" + location.host + "/market/ws"); wire.sockets.length = n;
    return new Promise((done) => { ws.onopen = () => { ws.send(JSON.stringify({ op: "auth", ticket })); const m = wire.sent.length; ws.send(JSON.stringify({ op: "sub", symbol: "${symbol}", tf: "${tf}" })); wire.sent.length = m; };
      ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.op === "history") { ws.close(); done(m.rows); } }; }) })()`);
const CLOCK = `Date.parse(document.querySelector(".replayclock span").textContent.slice(0, 16).replace(" ", "T") + "Z") / 1e3`;
const clock = (p) => p.ev(CLOCK);
/** The last candle on a chart is the broker's candle that had closed at the clock; or the part of the next one that the one-minute candles until then make. */
async function honest(p, cell, symbol, tf, at) {
  const rows = await candles(p, symbol, tf);
  const closed = rows.filter((r) => closeOf(tf, r[0]) <= at).at(-1);
  const next = rows[rows.indexOf(closed) + 1];
  if (cell.text.includes("Not closed yet")) {
    assert.ok(next[0] < at && closeOf(tf, next[0]) > at, `${tf}: the candle that was running at the clock`);
    const parts = (await candles(p, symbol, "M1")).filter((r) => r[0] >= next[0] && r[0] + 60 <= at);
    assert.equal(parts.length, (at - next[0]) / 60);
    assert.deepEqual(cell.ohlc, [parts[0][1], Math.max(...parts.map((r) => r[2])), Math.min(...parts.map((r) => r[3])), parts.at(-1)[4]], `${tf}: the part until ${when(at)}`);
  } else assert.deepEqual(cell.ohlc, closed.slice(1, 5), `${tf} at ${when(at)}`);
}

test("one chart: the page is as before, with two new buttons; the toolbars are there once", { skip }, async () => {
  const p = await open();
  assert.deepEqual(await p.ev(`[".symbolbar", ".chartbar", ".draw", ".plotarea", ".chartfoot", ".replaybtn", ".layoutbtn"].map((s) => document.querySelectorAll(s).length)`), [1, 1, 1, 1, 1, 1, 1]);
  assert.deepEqual(await p.ev(`[".celltitle", ".cellmax", ".replay", ".over", ".multi"].map((s) => document.querySelectorAll(s).length)`), [0, 0, 0, 0, 0]);
  assert.equal(await p.ev(`(() => { const a = document.querySelector(".chartframe").getBoundingClientRect(), b = document.querySelector(".workspace").getBoundingClientRect(); return Math.round(b.bottom - a.bottom) })()`), 1, "the chart fills its place");
  await shot(p, "01-one-chart");
  assert.deepEqual(p.errors, []);
});

test("replay: a click on a candle starts it there; nothing later is shown, and live prices do not move it", { skip }, async () => {
  const p = await open();
  await frame(p, "M1");
  await p.click(".replaybtn");
  await p.until(`document.querySelector(".replayhint")?.textContent.includes("Click the candle") && !!document.querySelector(".plot.picking")`);
  const [x, y] = await p.ev(`(() => { const r = document.querySelector(".plot").getBoundingClientRect(); return [r.x + r.width * 0.5, r.y + r.height * 0.4] })()`);
  await p.s("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  await sleep(200);
  await shot(p, "02-choose-the-start");
  // When a minute ends, the live chart moves on by one candle and another one is under the pointer: not between reading and clicking.
  if (Date.now() % 60e3 > 55e3) await sleep(60500 - (Date.now() % 60e3));
  const pointed = (await cells(p))[0].ohlc; // the legend shows the candle under the pointer
  for (const type of ["mousePressed", "mouseReleased"]) await p.s("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 });
  await p.until(`!!document.querySelector(".replayclock")`);
  await p.s("Input.dispatchMouseEvent", { type: "mouseMoved", x: 5, y: 5 });
  await sleep(300);
  const at = await clock(p);
  const [cell] = await cells(p);
  assert.deepEqual(cell.ohlc, pointed, "the candle that was clicked is the newest one now");
  assert.ok(cell.replay && at < serverNow() - 600);
  await honest(p, cell, "XAUUSD", "M1", at);
  await shot(p, "03-replay-one-chart");
  // Live prices come all the time (the invented market moves every second); the replay stands still.
  const before = await p.ev(`document.querySelector(".plotarea").innerText + document.querySelector(".plot tr td:nth-child(2) canvas").toDataURL().length`);
  await sleep(3500);
  assert.equal(await p.ev(`document.querySelector(".plotarea").innerText + document.querySelector(".plot tr td:nth-child(2) canvas").toDataURL().length`), before, "frozen");
  assert.ok(!(await p.ev(`!!document.querySelector(".feedwarn, .legends [title='The running candle closes in']")`)), "nothing on it looks live");
  // One candle further, and back.
  await p.click('.replay [aria-label="Next candle"]');
  await p.until(`${CLOCK} === ${at + 60}`);
  await honest(p, (await cells(p))[0], "XAUUSD", "M1", at + 60);
  await p.click('.replay [aria-label="Previous candle"]');
  await p.click('.replay [aria-label="Previous candle"]');
  await p.until(`${CLOCK} === ${at - 60}`);
  await honest(p, (await cells(p))[0], "XAUUSD", "M1", at - 60);
  await p.click('.replay [aria-label="Restart"]');
  await p.until(`${CLOCK} === ${at}`);
  // Back to the market: the newest candle, and the usual foot.
  await p.click('.replay [aria-label="Return to the live market"]');
  await p.until(`!document.querySelector(".replay") && !!document.querySelector(".chartfoot") && !!document.querySelector(".legends [title='The running candle closes in']")`, 60e3);
  const rows = await candles(p, "XAUUSD", "M1");
  assert.equal((await cells(p))[0].ohlc[0], rows.at(-1)[1], "the running candle");
  assert.deepEqual(p.errors, []);
});

test("replay: every speed shows one candle after the other at its pace; pause, resume and exit", { skip }, async () => {
  const p = await open();
  await frame(p, "M1");
  const start = Math.floor(serverNow() / 60) * 60 - 5 * 3600;
  await begin(p, start);
  assert.equal(await clock(p), start);
  for (const speed of [0.5, 1, 2, 3, 5, 10, 20]) {
    await option(p, "Speed", speed);
    // Every value of the clock is written down with its time, by the page itself.
    await p.ev(`(() => { window.ticks = []; window.eye?.disconnect(); window.eye = new MutationObserver(() => ticks.push([performance.now(), ${CLOCK}])); eye.observe(document.querySelector(".replayclock span"), { characterData: true, childList: true, subtree: true }); })()`);
    await p.click('.replay [aria-label="Play"]');
    await sleep(speed < 1 ? 4600 : 2600);
    await p.click('.replay [aria-label="Pause"]');
    const ticks = await p.ev("ticks");
    assert.ok(ticks.length >= 2, speed + "x moves");
    assert.ok(ticks.every(([, t], i) => !i || t - ticks[i - 1][1] === 60), speed + "x: none is left out");
    const pace = (ticks.length - 1) / ((ticks.at(-1)[0] - ticks[0][0]) / 1e3);
    assert.ok(Math.abs(pace - speed) / speed < 0.2, `${speed}x shows ${pace.toFixed(2)} candles a second`);
    const at = await clock(p);
    await sleep(400);
    assert.equal(await clock(p), at, "paused");
    await honest(p, (await cells(p))[0], "XAUUSD", "M1", at);
  }
  await p.click('.replay [aria-label="Exit replay"]');
  await p.until(`!document.querySelector(".replay") && !!document.querySelector(".chartfoot")`);
  assert.deepEqual(p.errors, []);
});

test("replay: a date is found also in older pages; one before the history is said so, with the oldest moment", { skip }, async () => {
  const p = await open();
  await frame(p, "M1");
  const old = Math.floor(serverNow() / 60) * 60 - 60 * 3000; // more than one page of 1,500 candles back
  await begin(p, old);
  assert.equal(await clock(p), old);
  await p.click(".replayclock");
  await fill(p, "dialog .moment input", "2019-05-06T07:08");
  await p.click("dialog .moment .primary");
  await p.until(`document.querySelector(".replaynote")?.textContent.includes("no history that far back")`, 60e3);
  assert.equal(await clock(p), old, "the replay stays where it was");
  await shot(p, "04-no-history");
  await p.click(".replaynote .btn-flat");
  await p.until(`!document.querySelector(".replaynote") && ${CLOCK} < ${old}`);
  assert.deepEqual(p.errors, []);
});

test("replay: indicators come from the candles that are shown; drawings stay apart from the live ones until they are saved", { skip }, async () => {
  const p = await open();
  await frame(p, "M5");
  const draw = async (group, name, ...points) => {
    await p.click(`.draw [data-group="${group}"]`);
    await p.click(`.toolmenu [role="menuitemradio"]`, name);
    await p.until(`!document.querySelector(".toolmenu:not(.leaving)")`);
    for (const [x, y] of points) await press(p, 0, x, y);
  };
  const live = `(JSON.parse(Object.entries(localStorage).find(([k]) => k.startsWith("atc:drawings:v2:") && k.endsWith(":XAUUSD.x"))?.[1] || "{}").drawings || [])`;
  await draw("lines", "Horizontal Line", [0.3, 0.3]);
  await p.until(`${live}.length === 1`);
  await p.click(".indicators");
  await p.click('dialog label[for="study-ema"]');
  await p.click('dialog label[for="study-ict"]');
  await p.click('dialog [aria-label="Close"]');
  const start = Math.floor(serverNow() / 300) * 300 - 40 * 300;
  await begin(p, start);
  await p.until(`!!document.querySelector(".legends .ictchip")`);
  // The EMA of the shown candles, worked out again from the broker's candles until the clock.
  const { STUDIES, lengthOf } = await import("../lib/indicators.ts");
  const ema = STUDIES.find((s) => s.id === "ema");
  const m = ema.make(lengthOf(ema));
  const rows = (await candles(p, "XAUUSD", "M5")).filter((r) => r[0] + 300 <= start);
  let value;
  for (const r of rows) value = m.push({ time: r[0], open: r[1], high: r[2], low: r[3], close: r[4], volume: r[5] })[0];
  const said = await p.ev(`Number([...document.querySelectorAll(".legends > span")].find((e) => e.textContent.includes("EMA")).querySelector("b").textContent.replace(/,/g, ""))`);
  assert.ok(Math.abs(said - value) < 0.011, `EMA ${said}, worked out ${value}`);
  // Objects in the replay: a trend line, a rectangle, a Fibonacci, a long and a short position.
  assert.equal(await p.ev(`document.querySelector('.edits [title="Undo"]').disabled`), true, "the live line is not here");
  await draw("lines", "Trend Line", [0.2, 0.3], [0.5, 0.5]);
  await draw("shapes", "Rectangle", [0.3, 0.6], [0.5, 0.75]);
  await draw("fib", "Fibonacci Retracement", [0.15, 0.25], [0.45, 0.6]);
  await draw("measure", "Long Position", [0.3, 0.45]);
  await draw("measure", "Short Position", [0.55, 0.45]);
  await shot(p, "05-replay-drawings");
  assert.equal(await p.ev(`${live}.length`), 1, "the live drawings have not changed");
  await p.click('.replay [aria-label="Next candle"]');
  await p.click('.replay [aria-label="Exit replay"]');
  await p.until(`document.querySelector("dialog[open]")?.textContent.includes("Drawings that you made in the replay: 5")`);
  await p.click("dialog .primary", "Save to the live chart");
  await p.until(`!document.querySelector(".replay") && ${live}.length === 6`);
  // Another replay, thrown away.
  await begin(p, start);
  await draw("lines", "Horizontal Line", [0.3, 0.3]);
  await p.click('.replay [aria-label="Return to the live market"]');
  await p.click("dialog .outline", "Discard");
  await p.until(`!document.querySelector(".replay, dialog[open]")`);
  assert.equal(await p.ev(`${live}.length`), 6);
  assert.deepEqual(p.errors, []);
});

test("layouts: one, two, three, four and six charts, each drawn, on one connection; the toolbars belong to the chart in use", { skip }, async () => {
  const p = await open();
  for (const layout of ["2c", "2r", "3", "4", "6"]) {
    await choose(p, layout);
    const all = await p.ev(`[...document.querySelectorAll(".cell")].map((c) => { const r = c.querySelector(".plotarea").getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round) })`);
    const box = await p.ev(`(() => { const r = document.querySelector(".cells").getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round) })()`);
    assert.equal(all.length, COUNTS[layout]);
    const area = all.reduce((n, r) => n + r[2] * r[3], 0) / (box[2] * box[3]);
    assert.ok(area > 0.98 && area <= 1.001, `${layout} fills the place: ${area}`);
    assert.deepEqual(await p.ev(`[".symbolbar", ".chartbar", ".draw", ".chartfoot", ".cell.active"].map((s) => document.querySelectorAll(s).length)`), [1, 1, 1, 1, 1], layout);
    await shot(p, "06-layout-" + layout);
  }
  const six = await cells(p);
  assert.equal(new Set(six.map((c) => c.tf)).size, 6, "six timeframes");
  assert.deepEqual(await p.ev(`[wire.sockets.length, wire.sockets.filter((s) => s.readyState === 1).length]`), [1, 1], "one WebSocket for six charts");
  // A press makes a chart the one in use; the toolbar shows its timeframe, and its border is blue.
  await press(p, 4);
  await p.until(`document.querySelectorAll(".cell")[4].classList.contains("active")`);
  assert.equal(await p.ev(`document.querySelector(".times .chosen").textContent`), six[4].tf);
  assert.match(await p.ev(`getComputedStyle(document.querySelectorAll(".cell")[4].querySelector(".plotarea"), "::after").boxShadow`), /inset/);
  // Independent: another symbol, timeframe, chart type and indicator on this one only.
  await frame(p, "M3");
  await p.click(".pair");
  await p.click("dialog .option", "EURUSD.x");
  await p.click('[title="Chart type"]');
  await p.click("dialog .option", "Line");
  await p.click(".indicators");
  await p.click('dialog label[for="study-rsi"]');
  await p.click('dialog [aria-label="Close"]');
  await p.until(`document.querySelectorAll(".cell")[4].innerText.includes("RSI")`);
  const now = await cells(p);
  assert.deepEqual([now[4].sym, now[4].tf], ["EURUSD.x", "M3"]);
  for (const i of [0, 1, 2, 3, 5]) assert.ok(now[i].sym === "XAUUSD.x" && now[i].tf === six[i].tf && !now[i].text.includes("RSI"), "chart " + i + " has not changed");
  await shot(p, "07-independent");
  // Enlarged, and back.
  await p.click(".cell.active .cellmax");
  await p.until(`document.querySelectorAll(".cell").length === 1 && document.querySelector(".cell .legends")?.innerText.includes("RSI")`);
  await p.click(".cellmax");
  await p.until(`document.querySelectorAll(".cell").length === 6`);
  // Everything is there again after a reload.
  await sleep(900);
  const kept = (await cells(p)).map(({ sym, tf, active }) => ({ sym, tf, active }));
  await p.open("/?again#chart");
  await p.until(`document.querySelectorAll(".cell").length === 6 && [...document.querySelectorAll(".cell")].every((c) => c.querySelector(".ohlc")) && ${READY}`, 40e3);
  assert.deepEqual((await cells(p)).map(({ sym, tf, active }) => ({ sym, tf, active })), kept);
  assert.ok((await cells(p))[4].text.includes("RSI"));
  assert.deepEqual(p.errors, []);
  // On another device the same person finds the same workspace; a guest of this website does not.
  const q = await open({ kept: true });
  await q.until(`document.querySelectorAll(".cell").length === 6 && [...document.querySelectorAll(".cell")].every((c) => c.querySelector(".ohlc"))`, 40e3);
  assert.deepEqual((await cells(q)).map(({ sym, tf, active }) => ({ sym, tf, active })), kept);
});

test("fewer charts: their price streams end, and no canvas or connection is left behind", { skip }, async () => {
  const p = await open({ layout: "6" });
  const heap = async () => {
    for (let i = 0; i < 3; i++) await p.s("HeapProfiler.collectGarbage");
    const { metrics } = await p.s("Performance.getMetrics");
    return Object.fromEntries(metrics.map((m) => [m.name, m.value]));
  };
  await p.s("Performance.enable");
  await choose(p, "1");
  await sleep(1800);
  const first = await heap();
  const sent = await p.ev("wire.sent");
  assert.equal(sent.filter((m) => m.op === "unsub").length, 5, "five streams ended");
  for (let i = 0; i < 6; i++) {
    await choose(p, "6");
    await choose(p, "1");
  }
  await sleep(1800);
  const last = await heap();
  assert.equal(await p.ev("wire.sockets.filter((s) => s.readyState === 1).length"), 1);
  assert.equal(await p.ev(`document.querySelectorAll(".plot canvas").length`), await p.ev(`document.querySelectorAll(".cell .plot canvas").length`));
  assert.ok(last.Nodes < first.Nodes * 1.5 + 500, `DOM nodes ${first.Nodes} -> ${last.Nodes}`);
  assert.ok(last.JSEventListeners < first.JSEventListeners * 1.3 + 60, `listeners ${first.JSEventListeners} -> ${last.JSEventListeners}`);
  assert.ok(last.JSHeapUsedSize < first.JSHeapUsedSize + 12e6, `heap ${first.JSHeapUsedSize} -> ${last.JSHeapUsedSize}`);
  assert.deepEqual(p.errors, []);
});

test("together: symbol, timeframe, crosshair, date and drawings, each only when it is on", { skip }, async () => {
  const p = await open({ layout: "4" });
  await press(p, 0);
  await sync(p, "symbol", true);
  await p.click(".pair");
  await p.click("dialog .option", "EURUSD.x");
  await p.until(`[...document.querySelectorAll(".celltitle strong")].every((e) => e.textContent === "EURUSD.x")`);
  await sync(p, "symbol", false);
  await p.click(".pair");
  await p.click("dialog .option", "XAUUSD.x");
  await p.until(`[...document.querySelectorAll(".celltitle strong")].map((e) => e.textContent).join() === "XAUUSD.x,EURUSD.x,EURUSD.x,EURUSD.x"`);
  await sync(p, "tf", true);
  await frame(p, "M15");
  assert.ok((await cells(p)).every((c) => c.tf === "M15"));
  await sync(p, "tf", false);
  // The crosshair of the others is painted, not the pointer's own: look for its dashed line on their canvases.
  await p.ev(`(() => { window.dashes = {}; const c = CanvasRenderingContext2D.prototype, d = c.setLineDash; c.setLineDash = function (a) { this.dash = String(a); return d.call(this, a); }; const s = c.stroke; c.stroke = function (...a) { if (this.dash === "5,4") { const i = [...document.querySelectorAll(".cell")].findIndex((x) => x.contains(this.canvas)); dashes[i] = (dashes[i] || 0) + 1; } return s.apply(this, a); }; })()`);
  const move = async (cell, x, y) => {
    const r = await p.ev(`(() => { const r = document.querySelectorAll(".cell .plot")[${cell}].getBoundingClientRect(); return [r.x + r.width * ${x}, r.y + r.height * ${y}] })()`);
    await p.s("Input.dispatchMouseEvent", { type: "mouseMoved", x: r[0], y: r[1] });
    await sleep(250);
  };
  await p.ev("window.dashes = {}");
  await move(1, 0.4, 0.4);
  await move(1, 0.5, 0.5);
  const seen = await p.ev("dashes");
  assert.ok(seen[0] && seen[2] && seen[3] && !seen[1], "on the others, not on the one that is pointed at: " + JSON.stringify(seen));
  assert.ok(seen[2] > seen[0], "another symbol gets the moment, but no price: " + JSON.stringify(seen));
  await shot(p, "08-crosshair");
  await sync(p, "cross", false);
  await sleep(300);
  await p.ev("window.dashes = {}");
  await move(1, 0.45, 0.45);
  assert.deepEqual(await p.ev("dashes"), {});
  // Drawings of one symbol are on all charts of it, and never on another symbol.
  const kept = `Object.fromEntries(Object.entries(localStorage).filter(([k]) => k.startsWith("atc:drawings:v2:")).map(([k, v]) => [k.split(":").at(-1), JSON.parse(v).drawings.length]))`;
  const line = async (cell) => {
    await press(p, cell);
    await p.click('.draw [data-group="lines"]');
    await p.click('.toolmenu [role="menuitemradio"]', "Horizontal Line");
    await p.until(`!document.querySelector(".toolmenu:not(.leaving)")`);
    await press(p, cell, 0.5, 0.4);
  };
  await line(1);
  await p.until(`(${kept})["EURUSD.x"] === 1`);
  assert.ok(!(await p.ev(`(${kept})["XAUUSD.x"]`)));
  await sync(p, "drawings", false);
  await line(2);
  await p.until(`(${kept})["EURUSD.x#3"] === 1`);
  assert.equal(await p.ev(`(${kept})["EURUSD.x"]`), 1, "the first chart's stay as they were");
  assert.deepEqual(p.errors, []);
});

test("a tool that was chosen goes over to the chart that is pressed", { skip }, async () => {
  const p = await open({ layout: "2c" });
  await press(p, 0);
  await p.click('.draw [data-group="lines"]');
  await p.click('.toolmenu [role="menuitemradio"]', "Horizontal Line");
  await p.until(`!document.querySelector(".toolmenu:not(.leaving)")`);
  await press(p, 1, 0.5, 0.5);
  await p.until(`document.querySelectorAll(".cell")[1].classList.contains("active") && Object.entries(localStorage).some(([k, v]) => k.startsWith("atc:drawings:v2:") && JSON.parse(v).drawings.length === 1)`);
  assert.deepEqual(p.errors, []);
});

test("four timeframes, one replay clock: each shows only what had closed, or the traded part of the next candle", { skip }, async () => {
  const p = await open({ layout: "4" });
  for (const [i, tf] of ["M1", "M5", "M15", "H1"].entries()) {
    await press(p, i);
    await p.until(`document.querySelectorAll(".cell")[${i}].classList.contains("active")`);
    await frame(p, tf);
  }
  await press(p, 0);
  const at = Math.floor(serverNow() / 3600) * 3600 - 3 * 3600 - 41 * 60; // nineteen minutes past an hour
  await begin(p, at);
  await p.until(`document.querySelectorAll(".legends .replaymark").length === 4`);
  const check = async (t) => {
    const all = await cells(p);
    for (const [i, tf] of ["M1", "M5", "M15", "H1"].entries()) await honest(p, all[i], "XAUUSD", tf, t);
    return all;
  };
  const first = await check(at);
  assert.deepEqual(first.map((c) => c.text.includes("Not closed yet")), [false, true, true, true]);
  await shot(p, "09-replay-four-charts");
  const next = async (n) => {
    for (let i = 0; i < n; i++) await p.click('.replay [aria-label="Next candle"]');
  };
  await next(1);
  await p.until(`${CLOCK} === ${at + 60}`);
  await check(at + 60);
  // One step can follow the candles of a larger timeframe.
  await option(p, "Step", "H1");
  await next(1);
  await p.until(`${CLOCK} === ${at + 41 * 60}`);
  assert.deepEqual((await check(at + 41 * 60)).map((c) => c.text.includes("Not closed yet")), [false, false, false, false], "on the hour all of them have closed");
  // Playing, all go together.
  await option(p, "Step", "auto");
  await option(p, "Speed", 20);
  await p.click('.replay [aria-label="Play"]');
  await sleep(2000);
  await p.click('.replay [aria-label="Pause"]');
  await check(await clock(p));
  // Apart: only the chart in use goes on.
  await p.click('.replay [aria-label="All charts follow one replay clock"]');
  await p.until(`document.querySelector('.replay [aria-label="All charts follow one replay clock"]').getAttribute("aria-pressed") === "false"`);
  const before = await cells(p);
  await next(3);
  await sleep(300);
  const later = await cells(p);
  assert.notDeepEqual(later[0].ohlc, before[0].ohlc);
  for (const i of [1, 2, 3]) assert.deepEqual(later[i].ohlc, before[i].ohlc);
  await p.click('.replay [aria-label="Return to the live market"]');
  await p.until(`document.querySelectorAll(".legends .replaymark").length === 3 && !document.querySelector(".replay")`);
  assert.deepEqual(p.errors, []);
});

test("phone: one chart, two when it is asked for; the controls are large enough for a finger and nothing is cut off", { skip }, async () => {
  for (const width of [360, 390]) {
    const p = await open({ width, height: 844 });
    assert.equal(await p.ev(`document.querySelectorAll(".cell").length`), 1);
    await p.click(".layoutbtn");
    assert.deepEqual(await p.ev(`[...document.querySelectorAll("dialog [data-layout]")].map((e) => e.dataset.layout)`), ["1", "2r"]);
    await shot(p, `10-phone-${width}-layouts`);
    await p.click('dialog [aria-label="Close"]');
    const start = Math.floor(serverNow() / 3600) * 3600 - 30 * 3600;
    await p.click(".replaybtn");
    await p.until(`!!document.querySelector(".replayrow .moment")`);
    const fits = `[...document.querySelectorAll(".replay button, .replay select, .replay input, .chartbar button")].filter((e) => e.getClientRects().length).filter((e) => { const r = e.getBoundingClientRect(); return r.left < -0.5 || r.right > innerWidth + 0.5 }).map((e) => e.title || e.ariaLabel)`;
    assert.deepEqual(await p.ev(fits), []);
    await shot(p, `11-phone-${width}-choose`);
    await fill(p, ".replayrow .moment input", when(start));
    await p.click(".replayrow .moment .primary");
    await p.until(`!!document.querySelector(".replayclock")`, 30e3);
    assert.deepEqual(await p.ev(fits), []);
    // The words in the selects have room: a select cuts them off without a sign that a size check could see.
    const words = `[...document.querySelectorAll(".replay select")].filter((e) => { const s = getComputedStyle(e), c = document.createElement("canvas").getContext("2d"); c.font = s.fontWeight + " " + s.fontSize + " " + s.fontFamily; return [...e.options].some((o) => c.measureText(o.textContent).width > e.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight) + 0.5); }).map((e) => e.ariaLabel + " " + e.offsetWidth)`;
    assert.deepEqual(await p.ev(words), []);
    const small = await p.ev(`[...document.querySelectorAll(".replay button, .replay select")].filter((e) => { const r = e.getBoundingClientRect(); return r.height < 43.5 || (e.tagName === "BUTTON" && r.width < 43.5) }).map((e) => (e.title || e.ariaLabel) + " " + e.offsetWidth + "x" + e.offsetHeight)`);
    assert.deepEqual(small, [], "44 pixels");
    assert.equal(await p.ev("document.documentElement.scrollWidth <= innerWidth"), true);
    await shot(p, `12-phone-${width}-replay`);
    await p.click('.replay [aria-label="Return to the live market"]');
    await choose(p, "2r");
    await press(p, 1);
    await p.until(`document.querySelectorAll(".cell")[1].classList.contains("active")`);
    await shot(p, `13-phone-${width}-two`);
    // Two charts have two more controls in the replay row: still two rows, nothing cut off.
    await begin(p, start);
    await p.until(`document.querySelectorAll(".legends .replaymark").length === 2`);
    assert.deepEqual(await p.ev(fits), []);
    assert.deepEqual(await p.ev(words), []);
    assert.ok((await p.ev(`document.querySelector(".replayrow").offsetHeight`)) <= 104, "two rows");
    assert.equal(await p.ev(`document.querySelector('.replay select[aria-label="Step"]').selectedOptions[0].textContent`), "Auto");
    await shot(p, `17-phone-${width}-replay-two`);
    await p.click('.replay [aria-label="Return to the live market"]');
    await p.until(`!document.querySelector(".replay")`);
    // Full screen on a phone is the chart in use alone.
    await p.click('.native [title="Full screen"]');
    await p.until(`document.querySelectorAll(".cell").length === 1`);
    await p.click('.native [title="Exit full screen"]');
    await p.until(`document.querySelectorAll(".cell").length === 2`);
    assert.deepEqual(p.errors, []);
    await p.close();
  }
});

test("a finger on the phone: a tap chooses the start, two fingers zoom, one finger scrolls", { skip }, async () => {
  const p = await open({ width: 390, height: 844 });
  await p.s("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await p.click(".replaybtn");
  await p.until(`!!document.querySelector(".plot.picking")`);
  const r = await p.ev(`(() => { const r = document.querySelector(".plot").getBoundingClientRect(); return [r.x, r.y, r.width, r.height] })()`);
  const touch = (type, ...points) => p.s("Input.dispatchTouchEvent", { type, touchPoints: points.map(([x, y], id) => ({ x: r[0] + r[2] * x, y: r[1] + r[3] * y, id })) });
  await touch("touchStart", [0.5, 0.45]);
  await touch("touchEnd");
  await p.until(`!!document.querySelector(".replayclock")`);
  const picture = () => p.ev(`document.querySelector(".plot tr td:nth-child(2) canvas").toDataURL()`);
  await sleep(300);
  const first = await picture();
  await touch("touchStart", [0.4, 0.5], [0.6, 0.5]);
  for (let i = 1; i <= 6; i++) await touch("touchMove", [0.4 - i * 0.04, 0.5], [0.6 + i * 0.04, 0.5]);
  await touch("touchEnd");
  await sleep(400);
  const zoomed = await picture();
  assert.notEqual(zoomed, first, "two fingers");
  await touch("touchStart", [0.3, 0.5]);
  for (let i = 1; i <= 6; i++) await touch("touchMove", [0.3 + i * 0.06, 0.5]);
  await touch("touchEnd");
  await sleep(900);
  assert.notEqual(await picture(), zoomed, "one finger");
  assert.deepEqual(p.errors, []);
});

test("tablet: one, two or four charts; a desktop workspace of six is kept and shown as four", { skip }, async () => {
  const p = await open({ layout: "6" });
  await sleep(700);
  await p.size(1024, 768);
  await p.until(`document.querySelectorAll(".cell").length === 4`);
  await p.click(".layoutbtn");
  assert.deepEqual(await p.ev(`[...document.querySelectorAll("dialog [data-layout]")].map((e) => e.dataset.layout)`), ["1", "2c", "2r", "4"]);
  await p.click('dialog [aria-label="Close"]');
  await shot(p, "14-tablet-four");
  await p.size(1440, 900);
  await p.until(`document.querySelectorAll(".cell").length === 6`);
  assert.deepEqual(p.errors, []);
});

test("guests keep their workspace in this browser only, apart from that of a member; replay works for them too", { skip }, async () => {
  const p = await open({ guest: true, layout: "2c" });
  await sleep(700);
  assert.deepEqual(await p.ev(`Object.keys(localStorage).filter((k) => k.startsWith("atc:desk:"))`), ["atc:desk:guest"]);
  await begin(p, Math.floor(serverNow() / 3600) * 3600 - 20 * 3600);
  await p.until(`document.querySelectorAll(".legends .replaymark").length === 2`);
  await p.click('.replay [aria-label="Exit replay"]');
  // The record of another person in the same browser is never read, nor are the older places that say it is theirs.
  await p.ev(`(() => { localStorage.setItem("atc:desk:somebody-else", localStorage.getItem("atc:desk:guest")); localStorage.removeItem("atc:desk:guest"); localStorage.setItem("atc:deskOwner", '"somebody-else"'); localStorage.setItem("atc:nativeTf", '"MN1"'); localStorage.setItem("atc:options", '{"rsi":true}'); })()`);
  await p.open("/?another#chart");
  await p.until(READY, 30e3);
  assert.equal(await p.ev(`document.querySelectorAll(".cell").length`), 1);
  assert.equal(await p.ev(`document.querySelector(".times .chosen").textContent`), "H1");
  assert.ok(!(await p.ev(`document.querySelector(".legends").innerText.includes("RSI")`)));
  assert.deepEqual(p.errors, []);
});

test("without any candles (nobody is signed in here): replay says so after a while, and exit works", { skip }, async () => {
  const p = await site.browser.page(BASE, { hash: "chart" });
  pages.push(p);
  await p.until(`document.querySelector(".native .loading.notice")?.textContent.includes("Sign in to see")`);
  await p.click(".replaybtn");
  await fill(p, ".replayrow .moment input", when(serverNow() - 86400));
  await p.click(".replayrow .moment .primary");
  await p.until(`document.querySelector(".replayhint")?.textContent.includes("Loading older candles")`);
  await p.until(`document.querySelector(".replaynote")?.textContent.includes("There are no candles")`, 12e3);
  await shot(p, "16-no-candles");
  await p.click('.replay [aria-label="Exit replay"]');
  await p.until(`!document.querySelector(".replay") && !!document.querySelector(".chartfoot")`);
});

test("both languages and the dark theme", { skip }, async () => {
  const p = await open({ lang: "km", theme: "midnight", layout: "3" });
  await begin(p, Math.floor(serverNow() / 3600) * 3600 - 40 * 3600);
  await shot(p, "15-khmer-dark-replay");
  assert.ok(await p.ev(`!!document.querySelector('.replay [aria-label="ទៀនបន្ទាប់"]')`));
  assert.deepEqual(p.errors, []);
});
