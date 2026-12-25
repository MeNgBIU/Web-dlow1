// The drawings in the account: two devices of one person, two persons, and what must never get in. A temporary database, never data/.
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, beforeEach, test } from "node:test";

const dir = mkdtempSync(path.join(tmpdir(), "atc-draw-"));
process.env.ATC_DB_FILE = path.join(dir, "site.db");
process.env.ATC_MEDIA_DIR = path.join(dir, "media");
const { getDb } = await import("../lib/server/db.ts");
const { MAX_LIVE, readDrawings, writeDrawings } = await import("../lib/server/drawings.ts");
const { Drawings } = await import("../lib/drawings.ts");
type Drawing = import("../lib/drawings.ts").Drawing;

after(() => {
  getDb().close();
  rmSync(dir, { recursive: true, force: true });
});
beforeEach(() => getDb().exec("DELETE FROM chart_drawings"));

const ANA = { user: "u-ana", source: "Native:Lirunex-Demo", symbol: "XAUUSD.std" };
const line = (id: string, more: Partial<Drawing> = {}): Drawing => ({ id, type: "trend", color: "#2166ee", points: [{ t: 1000, p: 4300.123456 }, { t: 2000, p: 4310 }], ...more });
class Box {
  items = new Map<string, string>();
  getItem = (k: string) => this.items.get(k) ?? null;
  setItem = (k: string, v: string) => void this.items.set(k, v);
}
/** A browser of Ana, with its own storage. `sync` is one exchange with the account. */
function device(at = ANA) {
  const store = new Drawings({ workspace: at.user, source: at.source, symbol: at.symbol }, new Box());
  return {
    store,
    ids: () => store.list.map((d) => d.id).sort(),
    sync: () => {
      const { since, changes } = store.pending();
      const answer = changes.length ? writeDrawings(at, since, JSON.parse(JSON.stringify(changes))) : readDrawings(at, since);
      store.accept(changes, JSON.parse(JSON.stringify(answer)));
    },
  };
}
const tick = () => new Promise((r) => setTimeout(r, 3)); // so that one change is later than another

test("drawn on one device, there on the other one; every moment and price exactly", () => {
  const [a, b] = [device(), device()];
  const full = line("a", { type: "fib", text: "x", levels: { list: [{ v: 0.705, text: "OTE" }], price: true }, style: { width: 2, right: true }, name: "Weekly", z: 3, at: 5, edited: 6, off: ["M1"] });
  a.store.change([full, line("b")]);
  a.sync();
  b.sync();
  assert.deepEqual(b.ids(), ["a", "b"]);
  assert.deepEqual(b.store.list.find((d) => d.id === "a"), full);
  assert.equal(b.store.pending().changes.length, 0, "nothing goes back");
});

test("a deleted drawing stays deleted, also when the other device changes its old copy afterwards", async () => {
  const [a, b] = [device(), device()];
  a.store.change([line("a"), line("b")]);
  a.sync(), b.sync();
  a.store.change(a.store.list.filter((d) => d.id !== "a"));
  a.sync();
  await tick();
  b.store.change(b.store.list.map((d) => (d.id === "a" ? { ...d, color: "#ff0000" } : d)));
  b.sync();
  assert.deepEqual([b.ids(), a.ids()], [["b"], ["b"]]);
  // Undo on the device that knows about it is a decision of the person, so it does come back.
  a.store.undo();
  a.sync(), b.sync();
  assert.deepEqual([a.ids(), b.ids()], [["a", "b"], ["a", "b"]]);
});

test("both devices change the same drawing: the later one stays on both, whoever sends first", async () => {
  for (const order of ["ab", "ba"]) {
    getDb().exec("DELETE FROM chart_drawings");
    const [a, b] = [device(), device()];
    a.store.change([line("x")]);
    a.sync(), b.sync();
    a.store.change([line("x", { color: "#111111" })]);
    await tick();
    b.store.change([line("x", { color: "#222222" })]);
    for (const d of order === "ab" ? [a, b, a, b] : [b, a, b, a]) d.sync();
    assert.deepEqual([a.store.list[0].color, b.store.list[0].color], ["#222222", "#222222"], order);
  }
});

