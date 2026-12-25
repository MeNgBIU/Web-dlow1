// Many indicators on the chart page, in a real browser: production build + market data server + the bridge program with an invented MT5.
// FIXTURE ONLY: a pass here is NOT evidence of a broker connection or of real prices.
// Run:  ATC_MARKET_PORT=3121 npm run build   then   npm run test:indicators-ui      (ATC_SHOTS=folder keeps pictures)
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { after, afterEach, before, test } from "node:test";
import { settingsOf, STUDIES, studyOf } from "../lib/indicators.ts";
import { sleep } from "./browser.mjs";
import { begin, chart, choose, READY, serverNow, skip, start } from "./desk-site.mjs";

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

async function open({ kept = false, layout, ...o } = {}) {
  if (!kept) site.clean();
  const p = await chart(site, o);
  pages.push(p);
  if (layout) await choose(p, layout);
  return p;
}
const again = async (p, name) => {
  await sleep(900); // what was changed last is sent after half a second
  await p.open(`/?${name}#chart`);
  await p.until(READY, 30e3);
};
const closed = (p) => p.until(`!document.querySelector("dialog[open]")`);
const add = async (p, ...types) => {
  await p.click(".indicators");
  for (const type of types) await p.click("#study-" + type);
  await p.click('dialog [aria-label="Close"]');
  await closed(p);
};
/** The indicators above the candles of a chart: kind, name, value as it is written, colour of the value, and whether it is shown. */
const chips = (p, cell = 0) =>
  p.ev(`[...document.querySelectorAll(".cell")[${cell}].querySelectorAll(".indchip")].map((e) => ({ type: e.dataset.type, name: e.querySelector(".indname").textContent, value: e.querySelector("b")?.textContent.trim() ?? null, color: e.querySelector("b i")?.style.color ?? null, off: e.classList.contains("off") }))`);
const names = async (p, cell) => (await chips(p, cell)).map((c) => c.name);
/** Opens the settings of the n-th indicator of the legend. */
const settings = async (p, n, tab) => {
  await p.ev(`document.querySelectorAll(".cell.active .indchip .indname")[${n}].click()`);
  await p.until(`!!document.querySelector("dialog[open].side")`);
  if (tab) await p.click("dialog .settabs button", tab);
};
const done = async (p) => {
  await p.click("dialog .setfoot .primary");
  await closed(p);
};
const number = async (p, label, value) => {
  await p.type(`dialog input[aria-label="${label}"]`, String(value));
};
/** Something from the menu of the n-th indicator. */
const menu = async (p, n, what) => {
  await p.ev(`[...document.querySelectorAll(".cell.active .indchip")[${n}].querySelectorAll("button")].at(-1).click()`);
  await p.click(".ctxmenu button", what);
  await p.until(`!document.querySelector(".ctxmenu")`);
};
const record = (p, field) => p.ev(`fetch("/api/market/${field}", { cache: "no-store" }).then((r) => r.json()).then((j) => j.${field})`);
const CANVAS = `document.querySelector(".cell .plot tr td:nth-child(2) canvas")`;
const panes = (p, cell = 0) => p.ev(`[...document.querySelectorAll(".cell")[${cell}].querySelectorAll(".plot table tr")].length / 2`); // each pane has a row, with a line between two of them, and the time axis has one

