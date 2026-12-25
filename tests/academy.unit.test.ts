// Rules of the Academy, and the step of the database that brought them. Invented lessons, a temporary database.
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { after, test } from "node:test";
import { around, clock, featuredOf, findLessons, INTRO, learned, parseClock, watched, type Lesson } from "../lib/academy.ts";

const make = (id: string, more: Partial<Lesson> = {}): Lesson => ({
  id, titleKm: "", titleEn: id, description: "", descriptionKm: "", category: "", sort: 0, duration: 100, size: null, source: "upload", video: "/v", thumb: null, featured: false, ...more,
});
const CATS = [{ name: "Forex basics", nameKm: "មូលដ្ឋាន Forex" }, { name: "ICT / SMC", nameKm: "" }];

test("durations are written and read the same way", () => {
  for (const [s, text] of [[30, "00:30"], [90, "01:30"], [3725, "1:02:05"], [59.6, "01:00"]] as const) assert.equal(clock(s), text);
  assert.equal(clock(null), "");
  assert.equal(clock(0), "");
  for (const [text, s] of [["1:30", 90], ["12:30", 750], ["1:02:05", 3725], ["", 0], ["90", null], ["1:75", null], ["a:10", null], ["99:59:59", null]] as const) assert.equal(parseClock(text), s, text);
});

test("search and category work together, in both languages", () => {
  const list = [make("Candles", { category: "Forex basics", titleKm: "ទៀនតម្លៃ" }), make("Gaps", { category: "ICT / SMC", description: "three candles" })];
  const ids = (q: string, c = "") => findLessons(list, CATS, q, c).map((l) => l.id);
  assert.deepEqual(ids(""), ["Candles", "Gaps"]);
  assert.deepEqual(ids("candle"), ["Candles", "Gaps"]);
  assert.deepEqual(ids("candle", "ICT / SMC"), ["Gaps"]);
  assert.deepEqual(ids("CANDLES three"), ["Gaps"], "every word counts");
  assert.deepEqual(ids("ទៀន"), ["Candles"]);
  assert.deepEqual(ids("មូលដ្ឋាន"), ["Candles"], "the Khmer name of the category");
  assert.deepEqual(ids("gaps", "Forex basics"), []);
});

test("progress counts published lessons only, and never rounds up to finished", () => {
  const list = [make("a"), make("b"), make("c"), make("draft", { status: "draft" })];
  const done = { position: 0, completed: true };
  assert.deepEqual(learned(list, {}), { done: 0, total: 3, percent: 0 });
  assert.deepEqual(learned(list, { a: done, b: done, draft: done, gone: done }), { done: 2, total: 3, percent: 66 });
  assert.deepEqual(learned(list, { a: done, b: done, c: done }), { done: 3, total: 3, percent: 100 });
  assert.deepEqual(learned([], {}), { done: 0, total: 0, percent: 0 });
  assert.equal(watched(list[0], { a: { position: 50, completed: false } }), 0.5);
  assert.equal(watched(list[0], { a: { position: 3, completed: false } }), 0, "a look is not a start");
  assert.equal(watched(list[0], { a: { position: 50, completed: true } }), 0);
});

test("the featured lesson is the chosen published one, else the first published one", () => {
  const list = [make("draft", { status: "draft", featured: true }), make("a", { status: "published" }), make("b", { status: "published", featured: true })];
  assert.equal(featuredOf(list)?.id, "b");
  assert.equal(featuredOf(list.slice(0, 2))?.id, "a");
  assert.equal(featuredOf([make("x", { video: null })]), null);
});

test("previous, next and related skip drafts, but a draft that is being looked at has its place", () => {
  const c = { category: "ICT / SMC" };
  const list = [make("a", c), make("draft", { ...c, status: "draft" }), make("b"), make("c", c)];
  const ids = (x: ReturnType<typeof around>) => [x.previous?.id, x.next?.id, x.related.map((l) => l.id).join()];
  assert.deepEqual(ids(around(list, "a")), [undefined, "b", "c"]);
  assert.deepEqual(ids(around(list, "b")), ["a", "c", ""], "no category, nothing related");
  assert.deepEqual(ids(around(list, "draft")), ["a", "b", "a,c"]);
  assert.deepEqual(ids(around(list, "nowhere")), [undefined, undefined, ""]);
});

