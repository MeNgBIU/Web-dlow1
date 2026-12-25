// Many indicators on one chart, in a real browser: each has lines, panes and a calculation of its own, and what is done to one is seen on no
// other. The candles are INVENTED (a walk that is the same every time); no website, no account and no market data are used.
import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { launch, sleep } from "./browser.mjs";
import { serve } from "./chart-engine/serve.mjs";

// An indicator that does not exist in the project, written as a new one would be: only its entry in the list. See the last test.
const NEW = `{ id: "wma", name: "Weighted Moving Average", short: "WMA", group: "own", places: ["own", "price"], unit: "price", params: [{ key: "length", km: "x", en: "Length", kind: "number", usual: 5, min: 1, max: 99 }], label: (s) => String(s.length),
  lines: [{ key: "wma", name: "WMA", tint: (l) => ({ up: l.theme.accent }) }], mark: ["wma"],
  make: (s) => { const kept = []; const value = (list) => [list.length < s.length ? null : list.reduce((n, x, i) => n + x * (i + 1), 0) / ((s.length * (s.length + 1)) / 2)]; return { push: (b) => { kept.push(b.close); if (kept.length > s.length) kept.shift(); return value(kept); }, peek: (b) => value([...kept, b.close].slice(-s.length)) }; } },`;
let site, browser, p;
before(async () => {
  site = await serve(undefined, (url, text) => (url === "/lib/indicators.ts" ? text.replace("export const STUDIES: readonly Study[] = [", (m) => m + NEW) : text));
  browser = await launch();
  p = await browser.page(site.base, { width: 1200, height: 900, hash: null });
  await p.s("Page.navigate", { url: site.base + "/" });
  await p.until("window.ready === true && !!window.indLib");
  // The lines of the chart by pane, and every line that is given new data from now on. Each line gets a number, so it can be known again.
  await p.ev(`(() => { let n = 0; const ids = new WeakMap(); window.idOf = (s) => (ids.has(s) || ids.set(s, ++n), ids.get(s));
    window.touched = []; window.watch = () => { touched = []; for (const pane of lwc.panes()) for (const s of pane.getSeries()) { if (s.watched) continue; s.watched = true; const set = s.setData.bind(s); s.setData = (d) => (touched.push(idOf(s)), set(d)); } };
    window.shape = () => lwc.panes().map((pane) => pane.getSeries().map((s) => ({ id: idOf(s), type: s.seriesType(), n: s.data().length, last: s.data().at(-1), color: s.options().color, width: s.options().lineWidth, dash: s.options().lineStyle, visible: s.options().visible, guides: s.priceLines().map((l) => l.options().price) })));
    window.I = indLib; })()`);
});
after(async () => {
  await browser?.close();
  site?.close();
});
const frame = () => p.ev("new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(1))))");
/** A chart with these indicators, as [kind, what is set]. `list` in the page is what stands on it. */
const put = async (list, extras = "") => {
  await p.ev(`(() => { localStorage.clear(); window.list = ${JSON.stringify(list)}.map(([type, x], i) => ({ id: type + i, type, ...x })); window.data = walk(600); window.values = null; make(data, { tf: "M1", opts: { inds: list }, onValues: (v) => (values = v), ${extras} }); })()`);
  await frame();
};
/** Changes the list, and says what it did: the lines before and after, and those that were given data again. */
const change = async (code) => {
  const before = await p.ev("watch(), shape()");
  await p.ev(`(() => { list = ((l) => ${code})(list); engine.indicators(list); })()`);
  await frame();
  const [now, touched] = await p.ev("[shape(), touched]");
  return { before, now, touched, flat: [before.flat(), now.flat()] };
};
beforeEach(async () => {
  p.errors.length = 0;
  await p.s("Input.dispatchMouseEvent", { type: "mouseMoved", x: 1199, y: 899, button: "none" }); // on no candle: the newest values are said
});
const ok = () => assert.deepEqual(p.errors, []);
const EVERY = [["vol"], ["vol", { pane: "vol1" }], ["sma"], ["sma", { set: { length: 100 } }], ["ema"], ["ema", { set: { length: 9, source: "hl2" } }], ["bb"], ["bb", { set: { dev: 3 } }], ["rsi"], ["rsi", { set: { length: 5 } }], ["macd"], ["macd", { set: { fast: 5, slow: 13, signal: 4 } }], ["atr"], ["atr", { set: { length: 50 } }], ["ict"], ["ict", { set: { v: 4, left: 2, right: 2 } }]];

