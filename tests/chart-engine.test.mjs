// The drawing tools in a real browser, with a real mouse, real fingers and real keys on the chart itself. The candles are INVENTED (a walk
// that is the same every time); no website, no account and no market data are used. The website around the chart: tests/market-ui.test.mjs.
import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { launch, sleep } from "./browser.mjs";
import { serve } from "./chart-engine/serve.mjs";

let site, browser, p;
before(async () => {
  site = await serve();
  browser = await launch();
  p = await browser.page(site.base, { width: 1200, height: 800, hash: null });
  await p.s("Page.navigate", { url: site.base + "/" });
  await p.until("window.ready === true");
});
after(async () => {
  await browser?.close();
  site?.close();
});
const fresh = (extras = "") => p.ev(`(localStorage.clear(), window.menus = [], window.opened = 0, make(walk(600), { tf: "M1", onMenu: (at, id) => menus.push(id), onSettings: () => opened++, onHelp: () => (window.helped = true), ${extras} }), new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(1)))))`);
beforeEach(async () => {
  p.errors.length = 0;
  await p.size(1200, 800);
  await fresh();
});

const MODS = { alt: 1, ctrl: 2, meta: 4, shift: 8 };
const mods = (m = "") => m.split(" ").reduce((s, k) => s + (MODS[k] ?? 0), 0);
const mouse = (type, [x, y], { mod = "", button = "left", clicks = 1, held = false } = {}) =>
  p.s("Input.dispatchMouseEvent", { type, x, y, modifiers: mods(mod), button: type === "mouseMoved" && !held ? "none" : button, buttons: type === "mousePressed" || held ? (button === "right" ? 2 : 1) : 0, clickCount: type === "mouseMoved" ? 0 : clicks });