const dir = mkdtempSync(path.join(tmpdir(), "atc-academy-"));
after(() => {
  try {
    rmSync(dir, { recursive: true, force: true });
  } catch {} // Windows can hold the open database a little longer; it is in the temporary folder
});
test("a database of version 7 keeps its lessons and progress, and gets the new parts once", async () => {
  const file = path.join(dir, "old.db");
  const old = new DatabaseSync(file);
  old.exec(`CREATE TABLE lessons (id TEXT PRIMARY KEY, title_km TEXT NOT NULL DEFAULT '', title_en TEXT NOT NULL DEFAULT '', description TEXT NOT NULL DEFAULT '', category TEXT NOT NULL DEFAULT '',
      sort INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'draft', media_key TEXT, media_size INTEGER, media_duration REAL, media_codecs TEXT, thumb_key TEXT, created INTEGER NOT NULL, updated INTEGER NOT NULL, published_at INTEGER);
    CREATE TABLE lesson_progress (user TEXT NOT NULL, lesson_id TEXT NOT NULL, position REAL NOT NULL DEFAULT 0, completed INTEGER NOT NULL DEFAULT 0, updated INTEGER NOT NULL, PRIMARY KEY (user, lesson_id));
    INSERT INTO lessons (id, title_en, description, category, status, media_key, media_duration, created, updated) VALUES ('one', 'One', 'about', 'My own', 'published', 'v-1', 12, 1, 2), ('two', 'Two', '', 'forex BASICS', 'draft', NULL, NULL, 1, 2);
    INSERT INTO lesson_progress VALUES ('ana', 'one', 5, 1, 9);
    PRAGMA user_version = 7;`);
  old.close();
  process.env.ATC_DB_FILE = file;
  const { getDb } = await import("../lib/server/db.ts");
  const d = getDb();
  const all = (sql: string) => d.prepare(sql).all().map((r) => ({ ...(r as any) }));
  assert.equal(all("PRAGMA user_version")[0].user_version, 10);
  assert.deepEqual(all("SELECT id, title_en, description, category, status, media_key, media_duration, source, featured, updated FROM lessons WHERE id IN ('one', 'two') ORDER BY id"), [
    { id: "one", title_en: "One", description: "about", category: "My own", status: "published", media_key: "v-1", media_duration: 12, source: "upload", featured: 0, updated: 2 },
    { id: "two", title_en: "Two", description: "", category: "Forex basics", status: "draft", media_key: null, media_duration: null, source: "upload", featured: 0, updated: 2 },
  ]);
  assert.deepEqual(all("SELECT * FROM lesson_progress"), [{ user: "ana", lesson_id: "one", position: 5, completed: 1, updated: 9 }]);
  assert.deepEqual(all("SELECT name FROM lesson_categories ORDER BY sort").map((c) => c.name), ["Forex basics", "Technical analysis", "ICT / SMC", "Risk management", "Trading psychology", "Trading strategies", "My own"]);
  const [intro] = all(`SELECT title_en, status, source, source_ref, source_duration, featured, created > 1.7e12 AS real_time FROM lessons WHERE id = '${INTRO}'`);
  assert.deepEqual(intro, { title_en: "How to read a candlestick", status: "published", source: "builtin", source_ref: "candles", source_duration: 30, featured: 1, real_time: 1 });
  assert.throws(() => d.exec("UPDATE lessons SET source = 'elsewhere'"), /CHECK/);
  // The program of before still finds everything it asks for: it sees no file at the new lesson, so visitors would not get it.
  assert.deepEqual(all("SELECT id FROM lessons WHERE status = 'published' AND media_key IS NOT NULL").map((r) => r.id), ["one"]);
  d.close();
});
