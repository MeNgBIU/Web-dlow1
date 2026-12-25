// The Academy's server rules against the production build, with an ISOLATED database and media folder. MT5 is switched off here on
// purpose: lessons and progress need a website account only. Run: npm run test:api
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";

const PORT = 3134;
const BASE = "http://127.0.0.1:" + PORT;
const INTRO = "00000000-0000-4000-8000-000000000001";
const LINK = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
const dir = mkdtempSync(path.join(tmpdir(), "atc-academy-api-"));
let server, owner, ana, ben;

const form = (url, body) => fetch(BASE + url, { method: "POST", redirect: "manual", headers: { Origin: BASE, "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(body) });
const cookieOf = (r) => r.headers.get("set-cookie").split(";")[0];
const member = async (n) => cookieOf(await form("/account/register", { email: n + "@example.test", name: n, password: "a-long-test-phrase-9", confirm: "a-long-test-phrase-9" }));
const send = async (url, who, body, header = "lesson-editor") => {
  const r = await fetch(BASE + url, { method: "POST", headers: { "Content-Type": "application/json", "X-Angkor": header, ...(who ? { Cookie: who } : {}) }, body: JSON.stringify(body) });
  return { status: r.status, body: await r.json().catch(() => null) };
};
const edit = (who, body) => send("/api/lessons", who, body);
const save = (lesson, who = owner) => edit(who, { action: "save", lesson });
const list = async (who) => (await fetch(BASE + "/api/lessons", { headers: who ? { Cookie: who } : {} })).json();
const learn = (who, body) => send("/api/lessons/progress", who, body, "editor");

before(async () => {
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT), "-H", "127.0.0.1"], {
    cwd: path.resolve(import.meta.dirname, ".."),
    env: { ...process.env, ATC_DB_FILE: path.join(dir, "test.db"), ATC_MEDIA_DIR: path.join(dir, "media"), ATC_LOCAL_AUTH: "1", ATC_ACCOUNTS: "1", ATC_MT5_SELFHOST: "", ATC_ECON_OFFLINE: "1", ATC_MAIL_OUTBOX: path.join(dir, "outbox") },
    stdio: "ignore",
  });
  for (const end = Date.now() + 40000; !(await list().catch(() => null)); await new Promise((r) => setTimeout(r, 200))) if (Date.now() > end) throw Error("the site did not start");
  owner = cookieOf(await form("/signin-with-chatgpt", { as: "owner" }));
  [ana, ben] = [await member("ana"), await member("ben")];
});
after(async () => {
  const gone = new Promise((r) => server.once("exit", r));
  server.kill();
  await gone;
  rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
});

test("a guest gets the published lesson, its files and the categories, without editor fields", async () => {
  const j = await list();
  assert.deepEqual([j.canManage, j.signedIn, j.progress], [false, false, {}]);
  assert.deepEqual(j.categories.map((c) => c.name), ["Forex basics", "Technical analysis", "ICT / SMC", "Risk management", "Trading psychology", "Trading strategies"]);
  assert.equal(j.lessons.length, 1);
  const [l] = j.lessons;
  assert.deepEqual([l.id, l.titleEn, l.video, l.thumb, l.duration, l.featured], [INTRO, "How to read a candlestick", "/candles.mp4", "/lesson.svg", 30, true]);
  for (const k of ["status", "ready", "codecs", "uploaded", "youtube"]) assert.equal(k in l, false, k);
  for (const url of [l.video, l.thumb]) assert.equal((await fetch(BASE + url)).status, 200);
});

test("only an administrator changes lessons and categories, whatever the page shows", async () => {
  const actions = [
    { action: "save", lesson: { titleEn: "x" } }, { action: "save", lesson: { id: INTRO, titleEn: "x" } }, { action: "publish", id: INTRO }, { action: "unpublish", id: INTRO }, { action: "delete", id: INTRO },
    { action: "reorder", ids: [INTRO] }, { action: "category-save", name: "x" }, { action: "category-delete", name: "ICT / SMC" }, { action: "category-order", names: ["ICT / SMC"] },
  ];
  const before = JSON.stringify(await list(owner));
  for (const a of actions) {
    assert.equal((await edit("", a)).status, 401, a.action);
    assert.equal((await edit(ana, a)).status, 403, a.action);
    assert.equal((await send("/api/lessons", owner, a, "editor")).status, 403, a.action + " needs the header of the editor");
  }
  for (const [who, code] of [["", 401], [ana, 403]]) assert.equal((await send("/api/uploads", who, { lessonId: INTRO, kind: "thumb", filename: "a.png", size: 10 })).status, code);
  assert.equal(JSON.stringify(await list(owner)), before);
});