test("two of every kind on one chart: each has its own lines, values and pane, worked out from its own settings", async () => {
  await put(EVERY);
  const shape = await p.ev("shape()");
  assert.deepEqual(shape.map((x) => x.length), [12, 1, 1, 1, 3, 3, 1, 1], "candles with volume, averages and bands; then volume, RSI, RSI, MACD, MACD, ATR, ATR");
  assert.equal(new Set(shape.flat().map((s) => s.id)).size, 23);
  // The same values as a calculation of each one alone.
  const [said, alone] = await p.ev(`[values, Object.fromEntries(list.filter((x) => I.studyOf(x.type).make).map((x) => { const m = I.studyOf(x.type).make(I.settingsOf(I.studyOf(x.type), x.set)); return [x.id, data.map((b, i) => (i < data.length - 1 ? m.push(b) : m.peek(b))).at(-1)]; }))]`);
  assert.deepEqual(said, alone);
  assert.equal(Object.keys(said).length, 14);
  for (const [a, b] of [["sma2", "sma3"], ["ema4", "ema5"], ["rsi8", "rsi9"], ["macd10", "macd11"], ["atr12", "atr13"]]) assert.notDeepEqual(said[a], said[b]);
  // The two ICT indicators found different swings.
  const [x, y] = await p.ev(`[engine.found("ict14").levels.length, engine.found("ict15").levels.length]`);
  assert.ok(x > 0 && y > x, `smaller swings are more: ${x} and ${y}`);
  assert.ok((await p.ev("lwc.panes()[0].getHeight()")) > (await p.ev("lwc.panes()[1].getHeight()")) * 3, "the candles have the most room");
  ok();
});

