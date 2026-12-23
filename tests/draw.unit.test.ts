// The drawing tools without a browser: the calculations, the geometry, the keys, the preferences and the list that goes to the account.
import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanLook, DEFAULT_LOOK } from "../lib/chartLook.ts";
import { contrast } from "../lib/color.ts";
import { type Bar } from "../lib/data.ts";
import { cleanLevels, extensionPrice, LEVEL_SETS, levelPrice, levelsOf, regression, riskOf, thin, vwap } from "../lib/draw/levels.ts";
import { DRAWN, gripsOf, hitPart, partsOf, wordBox, type Env } from "../lib/draw/parts.ts";
import { GROUPS, least, TOOLS, TYPES } from "../lib/draw/tools.ts";
import { cleanLooks } from "../lib/drawingStyle.ts";
import { Drawings, received, usable, type Drawing, type Scope } from "../lib/drawings.ts";
import { keyText, SHORTCUTS, shortcutOf } from "../lib/shortcuts.ts";
import { cleanPrefs, DEFAULT_PREFS } from "../lib/toolPrefs.ts";

const near = (a: number, b: number, what = "", by = 1e-9) => assert.ok(Math.abs(a - b) <= by, `${what} ${a} is not ${b}`);
class Box {
  items = new Map<string, string>();
  getItem = (k: string) => this.items.get(k) ?? null;
  setItem = (k: string, v: string) => void this.items.set(k, v);
}
const GOLD: Scope = { workspace: "ana", source: "Native:Lirunex-Demo", symbol: "XAUUSD.std" };
const line = (id: string, more: Partial<Drawing> = {}): Drawing => ({ id, type: "trend", color: "#2166ee", points: [{ t: 1000, p: 10 }, { t: 2000, p: 12 }], ...more });

// Candle n is at moment 60 n and pixel 10 n; price p is at pixel 1000 - 10 p.
const bars: Bar[] = Array.from({ length: 100 }, (_, i) => ({ time: i * 60, open: 50, high: 52 + (i % 3), low: 48 - (i % 2), close: 50 + i / 10, volume: 1 + (i % 5) }));
const env: Env = { w: 1000, h: 1000, digits: 2, point: 0.01, dark: false, canvas: "#ffffff", ink: "#111111", up: "#00a080", down: "#f05060", x: (t) => t / 6, y: (p) => 1000 - 10 * p, place: (t) => t / 60, at: (n) => n * 10, guess: (t) => t < 0 || t > 99 * 60, when: String, bars, measure: (s) => s.length * 7 };
const anchors = (d: Drawing) => d.points.map((q) => ({ x: env.x(q.t), y: env.y(q.p) }));
const place = (d: Drawing) => partsOf(d, anchors(d), env);
const POINTS = [{ t: 600, p: 20 }, { t: 3000, p: 60 }, { t: 4200, p: 30 }, { t: 4800, p: 70 }, { t: 5100, p: 55 }, { t: 5400, p: 80 }];
const make = (type: string, more: Partial<Drawing> = {}): Drawing => ({ id: type, type, color: "#2166ee", points: type === "long" ? [{ t: 600, p: 50 }, { t: 3000, p: 60 }, { t: 600, p: 45 }] : type === "short" ? [{ t: 600, p: 50 }, { t: 3000, p: 40 }, { t: 600, p: 55 }] : POINTS.slice(0, TOOLS[type as keyof typeof TOOLS].n === 100 ? 4 : Math.max(TOOLS[type as keyof typeof TOOLS].n, least(type))), ...more });