test("three EMA on one chart: each with its own length, colour, name, eye, copy, reset and removal; the chart is never made again", { skip }, async () => {
  const p = await open();
  await p.ev(`window.canvas0 = ${CANVAS}, window.socket0 = wire.sent.length`);
  await add(p, "ema", "ema", "ema");
  assert.deepEqual(await names(p), ["Vol", "EMA 20", "EMA 20", "EMA 20"]);
  await settings(p, 2);
  await number(p, "Length", 50);
  await done(p);
  await settings(p, 3);
  await number(p, "Length", 200);
  await p.ev(`(() => { const s = document.querySelector('dialog select[aria-label="Price used"]'); s.value = "hl2"; s.dispatchEvent(new Event("change", { bubbles: true })); })()`);
  await shot(p, "01-settings-inputs");
  await done(p);
  await p.until(`document.querySelector(".cell .legends").textContent.includes("EMA 200 hl2 ")`);
  let c = await chips(p);
  assert.deepEqual(c.map((x) => x.name), ["Vol", "EMA 20", "EMA 50", "EMA 200 hl2"]);
  assert.equal(new Set(c.slice(1).map((x) => x.value)).size, 3, JSON.stringify(c));
  assert.equal(new Set(c.slice(1).map((x) => x.color)).size, 3, "three colours: " + JSON.stringify(c));
  await shot(p, "02-three-ema");
  // The eye of one.
  await p.click('.indchip button[aria-label="Hide: EMA 50"]');
  await p.until(`document.querySelectorAll(".indchip.off").length === 1`);
  c = await chips(p);
  assert.deepEqual(c.map((x) => [x.off, x.value === null]), [[false, false], [false, false], [true, true], [false, false]]);
  await p.click('.indchip button[aria-label="Show: EMA 50"]');
  // A colour and a width of one.
  await settings(p, 1, "Style");
  await p.click('dialog .swatch[aria-label="Color"]');
  await p.type('dialog .hexrow input', "#c0392b");
  await p.click('dialog [aria-label="EMA · Width"] button', "4");
  await shot(p, "03-settings-style");
  await done(p);
  c = await chips(p);
  assert.equal(c[1].color, "rgb(192, 57, 43)");
  assert.notEqual(c[2].color, c[1].color);
  // Copy, name, reset, remove.
  await menu(p, 1, "Duplicate");
  assert.deepEqual(await names(p), ["Vol", "EMA 20", "EMA 20", "EMA 50", "EMA 200 hl2"]);
  await menu(p, 2, "Rename");
  await p.until(`document.activeElement?.getAttribute("aria-label") === "Name"`);
  await p.s("Input.insertText", { text: "My copy" });
  await p.key("Enter");
  await closed(p);
  assert.deepEqual(await names(p), ["Vol", "EMA 20", "My copy", "EMA 50", "EMA 200 hl2"]);
  assert.equal((await chips(p))[2].color, "rgb(192, 57, 43)", "the copy has the colour of the first");
  await menu(p, 4, "Reset settings");
  await menu(p, 1, "Remove");
  assert.deepEqual(await names(p), ["Vol", "My copy", "EMA 50", "EMA 20"]);
  assert.deepEqual(await p.ev(`[window.canvas0 === ${CANVAS}, wire.sent.length - socket0]`), [true, 0], "the same chart, and nothing was loaded again");
  // There again after a new visit, from the account.
  const look = async () => (await chips(p)).map(({ type, name, color, off }) => ({ name, off, ...(type !== "vol" && { color }) })); // the volume has the colour of its candle
  const before = await look();
  await sleep(900);
  await p.ev(`Object.keys(localStorage).filter((k) => !/khmer|appearance/.test(k)).forEach((k) => localStorage.removeItem(k))`);
  await again(p, "again");
  await p.until(`document.querySelectorAll(".indchip").length === 4`);
  assert.deepEqual(await look(), before);
  assert.deepEqual(p.errors, []);
});