test("video links are checked, only the YouTube id is kept, text is cleaned", async () => {
  for (const youtubeUrl of ["", "x", "http://www.youtube.com/watch?v=dQw4w9WgXcQ", "https://evil.test/watch?v=dQw4w9WgXcQ", "https://www.youtube.com.evil.test/watch?v=dQw4w9WgXcQ", "https://www.youtube.com/watch?v=short", "javascript:alert(1)", "https://youtu.be/dQw4w9WgXc\"", null])
    assert.equal((await save({ titleEn: "x", source: "youtube", youtubeUrl })).status, 400, String(youtubeUrl));
  for (const k of ["url", "videoUrl", "embed", "src", "html"]) assert.equal((await save({ titleEn: "x", source: "youtube", youtubeUrl: LINK, [k]: LINK })).status, 400, k);
  assert.equal((await save({ titleEn: "x", source: "youtube", youtubeUrl: LINK, duration: 1e9 })).status, 400);
  assert.equal((await save({ titleEn: "\u0000 \u202e " })).status, 400, "a title of nothing");
  const { status, body } = await save({ titleEn: "<b>Gaps</b>\u0007\u202e", description: "one\r\ntwo\u0000", descriptionKm: "ខ្មែរ\u200bខ្មែរ", category: "ict / smc", sort: 5, source: "youtube", youtubeUrl: LINK + "&t=9", duration: 754 });
  assert.equal(status, 201);
  const l = body.lesson;
  assert.deepEqual([l.titleEn, l.description, l.descriptionKm, l.category, l.status], ["<b>Gaps</b>", "one\ntwo", "ខ្មែរ\u200bខ្មែរ", "ICT / SMC", "draft"]);
  assert.deepEqual([l.video, l.youtube, l.duration, l.ready], ["https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ", "dQw4w9WgXcQ", 754, true]);
  assert.equal((await list(ana)).lessons.length, 1, "a draft is not shown");
  assert.equal((await edit(owner, { action: "publish", id: l.id })).status, 200);
  assert.deepEqual((await list()).lessons.map((x) => x.titleEn), ["How to read a candlestick", "<b>Gaps</b>"]);
  assert.equal((await edit(owner, { action: "delete", id: l.id })).status, 200);
});

test("there is one featured lesson, and the administrator chooses it", async () => {
  const a = (await save({ titleEn: "A", source: "youtube", youtubeUrl: LINK, featured: true })).body.lesson;
  const marked = async () => (await list(owner)).lessons.filter((l) => l.featured).map((l) => l.titleEn);
  assert.deepEqual(await marked(), ["A"]);
  await save({ id: a.id, titleEn: "A2" });
  assert.deepEqual(await marked(), ["A2"], "saving without the field changes nothing");
  await save({ id: a.id, titleEn: "A2", featured: false });
  assert.deepEqual(await marked(), []);
  const intro = (await list(owner)).lessons.find((l) => l.id === INTRO);
  await save({ ...intro, featured: true, source: undefined, youtube: undefined });
  assert.deepEqual(await marked(), ["How to read a candlestick"]);
  await edit(owner, { action: "delete", id: a.id });
});

test("a published lesson always plays: link to file, back to the link's file, and the hidden file is not served", async () => {
  const l = (await save({ titleEn: "Both", source: "youtube", youtubeUrl: LINK })).body.lesson;
  await edit(owner, { action: "publish", id: l.id });
  await save({ id: l.id, titleEn: "Both", source: "upload" });
  assert.match((await list()).lessons.find((x) => x.id === l.id).video, /youtube-nocookie/, "without a file it keeps the link");
  const bytes = readFileSync(path.join(import.meta.dirname, "fixtures/h264-aac.mp4"));
  const up = (await send("/api/uploads", owner, { lessonId: l.id, kind: "video", filename: "a.mp4", size: bytes.length })).body;
  const put = await fetch(`${BASE}/api/uploads/${up.id}?offset=0`, { method: "PUT", headers: { Cookie: owner, "X-Angkor": "lesson-editor", "Content-Type": "application/octet-stream" }, body: bytes });
  assert.equal(put.status, 200);
  assert.equal((await send("/api/uploads/" + up.id, owner, {})).status, 200);
  const file = (await list()).lessons.find((x) => x.id === l.id);
  assert.match(file.video, /^\/api\/media\/v-/);
  assert.equal(file.source, "upload");
  assert.equal((await fetch(BASE + file.video)).status, 200);
  await save({ id: l.id, titleEn: "Both", source: "youtube", youtubeUrl: LINK });
  assert.equal((await fetch(BASE + file.video)).status, 404, "the file is no part of the lesson now");
  await save({ id: l.id, titleEn: "Both", source: "upload" });
  assert.equal((await list()).lessons.find((x) => x.id === l.id).video, file.video);
  await edit(owner, { action: "delete", id: l.id });
  assert.equal((await fetch(BASE + file.video, { headers: { Cookie: owner } })).status, 404);
});