test("every tool in the list is painted, can be taken, has both names and a group", () => {
  assert.deepEqual([...DRAWN].sort(), [...TYPES].sort());
  for (const type of TYPES) {
    const tool = TOOLS[type];
    assert.ok(tool.km && tool.en && GROUPS.some(([g]) => g === tool.group), type);
    const d = make(type, { text: "Text ខ្មែរ", ...(type === "pinned" && { spot: { x: 0.2, y: 0.2 } }) });
    assert.ok(usable(d), type);
    const parts = place(d);
    assert.ok(parts.length, type + " shows nothing");
    for (const x of parts) assert.ok(!/NaN|undefined|Infinity/.test(JSON.stringify(x)), type + ": " + JSON.stringify(x));
    const grips = gripsOf(d, anchors(d), env);
    assert.ok(grips.length, type);
    const word = (x: (typeof parts)[number]) => (x.k === "label" ? x.at : x.k === "line" ? { x: (x.a.x + x.b.x) / 2, y: (x.a.y + x.b.y) / 2 } : null);
    assert.ok(parts.some((x) => (word(x) && hitPart(word(x)!, x, 7, env)) || (x.k === "path" && hitPart(x.pts[0], x, 7, env)) || (x.k === "oval" && hitPart({ x: x.o.x + x.o.rx, y: x.o.y }, x, 7, env)) || (x.k === "box" && hitPart(x.a, x, 7, env))), type + " cannot be taken");
  }
});

test("Fibonacci: the price of every level, forwards, backwards and beyond", () => {
  near(levelPrice(1900, 2000, 0), 1900);
  near(levelPrice(1900, 2000, 1), 2000);
  near(levelPrice(1900, 2000, 0.618), 1961.8);
  near(levelPrice(2000, 1900, 0.705), 1929.5);
  near(levelPrice(1900, 2000, 1.618), 2061.8);
  near(levelPrice(1900, 2000, -0.272), 1872.8);
  near(levelPrice(100, 400, 0.5, true), 200, "half of the way in percent");
  near(levelPrice(-5, 5, 0.5, true), 0, "no logarithm of a price below zero");
  near(extensionPrice(100, 150, 120, 1), 170);
  near(extensionPrice(150, 100, 130, 1.618), 49.1);
  near(extensionPrice(100, 200, 150, 1, true), 300);
  assert.deepEqual(LEVEL_SETS.fib.find(([n]) => n === "ICT OTE")![1], [0, 0.236, 0.382, 0.5, 0.62, 0.705, 0.79, 1]);
});

test("Fibonacci on the chart: lines at the prices of the levels, with their own words, hidden ones left out", () => {
  const d = make("fib", { points: [{ t: 600, p: 20 }, { t: 3000, p: 60 }] });
  const ys = (x: Drawing) => place(x).flatMap((q) => (q.k === "line" && q.a.y === q.b.y ? [q.a.y] : []));
  assert.deepEqual(ys(d).map((y) => +((1000 - y) / 10).toFixed(6)), [0, 0.236, 0.382, 0.5, 0.618, 0.705, 0.79, 1].map((v) => +(20 + 40 * v).toFixed(6)));
  const own = { ...d, levels: { price: true, ratio: "ratio" as const, back: true, list: [{ v: 0.25, text: "Entry", color: "#ff0000" }, { v: 0.5, on: false }, { v: 2 }] } };
  assert.deepEqual(ys(own).map((y) => (1000 - y) / 10), [50, -20]);
  assert.deepEqual(place(own).flatMap((q) => (q.k === "word" ? [[q.text, q.color]] : []))[0], ["Entry 0.25 (50.00)", "#ff0000"]);
  assert.equal(levelsOf("fib", { list: [] }).length, 0, "no levels is a choice too");
});

test("levels from outside: wrong ones are left out, never more than can be shown", () => {
  assert.equal(cleanLevels(null), undefined);
  assert.deepEqual(cleanLevels({ list: [{ v: 0.5, color: "red", dash: "x", text: "a".repeat(99) }, { v: "1" }, { v: NaN }, { v: 1e9 }], fill: "yes", size: 900 }), { list: [{ v: 0.5, text: "a".repeat(40) }], size: 28 });
  assert.equal(cleanLevels({ list: Array(99).fill({ v: 1 }) })!.list!.length, 24);
});