test("two of every kind, up to the most there can be; the legend is folded, the window lists them all", { skip }, async () => {
  const p = await open();
  const all = STUDIES.map((s) => s.id);
  await add(p, ...all, ...all.filter((id) => id !== "vol"));
  await p.until(`document.querySelectorAll(".indchip").length === 8`);
  assert.equal(await panes(p), 8, "the candles; a second volume, two RSI, two MACD and two ATR");
  assert.equal(await p.ev(`document.querySelector(".indmore").textContent`), "+8");
  await shot(p, "04-two-of-each");
  await p.click(".indmore");
  await p.until(`document.querySelectorAll(".indchip").length === 16 && [...document.querySelectorAll(".indchip:not([data-type=ict])")].every((e) => /\\d/.test(e.querySelector("b")?.textContent))`);
  await p.click(".indmore");
  await p.click(".indicators");
  assert.equal(await p.ev(`document.querySelectorAll(".indrow").length`), 16);
  await shot(p, "05-window");
  // One pane for two.
  await p.ev(`document.querySelectorAll(".indrow[data-type=rsi] .indname")[1].click()`);
  await p.until(`!!document.querySelector("dialog[open].side")`);
  await p.click("dialog .settabs button", "General");
  assert.deepEqual(await p.ev(`[...document.querySelectorAll('dialog select[aria-label="Place"] option')].map((o) => o.textContent)`), ["A pane of its own", "With RSI 14"]);
  await p.ev(`(() => { const s = document.querySelector('dialog select[aria-label="Place"]'); s.value = s.options[1].value; s.dispatchEvent(new Event("change", { bubbles: true })); })()`);
  await shot(p, "06-settings-general");
  await done(p);
  assert.equal(await panes(p), 7);
  await add(p, "atr", "atr", "atr", "atr");
  await p.click(".indicators");
  assert.ok(await p.ev(`[...document.querySelectorAll(".addstudy")].every((b) => b.disabled) && document.querySelector("dialog").textContent.includes("20 already")`));
  // The menu of a row opens above the window, and Escape closes only the menu.
  await p.click(".indrow:nth-child(3) button", "More");
  await p.until(`!!document.querySelector("dialog .ctxmenu")`);
  assert.ok(await p.ev(`(() => { const r = document.querySelector(".ctxmenu").getBoundingClientRect(); return document.querySelector(".ctxmenu").contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)) && r.right <= innerWidth && r.bottom <= innerHeight })()`));
  assert.equal(await p.ev(`[...document.querySelectorAll(".ctxmenu button")].find((b) => b.textContent.includes("Duplicate")).disabled`), true);
  await shot(p, "07-row-menu");
  await p.key("Escape");
  await p.until(`!document.querySelector(".ctxmenu")`);
  assert.ok(await p.ev(`!!document.querySelector("dialog[open]")`));
  await p.click('.indrow button[aria-label^="Remove"]');
  await p.until(`document.querySelectorAll(".indrow").length === 19 && !document.querySelector(".addstudy").disabled`);
  await p.key("Escape");
  await closed(p);
  assert.deepEqual(p.errors, []);
});