test("categories: add, rename with their lessons, order; one in use is not removed", async () => {
  const names = async () => (await list()).categories.map((c) => c.name);
  assert.equal((await edit(owner, { action: "category-save", name: "Gold", nameKm: "មាស" })).status, 200);
  assert.equal((await edit(owner, { action: "category-save", name: "gold" })).status, 409);
  assert.equal((await edit(owner, { action: "category-save", name: "  " })).status, 400);
  assert.equal((await edit(owner, { action: "category-save", was: "nothing", name: "y" })).status, 404);
  const l = (await save({ titleEn: "G", category: "gold" })).body.lesson;
  assert.equal(l.category, "Gold");
  assert.equal((await edit(owner, { action: "category-save", was: "Gold", name: "GOLD market" })).status, 200);
  assert.equal((await list(owner)).lessons.find((x) => x.id === l.id).category, "GOLD market");
  const used = await edit(owner, { action: "category-delete", name: "GOLD market" });
  assert.deepEqual([used.status, used.body.lessons], [409, 1]);
  await edit(owner, { action: "category-order", names: ["GOLD market", ...(await names()).filter((n) => n !== "GOLD market")] });
  assert.equal((await names())[0], "GOLD market");
  await edit(owner, { action: "delete", id: l.id });
  assert.equal((await edit(owner, { action: "category-delete", name: "GOLD market" })).status, 200);
  assert.equal((await names()).includes("GOLD market"), false);
});

test("progress belongs to one account; a position never takes back a completion; drafts and guests are refused", async () => {
  assert.equal((await learn("", { id: INTRO, completed: true })).status, 401);
  assert.deepEqual((await learn(ana, { id: INTRO, position: 12 })).body, { id: INTRO, position: 12, completed: false });
  assert.equal((await learn(ana, { id: INTRO, position: 0, completed: true })).body.completed, true);
  assert.deepEqual((await learn(ana, { id: INTRO, position: 9 })).body, { id: INTRO, position: 9, completed: true });
  assert.equal((await learn(ana, { id: INTRO, position: 999 })).body.position, 30, "not further than the video");
  assert.deepEqual((await list(ana)).progress[INTRO], { position: 30, completed: true });
  assert.deepEqual((await list(ben)).progress, {}, "another member sees nothing of it");
  assert.deepEqual((await list()).progress, {});
  assert.equal((await learn(ana, { id: INTRO, position: 0, completed: false })).body.completed, false);
  const draft = (await save({ titleEn: "D" })).body.lesson;
  assert.equal((await learn(ana, { id: draft.id, completed: true })).status, 404);
  await edit(owner, { action: "delete", id: draft.id });
});

test("with sign-in as on the pilot site, the Academy's sign-in link leads back to the Academy", async () => {
  const url = BASE.replace(PORT, PORT + 1);
  const pilot = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT + 1), "-H", "127.0.0.1"], {
    cwd: path.resolve(import.meta.dirname, ".."),
    env: { ...process.env, ATC_DB_FILE: path.join(dir, "test.db"), ATC_MEDIA_DIR: path.join(dir, "media"), ATC_LOCAL_AUTH: "0", ATC_ACCOUNTS: "1", ATC_MT5_SELFHOST: "", ATC_ECON_OFFLINE: "1", ATC_MAIL_OUTBOX: path.join(dir, "outbox") },
    stdio: "ignore",
  });
  try {
    for (const end = Date.now() + 40000; !(await fetch(url + "/api/lessons").catch(() => null)); await new Promise((r) => setTimeout(r, 200))) if (Date.now() > end) throw Error("the site did not start");
    const first = await fetch(url + "/signin-with-chatgpt?return_to=%2F%23lessons", { redirect: "manual" });
    assert.equal(first.headers.get("location"), "/account/login?return_to=%2F%23lessons");
    const done = await fetch(url + "/account/login", { method: "POST", redirect: "manual", headers: { Origin: url, "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ email: "ana@example.test", password: "a-long-test-phrase-9", return_to: "/#lessons" }) });
    assert.deepEqual([done.status, done.headers.get("location")], [303, "/#lessons"]);
  } finally {
    const gone = new Promise((r) => pilot.once("exit", r));
    pilot.kill();
    await gone;
  }
});