test("risk and reward: distance in price, percent and points, and their relation", () => {
  const r = riskOf(2000, 2030, 1990, 0.01);
  assert.deepEqual([r.reward, r.risk, r.ratio, r.rewardPct, r.riskPct, r.rewardPoints, r.riskPoints], [30, 10, 3, 1.5, 0.5, 3000, 1000]);
  near(riskOf(1.1, 1.09, 1.105, 0.00001).ratio!, 2, "short", 1e-9);
  assert.equal(riskOf(5, 6, 5, 0.01).ratio, null);
  const text = place(make("long")).flatMap((x) => (x.k === "word" ? [x.text] : []));
  assert.deepEqual(text, ["TP 60.00", "Entry 50.00", "R/R 2.00", "SL 45.00"]);
  assert.ok(!/\$|USD|lot/i.test(text.join()), "no money: the feed has no contract data");
});

test("regression, VWAP and a thinner pen line", () => {
  const fit = regression([1, 3, 5, 7])!;
  near(fit.from, 1), near(fit.to, 7), near(fit.dev, 0);
  near(regression([0, 1, 0, 1])!.dev, Math.sqrt(0.2), "", 1e-9);
  assert.equal(regression([5]), null);
  const list = [{ time: 0, high: 12, low: 9, close: 9, volume: 1 }, { time: 1, high: 21, low: 18, close: 21, volume: 3 }];
  assert.deepEqual(vwap(list, 0), [10, (10 + 60) / 4]);
  assert.deepEqual(vwap(list, 1), [20]);
  assert.deepEqual(vwap([{ ...list[0], volume: 0 }], 0), [10], "no volume: the typical price");
  const pts = Array.from({ length: 500 }, (_, i) => ({ x: i, y: 20 * Math.sin(i / 40) }));
  const kept = thin(pts, 0.6);
  assert.ok(kept.length < 60 && kept[0] === 0 && kept.at(-1) === 499, String(kept.length));
});

test("taking a drawing: on the line and near it, not beside it; a finger may be further away", () => {
  const hit = (d: Drawing, x: number, y: number, by = 7) => place(d).some((q) => hitPart({ x, y }, q, by, env));
  const d = make("trend", { points: [{ t: 600, p: 20 }, { t: 3000, p: 20 }] }); // 100..500, 800
  assert.deepEqual([hit(d, 300, 800), hit(d, 300, 806), hit(d, 300, 812), hit(d, 300, 812, 19), hit(d, 520, 800)], [true, true, false, true, false]);
  const tri = make("triangle");
  assert.equal(hit(tri, 466, 633), true, "in the middle");
  assert.equal(hit(tri, 120, 500), false);
  assert.equal(hit(make("fibcircles"), 100, 800), true);
});

test("a long and a short have four handles; a channel three; a pen its two ends", () => {
  assert.deepEqual(gripsOf(make("long"), anchors(make("long")), env), [{ x: 100, y: 500 }, { x: 100, y: 400 }, { x: 100, y: 550 }, { x: 500, y: 500 }]);
  assert.equal(gripsOf(make("channel"), anchors(make("channel")), env).length, 3);
  const pen = make("brush", { points: POINTS });
  assert.equal(gripsOf(pen, anchors(pen), env).length, 2);
});

test("new fields are kept, wrong ones are left out, and version 3 is read without a loss", () => {
  const box = new Box();
  const v3 = { v: 3, source: GOLD.source, symbol: GOLD.symbol, drawings: [line("a", { text: "Old", style: { width: 3 }, tf: "H1" }), line("b", { type: "fib" })], imported: {} };
  const s = new Drawings(GOLD, box);
  box.setItem(s.key, JSON.stringify(v3));
  s.reload();
  assert.deepEqual(s.list, v3.drawings);
  const full = line("c", { type: "fib", levels: { price: true, list: [{ v: 0.5 }] }, name: "My level", group: "g1", z: 5, at: 1, edited: 2 });
  assert.equal(s.change([...s.list, full]), true);
  assert.deepEqual(new Drawings(GOLD, box).list, [...v3.drawings, full]);
  assert.deepEqual(cleanLooks(line("x", { name: 5 as any, z: "1" as any, spot: { x: 9, y: "a" } as any, levels: [] as any })), line("x"));
  assert.equal(usable(line("x", { points: [{ t: 1, p: 1 }] })), false);
  assert.equal(usable(line("x", { type: "constructor" })), false);
});