test("what an older version saved: its indicators, lengths and ICT settings are there; nothing is written until something is changed", { skip }, async () => {
  site.clean();
  const first = await open({ kept: true });
  await add(first, "sma", "ict"); // so both records are there
  await sleep(1200);
  await first.close();
  pages.length = 0;
  const opts = { style: "candle", zone: 7, volume: true, sma: false, ema: true, bb: false, rsi: true, macd: true, atr: false, lengths: { ema: 34, rsi: 9 } };
  const { cleanIct } = await import("../lib/ict.ts");
  const ict = { on: true, shown: true, s: cleanIct({ v: 4, bslColor: "#112233", left: 7 }) };
  const charts = [{ sym: "XAUUSD", tf: "M5", opts }, { sym: "XAUUSD", tf: "H1", opts: { ...opts, rsi: false }, ict: { ...ict, shown: false } }];
  site.older("chart-desk", { v: 1, layout: "2c", phone: 1, active: 0, charts, sync: {}, replay: {} });
  site.older("chart-tools", { v: 1, ict: { ...ict, presets: [{ id: "a", name: "Mine", s: ict.s }] } });
  const before = [site.stored("chart-desk"), site.stored("chart-tools")];
  const p = await open({ kept: true });
  await p.until(`document.querySelectorAll(".cell").length === 2 && !!document.querySelectorAll(".cell")[1].querySelector(".ohlc")`, 30e3);
  const seen = async () => [await p.ev(`(document.querySelector(".cell.active .indmore")?.click(), 1)`), await sleep(100), await chips(p, 0), await chips(p, 1)].slice(2).map((c) => c.map((x) => x.name + (x.off ? " off" : "")));
  const [a, b] = await seen();
  assert.deepEqual(a, ["Vol", "EMA 34", "RSI 9", "MACD 12, 26, 9", "ICT Liq & FVG"]);
  assert.deepEqual(b, ["Vol", "EMA 34", "MACD 12, 26, 9", "ICT Liq & FVG off"]);
  await settings(p, 4);
  assert.equal(await p.ev(`document.querySelector('dialog input[aria-label="Swing: candles on the left"]').value`), "7");
  await p.click("dialog .settabs button", "General");
  assert.ok(await p.ev(`document.querySelector("dialog .template").textContent.includes("Mine")`), "the presets are still there");
  await done(p);
  await sleep(900);
  assert.deepEqual([site.stored("chart-desk"), site.stored("chart-tools")], before, "looking changes nothing");
  // The first change writes the whole list, and an older version finds its own there too.
  await add(p, "ema");
  await sleep(900);
  const [desk, tools] = [await record(p, "desk"), await record(p, "tools")];
  assert.deepEqual(desk.charts[0].opts.inds.map((x) => x.type), ["vol", "ema", "rsi", "macd", "ict", "ema"]);
  assert.deepEqual([desk.charts[0].opts.ema, desk.charts[0].opts.rsi, desk.charts[0].opts.lengths, tools.ict.on, tools.ict.s.left], [true, true, { ema: 34, rsi: 9 }, true, 7]);
  assert.deepEqual([desk.charts[1].ict.on, desk.charts[1].ict.shown], [true, false]);
  await again(p, "older");
  await p.until(`document.querySelectorAll(".cell").length === 2 && !!document.querySelectorAll(".cell")[1].querySelector(".ohlc")`, 30e3);
  assert.equal((await seen())[0].length, 6);
  assert.deepEqual(p.errors, []);
});

test("a browser with an older record does not write over what was chosen since on another device", { skip }, async () => {
  const p = await open();
  await add(p, "ema");
  await sleep(900);
  const who = await p.ev(`fetch("/api/market/desk").then((r) => r.json()).then((j) => j.workspace)`);
  // This browser was last used with the older version; the account got its new list from somewhere else.
  const opts = { style: "candle", zone: 7, volume: true, sma: true, ema: false, bb: false, rsi: true, macd: false, atr: false, lengths: { sma: 9 } };
  const desk = { v: 1, layout: "1", phone: 1, active: 0, charts: [{ sym: "XAUUSD", tf: "H1", opts }], sync: { symbol: false, tf: false, cross: true, time: false, drawings: true }, replay: { sync: true, speed: 1, step: "auto" } };
  const before = site.stored("chart-desk");
  await p.ev(`(() => { localStorage.setItem("atc:desk:" + ${JSON.stringify(who)}, ${JSON.stringify(JSON.stringify({ desk }))}); localStorage.setItem("atc:options", ${JSON.stringify(JSON.stringify({ ...opts, grid: true }))}); localStorage.setItem("atc:deskOwner", ${JSON.stringify(JSON.stringify(who))}); })()`);
  await p.open("/?device#chart");
  await p.until(READY, 30e3);
  await p.until(`document.querySelector(".legends").textContent.includes("EMA 20")`);
  await sleep(900);
  assert.deepEqual(await names(p), ["Vol", "EMA 20"]);
  assert.equal(site.stored("chart-desk"), before);
  // Something that was chosen here and could not be sent yet is still sent, in the new form.
  await p.ev(`localStorage.setItem("atc:desk:" + ${JSON.stringify(who)}, ${JSON.stringify(JSON.stringify({ desk, unsent: true }))}); localStorage.setItem("atc:options", ${JSON.stringify(JSON.stringify(opts))})`);
  await p.open("/?unsent#chart");
  await p.until(READY, 30e3);
  await p.until(`document.querySelector(".legends").textContent.includes("SMA 9")`);
  await sleep(900);
  assert.deepEqual(JSON.parse(site.stored("chart-desk")).charts[0].opts.inds.map((x) => x.type), ["vol", "sma", "rsi"]);
  assert.deepEqual(p.errors, []);
});