test("two devices draw different things without the network: nothing is lost", () => {
  const [a, b] = [device(), device()];
  a.store.change([line("a1"), line("a2")]);
  b.store.change([line("b1")]);
  a.sync(), b.sync(), a.sync();
  assert.deepEqual([a.ids(), b.ids()], [["a1", "a2", "b1"], ["a1", "a2", "b1"]]);
});

test("another person, another broker and another symbol are kept apart", () => {
  const a = device();
  a.store.change([line("secret")]);
  a.sync();
  for (const at of [{ ...ANA, user: "u-bora" }, { ...ANA, source: "Demo" }, { ...ANA, symbol: "EURUSD" }]) {
    const other = device(at);
    other.sync();
    assert.deepEqual(other.ids(), []);
    // The same id, as if someone had guessed it: it is another drawing.
    writeDrawings(at, 0, [{ id: "secret", base: 9, at: Date.now(), d: null }]);
  }
  assert.equal(readDrawings(ANA).items.length, 1);
});

test("what is not a drawing is refused; unknown fields are not kept; words are only words", () => {
  const send = (d: any, id = d?.id ?? "x") => writeDrawings(ANA, 0, [{ id, base: 0, at: 1, d }])!;
  for (const bad of [{ ...line("b1"), type: "script" }, { ...line("b2"), points: [{ t: "1", p: 2 }, { t: 1, p: 1 }] }, { ...line("b3"), color: "red;background:url(//x)" }, { ...line("b4"), points: Array(3000).fill({ t: 1, p: 1 }) }]) assert.deepEqual(send(bad).refused, [bad.id]);
  send({ ...line("ok", { text: "<img src=x onerror=alert(1)>" }), onload: "x", user: "u-bora", html: "<b>" });
  const saved = readDrawings(ANA).items;
  assert.equal(saved.length, 1);
  assert.deepEqual(Object.keys(saved[0].d!).sort(), ["color", "id", "points", "text", "type"]);
  assert.equal(saved[0].d!.text, "<img src=x onerror=alert(1)>");
  const store = device().store;
  store.change([line("ok")]);
  store.accept(store.pending().changes, { rev: 1, taken: {}, items: [], refused: ["ok"] });
  assert.deepEqual([store.list.length, store.pending().changes.length], [1, 0], "refused: it stays here and is not sent for ever");
});

test("the same change twice is one change; there is a limit for one symbol", () => {
  const push = [{ id: "a", base: 0, at: 1, d: line("a") }];
  const first = writeDrawings(ANA, 0, push)!;
  assert.deepEqual(writeDrawings(ANA, first.rev, push), { rev: 1, taken: { a: 1 }, items: [] });
  const many = Array.from({ length: MAX_LIVE + 5 }, (_, i) => ({ id: "m" + i, base: 0, at: 1, d: line("m" + i) }));
  const answer = writeDrawings(ANA, 0, many)!;
  assert.equal(answer.refused!.length, 6);
  assert.equal(readDrawings(ANA).items.length, MAX_LIVE);
});

test("a database of before gets the new table and keeps everything else", () => {
  const d = getDb();
  assert.equal((d.prepare("PRAGMA user_version").get() as any).user_version, 10);
  assert.deepEqual((d.prepare("SELECT name FROM sqlite_master WHERE name IN ('user_settings', 'chart_drawings', 'lessons') ORDER BY name").all() as any[]).map((x) => x.name), ["chart_drawings", "lessons", "user_settings"]);
});

test("hidden labels of a position go to the other device, and a later change of the other one is not lost", async () => {
  const [a, b] = [device(), device()];
  const long: Drawing = { id: "p", type: "long", color: "#2166ee", points: [{ t: 1000, p: 50 }, { t: 2000, p: 60 }, { t: 1000, p: 45 }] };
  a.store.change([long, { ...long, id: "q", type: "short" }]);
  a.sync(), b.sync();
  a.store.tag(["p"], false);
  assert.equal(a.store.pending().changes.length, 1, "only the one that changed");
  a.sync(), b.sync();
  assert.deepEqual(b.store.list.map((d) => [d.id, d.tags]), [["p", false], ["q", undefined]]);
  assert.deepEqual(b.store.list[0].points, long.points);
  await tick();
  b.store.tag(["p"], true);
  b.sync(), a.sync();
  assert.ok(!("tags" in a.store.list[0]));
  assert.equal(a.store.pending().changes.length, 0);
});