test("the order from back to front is kept, and undo brings it back", () => {
  const s = new Drawings(GOLD, new Box());
  s.change([line("a"), line("b"), line("c")]);
  s.change([line("a", { z: 2 }), line("b", { z: 0 }), line("c", { z: 1 })]);
  assert.deepEqual(s.list.map((d) => d.id), ["b", "c", "a"]);
  s.undo();
  assert.deepEqual(s.list.map((d) => d.id).sort(), ["a", "b", "c"]);
  assert.ok(s.list.every((d) => d.z === undefined));
});

test("holding an arrow key is one step of undo", () => {
  const s = new Drawings(GOLD, new Box());
  s.change([line("a")]);
  for (const p of [11, 12, 13]) s.change([line("a", { points: [{ t: 1000, p }, { t: 2000, p }] })], true);
  s.undo();
  assert.deepEqual(s.list, [line("a")]);
  s.redo();
  assert.equal(s.list[0].points[0].p, 13);
});

test("the account: only changes go there, and an answer never brings a deleted drawing back", () => {
  const box = new Box();
  const s = new Drawings(GOLD, box);
  s.change([line("a"), line("b")]);
  let { since, changes } = s.pending();
  assert.deepEqual([since, changes.map((c) => [c.id, c.base, !!c.d])], [0, [["a", 0, true], ["b", 0, true]]]);
  s.change([line("a"), line("b", { color: "#ff0000" })]); // while the first ones are on their way
  s.accept(changes, { rev: 2, taken: { a: 1, b: 2 }, items: [] });
  assert.deepEqual(s.pending().changes.map((c) => [c.id, c.base]), [["b", 2]], "what changed in the meantime goes next time");
  s.accept(s.pending().changes, { rev: 3, taken: { b: 3 }, items: [] });
  assert.deepEqual(s.pending(), { since: 3, changes: [] });
  // Another device deletes one and draws another.
  s.accept([], { rev: 5, taken: {}, items: [{ id: "a", rev: 4, d: null }, { id: "n", rev: 5, d: line("n") }] });
  assert.deepEqual([s.list.map((d) => d.id), s.pending().since], [["b", "n"], 5]);
  // Deleted here: a note goes there, and an old copy from there does not win.
  s.change(s.list.filter((d) => d.id !== "b"));
  s.accept([], { rev: 6, taken: {}, items: [{ id: "b", rev: 6, d: line("b") }] });
  assert.deepEqual([s.list.map((d) => d.id), s.pending().changes.map((c) => [c.id, c.d])], [["n"], [["b", null]]]);
  assert.deepEqual(new Drawings(GOLD, box).pending().changes.length, 1, "it is still known after the page is opened again");
  // Wrong things from outside are not drawn.
  s.accept([], { rev: 7, taken: {}, items: [{ id: "bad", rev: 7, d: { id: "bad", type: "script", points: [] } as any }] });
  assert.ok(!s.list.some((d) => d.id === "bad"));
});

test("a guest's drawings stay in the browser; what a member had before goes to the account once", () => {
  const box = new Box();
  const guest = new Drawings({ ...GOLD, workspace: "guest" }, box);
  guest.change([line("a")]);
  assert.deepEqual([guest.home, guest.pending().changes.length], [null, 0]);
  const scope = { ...GOLD, workspace: "bora" };
  box.setItem(new Drawings(scope, box).key, JSON.stringify({ v: 3, source: scope.source, symbol: scope.symbol, drawings: [line("old")], imported: {} }));
  assert.deepEqual(new Drawings(scope, box).pending().changes.map((c) => c.id), ["old"]);
});