const value = (text) => Number(text.replace(/,/g, "").split(/\s+/)[0]);
const candles = (p, symbol, tf) =>
  p.ev(`(async () => { const { ticket } = await (await fetch("/api/market/ticket", { method: "POST", headers: { "X-Angkor": "market" } })).json();
    const ws = new WebSocket("ws://" + location.host + "/market/ws"); return new Promise((done) => { ws.onopen = () => { ws.send(JSON.stringify({ op: "auth", ticket })); ws.send(JSON.stringify({ op: "sub", symbol: "${symbol}", tf: "${tf}" })); };
      ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.op === "history") { ws.close(); done(m.rows); } }; }) })()`);

test("several charts and a replay: each chart has its own, copies go their own way, and at the clock they know nothing later", { skip }, async () => {
  const p = await open();
  await add(p, "ema", "ema", "rsi", "ict", "ict");
  await settings(p, 2);
  await number(p, "Length", 100);
  await done(p);
  await choose(p, "2c");
  const seen = `[...document.querySelectorAll(".cell")].map((c) => c.querySelectorAll(".indchip").length + "/" + (c.querySelector(".indmore")?.textContent ?? ""))`;
  assert.deepEqual(await p.ev(seen), ["3/+3", "3/+3"], "a small chart shows three and the number of the others");
  assert.equal(await p.ev(`document.querySelectorAll(".cell:not(.active) .indchip button").length`), 0, "only the chart in use has buttons");
  // Changes on the first chart leave the second one as it is.
  await settings(p, 1);
  await number(p, "Length", 9);
  await done(p);
  await menu(p, 2, "Remove");
  await p.until(`document.querySelectorAll(".cell")[0].querySelector(".legends").textContent.includes("EMA 9")`);
  await p.ev(`document.querySelectorAll(".indmore").forEach((b) => b.click())`);
  await sleep(150);
  assert.deepEqual(await names(p, 0), ["Vol", "EMA 9", "RSI 14", "ICT Liq & FVG", "ICT Liq & FVG"]);
  assert.deepEqual(await names(p, 1), ["Vol", "EMA 20", "EMA 100", "RSI 14", "ICT Liq & FVG", "ICT Liq & FVG"]);
  await shot(p, "08-two-charts");
  const [one, two] = await p.ev(`[...document.querySelectorAll(".cell")].map((c) => c.querySelector(".celltitle span").textContent)`);
  const now = Math.floor(serverNow() / 3600) * 3600 - 30 * 3600;
  await begin(p, now);
  await p.until(`document.querySelectorAll(".legends .replaymark").length === 2`);
  const { closeOf } = await import("../lib/replay.ts");
  const honest = async (at) => {
    for (const [cell, tf, wanted] of [[0, one, [["ema", { length: 9 }, 1], ["rsi", {}, 2]]], [1, two, [["ema", {}, 1], ["ema", { length: 100 }, 2], ["rsi", {}, 3]]]]) {
      const rows = (await candles(p, "XAUUSD", tf)).filter((r) => closeOf(tf, r[0]) <= at).map((r) => ({ time: r[0], open: r[1], high: r[2], low: r[3], close: r[4], volume: r[5] }));
      if (await p.ev(`document.querySelectorAll(".cell")[${cell}].innerText.includes("Not closed yet")`)) continue; // a part of a candle: tests/desk-ui.test.mjs
      const said = await chips(p, cell);
      for (const [id, set, n] of wanted) {
        const m = studyOf(id).make(settingsOf(studyOf(id), set));
        let v;
        for (const b of rows) v = m.push(b)[0];
        assert.ok(Math.abs(value(said[n].value) - v) < 0.011, `${tf} ${said[n].name}: ${said[n].value}, worked out ${v}`);
      }
    }
  };
  await honest(now);
  await shot(p, "09-replay");
  // Added, hidden and changed during the replay: at once, on the same candles.
  await add(p, "sma");
  await p.until(`/SMA 50 [\\d,.]+/.test(document.querySelector(".cell .legends").textContent)`);
  for (let i = 0; i < 3; i++) await p.click('.replay [aria-label="Next candle"]');
  await honest(await p.ev(`Date.parse(document.querySelector(".replayclock span").textContent.slice(0, 16).replace(" ", "T") + "Z") / 1e3`));
  await p.click('.replay [aria-label="Return to the live market"]');
  await p.until(`!document.querySelector(".replay")`);
  await again(p, "charts");
  await p.until(`document.querySelectorAll(".cell").length === 2 && !!document.querySelectorAll(".cell")[1].querySelector(".ohlc")`, 30e3);
  await p.ev(`document.querySelectorAll(".indmore").forEach((b) => b.click())`);
  await sleep(150);
  assert.deepEqual([(await names(p, 0)).length, (await names(p, 1)).length], [6, 6]);
  assert.deepEqual(p.errors, []);
});

