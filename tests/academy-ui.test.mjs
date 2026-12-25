// The Academy in a real browser: guest, member, administrator, one lesson, My learning, the lesson form. Production build, its own
// temporary database, MT5 switched off: lessons need a website account at most. The lessons made here are invented test data (FIXTURE).
// Answers that the website does not give by itself (away, slow, empty) are put in its place inside the browser; those tests say "answer replaced".
// Run: npm run build && npm run test:academy-ui       ATC_SHOTS=<folder> also saves pictures
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, beforeEach, test } from "node:test";
import { chrome, launch, sleep } from "./browser.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const PORT = "3133";
const BASE = "http://127.0.0.1:" + PORT;
const INTRO = "00000000-0000-4000-8000-000000000001";
const LINK = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
const VIDEO = path.join(ROOT, "tests/fixtures/h264-aac.mp4");
const dir = mkdtempSync(path.join(tmpdir(), "atc-academy-ui-"));
const skip = chrome ? false : "Chrome or Edge is not installed (set ATC_CHROME)";
const SHOTS = process.env.ATC_SHOTS;
let site, browser, owner, count = 0;

const form = (url, body) => fetch(BASE + url, { method: "POST", redirect: "manual", headers: { Origin: BASE, "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(body) });
const cookieOf = (r) => r.headers.get("set-cookie").split(";")[0];
const member = async () => cookieOf(await form("/account/register", { email: `learner-${++count}@example.test`, name: "Learner " + count, password: "a-long-test-phrase-9", confirm: "a-long-test-phrase-9" }));
const send = async (url, who, body, header = "lesson-editor") => (await fetch(BASE + url, { method: "POST", headers: { "Content-Type": "application/json", "X-Angkor": header, Cookie: who }, body: JSON.stringify(body) })).json();
const list = async (who = "") => (await fetch(BASE + "/api/lessons", { headers: who ? { Cookie: who } : {} })).json();
const learn = (who, body) => send("/api/lessons/progress", who, body, "editor");
/** Published lessons without a file of their own; the pictures of YouTube are not asked for in these tests. */
const add = async (lesson, publish = true) => {
  const { id } = (await send("/api/lessons", owner, { action: "save", lesson: { source: "youtube", youtubeUrl: LINK, ...lesson } })).lesson;
  if (publish) await send("/api/lessons", owner, { action: "publish", id });
  return id;
};
const remove = (id) => send("/api/lessons", owner, { action: "delete", id });

/** window.say: { "<part of the address>": { status, body } | "offline" | "hold" } replaces an answer of the website. */
const SPY = `(() => {
  window.say = window.say || {}; const real = window.fetch;
  window.fetch = async (u, o) => {
    const key = Object.keys(window.say).find((k) => String(u).endsWith(k));
    if (!key) return real(u, o);
    while (window.say[key] === "hold") await new Promise((r) => setTimeout(r, 20));
    const now = window.say[key];
    if (!now) return real(u, o);
    if (now === "offline") throw TypeError("Failed to fetch");
    return new Response(JSON.stringify(now.body), { status: now.status, headers: { "Content-Type": "application/json" } });
  };
})()`;
async function visit({ hash = "lessons", say = {}, ...rest } = {}) {
  const p = await browser.page(BASE, { ...rest, hash: null });
  await p.s("Network.setBlockedURLs", { urls: ["*ytimg.com*", "*youtube-nocookie.com*", "*youtube.com*"] }); // nothing is asked from outside
  await p.s("Page.addScriptToEvaluateOnNewDocument", { source: `window.say = ${JSON.stringify(say)};` + SPY });
  await p.open("/#" + hash);
  return p;
}
const shot = async (p, name) => {
  if (!SHOTS) return;
  mkdirSync(SHOTS, { recursive: true });
  await sleep(500);
  const { data } = await p.s("Page.captureScreenshot", { format: "jpeg", quality: 85 });
  writeFileSync(path.join(SHOTS, name + ".jpg"), Buffer.from(data, "base64"));
};
const text = (p, selector) => p.ev(`document.querySelector(${JSON.stringify(selector)})?.innerText ?? ""`);
const titles = (p) => p.ev(`[...document.querySelectorAll(".lnfound .lncard h3")].map((e) => e.innerText)`);
const files = async (p, selector, file) => {
  const { root } = await p.s("DOM.getDocument");
  const { nodeId } = await p.s("DOM.querySelector", { nodeId: root.nodeId, selector });
  await p.s("DOM.setFileInputFiles", { nodeId, files: [file] });
};
const write = (p, name, value) => p.type(`dialog[open] [name="${name}"]`, value);

before(async () => {
  if (skip) return;
  site = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", PORT, "-H", "127.0.0.1"], {
    cwd: ROOT,
    env: { ...process.env, ATC_DB_FILE: path.join(dir, "test.db"), ATC_MEDIA_DIR: path.join(dir, "media"), ATC_LOCAL_AUTH: "1", ATC_ACCOUNTS: "1", ATC_MT5_SELFHOST: "", ATC_ECON_OFFLINE: "1", ATC_MAIL_OUTBOX: path.join(dir, "outbox") },
    stdio: "ignore",
  });
  for (const end = Date.now() + 40000; !(await list().catch(() => null)); await sleep(200)) if (Date.now() > end) throw Error("the site did not start");
  owner = cookieOf(await form("/signin-with-chatgpt", { as: "owner" }));
  browser = await launch();
});
// Only the lesson that came with the website, also after a test that stopped half way.
beforeEach(async () => {
  if (skip) return;
  const { lessons } = await list(owner);
  for (const l of lessons) if (l.id !== INTRO) await remove(l.id);
  const { titleKm, titleEn, description, descriptionKm, category } = lessons.find((l) => l.id === INTRO);
  await send("/api/lessons", owner, { action: "save", lesson: { id: INTRO, titleKm, titleEn, description, descriptionKm, category, sort: 0, featured: true } });
});
after(async () => {
  await browser?.close();
  if (site) {
    const gone = new Promise((r) => site.once("exit", r));
    site.kill();
    await gone;
  }
  rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
});

test("a guest sees the page and watches the public lesson; no figure of progress, no buttons of an administrator", { skip }, async () => {
  const p = await visit();
  await p.until(`!!document.querySelector(".lnfeature")`);
  const page = await text(p, ".lnpage");
  for (const part of ["Learn trading at your own pace", "Video lessons for every stage of your learning.", "How to read a candlestick", "Read the open, high, low and close of two example candles.", "Watch lesson", "Your learning progress", "Sign in to save progress", "no MT5 account is needed", "Video lessons", "Forex basics", "Technical analysis", "ICT / SMC"]) assert.ok(page.includes(part), part);
  assert.doesNotMatch(page, /Add lesson|Categories|Draft|lessons completed|%|Support & Resistance|Fair Value|Sample/);
  assert.equal(await p.ev(`document.querySelectorAll(".lnadmin, .lnbar").length`), 0);
  await p.until(`[...document.querySelectorAll(".lnpic img")].every((i) => i.complete && i.naturalWidth > 0)`);
  assert.ok((await p.ev(`document.querySelector(".lnprogress a").getAttribute("href")`)).startsWith("/signin-with-chatgpt?return_to=" + encodeURIComponent("/#lessons")));
  await shot(p, "guest-desktop");
  await p.click(".lnfeature .primary", "Watch lesson");
  await p.until(`document.querySelector("video.lnplayer")?.readyState > 0`);
  assert.equal(await p.ev("location.hash"), "#lessons/" + INTRO);
  assert.equal(await p.ev(`document.querySelector("video.lnplayer").paused`), true, "nothing plays by itself");
  assert.match(await text(p, ".lnmark"), /Sign in to save progress/);
  await p.ev(`(async () => { const v = document.querySelector("video.lnplayer"); v.muted = true; await v.play(); })()`);
  await p.until(`document.querySelector("video.lnplayer").currentTime > 0.3`);
  assert.equal(await p.ev(`document.querySelector("video.lnplayer").controls && document.fullscreenEnabled`), true);
  assert.equal(await p.ev(`document.querySelectorAll("dialog[open]").length`), 0);
  await p.click(".lnback");
  await p.until(`!!document.querySelector(".lnfeature")`);
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("a guest's place in a video is kept in the browser, and going on starts there", { skip }, async () => {
  const p = await visit({ hash: "lessons/intro" });
  await p.until(`document.querySelector("video.lnplayer")?.readyState > 0`);
  await p.ev(`document.querySelector("video.lnplayer").currentTime = 12`);
  await p.until(`document.querySelector("video.lnplayer").currentTime > 11 && !document.querySelector("video.lnplayer").seeking`);
  await sleep(300);
  await p.click(".lnback");
  await p.until(`/Continue lesson/.test(document.querySelector(".lnfeature")?.innerText)`);
  assert.equal(Math.round(await p.ev(`JSON.parse(localStorage.getItem("atc:lesson-progress"))["${INTRO}"].position`)), 12);
  await p.open("/?again#lessons/" + INTRO);
  await p.until(`Math.round(document.querySelector("video.lnplayer")?.currentTime) === 12`);
  await p.close();
});

test("a member without MT5 signs in through the page, completes a lesson, and it stays after a reload; another member sees nothing of it", { skip }, async () => {
  await member(); // the account learner-<count>
  const email = `learner-${count}@example.test`;
  const p = await visit();
  await p.until(`!!document.querySelector(".lnprogress .outline")`);
  const href = await p.ev(`document.querySelector(".lnprogress .outline").getAttribute("href")`);
  assert.equal(href, "/signin-with-chatgpt?return_to=%2F%23lessons");
  // In this local copy that address is the test sign-in page. The pilot site sends it on to /account/login with the same return_to
  // (checked in tests/academy.test.mjs), so the test goes there.
  await p.open(href.replace("/signin-with-chatgpt", "/account/login"));
  await p.until(`!!document.querySelector('input[name="email"]')`);
  await p.type('input[name="email"]', email);
  await p.type('input[name="password"]', "a-long-test-phrase-9");
  await p.ev(`document.querySelector('input[name="email"]').form.requestSubmit()`);
  await p.until(`location.hash === "#lessons" && /0 of 1/.test(document.querySelector(".lnprogress")?.innerText)`);
  assert.match(await text(p, ".lnprogress"), /0 of 1\s+lessons completed\s+0%\s+My learning/);
  await shot(p, "member-desktop");
  await p.click(".lnfeature .primary");
  await p.click(".lnmark button", "Mark as complete");
  await p.until(`/Completed/.test(document.querySelector(".lnfinished")?.innerText)`);
  await p.open("/?again#lessons");
  await p.until(`/1 of 1\\s+lessons completed\\s+100%/.test(document.querySelector(".lnprogress")?.innerText)`);
  assert.equal(await p.ev(`document.querySelectorAll(".lnfound .lndone").length`), 1);
  await p.click(".lnmy");
  await p.until(`/My learning/.test(document.querySelector(".lnhello h2")?.innerText) && /Completed/.test(document.querySelector(".lnlibrary h3").innerText)`);
  assert.match(await text(p, ".lnpage"), /1 of 1 lessons completed/);
  await p.click(".lngrid .lncard h3 a");
  await p.click(".lnmark button", "Mark as not complete");
  await p.until(`/Mark as complete/.test(document.querySelector(".lnmark").innerText)`);
  await p.click(".lnmark button", "Mark as complete");
  await p.until(`!!document.querySelector(".lnfinished")`);
  const other = await visit({ cookie: await member() });
  await other.until(`/0 of 1/.test(document.querySelector(".lnprogress")?.innerText)`);
  assert.equal(await other.ev(`document.querySelectorAll(".lndone").length`), 0);
  assert.doesNotMatch(await text(other, ".lnpage"), /Add lesson|Categories/);
  assert.deepEqual([...p.errors, ...other.errors], []);
  await other.close();
  await p.close();
});

test("a lesson watched to its end is completed; when saving fails nothing says that it was saved (answer replaced)", { skip }, async () => {
  const who = await member();
  const p = await visit({ cookie: who, hash: "lessons/" + INTRO, say: { "/api/lessons/progress": "offline" } });
  await p.click(".lnmark button", "Mark as complete");
  await p.until(`/Not saved/.test(document.querySelector(".lnproblem")?.innerText)`);
  assert.equal(await p.ev(`!!document.querySelector(".lnfinished")`), false);
  await p.ev(`window.say["/api/lessons/progress"] = { status: 401, body: {} }`);
  await p.click(".lnmark button", "Mark as complete");
  await p.until(`/sign-in has ended/.test(document.querySelector(".lnproblem")?.innerText)`);
  await p.ev(`window.say = {}`);
  await p.until(`document.querySelector("video.lnplayer").readyState > 0`);
  await p.ev(`(async () => { const v = document.querySelector("video.lnplayer"); v.muted = true; v.currentTime = 29.3; await v.play(); })()`);
  await p.until(`!!document.querySelector(".lnfinished")`);
  assert.deepEqual((await list(who)).progress[INTRO], { position: 0, completed: true });
  await p.close();
});

test("search and category filter work together; previous, next and related lessons; the place in the list is kept", { skip }, async () => {
  const ids = [];
  for (const [titleEn, category] of [["Test gaps", "ICT / SMC"], ["Test liquidity", "ICT / SMC"], ["Test levels", "Technical analysis"], ["Test sizes", "Risk management"]]) ids.push(await add({ titleEn, category, description: "Invented for a test.", sort: ids.length + 1, duration: 95 }));
  const p = await visit({ height: 700 });
  await p.until(`document.querySelectorAll(".lnfound .lncard").length === 5`);
  await p.click(".lntools .pills button", "ICT / SMC");
  await p.until(`document.querySelectorAll(".lnfound .lncard").length === 2`);
  await p.type(".lntools input", "liquid");
  await p.until(`document.querySelectorAll(".lnfound .lncard").length === 1`);
  assert.deepEqual(await titles(p), ["Test liquidity"]);
  await p.click(".lntools .pills button", "Technical analysis");
  await p.until(`/No matching lessons/.test(document.querySelector(".lnfound").innerText)`);
  await p.click(".lnfound button", "Show all lessons");
  await p.until(`document.querySelectorAll(".lnfound .lncard").length === 5`);
  await p.click(".lntools .pills button", "Trading psychology");
  await p.until(`/No lessons in this category yet/.test(document.querySelector(".lnfound").innerText)`);
  await p.click(".lntools .pills button", "All");
  await p.until(`document.querySelectorAll(".lnfound .lncard").length === 5`);
  await p.ev(`[...document.querySelectorAll(".lnfound .lncard h3 a")].find((a) => a.innerText === "Test gaps").click()`);
  await p.until(`document.querySelector(".lnhead h2")?.innerText === "Test gaps"`);
  assert.equal(await p.ev(`document.querySelector("iframe.lnplayer").src`), "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&playsinline=1");
  assert.match(await text(p, ".lnsteps"), /How to read a candlestick[\s\S]*Test liquidity/);
  assert.match(await text(p, ".lnrelated"), /^Related lessons\s+(01:35\s+)?Test liquidity$/);
  await p.click(".lnsteps .lnnext");
  await p.until(`document.querySelector(".lnhead h2")?.innerText === "Test liquidity"`);
  assert.equal(await p.ev(`document.querySelector(".scrollpage").scrollTop`), 0);
  await p.click(".lnback");
  await p.until(`document.querySelectorAll(".lnfound .lncard").length === 5`);
  // Down in the list, into a lesson, and back with the browser's own button.
  const top = await p.ev(`(() => { const b = document.querySelector(".scrollpage"); b.scrollTop = 300; return b.scrollTop; })()`);
  assert.ok(top > 100);
  await p.ev(`document.querySelector(".lnfound .lncard:last-child h3 a").click()`);
  await p.until(`!!document.querySelector(".lnhead")`);
  await p.ev("history.back()");
  await p.until(`!!document.querySelector(".lnfound")`);
  assert.ok(Math.abs((await p.ev(`document.querySelector(".scrollpage").scrollTop`)) - top) < 3);
  // Every card of a row has the same height, and every picture is 16:9.
  const boxes = await p.ev(`[...document.querySelectorAll(".lnfound .lncard")].map((c) => { const r = c.getBoundingClientRect(), i = c.querySelector(".lnpic").getBoundingClientRect(); return [Math.round(r.top), Math.round(r.height), +(i.width / i.height).toFixed(2)]; })`);
  for (const [t, h, ratio] of boxes) assert.ok(ratio === 1.78 && boxes.every((b) => b[0] !== t || b[1] === h), JSON.stringify(boxes));
  assert.deepEqual(p.errors.filter((e) => !/ERR_BLOCKED/.test(e)), []);
  await p.close();
  for (const id of ids) await remove(id);
});

test("an administrator adds a lesson with a file, edits, publishes, features, hides and deletes it", { skip }, async () => {
  const p = await visit({ cookie: owner, height: 1000 });
  await p.click(".lnheadacts .primary", "Add lesson");
  await p.until(`!!document.querySelector("dialog[open] .lnform")`);
  await p.click("dialog[open] button", "Save draft");
  await p.until(`/Enter a title/.test(document.querySelector("dialog[open]").innerText)`);
  await write(p, "titleEn", "Test upload <i>x</i>");
  await write(p, "titleKm", "មេរៀនសាកល្បង");
  await write(p, "description", "First line");
  await p.ev(`(() => { const s = document.querySelector('dialog[open] [name="category"]'); s.value = "Trading strategies"; s.dispatchEvent(new Event("change", { bubbles: true })); })()`);
  await p.click("dialog[open] button", "Save and publish");
  await p.until(`/Select a video/.test(document.querySelector("dialog[open]").innerText)`);
  await files(p, '[name="videofile"]', VIDEO);
  await p.until(`/h264-aac.mp4/.test(document.querySelector("dialog[open] .dropzone").innerText)`);
  await p.click("dialog[open] button", "Save draft");
  await p.until(`/Saved as a draft/.test(document.querySelector("dialog[open]").innerText)`);
  assert.equal((await list()).lessons.length, 1, "visitors do not see the draft");
  assert.equal((await list(owner)).lessons.length, 2, "one lesson was made, not two");
  await p.key("Escape");
  const card = `[...document.querySelectorAll(".lnfound .lncard")].find((c) => /Test upload/.test(c.innerText))`;
  await p.until(`/Draft/.test(${card}?.innerText)`);
  assert.equal(await p.ev(`${card}.querySelector("h3").innerText`), "Test upload <i>x</i>", "tags are text");
  const id = await p.ev(`${card}.dataset.lesson`);
  const row = `[data-lesson="${id}"]`;
  await p.click(row + " .lnadmin .ic", "Preview");
  await p.until(`/only administrators can see/.test(document.querySelector(".lnmain")?.innerText) && document.querySelector("video.lnplayer").readyState > 0`);
  await p.click(".lnback");
  await p.click(row + ' .lnadmin [title="Publish"]');
  await p.until(`/Published/.test(document.querySelector('${row}').innerText)`);
  assert.equal((await list()).lessons.length, 2);
  await p.click(row + ' [title="Edit"]');
  await p.until(`document.querySelector('dialog[open] [name="titleEn"]')?.value === "Test upload <i>x</i>"`);
  await write(p, "titleEn", "Test upload two");
  await p.click('dialog[open] [name="featured"]');
  await p.click("dialog[open] button", "Save changes");
  await p.until(`document.querySelector("dialog[open] .lnsaved").innerText.trim() === "Saved"`);
  await p.key("Escape");
  await p.until(`/Test upload two/.test(document.querySelector(".lnfeature").innerText)`);
  await shot(p, "admin-desktop");
  await p.click(row + ' .lnadmin [title="Unpublish"]');
  await p.until(`/How to read a candlestick/.test(document.querySelector(".lnfeature").innerText)`);
  await p.click(row + ' [title="Delete"]');
  await p.until(`/cannot be brought back/.test(document.querySelector("dialog[open]")?.innerText)`);
  await p.click("dialog[open] .outline", "Cancel");
  await p.until(`!document.querySelector("dialog[open]")`);
  assert.equal((await list(owner)).lessons.length, 2, "Cancel deletes nothing");
  await p.click(row + ' [title="Delete"]');
  await p.click("dialog[open] .primary", "Delete lesson");
  await p.until(`!document.querySelector('${row}') && !document.querySelector("dialog[open]")`);
  assert.equal((await list(owner)).lessons.length, 1);
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("an administrator adds a YouTube lesson; a wrong link and a wrong duration are refused; categories are managed", { skip }, async () => {
  const p = await visit({ cookie: owner, height: 1000 });
  await p.click(".lnheadacts .primary", "Add lesson");
  await p.click("dialog[open] .segments button", "YouTube");
  await write(p, "titleEn", "Test link");
  await write(p, "youtube", "https://example.com/watch?v=dQw4w9WgXcQ");
  await p.click("dialog[open] button", "Save and publish");
  await p.until(`/not a valid YouTube video link/.test(document.querySelector("dialog[open]").innerText)`);
  await write(p, "youtube", LINK);
  await p.until(`document.querySelector("dialog[open] iframe")?.src === "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"`);
  await write(p, "duration", "abc");
  await p.click("dialog[open] button", "Save and publish");
  await p.until(`/duration like 12:30/.test(document.querySelector("dialog[open]").innerText)`);
  await write(p, "duration", "12:30");
  await shot(p, "admin-form");
  await p.click("dialog[open] button", "Save and publish");
  await p.until(`!document.querySelector("dialog[open]") && document.querySelectorAll(".lnfound .lncard").length === 2`);
  const made = (await list()).lessons.find((l) => l.titleEn === "Test link");
  assert.deepEqual([made.source, made.duration], ["youtube", 750]);
  await remove(made.id);

  await p.click(".lnheadacts .outline", "Categories");
  await p.until(`document.querySelectorAll("dialog[open] .lncat").length === 7`);
  assert.equal(await p.ev(`document.querySelector('dialog[open] .lncat [title="Used by a lesson"]').disabled`), true);
  await p.type("dialog[open] .lncat:last-child input[name=name]", "Test category");
  await p.click("dialog[open] .lncat:last-child button");
  await p.until(`document.querySelectorAll("dialog[open] .lncat").length === 8`);
  await shot(p, "admin-categories");
  await p.click("dialog[open] .lncat:nth-last-child(2) [title=Delete]");
  await p.until(`document.querySelectorAll("dialog[open] .lncat").length === 7`);
  await p.key("Escape");
  await p.until(`!document.querySelector("dialog[open]")`);
  assert.equal((await list()).categories.length, 6);
  assert.deepEqual(p.errors.filter((e) => !/ERR_BLOCKED/.test(e)), []);
  await p.close();
});

test("waiting, website away, no lessons, unknown lesson, broken video (answers replaced)", { skip }, async () => {
  const p = await visit({ say: { "/api/lessons": "hold" } });
  await p.until(`!!document.querySelector(".lnwait")`);
  const wait = await p.ev(`document.querySelector(".lnwait .lntop").getBoundingClientRect().top - document.querySelector(".lnpage").getBoundingClientRect().top`);
  await p.ev(`window.say["/api/lessons"] = "offline"`);
  await p.until(`/Lessons could not be loaded/.test(document.querySelector(".lnpage").innerText)`);
  assert.equal(await p.ev(`document.querySelectorAll(".lncard, .lnfeature, .lnprogress").length`), 0, "nothing is invented in its place");
  await p.ev(`window.say = {}`);
  await p.click(".lnempty button", "Try again");
  await p.until(`!!document.querySelector(".lnfeature")`);
  assert.ok(Math.abs((await p.ev(`document.querySelector(".lntop").getBoundingClientRect().top - document.querySelector(".lnpage").getBoundingClientRect().top`)) - wait) < 2, "the page does not jump, before " + wait);
  await p.close();

  const empty = await visit({ say: { "/api/lessons": { status: 200, body: { lessons: [], categories: [], canManage: false, signedIn: false, progress: {} } } } });
  await empty.until(`/No lessons yet/.test(document.querySelector(".lnfound")?.innerText)`);
  assert.equal(await empty.ev(`!!document.querySelector(".lnfeature")`), false);
  await empty.close();

  const gone = await visit({ hash: "lessons/00000000-0000-4000-8000-00000000dead" });
  await gone.until(`/This lesson is not available/.test(document.querySelector(".lnpage").innerText)`);
  await gone.close();

  const real = await list();
  real.lessons[0].video = "/not-there.mp4";
  const broken = await visit({ hash: "lessons/" + INTRO, say: { "/api/lessons": { status: 200, body: real } } });
  await broken.until(`/This video is not available/.test(document.querySelector(".lnbroken")?.innerText)`);
  await broken.click(".lnbroken button", "Try again");
  await broken.until(`/This video is not available/.test(document.querySelector(".lnbroken")?.innerText)`);
  await broken.close();
});

/** Text that is hard to read, anything wider than the window, controls too small for a thumb. Text on a picture is judged by its own dark label. */
const LOOK = `(() => {
  const c = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const rgb = (x, over = [255, 255, 255]) => { c.clearRect(0, 0, 1, 1); c.fillStyle = "rgb(" + over + ")"; c.fillRect(0, 0, 1, 1); c.fillStyle = x; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3); };
  const light = (p) => p.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const behind = (e) => { const all = []; for (; e; e = e.parentElement) all.unshift(getComputedStyle(e).backgroundColor); return all.reduce((under, x) => rgb(x, under), [255, 255, 255]); };
  const out = [], root = document.querySelector("dialog[open]") ?? document.querySelector(".lnpage");
  for (const e of root.querySelectorAll("*")) {
    if (e.closest("svg, :disabled, option") || !e.getClientRects().length || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    const back = behind(e), [a, b] = [light(rgb(getComputedStyle(e).color, back)), light(back)].sort((x, y) => y - x), ratio = (a + 0.05) / (b + 0.05);
    if (ratio < 4.5) out.push("contrast " + ratio.toFixed(2) + " " + e.className + " " + e.textContent.trim().slice(0, 30));
  }
  const box = document.querySelector(".scrollpage");
  if (box.scrollWidth > box.clientWidth) out.push("sideways " + (box.scrollWidth - box.clientWidth));
  for (const e of root.querySelectorAll("*")) { const r = e.getBoundingClientRect(); if (r.width && r.right > innerWidth + 1 && !e.closest(".pills")) { out.push("wide " + e.tagName + "." + e.className); break; } }
  if (innerWidth < 760) for (const e of root.querySelectorAll("button, a, input:not(.lnfile), select")) { const r = (e.closest("label") ?? (e.closest("h3") ? e.closest(".lncard") : e)).getBoundingClientRect(); if (r.width && (r.height < 44 || r.width < 44) && !e.closest(".modalhead, .segments")) out.push("small " + (e.title || e.textContent.trim()).slice(0, 24) + " " + Math.round(r.width) + "x" + Math.round(r.height)); }
  return out;
})()`;
test("readable, inside the screen and large enough: three themes, two languages, seven widths, all views", { skip }, async () => {
  const ids = [];
  for (const n of [1, 2, 3]) ids.push(await add({ titleEn: `Test lesson ${n} with a rather long title that needs a second line`, titleKm: `មេរៀនសាកល្បងទី ${n} ដែលមានចំណងជើងវែងបន្តិច`, category: "Forex basics", description: "Invented for a test. ".repeat(8), sort: n, duration: 3725 }, n < 3));
  const who = { guest: "", member: await member(), owner };
  await learn(who.member, { id: ids[0], position: 900 });
  await learn(who.member, { id: INTRO, completed: true });
  const jobs = Object.keys(who).flatMap((w) => ["light", "midnight", "emerald"].flatMap((theme) => ["en", "km"].map((lang) => [w, theme, lang])));
  const bad = [];
  const columns = {};
  await Promise.all(
    Array.from({ length: 5 }, async () => {
      for (let job; (job = jobs.shift()); ) {
        const [w, theme, lang] = job;
        const p = await visit({ cookie: who[w], theme, lang });
        for (const hash of ["lessons", "lessons/" + ids[0], "lessons/" + INTRO, ...(w === "member" ? ["lessons/my"] : [])]) {
          await p.ev(`location.hash = "${hash}"`);
          await p.until(hash === "lessons" ? `!!document.querySelector(".lnfound .lncard")` : hash.endsWith("/my") ? `!!document.querySelector(".lnlibrary h3")` : `!!document.querySelector(".lnhead h2") && !!document.querySelector("${hash.endsWith(INTRO) ? "video" : "iframe"}.lnplayer")`);
          for (const width of [1920, 1440, 1280, 1024, 768, 430, 390]) {
            await p.size(width);
            await p.until(`innerWidth === ${width}`);
            await sleep(230); // colours come to rest
            for (const x of await p.ev(LOOK)) bad.push([w, theme, lang, hash.slice(-6), width, x].join(" "));
            if (hash === "lessons") columns[width] = await p.ev(`getComputedStyle(document.querySelector(".lnfound .lngrid")).gridTemplateColumns.split(" ").length`);
          }
        }
        if (w === "owner") {
          await p.ev(`location.hash = "lessons"`);
          await p.until(`!!document.querySelector(".lnheadacts")`);
          for (const [press, inside] of [[".lnheadacts .primary", ".lnform"], [".lnheadacts .outline", ".lncats"], ['.lnadmin button:last-child', ".lnacts"]]) {
            await p.ev(`document.querySelector(${JSON.stringify(press)}).click()`);
            await p.until(`!!document.querySelector("dialog[open] ${inside}")`);
            for (const width of [1440, 390]) {
              await p.size(width);
              await sleep(330);
              for (const x of await p.ev(LOOK)) bad.push([w, theme, lang, inside, width, x].join(" "));
            }
            await p.ev(`document.querySelector("dialog[open] .modalhead button").click()`);
            await p.until(`!document.querySelector("dialog[open]")`);
          }
        }
        const errors = p.errors.filter((e) => !/ERR_BLOCKED/.test(e));
        if (errors.length) bad.push(job + ": " + errors);
        await p.close();
      }
    }),
  );
  assert.deepEqual([...new Set(bad)], []);
  assert.deepEqual(columns, { 1920: 4, 1440: 3, 1280: 3, 1024: 2, 768: 2, 430: 1, 390: 1 });
  for (const id of ids) await remove(id);
});

test("a phone in Khmer: order, sideways filters, the menu below; less motion means none", { skip }, async () => {
  const p = await visit({ lang: "km", width: 390, height: 844 });
  await p.until(`!!document.querySelector(".lnfound .lncard")`);
  const tops = await p.ev(`[".lnhello h2", ".lnfeature .lnpic", ".lnfeature .primary", ".lnprogress", ".lnlibrary h2", ".lntools .finder", ".lntools .pills", ".lnfound"].map((s) => Math.round(document.querySelector(s).getBoundingClientRect().top))`);
  assert.deepEqual(tops, [...tops].sort((a, b) => a - b), "" + tops);
  assert.match(await text(p, ".lnhello"), /រៀនជួញដូរតាមល្បឿនរបស់អ្នក/);
  assert.ok(await p.ev(`(() => { const b = document.querySelector(".lntools .pills"); return b.scrollWidth > b.clientWidth && getComputedStyle(b).overflowX === "auto"; })()`));
  assert.ok(await p.ev(`document.querySelector(".tabbar").getClientRects().length > 0`));
  await p.s("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await p.click(".lntools .pills button", "ICT / SMC");
  assert.equal(await p.ev(`document.getAnimations().length`), 0);
  await p.close();
});

test("with the keyboard: Tab reaches a card with a visible frame, Enter opens it", { skip }, async () => {
  const p = await visit();
  await p.until(`!!document.querySelector(".lnfound .lncard")`);
  await p.ev(`[...document.querySelectorAll(".lntools .pills button")].at(-1).focus()`);
  await p.key("Tab");
  assert.equal(await p.ev(`!!document.activeElement.closest(".lncard")`), true);
  assert.match(await p.ev(`getComputedStyle(document.activeElement, "::after").outlineStyle`), /solid/);
  await p.key("Enter");
  await p.until(`!!document.querySelector(".lnhead")`);
  await p.close();
});

test("pictures for the report", { skip: skip || (!SHOTS && "only with ATC_SHOTS") }, async () => {
  const cookie = await member();
  for (const [name, options] of [["watch-desktop", { hash: "lessons/" + INTRO, cookie }], ["guest-midnight", { theme: "midnight" }], ["member-emerald", { theme: "emerald", cookie }], ["member-midnight", { theme: "midnight", cookie }], ["guest-khmer", { lang: "km" }], ["guest-phone", { width: 390, height: 844 }], ["guest-phone-khmer", { width: 390, height: 844, lang: "km" }], ["watch-phone", { width: 390, height: 844, hash: "lessons/" + INTRO, cookie }], ["member-phone-midnight", { width: 390, height: 844, theme: "midnight", cookie }], ["guest-tablet", { width: 768, height: 1024 }], ["guest-1920", { width: 1920, height: 1080 }], ["my-learning", { hash: "lessons/my", cookie }], ["admin-phone", { width: 390, height: 844, cookie: owner }]]) {
    const p = await visit(options);
    await p.until(`!!document.querySelector(".lnfound .lncard, .lnhead h2, .lnlibrary h3")`);
    if (name.startsWith("watch")) await p.until(`document.querySelector("video.lnplayer").readyState === 4`).then(() => sleep(2500)); // the loading circle is gone
    await shot(p, name);
    await p.close();
  }
});