test("keys: the right one for each action, also on a Khmer keyboard and a Mac, and never AltGr", () => {
  const press = (key: string, code: string, more = {}) => shortcutOf({ key, code, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, ...more });
  const said = (s: ReturnType<typeof press>) => s && [s.id, s.value].filter(Boolean).join(":");
  assert.equal(said(press("ជ", "KeyZ", { ctrlKey: true })), "undo");
  assert.equal(said(press("Z", "KeyZ", { metaKey: true, shiftKey: true })), "redo");
  assert.equal(said(press("y", "KeyY", { ctrlKey: true })), "redo");
  assert.equal(said(press("t", "KeyT", { altKey: true })), "tool:trend");
  assert.equal(said(press("R", "KeyR", { altKey: true, shiftKey: true })), "tool:rect");
  assert.equal(press("r", "KeyR", { altKey: true }), undefined);
  assert.equal(press("v", "KeyV", { ctrlKey: true, altKey: true }), undefined);
  assert.equal(press("t", "KeyT"), undefined);
  assert.equal(said(press("ArrowLeft", "ArrowLeft", { shiftKey: true })), "nudge:left");
  const all = SHORTCUTS.map((s) => [s.code ?? s.key, s.ctrl, s.alt, s.code && s.shift].join());
  assert.equal(new Set(all).size, all.length, "two actions on one key");
  // Browsers keep these for themselves: a page that takes them would surprise a person.
  for (const s of SHORTCUTS) assert.ok(!(s.ctrl && ["KeyT", "KeyW", "KeyN", "KeyR", "KeyL", "KeyD", "KeyF", "KeyP"].includes(s.code!)), s.keys);
  for (const s of SHORTCUTS) if (s.id === "tool") assert.ok(TYPES.includes(s.value as any));
  assert.deepEqual([keyText("Ctrl+Shift+Z", true), keyText("Ctrl+Z", false)], ["⌘ ⇧ Z", "Ctrl+Z"]);
});

test("preferences and looks: unknown tools, scripts and wrong values never get in", () => {
  assert.deepEqual(cleanPrefs(null), DEFAULT_PREFS);
  const p = cleanPrefs({ stars: ["trend", "trend", "nope", 5, "fib"], pull: "huge", cursor: "dot", magnet: true, templates: [{ id: "1", name: " Mine ", type: "rect", look: { color: "#ff0000", text: "no", points: [1], style: { width: 99, fill: "url(x)" } } }, { id: "2", name: "", type: "rect" }, { id: "3", name: "x", type: "__proto__" }], defaults: { trend: { color: "#00ff00" }, nope: {} }, scenes: [{ id: "a", name: "Night", look: { theme: "dark", evil: 1 } }] });
  assert.deepEqual([p.stars, p.pull, p.cursor, p.magnet], [["trend", "fib"], "strong", "dot", true]);
  assert.deepEqual(p.templates, [{ id: "1", name: "Mine", type: "rect", look: { color: "#ff0000", style: { width: 40 } } }]);
  assert.deepEqual(p.defaults, { trend: { color: "#00ff00" } });
  assert.deepEqual([p.scenes[0].name, p.scenes[0].look], ["Night", { ...DEFAULT_LOOK, theme: "dark" }]);
  assert.deepEqual(cleanPrefs(JSON.parse(JSON.stringify(p))), p);
});

test("the look of the scales: only what differs is kept, and nothing can break the chart", () => {
  assert.deepEqual(cleanLook({ ...DEFAULT_LOOK, size: 12, log: false, last: true }), DEFAULT_LOOK);
  const look = cleanLook({ ...DEFAULT_LOOK, theme: "emerald", size: 99, log: true, last: false, top: 80, bottom: -4, vol: { up: "#ff0000", down: "x", opacity: 4 }, sky: "#112233" });
  assert.deepEqual([look.theme, look.size, look.log, look.last, look.top, look.bottom, look.vol, look.sky], ["emerald", 18, true, false, 45, 0, { up: "#ff0000", opacity: 1 }, "#112233"]);
});