test("timeframes: an indicator that is only for H1 is there on H1, and named but without a value on M5", { skip }, async () => {
  const p = await open();
  const to = async (tf) => {
    await p.click(".times button", tf);
    await p.until(`document.querySelector(".times .chosen").textContent === "${tf}" && ${READY}`, 30e3);
  };
  await add(p, "ema", "rsi");
  await to("H1");
  await settings(p, 2, "Visibility");
  await p.click("dialog .setrow", "All timeframes");
  await p.ev(`[...document.querySelectorAll("dialog .framechips button")].filter((b) => b.textContent !== "H1").forEach((b) => b.click())`);
  await sleep(200);
  for (const tf of await p.ev(`[...document.querySelectorAll('dialog .framechips [aria-pressed="true"]')].map((b) => b.textContent).filter((t) => t !== "H1")`)) await p.click("dialog .framechips button", tf);
  await done(p);
  assert.equal(await panes(p), 2);
  await to("M5");
  await p.until(`document.querySelectorAll(".indchip.off").length === 1`);
  assert.deepEqual([await panes(p), (await chips(p))[2].value], [1, null]);
  await to("H1");
  await p.until(`/RSI 14 \\d/.test(document.querySelector(".legends").textContent)`);
  assert.equal(await panes(p), 2);
  assert.deepEqual(p.errors, []);
});

/** What does not fit the screen, or is too small for a finger. */
const OUT = (sel, min) => `(() => { const out = []; for (const e of document.querySelectorAll(${JSON.stringify(sel)})) { const r = e.getBoundingClientRect(); if (!r.width) continue;
  if (r.left < -1 || r.right > innerWidth + 1) out.push(e.className + " " + JSON.stringify(r)); if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== "hidden") out.push("too wide: " + e.className);
  for (const b of e.querySelectorAll("button, select, input:not([type=checkbox])")) { const q = b.getBoundingClientRect(); if (q.width && (q.left < -1 || q.right > innerWidth + 1 || q.height < ${min})) out.push((b.getAttribute("aria-label") || b.textContent.trim()) + " " + Math.round(q.width) + "x" + Math.round(q.height)) } } return out })()`;

