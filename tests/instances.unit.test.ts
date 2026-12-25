// The list of indicators of a chart: any number of each kind, one never touching another, and what was saved before there was a list.
import assert from "node:assert/strict";
import { test } from "node:test";
import type { ChartOptions } from "../lib/chartEngine.ts";
import { DEFAULT_LOOK, paintOf } from "../lib/chartLook.ts";
import { cleanDesk, cleanOptions, grow } from "../lib/desk.ts";
import { cleanIct, ICT_DEFAULTS } from "../lib/ict.ts";
import { settingsOf, STUDIES, studyOf, type StudyId } from "../lib/indicators.ts";
import { add, cleanList, copies, duplicate, edit, frameKey, fromOldIct, hasVolume, inkOf, isOn, labelOf, listOf, MAX_INSTANCES, names, oldFlags, panesFor, paneOf, place, remove, reset, setParam, setStyle, switchVolume, toOldIct, withList, type Instance } from "../lib/instances.ts";
import { THEMES } from "../lib/themes.ts";
import { cleanPrefs, DEFAULT_PREFS } from "../lib/toolPrefs.ts";

const ALL = STUDIES.map((s) => s.id);
const three = () => ALL.flatMap((id) => [id, id]).reduce((l, id) => add(l, id), [] as Instance[]);
const again = <V>(v: V): V => JSON.parse(JSON.stringify(v));