// ---------- the measurement labels of a long and a short position ----------
const words = (d: Drawing) => place(d).filter((x) => x.k === "word");
const isWord = (x: { k: string }) => x.k === "word";

test("positions: labels away means only the four labels are away; zones, lines, handles and prices stay exactly", () => {
  for (const type of ["long", "short"]) {
    const d = make(type);
    const bare = cleanLooks({ ...d, tags: false });
    assert.equal(words(d).length, 4, type);
    assert.equal(words(bare).length, 0, type);
    assert.deepEqual(place(bare), place(d).filter((x) => !isWord(x)), type + ": zones and lines");
    assert.deepEqual(gripsOf(bare, anchors(bare), env), gripsOf(d, anchors(d), env), type);
    assert.deepEqual(bare.points, d.points);
    assert.deepEqual(place(cleanLooks({ ...bare, tags: true })), place(d), type + ": the same labels again");
  }
});

/** The labels as [text, left, top, right, bottom], for this drawing on a chart with other settings. */
const boxes = (d: Drawing, more: Partial<Env> = {}) => {
  const e = { ...env, ...more };
  return partsOf(d, d.points.map((q) => ({ x: e.x(q.t), y: e.y(q.p) })), e).flatMap((x) => {
    if (x.k !== "word") return [];
    const b = wordBox(x, e);
    return [{ text: x.text, x: b.x, y: b.y, right: b.x + b.w, bottom: b.y + b.h, mid: b.y + b.h / 2, part: x }];
  });
};

test("position labels: 8 px beside the right edge, each at its line, R/R below the entry, small with a thin border in its colour", () => {
  for (const [type, texts, lines] of [["long", ["TP 60.00", "Entry 50.00", "R/R 2.00", "SL 45.00"], [400, 500, 0, 550]], ["short", ["SL 55.00", "Entry 50.00", "R/R 2.00", "TP 40.00"], [450, 500, 0, 600]]] as const) {
    const all = boxes(make(type));
    assert.deepEqual(all.map((b) => b.text), texts);
    all.forEach((b, i) => {
      assert.ok(Math.abs(b.x - 508) < 1e-6, `${b.text}: ${b.x}`);
      if (lines[i]) assert.ok(Math.abs(b.mid - lines[i]) < 1e-6, `${b.text} at its line: ${b.mid}`);
      assert.deepEqual([b.part.size, b.part.bg, b.part.edge], [12, "#ffffff", b.part.color]);
      assert.equal(b.part.color, b.text.startsWith("TP") ? "#0b7a4b" : b.text.startsWith("SL") ? "#c62828" : "#1d4ed8");
      assert.ok(contrast(b.part.color!, "#ffffff") >= 4.5, b.text);
      assert.ok(b.bottom - b.y < 20, "compact");
    });
    const [entry, ratio] = [all[1], all[2]];
    assert.ok(ratio.y > entry.bottom && ratio.y - entry.bottom < 4, "directly below");
  }
});