const frame = () => p.ev("new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(1))))");
async function click(at, o = {}) {
  await mouse("mouseMoved", at, o);
  await mouse("mousePressed", at, o);
  await mouse("mouseReleased", at, o);
}
async function drag(a, b, o = {}) {
  await mouse("mouseMoved", a, o);
  await mouse("mousePressed", a, o);
  for (let i = 1; i <= 6; i++) await mouse("mouseMoved", [a[0] + ((b[0] - a[0]) * i) / 6, a[1] + ((b[1] - a[1]) * i) / 6], { ...o, held: true });
  if (o.hold) return;
  await mouse("mouseReleased", b, o);
}
async function key(name, mod = "", code = name) {
  const e = { key: name, code, modifiers: mods(mod), windowsVirtualKeyCode: { Delete: 46, Escape: 27, Enter: 13, ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39 }[name] ?? name.toUpperCase().charCodeAt(0) };
  await p.s("Input.dispatchKeyEvent", { type: "rawKeyDown", ...e });
  await p.s("Input.dispatchKeyEvent", { type: "keyUp", ...e });
}
const tool = (id) => p.ev(`engine.action("tool", "${id}")`);
const list = () => p.ev("store.list");
const ids = () => p.ev("state.ids");
const grips = () => p.ev("engine.grips()");
/** A trend line between two places on the screen; gives its id. */
async function trend(a, b, type = "trend") {
  await tool(type);
  await drag(a, b);
  return (await list()).at(-1).id;
}
const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a} is not ${b}`);
const at = ([x, y], [u, v], by = 2, what = "place") => (near(x, u, by, what + " x"), near(y, v, by, what + " y"));
const xy = (q) => [q.x, q.y];
const noErrors = () => assert.deepEqual(p.errors, []);

test("click to select, click beside to select nothing, twice for the settings", async () => {
  const id = await trend([300, 200], [500, 300]);
  assert.deepEqual(await ids(), [id]);
  await click([800, 500]);
  assert.deepEqual(await ids(), []);
  await click([400, 250]);
  assert.deepEqual(await ids(), [id]);
  await sleep(500);
  const was = await list();
  await click([400, 250]);
  await click([400, 250], { clicks: 2 });
  assert.equal(await p.ev("opened"), 1);
  assert.deepEqual(await list(), was, "a click moves nothing");
  noErrors();
});

test("dragging: the body takes the whole drawing along, an anchor only itself; nothing jumps", async () => {
  await trend([300, 200], [500, 300]);
  const [a, b] = await grips();
  await drag([400, 250], [460, 310]);
  const [c, d] = await grips();
  const bar = await p.ev("(engine.grips(), 1)") && Math.abs(c.x - a.x);
  near(bar, 60, 6, "a whole number of candles");
  near(c.y - a.y, 60, 1, "down");
  near(d.x - c.x, b.x - a.x, 0.5, "the same length");
  near(d.y - c.y, b.y - a.y, 0.5, "the same height");
  await drag(xy(d), [700, 420]);
  const [e, f] = await grips();
  at(xy(e), xy(c), 0.5, "the other end stays");
  near(f.y, 420, 0.5, "the taken end is at the pointer");
  near(f.x, 700, 5, "on the candle under the pointer");
  await drag(xy(f), [f.x + 3, f.y]);
  at(xy((await grips())[1]), xy(f), 1, "a trembling hand moves nothing");
  noErrors();
});

test("zoom, a new candle and an update of the last one leave every moment and price alone", async () => {
  await trend([300, 200], [500, 300]);
  await trend([600, 200], [700, 400], "rect");
  const was = JSON.stringify(await list());
  for (const n of [-300, -300, 500, 900]) await p.s("Input.dispatchMouseEvent", { type: "mouseWheel", x: 500, y: 300, deltaX: 0, deltaY: n });
  await p.ev("(() => { const b = walk(600); const l = b.at(-1); engine.update([...b.slice(0, -1), { ...l, close: l.close + 1, high: l.high + 1 }]); engine.update([...b, { ...l, time: l.time + 60 }]); })()");
  await frame();
  assert.equal(JSON.stringify(await list()), was);
  noErrors();
});

test("several at once: Ctrl and click, one move, one undo; a group is taken as one", async () => {
  const a = await trend([300, 200], [400, 260]);
  const b = await trend([500, 200], [600, 260]);
  const c = await trend([700, 200], [800, 260]);
  await click([350, 230]);
  await click([550, 230], { mod: "ctrl" });
  assert.deepEqual((await ids()).sort(), [a, b].sort());
  await click([550, 230], { mod: "ctrl" });
  assert.deepEqual(await ids(), [a], "and away again");
  await click([550, 230], { mod: "ctrl" });
  const was = await list();
  await drag([350, 230], [350, 330]);
  const now = await list();
  for (const [i, moved] of [[0, true], [1, true], [2, false]]) assert.equal(now[i].points[0].p !== was[i].points[0].p, moved, "number " + i);
  near(was[0].points[0].p - now[0].points[0].p, was[1].points[0].p - now[1].points[0].p, 1e-6, "by the same price");
  await p.ev('engine.action("undo")');
  assert.deepEqual((await list()).map((d) => d.points), was.map((d) => d.points), "one step");
  await p.ev(`(engine.select(${JSON.stringify([a, b])}), engine.action("group"))`);
  await click([750, 230]);
  assert.deepEqual(await ids(), [c]);
  await click([350, 230]);
  assert.deepEqual((await ids()).sort(), [a, b].sort());
  await p.ev('engine.action("ungroup")');
  await click([900, 600]);
  await click([350, 230]);
  assert.deepEqual(await ids(), [a]);
  noErrors();
});

test("keys: copy, paste, undo, redo, delete, arrows; nothing of it while a person writes", async () => {
  const id = await trend([300, 200], [400, 260]);
  await key("c", "ctrl", "KeyC");
  await key("v", "ctrl", "KeyV");
  let l = await list();
  assert.equal(l.length, 2);
  assert.ok(l[1].id !== id && l[1].points[0].t > l[0].points[0].t && l[1].points[0].p < l[0].points[0].p, "beside the first one");
  assert.deepEqual(await ids(), [l[1].id]);
  await key("v", "ctrl", "KeyV");
  assert.ok((await list())[2].points[0].t > l[1].points[0].t, "and the next one beside that");
  await key("z", "ctrl", "KeyZ");
  await key("z", "ctrl", "KeyZ");
  assert.equal((await list()).length, 1);
  await key("Z", "ctrl shift", "KeyZ");
  await key("y", "ctrl", "KeyY");
  assert.equal((await list()).length, 3);
  await p.ev(`engine.select(["${id}"])`);
  const was = (await list())[0].points;
  await key("ArrowRight");
  assert.deepEqual((await list())[0].points.map((q) => q.t), was.map((q) => q.t + 60), "one candle");
  await key("ArrowLeft", "shift");
  assert.deepEqual((await list())[0].points.map((q) => q.t), was.map((q) => q.t - 540), "ten candles");
  await sleep(850);
  const before = (await list())[0].points[0].p;
  for (let i = 0; i < 4; i++) await key("ArrowUp");
  const step = ((await list())[0].points[0].p - before) * 100;
  assert.ok(step > 3.5 && Math.abs(step - Math.round(step)) < 1e-6, "whole steps of the price: " + step);
  await key("z", "ctrl", "KeyZ");
  near((await list())[0].points[0].p, before, 1e-9, "four quick steps are one");
  await p.ev('(document.body.insertAdjacentHTML("beforeend", "<input id=w style=position:fixed;top:0>"), w.focus(), 1)');
  await key("Delete");
  await key("t", "alt", "KeyT");
  assert.deepEqual([(await list()).length, await p.ev("state.tool")], [3, "cross"]);
  await p.ev("(w.remove(), 1)");
  await key("Delete");
  assert.equal((await list()).length, 2);
  await key("t", "alt", "KeyT");
  assert.equal(await p.ev("state.tool"), "trend");
  await key("Escape");
  assert.equal(await p.ev("state.tool"), "cross");
  await key("?", "shift", "Slash");
  assert.equal(await p.ev("helped"), true);
  noErrors();
});

test("Ctrl and drag makes a copy; Shift and drag moves only sideways or only up and down", async () => {
  const id = await trend([300, 200], [400, 260]);
  const was = (await list())[0].points;
  await drag([350, 230], [500, 400], { mod: "ctrl" });
  let l = await list();
  assert.deepEqual([l.length, l[0].points], [2, was]);
  assert.deepEqual(await ids(), [l[1].id]);
  near((await grips())[0].y, 370, 2, "the copy went with the pointer");
  await p.ev(`engine.select(["${id}"])`);
  await drag([350, 230], [470, 260], { mod: "shift" });
  l = await list();
  assert.deepEqual(l[0].points.map((q) => q.p), was.map((q) => q.p), "the prices stay exactly");
  assert.ok(l[0].points[0].t > was[0].t);
  const t = l[0].points.map((q) => q.t);
  const g = await grips();
  await drag([(g[0].x + g[1].x) / 2, (g[0].y + g[1].y) / 2], [(g[0].x + g[1].x) / 2 + 20, 400], { mod: "shift" });
  assert.deepEqual((await list())[0].points.map((q) => q.t), t, "the moments stay exactly");
  noErrors();
});

test("Shift holds a new line to 45 degrees; letting go of it, also in another window, sets it free", async () => {
  await tool("trend");
  await drag([300, 300], [450, 190], { mod: "shift" });
  const [a, b] = await grips();
  near(Math.abs(b.y - a.y), Math.abs(b.x - a.x), 1, "45 degrees on the screen");
  await tool("trend");
  await p.s("Input.dispatchKeyEvent", { type: "rawKeyDown", key: "Shift", code: "ShiftLeft", modifiers: 8, windowsVirtualKeyCode: 16 });
  assert.equal(await p.ev("state.held"), true);
  await p.ev('(window.dispatchEvent(new Event("blur")), 1)');
  assert.equal(await p.ev("state.held"), false);
  await tool("rect");
  await drag([600, 200], [700, 260], { mod: "shift" });
  const [c, d] = await grips();
  near(Math.abs(d.y - c.y), Math.abs(d.x - c.x), 1, "a square");
  noErrors();
});

const BAR = `(() => { const b = walk(600).at(-30); engine.action("cancel"); return b; })()`;
test("the magnet: weak only near a price of a candle, strong always, off never, and Ctrl turns it round", async () => {
  const b = await p.ev(BAR);
  // Where its high is on the screen: a line that is set there by number shows it.
  await trend([300, 200], [400, 260]);
  await p.ev(`(engine.put({ ...store.list[0], points: [{ t: ${b.time}, p: ${b.high} }, { t: ${b.time} + 600, p: ${b.high} + 1 }] }), 1)`);
  const [g] = await grips();
  await p.ev('(engine.action("clear"), 1)');
  const first = async () => {
    const d = (await list()).at(-1).points[0];
    return d.p === b.high && d.t === b.time;
  };
  const put = async (dy, mod = "") => {
    await tool("trend");
    await drag([g.x, g.y - dy], [g.x - 150, g.y - 150], { mod });
    return first();
  };
  assert.equal(await put(6), false, "off");
  assert.equal(await put(6, "ctrl"), true, "Ctrl while it is off");
  await p.ev('engine.action("magnet", "weak")');
  assert.deepEqual([await put(6), await put(60)], [true, false], "weak: near, and far");
  assert.equal(await put(6, "ctrl"), false, "Ctrl while it is on");
  await p.ev('engine.action("magnet", "strong")');
  assert.deepEqual([await put(6), await put(60)], [true, true], "strong");
  assert.equal(await p.ev("state.flip"), false, "Ctrl is over");
  noErrors();
});

test("right click: the menu of the drawing under it; a locked one cannot be moved or deleted", async () => {
  const id = await trend([300, 200], [500, 300]);
  await click([900, 600]);
  await click([400, 250], { button: "right" });
  assert.deepEqual([await p.ev("menus"), await ids()], [[id], [id]]);
  await click([900, 600], { button: "right" });
  assert.deepEqual([await p.ev("menus"), await ids()], [[id, null], []]);
  await p.ev(`(engine.select(["${id}"]), engine.action("lock"))`);
  const was = (await list())[0].points;
  await drag([400, 250], [460, 350]);
  await key("Delete");
  assert.deepEqual((await list())[0].points, was);
  await p.ev('engine.action("clear")');
  assert.equal((await list()).length, 1, "clear leaves locked ones");
  await p.ev(`(engine.select(["${id}"]), engine.action("unlock"), engine.action("delete"))`);
  assert.equal((await list()).length, 0);
  noErrors();
});

test("front and back: the one in front is taken first", async () => {
  const a = await trend([300, 200], [500, 400], "rect");
  const b = await trend([350, 250], [550, 450], "rect");
  await click([900, 600]);
  await click([420, 320]);
  assert.deepEqual(await ids(), [b]);
  await p.ev('engine.action("back")');
  await click([900, 600]);
  await click([420, 320]);
  assert.deepEqual(await ids(), [a]);
  assert.deepEqual((await list()).map((d) => d.id), [b, a]);
  await p.ev(`(engine.select(["${a}"]), engine.action("backward"))`);
  assert.deepEqual((await list()).map((d) => d.id), [a, b]);
  noErrors();
});

test("the eraser takes away what it touches, as one step; not what is locked", async () => {
  const a = await trend([300, 200], [300, 400]);
  await trend([400, 200], [400, 400]);
  await trend([500, 200], [500, 400]);
  await p.ev(`(engine.select(["${a}"]), engine.action("lock"), engine.action("tool", "eraser"))`);
  await drag([250, 300], [600, 300]);
  assert.deepEqual((await list()).map((d) => d.id), [a]);
  assert.equal(await p.ev("state.tool"), "eraser", "it stays until another tool is chosen");
  await p.ev('engine.action("undo")');
  assert.equal((await list()).length, 3);
  noErrors();
});

test("tools with more points: each click sets one; a polyline ends at its start, with Enter or a double click", async () => {
  await tool("triangle");
  for (const q of [[300, 200], [400, 300], [250, 350]]) await click(q);
  let l = await list();
  assert.deepEqual([l.at(-1).type, l.at(-1).points.length], ["triangle", 3]);
  at(xy((await grips())[2]), [250, 350], 6);
  await tool("polyline");
  for (const q of [[600, 200], [700, 200], [700, 300], [600, 300]]) await click(q), await sleep(20);
  assert.deepEqual(await p.ev("state.step"), [5, 0]);
  await click([602, 202]);
  l = await list();
  assert.deepEqual([l.at(-1).points.length, l.at(-1).style.shut], [4, true]);
  await tool("path");
  for (const q of [[300, 500], [400, 450], [500, 520]]) await click(q), await sleep(20);
  await key("Enter");
  assert.equal((await list()).at(-1).points.length, 3);
  await tool("path");
  await click([300, 560]);
  await click([400, 500]);
  await click([400, 500], { clicks: 2 });
  assert.deepEqual([(await list()).at(-1).points.length, await p.ev("state.tool")], [2, "cross"]);
  await tool("triangle");
  await click([800, 200]);
  await click([850, 300]);
  await key("Escape");
  assert.deepEqual([(await list()).length, await p.ev("state.step")], [4, null], "Escape leaves nothing half done");
  await tool("abc");
  for (const q of [[800, 200], [850, 300], [900, 250], [950, 400]]) await click(q);
  assert.equal((await list()).at(-1).type, "abc");
  noErrors();
});

test("a pen line is kept with few points and goes along the pointer", async () => {
  await tool("brush");
  await mouse("mouseMoved", [300, 300]);
  await mouse("mousePressed", [300, 300]);
  for (let i = 0; i < 150; i++) await mouse("mouseMoved", [300 + i * 2, 300 + 60 * Math.sin(i / 20)], { held: true });
  await mouse("mouseReleased", [598, 300]);
  const d = (await list()).at(-1);
  assert.ok(d.type === "brush" && d.points.length > 8 && d.points.length < 100, d.points.length + " points");
  noErrors();
});

test("a long: one click, stop and target on their sides, also when a handle is pulled past the entry", async () => {
  await tool("long");
  await click([400, 300]);
  const d = (await list())[0];
  const [entry, target, stop] = d.points.map((q) => q.p);
  assert.ok(target > entry && stop < entry);
  near((target - entry) / (entry - stop), 2, 0.05, "twice as far");
  let g = await grips();
  assert.equal(g.length, 4);
  await drag(xy(g[1]), [g[1].x, 500]);
  let q = (await list())[0].points;
  assert.deepEqual([q[0].p, q[2].p], [entry, stop]);
  assert.ok(q[1].p > entry, "the target stays above the entry");
  await p.ev('engine.action("undo")');
  await drag(xy(g[3]), [800, 300]);
  q = (await list())[0].points;
  assert.deepEqual(q.map((x) => x.p), [entry, target, stop], "longer, the same prices");
  near((await grips())[3].x, 800, 6, "its end");
  await tool("short");
  await click([400, 300]);
  const s = (await list())[1].points.map((x) => x.p);
  assert.ok(s[1] < s[0] && s[2] > s[0]);
  noErrors();
});

test("a pinned text stays on the screen when the chart moves; the usual look of a tool is used; a tool can stay", async () => {
  await fresh('looks: (t) => (t === "trend" ? { color: "#ff0000", style: { width: 4 } } : undefined)');
  await tool("pinned");
  await click([300, 200]);
  await p.ev('say("Plan of the day")');
  const [g] = await grips();
  await drag([800, 600], [500, 600]);
  await p.ev('engine.action("all")');
  at(xy((await grips())[0]), xy(g), 0.5);
  await drag([g.x + 30, g.y - 4], [g.x + 130, g.y + 96]);
  await p.ev('engine.action("all")');
  at(xy((await grips())[0]), [g.x + 100, g.y + 100], 1.5);
  await p.ev('engine.action("keep")');
  await trend([300, 400], [400, 500]);
  await drag([500, 400], [600, 500]);
  const l = await list();
  assert.deepEqual(l.slice(1).map((d) => [d.color, d.style.width]), [["#ff0000", 4], ["#ff0000", 4]]);
  assert.equal(await p.ev("state.tool"), "trend");
  noErrors();
});

test("another timeframe shows the same drawings at the same moments and prices", async () => {
  await trend([300, 200], [500, 300]);
  const was = JSON.stringify(await list());
  await p.ev(`(window.five = walk(600).reduce((o, b) => { const t = Math.floor(b.time / 300) * 300, l = o.at(-1); l?.time === t ? Object.assign(l, { high: Math.max(l.high, b.high), low: Math.min(l.low, b.low), close: b.close, volume: l.volume + b.volume }) : o.push({ ...b, time: t }); return o; }, []), make(five, { step: 300, tf: "M5", drawings: new Drawings() }), store.change(${was}), engine.select([JSON.parse(${JSON.stringify(was)})[0].id]), 1)`);
  await frame();
  assert.equal(JSON.stringify(await list()), was);
  assert.equal((await grips()).length, 2);
  noErrors();
});

// ---------- fingers ----------
const touch = (type, points) => p.s("Input.dispatchTouchEvent", { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });
async function swipe(a, b, steps = 8) {
  await touch("touchStart", [a]);
  for (let i = 1; i <= steps; i++) await touch("touchMove", [[a[0] + ((b[0] - a[0]) * i) / steps, a[1] + ((b[1] - a[1]) * i) / steps]]), await sleep(16);
  await touch("touchEnd", []);
}
const range = () => p.ev("JSON.stringify(engine.view?.() ?? null)");
async function phone() {
  await p.s("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await p.size(390, 700);
  await fresh();
}
const desk = () => p.s("Emulation.setTouchEmulationEnabled", { enabled: false });

test("a finger: draws, selects a little beside the line, moves an anchor; a long press opens the menu", async () => {
  await phone();
  try {
    await tool("trend");
    await swipe([80, 200], [240, 300]);
    assert.equal((await list()).length, 1);
    const id = (await list())[0].id;
    await p.ev("engine.select([])");
    await swipe([160, 262], [160, 262], 1);
    assert.deepEqual(await ids(), [id], "12 pixels away");
    const g = await grips();
    await swipe([g[1].x + 8, g[1].y + 8], [280, 380]);
    at(xy((await grips())[1]), [280, 380], 14);
    at(xy((await grips())[0]), xy(g[0]), 0.5);
    const m = await grips();
    await touch("touchStart", [[(m[0].x + m[1].x) / 2, (m[0].y + m[1].y) / 2]]);
    await sleep(650);
    await touch("touchEnd", []);
    assert.deepEqual(await p.ev("menus"), [id]);
    noErrors();
  } finally {
    await desk();
  }
});

test("two fingers while a tool is chosen zoom the chart and draw nothing", async () => {
  await phone();
  try {
    await tool("trend");
    await touch("touchStart", [[150, 300]]);
    await touch("touchStart", [[150, 300], [250, 300]]);
    for (let i = 1; i <= 8; i++) await touch("touchMove", [[150 - i * 6, 300], [250 + i * 6, 300]]), await sleep(16);
    await touch("touchEnd", []);
    assert.deepEqual([(await list()).length, await p.ev("state.tool"), await p.ev("state.step")], [0, "trend", null]);
    await swipe([80, 200], [240, 300]);
    assert.equal((await list()).length, 1, "and one finger draws again");
    const was = await range();
    await swipe([300, 450], [120, 450]);
    assert.notEqual(await range(), was, "one finger moves the chart when nothing is being drawn");
    noErrors();
  } finally {
    await desk();
  }
});