test("adding what is there already makes another one, of every kind, with an id of its own", () => {
  const list = three();
  assert.equal(list.length, ALL.length * 2);
  assert.equal(new Set(list.map((x) => x.id)).size, list.length);
  for (const id of ALL) assert.equal(list.filter((x) => x.type === id).length, 2, id);
  // The second one of a kind can be told from the first by its colour, where it has lines of its own.
  for (const id of ALL.filter((id) => studyOf(id).mark)) {
    const [a, b] = list.filter((x) => x.type === id);
    assert.equal(a.look, undefined);
    assert.match(b.look![studyOf(id).mark![0]].color!, /^#[0-9a-f]{6}$/, id);
  }
  const colors = [1, 2, 3, 4, 5, 6].reduce((l) => add(l, "ema"), add([], "ema")).slice(1).map((x) => x.look!.ema.color);
  assert.equal(new Set(colors).size, 6, "six more, six colours");
});

test("no change of one instance touches another: the others are the same objects", () => {
  const list = three();
  const changes: Record<string, (l: Instance[], id: string) => Instance[]> = {
    hide: (l, id) => edit(l, id, { hidden: true }),
    name: (l, id) => edit(l, id, { name: "Mine" }),
    frames: (l, id) => edit(l, id, { frames: ["M5"] }),
    set: (l, id) => setParam(l, id, { length: 77, fast: 5, left: 9 }),
    look: (l, id) => setStyle(l, id, studyOf(l.find((x) => x.id === id)!.type).lines[0]?.key ?? "x", { width: 4, opacity: 0.5 }),
    pane: (l, id) => place(l, id, null),
    reset: (l, id) => reset(setParam(l, id, { length: 77 }), id),
    remove,
    duplicate,
  };
  for (const [what, change] of Object.entries(changes)) for (const x of list) {
    const next = change(list, x.id);
    for (const y of list) if (y !== x) assert.ok(next.includes(y), `${what} of ${x.type} left ${y.type} alone`);
    assert.deepEqual(list, again(list), "the list of before is as it was");
  }
  assert.equal(edit(list, "nobody", { hidden: true }), list);
  assert.equal(edit(list, list[0].id, {}), list, "nothing changed is the same list");
});

test("settings, colours, timeframes, name: kept for each one, only what is not usual, and as usual again after a reset", () => {
  let l = add(add([], "ema"), "ema");
  const [a, b] = l.map((x) => x.id);
  l = setParam(l, a, { length: 9 });
  l = setParam(l, b, { length: 200, source: "hl2" });
  l = setStyle(l, b, "ema", { width: 3, dash: "dashed", opacity: 0.4 });
  l = edit(l, b, { name: "  Slow  ", frames: ["H1", "H1", "x", "M5"] });
  assert.deepEqual(l[0], { id: a, type: "ema", set: { length: 9 } });
  assert.deepEqual([l[1].name, l[1].frames, l[1].set, l[1].look!.ema.width], ["Slow", ["H1", "M5"], { length: 200, source: "hl2" }, 3]);
  assert.deepEqual([labelOf(l[0]), labelOf(l[1])], ["EMA 9", "Slow"]);
  assert.deepEqual([isOn(l[1], "H1"), isOn(l[1], "M15"), isOn(l[0], "M15")], [true, false, true]);
  assert.deepEqual(cleanList(again(l)), l, "read again it is the same");
  const color = l[1].look!.ema.color;
  l = reset(l, b);
  assert.deepEqual(l[1], { id: b, type: "ema", name: "Slow", look: { ema: { color: color } } }, "as it was added, with its name");
  assert.equal(setParam(l, a, { length: 20 })[0].set, undefined, "back at the usual value nothing is kept");
  assert.equal(edit(l, b, { name: "" })[1].name, undefined);
  assert.deepEqual([...names(add(add([], "rsi"), "rsi")).values()], ["RSI 14", "RSI 14 (2)"]);
});

test("ICT: two with different settings, colours and timeframes", () => {
  let l = add(add([], "ict"), "ict");
  l = setParam(l, l[1].id, { left: 9, bslColor: "#112233" });
  l = edit(l, l[1].id, { frames: ["H4"] });
  assert.deepEqual(l[1].set, { v: ICT_DEFAULTS.v, left: 9, bslColor: "#112233" });
  assert.deepEqual(settingsOf(studyOf("ict"), l[0].set), ICT_DEFAULTS);
  assert.equal(settingsOf(studyOf("ict"), l[1].set).left, 9);
  assert.deepEqual(cleanList(again(l)), l);
  // A colour of an old version that was chosen now is a choice, and does not turn into the new one.
  const old = setParam(l, l[0].id, { bslColor: "#e0606e" });
  assert.equal(settingsOf(studyOf("ict"), cleanList(again(old))[0].set).bslColor, "#e0606e");
});

test("panes: one for each, one shared by those with the same scale, and the others stay where they are", () => {
  let l = (["rsi", "rsi", "macd", "atr", "vol", "vol", "sma"] as StudyId[]).reduce((l, id) => add(l, id), [] as Instance[]);
  const [r1, r2, macd, atr, v1, v2, sma] = l.map((x) => x.id);
  const at = () => l.map(paneOf);
  assert.deepEqual(at(), [r1, r2, macd, atr, "", v2, ""], "the second volume does not cover the first");
  const offers = (id: string) => panesFor(l, l.find((x) => x.id === id)!).map((p) => p.pane);
  assert.deepEqual([offers(r1), offers(macd), offers(v1), offers(sma)], [[r2], [atr], [v2], []]);
  l = place(l, r2, r1);
  assert.deepEqual(at().slice(0, 2), [r1, r1]);
  l = place(l, r1, null); // the one whose pane it was moves out: the other one stays, and is not taken along
  assert.equal(paneOf(l[1]), r1);
  assert.notEqual(paneOf(l[0]), r1);
  l = place(l, r1, r1);
  l = remove(l, r1);
  assert.equal(paneOf(l[0]), r1, "what is left keeps its pane");
  l = place(l, v1, v2);
  l = place(l, v2, "");
  assert.deepEqual([paneOf(l.find((x) => x.id === v1)!), paneOf(l.find((x) => x.id === v2)!)], [v2, ""]);
  // A saved pane that mixes two scales, which would show one of them as a flat line.
  const mixed = cleanList([{ id: "a", type: "rsi" }, { id: "b", type: "macd", pane: "a" }, { id: "c", type: "atr", pane: "a" }, { id: "d", type: "sma", pane: "a" }]);
  assert.equal(new Set(mixed.map(paneOf)).size, 4);
  assert.equal(paneOf(mixed[3]), "", "a moving average belongs to the candles");
  assert.deepEqual(cleanList(again(mixed)), mixed);
  const dup = duplicate(place(add(add([], "rsi"), "rsi"), "x", null), "x");
  assert.equal(dup.length, 2);
});

test("a duplicate has everything of the first, an id and a pane of its own, and goes its own way", () => {
  let l = setStyle(setParam(add(add([], "rsi"), "atr"), "", {}), "", "", {});
  const id = l[0].id;
  l = setStyle(setParam(edit(l, id, { name: "Fast", frames: ["M5"] }), id, { length: 7 }), id, "rsi", { color: "#123456" });
  l = duplicate(l, id);
  assert.deepEqual(l.map((x) => x.type), ["rsi", "rsi", "atr"], "right behind it");
  assert.deepEqual({ ...l[1], id: "" }, { ...l[0], id: "" });
  assert.notEqual(paneOf(l[1]), paneOf(l[0]));
  const next = setParam(l, l[1].id, { length: 21 });
  assert.deepEqual([next[0].set, next[1].set], [{ length: 7 }, { length: 21 }]);
});

test("at most so many on a chart, and anything saved is made right", () => {
  const many = Array.from({ length: MAX_INSTANCES + 5 }).reduce<Instance[]>((l) => add(l, "ema"), []);
  assert.equal(many.length, MAX_INSTANCES);
  assert.equal(duplicate(many, many[0].id), many);
  assert.equal(cleanList([...many, ...copies(many)]).length, MAX_INSTANCES);
  for (const bad of [null, 5, "x", {}, [null, 5, "x", {}, { type: "constructor" }, { type: "supertrend" }]]) assert.deepEqual(cleanList(bad), []);
  const [x, y] = cleanList([{ id: "a", type: "ema", set: { length: 1e9, evil: 1 }, look: { ema: { color: "red", width: 99, opacity: 7, off: "yes" }, x: {} }, frames: "M5", hidden: "yes", name: 5, token: "x" }, { id: "a", type: "ema" }]);
  assert.deepEqual(x, { id: "a", type: "ema" });
  assert.notEqual(y.id, "a", "two with one id would be one on the chart");
  assert.deepEqual(cleanList([{ id: "<b>", type: "atr" }]).map((v) => /^[\w-]+$/.test(v.id)), [true]);
  assert.deepEqual(["1m", "5m", "1h", "4h", "1D", "1W", "M5", "MN1", "H12"].map(frameKey), ["M1", "M5", "H1", "H4", "D1", "W1", "M5", "MN1", "H12"]);
});

// ---------- what was saved before ----------
const old = { style: "line", zone: 0, volume: true, sma: true, ema: false, rsi: true, macd: true, lengths: { sma: 9, ema: 33, rsi: 21 } };

test("an older record: its indicators and lengths are there, twice read is once read, and the older version still finds its own", () => {
  const o = cleanOptions(old);
  assert.deepEqual(o.inds, [{ id: "vol", type: "vol" }, { id: "sma", type: "sma", set: { length: 9 } }, { id: "rsi", type: "rsi", set: { length: 21 } }, { id: "macd", type: "macd" }]);
  assert.deepEqual([o.style, o.zone, o.volume, o.sma, o.ema, o.bb, o.rsi, o.macd, o.atr, o.lengths], ["line", 0, true, true, false, false, true, true, false, { sma: 9, rsi: 21 }]);
  assert.deepEqual(cleanOptions(again(o)), o);
  assert.deepEqual(cleanOptions(null).inds, [{ id: "vol", type: "vol" }], "a new person has the volume, as before");
  assert.deepEqual(cleanOptions({ volume: false }).inds, []);
  assert.deepEqual(cleanOptions({ volume: false, inds: [] }).inds, [], "an empty list is a choice");
  // The new list says more than the switches do, and the older version must not see what is hidden.
  const l = edit(setParam(add(add(add([], "ema"), "ema"), "atr"), "", {}), "", {});
  const flags = oldFlags(edit(setParam(l, l[1].id, { length: 99 }), l[0].id, { hidden: true }));
  assert.deepEqual([flags.ema, flags.lengths, flags.atr, flags.volume], [true, { ema: 99 }, true, false]);
});

test("the older ICT indicator becomes one of the list, with its settings, and stays in its older place too", () => {
  const s = cleanIct({ v: 4, left: 7, frames: ["M5", "H1"], bslColor: "#112233" });
  const ict = { ...DEFAULT_PREFS.ict, on: true, shown: false, s };
  assert.deepEqual(fromOldIct(ict), [{ id: "ict", type: "ict", hidden: true, frames: ["M5", "H1"], set: { v: 4, left: 7, bslColor: "#112233" } }]);
  assert.deepEqual(toOldIct(fromOldIct(ict), DEFAULT_PREFS.ict), { on: true, shown: false, s }, "there and back");
  assert.deepEqual(fromOldIct({ ...ict, on: false }), []);
  assert.deepEqual(toOldIct([], ict), { on: false, shown: true, s }, "removed: its last settings are kept for the next one");
  // Not in the list yet: it comes from its older place. Once the list was written it is only there.
  const o = cleanOptions(old);
  assert.equal(listOf(o, ict).at(-1)!.type, "ict");
  const whole = cleanOptions(again(withList(o, remove(listOf(o, ict), "ict"))));
  assert.equal(whole.whole, true);
  assert.ok(!listOf(whole, ict).some((x) => x.type === "ict"), "removed stays removed");
  // Someone goes back to the older version, which drops the list, and comes again.
  const { inds: _, whole: __, ...back } = withList(o, add(listOf(o, ict), "ema"));
  assert.deepEqual(listOf(cleanOptions(back), cleanPrefs({ ict }).ict).map((x) => x.type).sort(), ["ema", "ict", "macd", "rsi", "sma", "vol"]);
});

test("several charts: older ICT settings of each, new charts get copies that are their own, and it all comes back", () => {
  const ict = { on: true, shown: true, s: { ...ICT_DEFAULTS, left: 6 } };
  const d = cleanDesk({ layout: "2c", charts: [{ sym: "XAUUSD", tf: "H1", opts: old }, { sym: "XAUUSD", tf: "M5", opts: old, ict }] });
  assert.ok(!d.charts[0].opts.whole && !d.charts[0].opts.inds.some((x) => x.type === "ict"), "that of the first chart is still with the person's tools");
  assert.deepEqual(d.charts[1].opts.inds.at(-1), { id: "ict", type: "ict", set: { v: 4, left: 6 } });
  assert.deepEqual(d.charts[1].ict, ict);
  assert.equal(JSON.stringify(cleanDesk(again(d))), JSON.stringify(d), "also the same text: that is how a change is noticed");
  const own = { ...d, charts: [{ ...d.charts[0], opts: withList(d.charts[0].opts, place(add(add([], "rsi"), "rsi"), "x", null)) }] };
  const l = own.charts[0].opts.inds;
  own.charts[0].opts = withList(own.charts[0].opts, place(l, l[1].id, l[0].id));
  const six = grow(own, 6, DEFAULT_LOOK, { ...DEFAULT_PREFS.ict, on: true });
  const ids = six.charts.flatMap((c) => c.opts.inds.map((x) => x.id));
  assert.equal(new Set(ids).size, ids.length, "no two charts have one instance");
  for (const c of six.charts) assert.equal(paneOf(c.opts.inds[0]), paneOf(c.opts.inds[1]), "what shared a pane does so in the copy");
  assert.deepEqual(cleanDesk(again(six)).charts, six.charts);
  // The largest that a person can have is still sent when the page closes.
  const full = Array.from({ length: MAX_INSTANCES }).reduce<Instance[]>((l, _, i) => add(l, ALL[i % ALL.length]), []);
  const most = cleanDesk({ ...six, charts: six.charts.map((c) => ({ ...c, opts: withList(c.opts, copies(full)) })) });
  assert.ok(JSON.stringify(most).length < 6e4, "bytes: " + JSON.stringify(most).length);
});

test("the tick Volume in the chart settings", () => {
  const usual = cleanOptions(null).inds;
  assert.equal(hasVolume(usual), true);
  assert.deepEqual(switchVolume(usual, false), []);
  assert.deepEqual(switchVolume([], true).map((x) => x.type), ["vol"]);
  const mine = setStyle(add(usual, "ema"), "vol", "vol", { color: "#112233" });
  const off = switchVolume(mine, false);
  assert.deepEqual([off.length, off[0].hidden, hasVolume(off)], [2, true, false], "one with colours of its own is only hidden");
  assert.deepEqual(switchVolume(off, true), mine);
});

test("colours: those of the chart until others are chosen, and an opacity for each", () => {
  const paint = paintOf(DEFAULT_LOOK, THEMES.light);
  const [hist, macd] = studyOf("macd").lines;
  assert.deepEqual(inkOf(macd, undefined, paint).up, paint.theme.accent);
  assert.deepEqual(inkOf(hist, undefined, paint), { up: paint.theme.up + "99", down: paint.theme.down + "99" });
  assert.match(inkOf(macd, { color: "#112233", opacity: 0.5 }, paint).up, /^#112233(80|7f)$/);
  assert.equal(inkOf(hist, { color: "#112233" }, paint).up, "#11223399", "the usual opacity stays with another colour");
  assert.equal(inkOf(hist, { opacity: 1 }, paint).up, paint.theme.up);
  const o: Pick<ChartOptions, "inds"> = { inds: add([], "vol") };
  assert.deepEqual(inkOf(studyOf(o.inds[0].type).lines[0], undefined, paint), { up: paint.vol.up, down: paint.vol.down });
});