test("position labels: never cut off and never one over another, wherever the position is and however small it gets", () => {
  let seen = 0;
  for (const type of ["long", "short"])
    for (const [w, h] of [[1000, 1000], [300, 260]])
      for (const zoom of [0.05, 0.5, 1, 4, 30])
        for (let shift = -40; shift <= 40; shift += 2.5)
          for (const wide of [0.002, 0.05, 0.4]) {
            const e = { w, h, x: (t: number) => (t - 600) * wide + w / 2 + shift * 20, y: (p: number) => h / 2 - (p - 50) * zoom * 10 + shift * 12 };
            const d = make(type);
            const all = boxes(d, e);
            const [left, right, lines] = [e.x(600), e.x(3000), d.points.map((q) => e.y(q.p))];
            if (right < 0 || left > w) assert.equal(all.length, 0, "a position that cannot be seen has no labels");
            else assert.equal(all.length, lines.filter((y) => y >= 0 && y <= h).length + (lines[0] >= 0 && lines[0] <= h ? 1 : 0));
            all.forEach((b, i) => {
              assert.ok(b.x >= 0 && b.y >= 0 && b.right <= w && b.bottom <= h, `${b.text} inside: ${JSON.stringify(b)}`);
              if (i) assert.ok(b.y >= all[i - 1].bottom, `${b.text} below ${all[i - 1].text}`);
              if (right + 8 + 100 < w) assert.ok(Math.abs(b.x - right - 8) < 1e-6, "beside the edge");
              else if (right + 8 + Math.max(...all.map((x) => x.right - x.x)) > w && right - left > 120) assert.ok(b.right <= right - 8 + 1e-6, "no room: inside, clear of the handle");
              seen++;
            });
          }
  assert.ok(seen > 1000, String(seen));
});

test("an older record without the field shows its labels; the field is kept, received and never false by mistake", () => {
  const old = make("long");
  assert.ok(!("tags" in cleanLooks(old)));
  for (const wrong of [true, null, 0, "false", {}]) assert.ok(!("tags" in cleanLooks({ ...old, tags: wrong as any })), String(wrong));
  assert.equal(cleanLooks({ ...old, tags: false }).tags, false);
  assert.equal(received(JSON.parse(JSON.stringify({ ...old, tags: false })))!.tags, false);
  assert.ok(!("tags" in received(old)!));
});

test("labels: each position for itself, only positions, saved and there after a reload", () => {
  const box = new Box();
  const s = new Drawings(GOLD, box);
  const [a, b, c] = [make("long", { id: "a" }), make("short", { id: "b" }), make("long", { id: "c" })];
  s.change([a, b, c, line("t")]);
  assert.ok(s.tag(["b", "t"], false));
  const state = (x: Drawings) => x.list.map((d) => d.tags !== false);
  assert.deepEqual(state(s), [true, false, true, true], "a trend line has no such labels");
  assert.deepEqual(state(new Drawings(GOLD, box)), [true, false, true, true]);
  s.tag(["a"], false);
  s.tag(["b"], true);
  assert.deepEqual(state(new Drawings(GOLD, box)), [false, true, true, true]);
  assert.deepEqual(s.list.map((d) => d.points), [a, b, c, line("t")].map((d) => d.points));
  const raw = box.getItem([...box.items.keys()][0]);
  s.tag(["a"], false);
  assert.equal(box.getItem([...box.items.keys()][0]), raw, "already so: nothing is written");
});

test("labels are no step of undo: the steps stay, redo is not lost, and undo leaves the labels as they are", () => {
  const s = new Drawings(GOLD, new Box());
  const d = make("long", { id: "a" });
  const moved = { ...d, points: d.points.map((q) => ({ t: q.t, p: q.p + 5 })) };
  s.change([d]);
  s.change([moved]);
  s.undo();
  s.tag(["a"], false);
  assert.ok(s.canUndo && s.canRedo, "a click takes nothing away");
  s.redo();
  assert.deepEqual([s.list[0].points, s.list[0].tags], [moved.points, false]);
  s.undo();
  assert.deepEqual([s.list[0].points, s.list[0].tags], [d.points, false]);
  s.undo();
  assert.equal(s.list.length, 0);
  s.redo();
  assert.deepEqual([s.list[0].points, s.list[0].tags], [d.points, false], "made again, still without labels");
  s.change([]);
  s.undo();
  assert.equal(s.list[0].tags, false, "deleted and brought back");
  s.tag(["a"], true);
  s.undo();
  s.redo();
  assert.ok(!("tags" in s.list[0]), "shown is the same as an older record");
});