test("settings, colour, visibility, removal: only the one that is meant is worked out or painted again", async () => {
  for (const [i, [type]] of EVERY.entries()) {
    const id = type + i;
    await put(EVERY);
    const lines = (await p.ev(`I.studyOf("${type}").lines.length`)) || 0;
    const rest = (r, own) => assert.ok(r.touched.every((n) => own.includes(n)), `${id}: other lines were given data`);
    const mine = await p.ev(`(() => { const others = shape().flat().map((s) => s.id); engine.indicators(list.filter((x) => x.id !== "${id}")); const left = shape().flat().map((s) => s.id); engine.indicators(list); return { gone: others.filter((n) => !left.includes(n)).length, left }; })()`);
    assert.equal(mine.gone, lines, id + " took its own lines with it, and no other");
    // Hidden, and shown again.
    let r = await change(`I.edit(l, "${id}", { hidden: true })`);
    assert.equal(r.flat[0].length - r.flat[1].length, lines);
    assert.deepEqual(r.touched, [], id + " hidden: nothing else is touched");
    const kept = r.flat[1];
    r = await change(`I.edit(l, "${id}", { hidden: undefined })`);
    rest(r, []);
    assert.deepEqual(r.now.map((x) => x.length), [12, 1, 1, 1, 3, 3, 1, 1], id + " is back at its place");
    for (const s of kept) assert.ok(r.flat[1].some((n) => n.id === s.id && JSON.stringify(n.last) === JSON.stringify(s.last)), id + ": the others are the same lines");
    if (!lines) continue;
    // Another colour is painted without working anything out; the bars of a histogram carry their colour.
    const own = r.flat[1].filter((s) => !kept.some((k) => k.id === s.id)).map((s) => s.id);
    r = await change(`I.setStyle(l, "${id}", I.studyOf("${type}").lines.at(-1).key, { color: "#123456", width: 4, opacity: 0.5 })`);
    assert.deepEqual(r.flat[1].map((s) => s.id), r.flat[0].map((s) => s.id), id + " has another colour: the same lines");
    assert.ok(r.flat[1].filter((s, k) => JSON.stringify(s) !== JSON.stringify(r.flat[0][k])).every((s) => own.includes(s.id)) && r.flat[1].some((s) => /^#1234567f|^#12345680/.test(s.color)), id);
    rest(r, type === "vol" ? own : []);
    if (await p.ev(`!I.studyOf("${type}").params.length`)) continue;
    // Another length: only its own values change.
    r = await change(`I.setParam(l, "${id}", { length: 33, fast: 7 })`);
    const same = r.flat[1].filter((s) => r.flat[0].some((b) => b.id === s.id && JSON.stringify(b) === JSON.stringify(s)));
    assert.equal(same.length, 23 - lines, id + ": the others are as they were");
    assert.deepEqual(r.touched, []);
  }
  ok();
});

test("the chart itself stays: the same canvas, the same part of it, also with other indicators", async () => {
  await put([["vol"], ["ema"]]);
  await p.ev(`lwc.timeScale().setVisibleLogicalRange({ from: 200, to: 300 })`);
  await frame();
  await p.ev(`window.canvas0 = document.querySelector("#plot tr td:nth-child(2) canvas")`);
  for (const code of [`I.add(l, "ema")`, `I.add(l, "rsi")`, `I.add(l, "ict")`, `I.duplicate(l, l.find((x) => x.type === "rsi").id)`, `I.remove(l, l.find((x) => x.type === "rsi").id)`, `l.map((x) => ({ ...x, hidden: true }))`, `[]`]) {
    await change(code);
    const [range, same] = await p.ev(`[lwc.timeScale().getVisibleLogicalRange(), document.querySelector("#plot tr td:nth-child(2) canvas") === canvas0]`);
    assert.ok(Math.abs(range.from - 200) < 0.01 && Math.abs(range.to - 300) < 0.01, code + " " + JSON.stringify(range));
    assert.ok(same, code);
  }
  assert.equal(await p.ev("lwc.panes().length"), 1, "no empty pane is left");
  ok();
});

test("panes: in the order of the list, shared by those with one scale, and gone with the last one in them", async () => {
  await put([["rsi"], ["rsi", { set: { length: 5 } }], ["macd"], ["atr"]]);
  let r = await change(`I.place(l, "rsi1", "rsi0")`);
  assert.deepEqual(r.now.map((x) => x.length), [1, 2, 3, 1]);
  assert.deepEqual(r.now[1].map((s) => s.guides), [[30, 70], []], "the levels once for both");
  const macd = r.now[2].map((s) => s.id);
  assert.deepEqual(r.before[3].map((s) => s.id), macd, "the others are the same lines");
  // Another upper level: that of each one, 30 once.
  r = await change(`I.setParam(l, "rsi1", { high: 80 })`);
  assert.deepEqual(r.now[1].map((s) => s.guides), [[30, 70], [80]]);
  // The one that opened the pane goes; the levels stay with the other.
  r = await change(`I.remove(l, "rsi0")`);
  assert.deepEqual(r.now.map((x) => x.length), [1, 1, 3, 1]);
  assert.deepEqual(r.now[1][0].guides, [30, 80]);
  r = await change(`I.edit(l, "rsi1", { hidden: true })`);
  assert.deepEqual(r.now.map((x) => x.length), [1, 3, 1]);
  r = await change(`I.edit(l, "rsi1", { hidden: undefined })`);
  assert.deepEqual(r.now.map((x) => x.length), [1, 1, 3, 1], "above the MACD again");
  r = await change(`I.place(l, "atr3", "macd2")`);
  assert.deepEqual(r.now.map((x) => x.length), [1, 1, 4]);
  r = await change(`I.place(l, "atr3", null)`);
  assert.deepEqual(r.now.map((x) => x.length), [1, 1, 3, 1]);
  // Volume: from below the candles to a pane, and back. The room below the candles is given back.
  r = await change(`I.add(l, "vol")`);
  const margin = () => p.ev(`lwc.priceScale("right").options().scaleMargins.bottom`);
  assert.equal(await margin(), 0.205);
  r = await change(`I.place(l, l.at(-1).id, null)`);
  assert.deepEqual(r.now.map((x) => x.length), [1, 1, 3, 1, 1]);
  assert.equal(await margin(), 0.1);
  await change(`I.place(l, l.at(-1).id, "")`);
  assert.equal(await margin(), 0.205);
  ok();
});

test("timeframes: an indicator is only there on those it was given", async () => {
  await put([["ema"], ["ema", { frames: ["H1"], set: { length: 5 } }], ["rsi", { frames: ["M1"] }], ["ict", { frames: ["M5"] }]]);
  assert.deepEqual((await p.ev("shape()")).map((x) => x.length), [2, 1]);
  assert.deepEqual(Object.keys(await p.ev("values")), ["ema0", "rsi2"]);
  assert.equal(await p.ev(`engine.found("ict3")`), null);
  const r = await change(`I.edit(l, "ema1", { frames: ["H1", "M1"] })`);
  assert.deepEqual(r.now.map((x) => x.length), [3, 1]);
  ok();
});

test("prices, closed candles, older candles, a replay and other colours: many indicators are always what a new chart would show", async () => {
  const same = async (what) => {
    const now = await p.ev("[shape().map((x) => x.map(({ id, ...s }) => s)), values, engine.found('ict14'), engine.found('ict15')]");
    await p.ev(`make(data, { tf: "M1", opts: { inds: list }, onValues: (v) => (values = v), closed: ${what === "replay"} })`);
    const fresh = await p.ev("[shape().map((x) => x.map(({ id, ...s }) => s)), values, engine.found('ict14'), engine.found('ict15')]");
    assert.deepEqual(now, fresh, what);
  };
  await put(EVERY);
  await p.ev(`for (let n = 0; n < 60; n++) { const b = data.at(-1); data = n % 3 ? [...data.slice(0, -1), { ...b, close: b.close + (n % 2 ? 0.4 : -0.3), volume: b.volume + 1 }] : [...data, { time: b.time + 60, open: b.close, high: b.close + 1, low: b.close - 1, close: b.close + 0.2, volume: 5 }]; engine.update(data); }`);
  await same("running and closed candles");
  await p.ev(`data = [...walk(300).map((b) => ({ ...b, time: data[0].time - 300 * 60 + (b.time - walk(300)[0].time) })), ...data]; engine.update(data, true);`);
  await same("older candles in front");
  await p.ev(`data = data.slice(0, 500); engine.update(data, true, true); for (let n = 0; n < 5; n++) { const b = data.at(-1); data = [...data, { ...b, time: b.time + 60 }]; engine.update(data, false, true); }`);
  await same("replay");
  // Another theme: what the person chose stays, the rest follows.
  const own = await change(`I.setStyle(l, "ema4", "ema", { color: "#123456" })`);
  await p.ev("engine.recolor(paintOf(DEFAULT_LOOK, THEMES.midnight))");
  const [dark, sma] = await p.ev("[shape().flat(), THEMES.midnight.sma]");
  assert.equal(dark.length, own.flat[1].length);
  assert.equal(dark.filter((s) => s.color === "#123456").length, 1);
  assert.ok(dark.filter((s) => s.color === sma).length >= 4, "two SMA and two RSI in the colour of the theme");
  ok();
});

test("the values follow the pointer, for each one by its own id; a line that is switched off says nothing", async () => {
  await put([["ema"], ["ema", { set: { length: 5 } }], ["macd", { look: { signal: { off: true } } }]]);
  const now = await p.ev("values");
  assert.equal(now.macd2.length, 2);
  await p.s("Input.dispatchMouseEvent", { type: "mouseMoved", x: 400, y: 200, button: "none" });
  await frame();
  const there = await p.ev("values");
  assert.deepEqual(Object.keys(there), Object.keys(now));
  assert.notDeepEqual(there.ema0, now.ema0);
  assert.notDeepEqual(there.ema0, there.ema1);
  await p.ev(`(() => { const b = data.at(-1); data = [...data.slice(0, -1), { ...b, close: b.close + 1 }]; engine.update(data); })()`);
  assert.deepEqual(await p.ev("values"), there, "a new price does not change what is read at the pointer");
  ok();
});

test("drawings stay above what the ICT indicators paint, also when one is added later", async () => {
  await put([["ict"]]);
  await p.ev(`(() => { const c = CanvasRenderingContext2D.prototype, text = c.fillText, line = c.stroke; window.order = [];
    c.fillText = function (s) { if (/^(Buyside|Sell Side)/.test(s)) order.push("ict"); return text.apply(this, arguments) }; c.stroke = function () { if (this.strokeStyle === "#010203") order.push("drawing"); return line.apply(this, arguments) };
    const image = c.drawImage; c.drawImage = function (i) { if (this.canvas.isConnected && !i.isConnected) order.push("drawing"); return image.apply(this, arguments) }; })()`); // still drawings are kept as one picture
  await p.ev(`store.change([{ id: "a", type: "level", points: [{ t: data[500].time, p: data[500].close }], color: "#010203", locked: false, hidden: false }])`);
  await p.ev(`(() => { list = I.add(list, "ict"); order = []; engine.indicators(list); })()`);
  await sleep(200);
  const order = await p.ev("order");
  assert.ok(order.includes("ict") && order.includes("drawing"), order.join());
  assert.ok(order.lastIndexOf("ict") < order.lastIndexOf("drawing"), order.join());
  ok();
});

test("the heights that a person gave the panes stay when one of the indicators changes, is hidden or comes back", async () => {
  await put([["rsi"], ["macd"], ["atr"]]);
  await p.ev("lwc.panes()[2].setHeight(200)");
  await frame();
  const heights = () => p.ev("lwc.panes().map((x) => Math.round(x.getHeight()))");
  const before = await heights();
  assert.ok(Math.abs(before[2] - 200) < 3, before.join());
  for (const code of [`I.setParam(l, "macd1", { fast: 5 })`, `I.setParam(l, "rsi0", { length: 5 })`, `I.setStyle(l, "atr2", "atr", { width: 4 })`]) {
    await change(code);
    assert.deepEqual(await heights(), before, code);
  }
  await change(`I.edit(l, "macd1", { hidden: true })`);
  await change(`I.edit(l, "macd1", { hidden: undefined })`);
  assert.deepEqual(await heights(), before, "hidden and shown again");
  ok();
});

test("a new kind of indicator needs only its entry in the list: several of it, settings, colours, panes, copies, saving", async () => {
  await put([["ema"], ["wma"], ["wma", { set: { length: 9 } }]]);
  assert.deepEqual((await p.ev("shape()")).map((x) => x.length), [2, 1, 1]);
  assert.deepEqual(await p.ev(`[...I.names(list).values()]`), ["EMA 20", "WMA 5", "WMA 9"]);
  let r = await change(`I.duplicate(I.setStyle(l, "wma1", "wma", { color: "#123456" }), "wma1")`);
  assert.deepEqual(r.now.map((x) => x.map((s) => s.color)).slice(1, 3), [["#123456"], ["#123456"]]);
  r = await change(`I.place(l, "wma2", "")`);
  assert.deepEqual(r.now.map((x) => x.length), [3, 1, 1]);
  assert.deepEqual(await p.ev("I.cleanList(JSON.parse(JSON.stringify(list)))"), await p.ev("list"));
  const [said, own] = await p.ev(`[values.wma2[0], data.slice(-9).reduce((n, b, i) => n + b.close * (i + 1), 0) / 45]`);
  assert.ok(Math.abs(said - own) < 1e-9);
  ok();
});