test("phones: the legend is short, everything is in one menu, and the windows fit in both languages", { skip }, async () => {
  for (const [width, height, lang, theme] of [[390, 844, "en", "light"], [360, 740, "km", "midnight"]]) {
    const p = await open({ width, height, lang, theme });
    await p.click(".indicators");
    for (const type of ["ema", "ema", "macd", "rsi", "ict"]) await p.click("#study-" + type);
    await p.still("dialog[open]");
    assert.deepEqual(await p.ev(OUT("dialog[open]", 36)), [], "the window at " + width);
    await p.ev(`document.querySelector("dialog[open]").scrollTo(0, 0); document.querySelector("dialog[open] .modalbody")?.scrollTo(0, 0)`);
    await shot(p, `10-phone-${width}-window`);
    await p.click(`dialog .modalhead button`);
    await closed(p);
    await p.until(`document.querySelectorAll(".indchip").length === 3`);
    assert.equal(await p.ev(`document.querySelector(".indmore").textContent`), "+3");
    assert.deepEqual(await p.ev(OUT(".indchip", 30)), [], "the legend at " + width);
    assert.ok((await p.ev(`document.querySelector(".legend").offsetHeight / document.querySelector(".plot").offsetHeight`)) < 0.3, "the legend leaves the chart free");
    await shot(p, `11-phone-${width}-legend`);
    await p.ev(`[...document.querySelectorAll(".indchip")[1].querySelectorAll("button")].at(-1).click()`);
    await p.until(`!!document.querySelector(".ctxmenu")`);
    await sleep(300);
    assert.deepEqual(await p.ev(OUT(".ctxmenu", 40)), [], "the menu at " + width);
    await shot(p, `12-phone-${width}-menu`);
    await p.click(".ctxmenu button:nth-of-type(2)"); // hide
    await p.until(`document.querySelectorAll(".indchip.off").length === 1`);
    await settings(p, 2);
    for (let i = 1; i <= 4; i++) {
      await p.click(`dialog .settabs button:nth-child(${i})`);
      await p.still("dialog[open]");
      assert.deepEqual(await p.ev(OUT("dialog[open]", 30)), [], `tab ${i} at ${width}`);
      await shot(p, `13-phone-${width}-tab${i}`);
    }
    await done(p);
    await p.click(".indmore");
    await p.until(`document.querySelectorAll(".indchip").length === 6`);
    await p.ev(`document.querySelectorAll(".indchip .indname")[3].click()`); // MACD: three lines with their own look
    await p.until(`!!document.querySelector("dialog[open].side")`);
    await p.click(`dialog .settabs button:nth-child(2)`);
    await p.still("dialog[open]");
    assert.equal(await p.ev(`document.querySelectorAll("dialog fieldset").length`), 3);
    assert.deepEqual(await p.ev(OUT("dialog[open]", 30)), [], `MACD style at ${width}`);
    await shot(p, `14-phone-${width}-macd`);
    assert.deepEqual(p.errors, []);
    await p.close();
    pages.length = 0;
  }
});

test("the demo chart has the same indicators, several of a kind, kept in the browser", { skip }, async () => {
  const p = await open({ guest: true });
  await add(p, "ema");
  await p.ev(`localStorage.setItem("atc:source", '"demo"')`); // as chosen under Settings, Chart source
  await p.open("/?source#chart");
  await p.until(`!document.querySelector(".native") && document.querySelectorAll(".workspace .indchip").length > 1`, 30e3);
  const solo = () => p.ev(`[...document.querySelectorAll(".indchip .indname")].map((e) => e.textContent)`);
  assert.deepEqual(await solo(), ["Vol", "EMA 20"], "those of the chart in use, as before");
  await p.click(".indicators");
  for (const id of ["ema", "rsi", "rsi", "ict"]) await p.click("#study-" + id);
  await shot(p, "16-demo");
  await p.key("Escape");
  await closed(p);
  assert.deepEqual(await solo(), ["Vol", "EMA 20", "EMA 20", "RSI 14", "RSI 14", "ICT Liq & FVG"]);
  await p.open("/?demo#chart");
  await p.until(`document.querySelectorAll(".indchip").length === 6`, 30e3);
  assert.deepEqual(p.errors, []);
});
