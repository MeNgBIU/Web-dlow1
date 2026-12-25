// "My account" and the profile picture in a real browser. Production build, its own temporary database, invented people. The MT5 accounts
// are rows of this database (FIXTURE): a pass is no proof of a connection with a broker. Answers that the website does not give by itself
// (away, slow, a synced account) are put in its place inside the browser; those tests say "answer replaced".
// Every test makes its own people, so several run at the same time.
// Run: npm run build && npm run test:account-ui       ATC_SHOTS=<folder> also saves pictures
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { after, before, describe, test } from "node:test";
import sharp from "sharp";
import { chrome, launch, sleep } from "./browser.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const PORT = "3137";
const BASE = "http://127.0.0.1:" + PORT;
const PASS = "a-long-test-phrase-9";
const dir = mkdtempSync(path.join(tmpdir(), "atc-account-ui-"));
const skip = chrome ? false : "Chrome or Edge is not installed (set ATC_CHROME)";
const SHOTS = process.env.ATC_SHOTS;
let site, browser, db, count = 0, calls = 0;

// The website takes five new accounts from one address in an hour, so every form comes from an address of its own here.
const form = (url, body, cookie = "") => fetch(BASE + url, { method: "POST", redirect: "manual", headers: { Origin: BASE, "X-Forwarded-For": "10.0.0." + ++calls, Cookie: cookie, "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(body) });
const cookieOf = (r) => r.headers.get("set-cookie").split(";")[0];
/** The invented people of the tests, each used by one test only; the last two are only looked at. */
const PEOPLE = {
  "Dara": { admin: true, mt5: true },
  "Sophea": { verified: true },
  "Meng": {},
  "Kanha": {},
  "Vanna": {},
  "Rith": { admin: true, mt5: true },
  "Bopha": {},
  "Chenda": {},
  "Nary": {},
  "Sokha": {},
  "Theara": { mt5: true },
  "Pisey": { mt5: true },
  "Samnang": { mt5: true },
  "Veasna": {},
  "Malis": {},
  "Lina": { mt5: true },
  "Rany": {},
  "Sokunthea Chanthavy": { admin: true, mt5: true },
  "Vibol": { verified: true },
};
const made = {};
const person = (name) => made[name];
/** `mt5`: also two accounts that were linked earlier (FIXTURE), one demo and one real. */
async function make(name, { admin = false, verified = false, mt5 = false } = {}) {
  const email = `person-${++count}@example.test`;
  const cookie = cookieOf(await form("/account/register", { email, name, password: PASS, confirm: PASS }));
  const { id } = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
  if (admin) db.prepare("UPDATE users SET role = 'admin' WHERE id = ?").run(id);
  if (verified) db.prepare("UPDATE users SET email_verified = 1 WHERE id = ?").run(id);
  if (mt5) {
    const add = db.prepare("INSERT INTO broker_connections (id, user, provider, provider_account, transaction_id, broker, server, login_masked, currency, state, account_type, created, updated, ended, server_key, synced) VALUES (?, ?, 'self-hosted', ?, 'x', 'Lirunex', ?, ?, 'USD', 'verified', ?, ?, ?, ?, 'fake', ?)");
    const at = Date.UTC(2026, 11, 22, 11, 26);
    add.run("demo-" + id, id, "demo-" + id, "LirunexLimited-Demo", "•••001", "demo", at, at, "session-expired", at);
    add.run("real-" + id, id, "real-" + id, "LirunexLimited-Live", "•••777", "real", at + 1, at, "disconnected", null);
  }
  return { id, email, name, cookie };
}
const server = async (who, cookie = who.cookie) => (await fetch(BASE + "/api/account", { headers: { Cookie: cookie } })).json();
const stored = async (who) => (await server(who)).person.avatar;

/** window.say: { "<end of the address>": { status, body } | "offline" | "hold" } replaces an answer of fetch. window.sent: every change that was sent. */
const SPY = `(() => {
  window.say = window.say || {}; window.sent = []; const real = window.fetch;
  window.fetch = async (u, o) => {
    if (o?.method) window.sent.push(o.method + " " + u);
    const key = Object.keys(window.say).find((k) => String(u).endsWith(k));
    while (key && window.say[key] === "hold") await new Promise((r) => setTimeout(r, 20));
    const now = key && window.say[key];
    if (!now) return real(u, o);
    if (now === "offline") throw TypeError("Failed to fetch");
    return new Response(JSON.stringify(now.body), { status: now.status, headers: { "Content-Type": "application/json" } });
  };
  const open = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (m, u, ...rest) { window.sent.push(m + " " + u); return open.call(this, m, u, ...rest); };
})()`;
async function visit(who, { url = "/account", say = {}, ready = true, ...rest } = {}) {
  const p = await browser.page(BASE, { ...rest, cookie: who?.cookie ?? "", hash: null });
  await p.s("Page.addScriptToEvaluateOnNewDocument", { source: `window.say = ${JSON.stringify(say)};` + SPY });
  await p.open(url);
  if (ready && url === "/account") await p.until(`!!document.querySelector(".ac-who") && !!document.querySelector(".ac-table, .ac-none")`);
  await p.ev(`window.same = true`); // gone as soon as the page is loaded again
  return p;
}
const shot = async (p, name, full = false) => {
  if (!SHOTS) return;
  mkdirSync(SHOTS, { recursive: true });
  await p.s("Input.dispatchMouseEvent", { type: "mouseMoved", x: 700, y: 4 }); // away from everything that reacts to it
  await p.ev(`document.activeElement.matches(".ac-change, .ac-pic") && document.activeElement.blur()`);
  await sleep(500);
  if (full) {
    const [w, h] = await p.ev(`[innerWidth, Math.ceil(document.querySelector(".scrollpage").scrollHeight + innerHeight - document.querySelector(".scrollpage").clientHeight)]`);
    await p.size(w, h);
    await sleep(400);
  }
  const { data } = await p.s("Page.captureScreenshot", { format: "jpeg", quality: 88 });
  writeFileSync(path.join(SHOTS, name + ".jpg"), Buffer.from(data, "base64"));
};
const text = (p, selector) => p.ev(`document.querySelector(${JSON.stringify(selector)})?.innerText ?? ""`);
const count_ = (p, selector) => p.ev(`document.querySelectorAll(${JSON.stringify(selector)}).length`);
const choose = async (p, file) => {
  const { root } = await p.s("DOM.getDocument");
  const { nodeId } = await p.s("DOM.querySelector", { nodeId: root.nodeId, selector: ".ac-drop input" });
  await p.s("DOM.setFileInputFiles", { nodeId, files: [file] });
};
const header = (p) => p.ev(`(() => { const a = document.querySelector(".topbar .avatar"); return a.querySelector("img")?.getAttribute("src") ?? a.dataset.look + " " + a.textContent; })()`);
const openPicker = async (p) => {
  await p.click(".ac-change");
  await p.until(`!!document.querySelector(".ac-grid")`);
  await p.still(".ac-grid");
};
const pick = (p, label) => p.click(".ac-grid button", label);
const done = (p) => p.click(".ac-foot .primary", "Done");
const closed = (p) => p.until(`!document.querySelector(".ac-grid, dialog[open]")`);
const press = async (p, name, code, shift = false) => {
  for (const type of ["keyDown", "keyUp"]) await p.s("Input.dispatchKeyEvent", { type, key: name, code: name, windowsVirtualKeyCode: code, modifiers: shift ? 8 : 0 });
};
/** Uploads a file and saves it as it lies in the crop. */
const useFile = async (p, file) => {
  await openPicker(p);
  await choose(p, file);
  await p.until(`!!document.querySelector("dialog[open] .ac-stage img")`);
  await p.click("dialog[open] .primary", "Save photo");
  await closed(p);
};
const F = {}; // the test pictures

before(async () => {
  if (skip) return;
  // An invented portrait: a plain drawing with a different colour on every side, so the crop can be read back.
  const art = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><rect width="1200" height="800" fill="#7fb2e5"/><rect width="300" height="800" fill="#d64545"/><rect x="900" width="300" height="800" fill="#2f9e5b"/><circle cx="600" cy="330" r="150" fill="#f1c9a5"/><path d="M450 320a150 150 0 0 1 300 0c-60-70-240-70-300 0z" fill="#3a2a20"/><path d="M330 800c0-190 120-290 270-290s270 100 270 290z" fill="#33415c"/><circle cx="545" cy="345" r="13"/><circle cx="655" cy="345" r="13"/><path d="M545 405q55 45 110 0" stroke="#8a4b32" stroke-width="10" fill="none"/></svg>`);
  const put = (name, bytes) => (writeFileSync((F[name] = path.join(dir, name)), bytes), bytes);
  const base = sharp(await sharp(art).png().toBuffer());
  const jpg = put("photo.jpg", await base.clone().jpeg().toBuffer());
  put("photo.png", await base.clone().png().toBuffer());
  put("photo.webp", await base.clone().webp().toBuffer());
  put("big.jpg", Buffer.concat([jpg, Buffer.alloc(5 * 1024 * 1024)]));
  put("drawing.svg", art);
  put("program.png", Buffer.concat([Buffer.from("MZ"), Buffer.alloc(3000)]));
  put("damaged.jpg", jpg.subarray(0, 150));
  put("tiny.png", await sharp({ create: { width: 20, height: 20, channels: 3, background: "#123" } }).png().toBuffer());
  put("huge.png", await sharp({ create: { width: 9000, height: 6000, channels: 3, background: "#123" } }).png().toBuffer());
  site = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", PORT, "-H", "127.0.0.1"], {
    cwd: ROOT,
    env: { ...process.env, ATC_DB_FILE: path.join(dir, "test.db"), ATC_MEDIA_DIR: path.join(dir, "media"), ATC_LOCAL_AUTH: "", ATC_ACCOUNTS: "1", ATC_SESSION_SECRET: "test-secret-".padEnd(40, "x"), ATC_ECON_OFFLINE: "1", ATC_MT5_SELFHOST: "1", ATC_MT5_WORKER_SECRET: "y".repeat(64), ATC_MT5_PILOTS_FILE: path.join(dir, "pilots.json"), ATC_MARKET_DIR: path.join(dir, "market"), ATC_MAIL_OUTBOX: path.join(dir, "outbox") },
    stdio: "ignore",
  });
  for (const end = Date.now() + 40000; !(await fetch(BASE + "/api/brokers").then((r) => r.ok, () => 0)); await sleep(150)) if (Date.now() > end) throw Error("the site did not start");
  db = new DatabaseSync(path.join(dir, "test.db"), { timeout: 5000 });
  // One after the other, and before any test runs: the website does not wait when somebody else is writing to its database.
  for (const [name, what] of Object.entries(PEOPLE)) made[name] = await make(name, what);
  browser = await launch();
});
after(async () => {
  await browser?.close();
  db?.close();
  if (site) {
    const gone = new Promise((r) => site.once("exit", r));
    site.kill();
    await gone;
  }
  rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
});

/** Text that is too weak, parts outside the screen, and controls that are too small for a finger. */
const LOOK = `(() => {
  const c = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const rgb = (x, over = [255, 255, 255]) => { c.clearRect(0, 0, 1, 1); c.fillStyle = "rgb(" + over + ")"; c.fillRect(0, 0, 1, 1); c.fillStyle = x; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3); };
  const light = (p) => p.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const behind = (e) => { const all = []; for (; e; e = e.parentElement) all.unshift(getComputedStyle(e).backgroundColor); return all.reduce((under, x) => rgb(x, under), [255, 255, 255]); };
  const out = [], root = document.querySelector("dialog[open]") ?? document.querySelector(".ac-page");
  for (const e of root.querySelectorAll("*")) {
    if (e.closest("svg, :disabled, option, .ac-hidden") || !e.getClientRects().length || !([...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) || (e.matches("input") && e.value))) continue;
    const back = behind(e), [a, b] = [light(rgb(getComputedStyle(e).color, back)), light(back)].sort((x, y) => y - x), ratio = (a + 0.05) / (b + 0.05);
    if (ratio < 4.5) out.push("contrast " + ratio.toFixed(2) + " " + e.className + " " + e.textContent.trim().slice(0, 30));
  }
  const box = document.querySelector(".scrollpage");
  if (box.scrollWidth > box.clientWidth) out.push("sideways " + (box.scrollWidth - box.clientWidth));
  for (const e of root.querySelectorAll("*")) { const r = e.getBoundingClientRect(); if (r.width && (r.right > innerWidth + 1 || r.left < -1) && !e.closest(".ac-stage, .ac-mini")) { out.push("wide " + e.tagName + "." + e.className); break; } }
  for (const e of root.querySelectorAll(".ac-card")) for (const x of e.querySelectorAll("*")) if (!x.closest(".ac-pop, .ac-hidden, thead, svg, .ac-said") && x.getClientRects().length && x.getBoundingClientRect().right > e.getBoundingClientRect().right + 1) { out.push("out of its card " + x.tagName + "." + x.className); break; }
  if (innerWidth < 760) for (const e of root.querySelectorAll("button, a, input:not([hidden], .ac-hidden, [type=range]), select")) { const r = e.getBoundingClientRect(); if (r.width && (r.height < 43.9 || r.width < 43.9) && !e.closest(".modalhead")) out.push("small " + (e.ariaLabel || e.textContent.trim()).slice(0, 24) + " " + Math.round(r.width) + "x" + Math.round(r.height)); }
  return out;
})()`;

describe("My account", { skip, concurrency: 3 }, () => {
  test("an administrator: the whole page inside the usual frame, with real figures only", async () => {
    const who = person("Dara");
    const p = await visit(who);
    assert.equal(await count_(p, ".sidebar nav a"), 8);
    assert.equal(await p.ev(`document.querySelector(".sidebar a.active, .sidebar [aria-current]")?.textContent ?? "none"`), "none", "no page of the menu is marked, above all not the MT5 accounts");
    assert.equal(await text(p, ".topbar h1"), "My account");
    const over = await text(p, ".ac-over");
    for (const part of ["Dara", "ADMIN", "p•••@example.test", "Email not verified", "Admin dashboard", "Change photo"]) assert.ok(over.includes(part), part);
    assert.ok(!over.includes(who.email), "the whole address is only in the form");
    assert.equal(await p.ev(`document.querySelector(".ac-form input[type=email]").value + document.querySelector(".ac-form input[type=email]").readOnly`), who.email + "true");
    const rows = await p.ev(`[...document.querySelectorAll(".ac-table tbody tr")].map((r) => r.innerText.replace(/\\s+/g, " ").trim() + " | " + r.querySelector(".ac-tag").dataset.tag)`);
    assert.equal(rows.length, 2);
    assert.ok(rows.some((r) => /Lirunex DEMO LirunexLimited-Demo •••001 · USD .* 22 Dec 2026, 18:26/.test(r)), rows.join("\n"));
    assert.ok(rows.some((r) => /Lirunex REAL LirunexLimited-Live •••777 · USD Disconnected — \| off/.test(r)), rows.join("\n"));
    assert.match(await text(p, ".ac-cols"), /Signed in on 1 browser\.[\s\S]*Signing out does not end your MT5 session\./);
    assert.equal(await count_(p, ".ac-outs button"), 1, "one browser: no second button");
    const [photo, camera] = await p.ev(`[".ac-pic .avatar", ".ac-pic i"].map((s) => document.querySelector(s).getBoundingClientRect().width)`);
    assert.ok(photo >= 72 && photo <= 88 && camera >= 28 && camera <= 32, photo + " " + camera);
    await shot(p, "admin-desktop", true);
    await p.size(1440, 900);
    await p.click(".ac-admin");
    await p.until(`location.pathname === "/admin" && /Overview|Users/.test(document.body.innerText)`);
    assert.deepEqual(p.errors, []);
    await p.close();
  });

  test("an ordinary user: no admin badge, button or page; a confirmed address says so", async () => {
    const who = person("Sophea");
    const p = await visit(who);
    const over = await text(p, ".ac-over");
    assert.ok(over.includes("USER") && over.includes("Email verified"));
    assert.doesNotMatch(await text(p, ".ac-page"), /admin|not verified|Send verification/i);
    assert.equal(await count_(p, '[href^="/admin"], .ac-role.admin'), 0);
    assert.match(await text(p, ".ac-none"), /No MT5 account yet/);
    assert.equal((await fetch(BASE + "/admin", { headers: { Cookie: who.cookie }, redirect: "manual" })).status, 403);
    await shot(p, "user-desktop", true);
    assert.deepEqual(p.errors, []);
    await p.close();
    const guest = await visit(null, { ready: false });
    assert.equal(await guest.ev("location.pathname"), "/account/login");
    await guest.close();
  });

  test("a ready picture is shown at once, but only Done stores it; Cancel, Escape and a press beside it change nothing", async () => {
    const who = person("Meng");
    const p = await visit(who);
    assert.equal(await header(p), "letter M");
    await openPicker(p);
    assert.equal(await count_(p, ".ac-grid button"), 16);
    assert.equal(await p.ev(`document.querySelector(".ac-grid [aria-checked=true]").getAttribute("aria-label")`), "Letter, blue");
    await p.until(`[...document.querySelectorAll(".ac-grid img")].every((i) => i.complete && i.naturalWidth > 0)`);
    await shot(p, "avatar-popover");
    for (const leave of [() => p.click(".ac-cancel"), () => p.key("Escape"), () => p.click(".topbar h1")]) {
      if (!(await count_(p, ".ac-grid"))) await openPicker(p);
      await pick(p, "Woman with long hair");
      await p.until(`document.querySelector(".ac-pic img")?.getAttribute("src") === "/avatars/woman-long.svg"`);
      assert.equal(await header(p), "letter M", "the header waits for Done");
      await leave();
      await closed(p);
      assert.equal(await text(p, ".ac-pic .avatar"), "M");
    }
    assert.deepEqual(await p.ev("window.sent"), []);
    assert.deepEqual(await stored(who), { kind: "initials" });
    await p.click(".ac-pic"); // the picture itself opens the list too
    await pick(p, "Woman with long hair");
    await p.still(".ac-grid");
    const ring = await p.ev(`(() => { const b = document.querySelector(".ac-grid [aria-checked=true]"); return [getComputedStyle(b.querySelector(".avatar")).boxShadow, !!b.querySelector("i svg")]; })()`);
    assert.ok(/4px/.test(ring[0]) && ring[1], "blue border and check mark: " + ring);
    await done(p);
    await closed(p);
    await p.until(`/Profile picture saved/.test(document.querySelector(".ac-said").innerText)`);
    assert.equal(await header(p), "/avatars/woman-long.svg");
    assert.deepEqual(await p.ev("window.sent"), ["PUT /api/account/avatar"]);
    assert.equal(await p.ev("window.same"), true, "without loading the page again");
    // Another choice replaces it, on the settings page too.
    await openPicker(p);
    await pick(p, "Circles");
    await done(p);
    await p.until(`document.querySelector(".topbar .avatar img")?.getAttribute("src") === "/avatars/shape-circles.svg"`);
    await p.ev(`location.hash = "settings"`);
    await p.until(`document.querySelector(".settings .avatar img")?.getAttribute("src") === "/avatars/shape-circles.svg"`);
    await p.open("/account");
    await p.until(`document.querySelector(".ac-pic img")?.getAttribute("src") === "/avatars/shape-circles.svg"`);
    assert.deepEqual(p.errors, []);
    await p.close();
  });

  test("the list by keyboard: arrows choose, Tab stays inside, Enter confirms, the focus comes back", async () => {
    const who = person("Kanha");
    const p = await visit(who);
    await p.ev(`document.querySelector(".ac-change").focus()`);
    await p.key("Enter");
    await p.until(`document.activeElement.matches(".ac-upload")`);
    await p.key("Tab");
    assert.equal(await p.ev(`document.activeElement.getAttribute("aria-label")`), "Letter, blue");
    await press(p, "ArrowRight", 39);
    await press(p, "ArrowDown", 40);
    assert.equal(await p.ev(`document.activeElement.getAttribute("aria-label") + document.activeElement.ariaChecked`), "Woman with long hairtrue");
    const order = [];
    for (let i = 0; i < 4; i++) {
      await p.key("Tab");
      order.push(await p.ev(`document.activeElement.textContent.trim()`));
    }
    assert.deepEqual(order, ["Cancel", "Done", "Upload photo", ""], "round and round inside the window");
    await press(p, "Tab", 9, true);
    await press(p, "Tab", 9, true);
    assert.equal(await p.ev(`document.activeElement.textContent`), "Done");
    await p.key("Enter");
    await closed(p);
    assert.equal(await p.ev(`document.activeElement.className`), "ac-change");
    assert.deepEqual(await stored(who), { kind: "preset", id: "woman-long" });
    await p.close();
  });

  test("a photo: preview, zoom and place; nothing is sent before Save; then it is everywhere at once and stays", async () => {
    const who = person("Vanna");
    const p = await visit(who);
    await openPicker(p);
    await choose(p, F["photo.jpg"]);
    await p.until(`!!document.querySelector("dialog[open] .ac-stage img")`);
    await p.still(".ac-stage");
    const at = () => p.ev(`(() => { const s = document.querySelector(".ac-stage").getBoundingClientRect(), i = document.querySelector(".ac-stage img").getBoundingClientRect(); return { left: Math.round(i.left - s.left), top: Math.round(i.top - s.top), width: Math.round(i.width), side: s.width, x: s.x + s.width / 2, y: s.y + s.height / 2 }; })()`);
    const first = await at();
    assert.deepEqual([first.left, first.top, first.width], [-first.side / 4, 0, first.side * 1.5].map(Math.round), "the middle square of a 3:2 photo");
    const mouse = (type, x, y) => p.s("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons: 1, clickCount: 1 });
    const drag = async (dx, dy) => {
      await mouse("mousePressed", first.x, first.y);
      for (const part of [0.5, 1]) await mouse("mouseMoved", first.x + dx * part, first.y + dy * part);
      await mouse("mouseReleased", first.x + dx, first.y + dy);
      await sleep(60);
    };
    await drag(400, 90); // much too far: it stops at the edge of the photo
    assert.deepEqual([(await at()).left, (await at()).top], [0, 0]);
    await p.ev(`(() => { const r = document.querySelector(".ac-zoom input"); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(r, "2"); r.dispatchEvent(new Event("input", { bubbles: true })); })()`);
    await sleep(60);
    assert.equal((await at()).width, Math.round(first.side * 3));
    await p.s("Input.dispatchMouseEvent", { type: "mouseWheel", x: first.x, y: first.y, deltaX: 0, deltaY: -100 });
    await sleep(100);
    assert.ok((await at()).width > first.side * 3, "the wheel zooms");
    await p.click(".ac-zoom button", "Zoom out");
    assert.equal(await p.ev(`document.querySelector(".ac-mini img").style.left === document.querySelector(".ac-stage img").style.left`), true, "the small round preview shows the same part");
    await shot(p, "crop-and-preview");
    assert.deepEqual(await p.ev("window.sent"), [], "nothing has left the browser");
    assert.deepEqual(await stored(who), { kind: "initials" });
    // All the way to the left at zoom 1: that part of the drawing is red.
    for (let i = 0; i < 12; i++) await p.ev(`(() => { const b = document.querySelector(".ac-zoom button"); b.disabled || b.click(); })()`);
    await sleep(60);
    await drag(900, 0);
    await p.click("dialog[open] .primary", "Save photo");
    await closed(p);
    const { v } = await stored(who);
    assert.equal(await header(p), "/api/account/avatar?v=" + v);
    assert.equal(await p.ev("window.same"), true);
    const saved = await fetch(BASE + "/api/account/avatar?v=" + v, { headers: { Cookie: who.cookie } });
    const { data } = await sharp(Buffer.from(await saved.arrayBuffer())).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const dot = (x, y) => [...data.subarray((y * 256 + x) * 3, (y * 256 + x) * 3 + 3)];
    assert.ok(dot(20, 128)[0] > 180 && dot(20, 128)[2] < 110, "what was in the round window was stored: " + dot(20, 128));
    // Seen through: at the start again, after loading again, after signing out and in, and in another browser.
    await p.open("/");
    await p.until(`document.querySelector(".topbar .avatar img")?.naturalWidth === 256`);
    const again = cookieOf(await form("/account/login", { email: who.email, password: PASS }));
    const other = await visit({ cookie: again });
    await other.until(`document.querySelector(".ac-pic img")?.naturalWidth === 256 && document.querySelector(".topbar .avatar img")?.naturalWidth === 256`);
    await other.close();
    await p.open("/account");
    await p.click(".ac-out", "Sign out");
    await p.until(`!!document.querySelector(".app .content") && location.pathname === "/"`);
    assert.equal(await count_(p, ".topbar .avatar"), 0, "a guest sees nobody's picture");
    await p.open("/account/login");
    await p.type('input[name="email"]', who.email);
    await p.type('input[name="password"]', PASS);
    await p.click(".go");
    await p.until(`document.querySelector(".topbar .avatar img")?.getAttribute("src") === "/api/account/avatar?v=${v}"`);
    assert.deepEqual(p.errors, []);
    await p.close();
  });

  test("PNG and WebP too; a file that is dropped works; the photo stays in the list; Remove photo brings the letter back", async () => {
    const who = person("Rith");
    const p = await visit(who);
    await useFile(p, F["photo.png"]);
    const one = await stored(who);
    await useFile(p, F["photo.webp"]);
    const two = await stored(who);
    assert.ok(one.kind === "photo" && two.kind === "photo" && one.v !== two.v);
    await p.until(`!document.querySelector(".ac-said svg")`, 9000); // the short message is gone again
    await p.click(".topbar h1");
    await shot(p, "saved-photo");
    // Dropped on the list
    await openPicker(p);
    assert.equal(await p.ev(`document.querySelector(".ac-grid [aria-checked=true]").getAttribute("aria-label")`), "Your current photo");
    await p.ev(`(async () => { const c = document.createElement("canvas"); c.width = 300; c.height = 200; c.getContext("2d").fillRect(0, 0, 300, 200); const b = await new Promise((r) => c.toBlob(r, "image/png")); const d = new DataTransfer(); d.items.add(new File([b], "x.png", { type: "image/png" })); for (const type of ["dragover", "drop"]) document.querySelector(".ac-drop").dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: d })); })()`);
    await p.until(`!!document.querySelector("dialog[open] .ac-stage img")`);
    await p.key("Escape");
    await closed(p);
    assert.deepEqual(await stored(who), two, "Escape in the crop keeps the picture");
    // Remove
    await openPicker(p);
    await p.click(".ac-remove", "Remove photo");
    await p.until(`/Press Done to remove/.test(document.querySelector(".ac-choose").innerText)`);
    assert.deepEqual(await stored(who), two, "not before Done");
    await done(p);
    await closed(p);
    assert.equal(await header(p), "letter R");
    assert.deepEqual(await stored(who), { kind: "initials" });
    await openPicker(p);
    assert.equal(await p.ev(`document.querySelector(".ac-remove").disabled`), true, "nothing left to remove");
    assert.deepEqual(p.errors, []);
    await p.close();
  });

  test("files that are no usable photo are refused with the reason, before anything is sent", async () => {
    const who = person("Bopha");
    const p = await visit(who);
    await openPicker(p);
    for (const [file, say] of [["drawing.svg", /JPG, PNG or WebP/], ["program.png", /JPG, PNG or WebP/], ["big.jpg", /larger than 5 MB/], ["tiny.png", /too small/], ["huge.png", /too many pixels/], ["damaged.jpg", /could not be read/]]) {
      await p.ev(`document.querySelector(".ac-grid button").click()`); // clears the message before
      await p.until(`!document.querySelector(".ac-choose [role=alert]")`);
      await choose(p, F[file]);
      await p.until(`!!document.querySelector(".ac-choose [role=alert]")`);
      assert.match(await text(p, ".ac-choose [role=alert]"), say, file);
      if (file === "big.jpg") await shot(p, "refused-file");
    }
    assert.deepEqual(await p.ev("window.sent"), []);
    assert.deepEqual(p.errors, []);
    await p.close();
  });

  test("an upload that fails keeps the picture of before, says so, and works at the next try", async () => {
    const who = person("Chenda");
    const p = await visit(who);
    await openPicker(p);
    await pick(p, "Man with glasses");
    await done(p);
    await closed(p);
    await openPicker(p);
    await choose(p, F["photo.jpg"]);
    await p.until(`!!document.querySelector("dialog[open] .ac-stage img")`);
    await p.s("Network.setBlockedURLs", { urls: ["*/api/account/avatar*"] }); // the website is away
    await p.click("dialog[open] .primary", "Save photo");
    await p.until(`!!document.querySelector("dialog[open] [role=alert]")`);
    assert.match(await text(p, "dialog[open] [role=alert]"), /does not answer[\s\S]*Your current picture has not changed/);
    assert.equal(await header(p), "/avatars/man-glasses.svg");
    assert.deepEqual(await stored(who), { kind: "preset", id: "man-glasses" });
    await p.s("Network.setBlockedURLs", { urls: [] });
    await p.click("dialog[open] .primary", "Save photo");
    await closed(p);
    assert.equal((await stored(who)).kind, "photo");
    await p.close();
  });

  test("a slow upload shows its progress, a second press sends nothing more, and Cancel stops it", async () => {
    const who = person("Nary");
    const p = await visit(who);
    await p.s("Network.emulateNetworkConditions", { offline: false, latency: 50, downloadThroughput: -1, uploadThroughput: 4000 });
    await openPicker(p);
    await choose(p, F["photo.jpg"]);
    await p.until(`!!document.querySelector("dialog[open] .ac-stage img")`);
    await p.ev(`(() => { const b = [...document.querySelectorAll("dialog[open] .primary")].at(-1); b.click(); b.click(); })()`);
    await p.until(`!!document.querySelector(".ac-progress[role=progressbar]") && document.querySelector("dialog[open] .primary").disabled`);
    assert.match(await text(p, "dialog[open] .primary"), /Saving/);
    await p.click("dialog[open] .outline", "Cancel");
    await closed(p);
    assert.deepEqual(await p.ev("window.sent"), ["POST /api/account/avatar"]);
    assert.equal(await header(p), "letter N");
    assert.deepEqual(await stored(who), { kind: "initials" });
    await p.close();
  });

  test("the name: checked, saved once, and the header knows it without loading again", async () => {
    const who = person("Sokha");
    const p = await visit(who);
    const button = ".ac-form .primary";
    assert.equal(await p.ev(`document.querySelector("${button}").disabled`), true, "nothing to save yet");
    await p.ev(`document.querySelector("[name=name]").select()`);
    await p.s("Input.insertText", { text: "   " });
    await p.click(button, "Save changes");
    await p.until(`/Please enter a name/.test(document.querySelector(".ac-form [role=alert]")?.innerText) && document.activeElement.name === "name"`);
    await p.type("[name=name]", "Sokha Chan");
    await p.ev(`window.say["/api/account"] = "hold"`); // a slow website
    await p.click(button, "Save changes");
    await p.until(`document.querySelector("${button}").disabled && /Saving/.test(document.querySelector("${button}").innerText)`);
    await p.ev(`document.querySelector(".ac-form").requestSubmit()`);
    await p.ev(`window.say = {}`);
    await p.until(`/Changes saved/.test(document.querySelector(".ac-form [role=status]")?.innerText)`);
    assert.deepEqual(await p.ev("window.sent"), ["POST /api/account"], "one change, however often it was pressed");
    assert.equal(await text(p, ".ac-who h2 span"), "Sokha Chan");
    assert.match(await p.ev(`document.querySelector('.topbar a[href="/account"]').title`), /Sokha Chan/);
    assert.equal(await p.ev("window.same"), true);
    assert.equal((await server(who)).person.name, "Sokha Chan");
    await p.type("[name=name]", "Not stored");
    await p.ev(`window.say["/api/account"] = "offline"`);
    await p.click(button, "Save changes");
    await p.until(`/does not answer/.test(document.querySelector(".ac-form [role=alert]")?.innerText)`);
    assert.equal(await text(p, ".ac-who h2 span"), "Sokha Chan");
    await p.close();
  });

  test("the website password: shown only on request, never kept by the page, MT5 is not involved", async () => {
    const who = person("Theara");
    const mt5 = () => JSON.stringify(db.prepare("SELECT * FROM broker_connections WHERE user = ?").all(who.id));
    const before = mt5();
    const next = "a-quite-new-phrase-4";
    const p = await visit(who);
    const type = () => p.ev(`document.querySelector("[name=current]").type + " " + document.querySelector("[name=password]").type`);
    assert.equal(await type(), "password password");
    await p.click(".ac-secret button", "Show: Current password");
    assert.equal(await type(), "text password");
    await p.click(".ac-secret button", "Hide: Current password");
    const button = ".ac-form .primary";
    const refused = async (current, password, say) => {
      for (const [n, v] of [["current", current], ["password", password]]) {
        await p.ev(`document.querySelector("[name=${n}]").value = ""`);
        if (v) await p.type(`[name=${n}]`, v);
      }
      await p.click(button, "Change password");
      await p.until(`${say}.test(document.querySelector(".ac-form [role=alert]")?.innerText)`);
    };
    await refused("", next, "/Enter your current password/");
    await refused(PASS, "short", "/10 to 128 characters/");
    await refused("wrong-password-1", next, "/current password is not correct/");
    await p.ev(`document.querySelector("[name=current]").value = ""`);
    await p.type("[name=current]", PASS);
    await p.click(button, "Change password");
    await p.until(`/Password changed/.test(document.querySelector(".ac-form [role=status]")?.innerText)`);
    assert.equal(await p.ev(`document.querySelector("[name=current]").value + document.querySelector("[name=password]").value`), "");
    assert.equal(await p.ev(`[document.documentElement.outerHTML, JSON.stringify(localStorage), JSON.stringify(sessionStorage), location.href].some((x) => x.includes("${next}") || x.includes("${PASS}"))`), false);
    await p.open("/account"); // this browser stays signed in
    await p.until(`!!document.querySelector(".ac-who")`);
    assert.equal((await form("/account/login", { email: who.email, password: PASS })).status, 401);
    assert.equal((await form("/account/login", { email: who.email, password: next })).status, 303);
    assert.equal(mt5(), before);
    assert.deepEqual(p.errors, []);
    await p.close();
  });

  test("the MT5 accounts, the P&L calendar and My account: links, back and forward, without loading the website again", async () => {
    const who = person("Pisey");
    const p = await visit(who, { url: "/#news" });
    const at = (address, title) => p.until(`location.pathname + location.hash === "${address}" && document.querySelector(".topbar h1").innerText === "${title}"`);
    const back = (n) => p.ev(`history.go(${n})`);
    await p.click('.topbar a[href="/account"]');
    await at("/account", "My account");
    await p.click(".ac-mt5 .outline", "Manage MT5 accounts");
    await at("/#accounts", "MT5 accounts");
    await back(-1);
    await at("/account", "My account");
    await p.click(".ac-more", "View P&L calendar");
    await at("/#calendar", "P&L calendar");
    await back(-1);
    await at("/account", "My account");
    await back(-1);
    await at("/#news", "Market news");
    await back(1);
    await at("/account", "My account");
    await p.click(".sidebar a", "MT5 accounts");
    await at("/#accounts", "MT5 accounts");
    assert.match(await p.ev(`document.querySelector(".sidebar a.active").textContent`), /MT5 accounts/);
    assert.equal(await p.ev("window.same"), true);
    assert.deepEqual(p.errors, []);
    await p.close();
  });

  test("the states of MT5 accounts have their colours (answer replaced)", async () => {
    const who = person("Samnang");
    const { accounts, ...rest } = await (await fetch(BASE + "/api/mt5/accounts", { headers: { Cookie: who.cookie } })).json();
    const as = (id, status, live, error = null) => ({ ...accounts[0], id, status, live, error });
    const body = { ...rest, accounts: [as("a", "synced", true), as("b", "synchronizing", true), as("c", "reconnect", false, "session-expired"), as("d", "disconnected", false)] };
    const p = await visit(who, { say: { "/api/mt5/accounts": { status: 200, body } } });
    const tags = await p.ev(`[...document.querySelectorAll(".ac-tag")].map((e) => [e.innerText.trim(), getComputedStyle(e).color.match(/\\d+/g).map(Number)])`);
    assert.deepEqual(tags.map((x) => x[0]), ["Synced", "Synchronizing", "Reconnect required", "Disconnected"]);
    const [green, blue, red, gray] = tags.map((x) => x[1]);
    assert.ok(green[1] > green[0] && green[1] > green[2], "green " + green);
    assert.ok(blue[2] > blue[0] + 80, "blue " + blue);
    assert.ok(red[0] > red[1] + 80 && red[0] > red[2] + 80, "red " + red);
    assert.ok(Math.max(...gray) - Math.min(...gray) < 60, "gray " + gray);
    await shot(p, "mt5-states");
    await p.ev(`window.say["/api/mt5/accounts"] = "offline"`);
    await p.until(`/cannot be read/.test(document.querySelector(".ac-mt5").innerText)`, 9000);
    assert.doesNotMatch(await text(p, ".ac-table"), /Synced/, "never green while the website does not answer");
    await p.close();
  });

  test("the sessions are counted, and Sign out ends this one or all", async () => {
    const who = person("Veasna");
    const more = [];
    for (let i = 0; i < 2; i++) more.push(cookieOf(await form("/account/login", { email: who.email, password: PASS })));
    const p = await visit(who);
    assert.match(await text(p, ".ac-cols"), /Signed in on 3 browsers\./);
    await p.click(".ac-out", "Sign out");
    await p.until(`!!document.querySelector(".app .content") && location.pathname === "/"`);
    assert.equal((await fetch(BASE + "/api/account", { headers: { Cookie: who.cookie } })).status, 401);
    assert.equal((await server(who, more[0])).account.sessions, 2);
    await p.close();
    const q = await visit({ cookie: more[0] });
    await q.click(".ac-outs .ac-link", "Sign out everywhere");
    await q.until(`!!document.querySelector(".app .content") && location.pathname === "/"`);
    for (const cookie of more) assert.equal((await fetch(BASE + "/api/account", { headers: { Cookie: cookie } })).status, 401);
    await q.close();
  });

  test("waiting, away and an ended sign-in are told plainly (answers replaced)", async () => {
    const who = person("Malis");
    const p = await visit(who, { say: { "/api/account": "hold" }, ready: false });
    await p.until(`document.querySelectorAll(".ac-card").length === 5`);
    assert.equal(await count_(p, ".ac-who"), 0);
    await p.ev(`window.say["/api/account"] = "offline"`);
    await p.until(`/could not be loaded/.test(document.querySelector(".ac-empty")?.innerText)`);
    await p.ev(`window.say = {}`);
    await p.click(".ac-empty button", "Try again");
    await p.until(`!!document.querySelector(".ac-who")`);
    await form("/account/logout-all", {}, who.cookie); // on another device
    await p.type("[name=name]", "Too late");
    await p.click(".ac-form .primary", "Save changes");
    await p.until(`/sign-in has ended/.test(document.querySelector(".ac-form [role=alert]")?.innerText)`);
    await p.close();
  });

  test("on a phone the list is a sheet from below with a large preview; it closes with Escape and Cancel", async () => {
    const who = person("Lina");
    const p = await visit(who, { width: 390, height: 844 });
    await shot(p, "phone");
    await openPicker(p);
    const sheet = await p.ev(`(() => { const d = document.querySelector("dialog[open].sheet"), r = d.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), Math.round(r.bottom), r.top > 0, !!d.querySelector(".ac-preview .avatar")]; })()`);
    assert.deepEqual(sheet, [0, 390, 844, true, true]);
    await pick(p, "Waves");
    assert.equal(await p.ev(`document.querySelector(".ac-preview img").getAttribute("src")`), "/avatars/shape-waves.svg");
    await shot(p, "phone-sheet");
    await p.key("Escape");
    await closed(p);
    await openPicker(p);
    await pick(p, "Waves");
    await p.click(".ac-cancel");
    await closed(p);
    assert.deepEqual(await stored(who), { kind: "initials" });
    await openPicker(p);
    await choose(p, F["photo.jpg"]);
    await p.until(`!!document.querySelector("dialog[open] .ac-stage img")`);
    await shot(p, "phone-crop");
    await p.click("dialog[open] .primary", "Save photo");
    await closed(p);
    assert.equal((await stored(who)).kind, "photo");
    assert.deepEqual(p.errors, []);
    await p.close();
  });

  test("with reduced motion nothing on the page or in its windows moves for longer than a blink", async () => {
    const who = person("Rany");
    const p = await visit(who);
    await p.s("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    const slow = () => p.ev(`[...document.querySelectorAll("*")].filter((e) => { const s = getComputedStyle(e); return Math.max(...(s.transitionDuration + "," + s.animationDuration).split(",").map(parseFloat)) > 0.05; }).map((e) => e.className)`);
    assert.deepEqual(await slow(), []);
    await openPicker(p);
    assert.deepEqual(await slow(), []);
    await choose(p, F["photo.jpg"]);
    await p.until(`!!document.querySelector("dialog[open] .ac-stage img")`);
    assert.deepEqual(await slow(), []);
    await p.close();
  });
});

const WIDTHS = [1920, 1440, 1280, 1024, 768, 430, 390];
describe("the looks of My account", { skip, concurrency: 3 }, () => {
  for (const theme of ["light", "midnight", "emerald"])
    test(`readable, inside the screen and large enough: ${theme}, two languages, seven widths, page, list and crop`, async () => {
      const who = { admin: person("Sokunthea Chanthavy"), user: person("Vibol") };
      const bad = [];
      await Promise.all(
        ["en", "km"].map(async (lang) => {
          for (const w of ["admin", "user"]) {
            const p = await visit(who[w], { theme, lang });
            for (const width of WIDTHS) {
              await p.size(width);
              await p.until(`innerWidth === ${width}`);
              await sleep(230); // colours come to rest
              const see = async (what) => bad.push(...(await p.ev(LOOK)).map((x) => [theme, lang, w, what, width, x].join(" ")));
              await see("page");
              const columns = await p.ev(`getComputedStyle(document.querySelector(".ac-cols")).gridTemplateColumns.split(" ").length`);
              if (columns !== (width >= 1024 ? 2 : 1)) bad.push([theme, lang, width, "columns " + columns].join(" "));
              if (w === "user") continue;
              await p.click(".ac-change");
              await p.until(`!!document.querySelector(".ac-grid")`);
              await p.still(".ac-grid");
              await see("list");
              if (width === 1280 && lang === "km" && theme === "midnight") await shot(p, "dark-khmer-list");
              if (width === 1440 || width === 390) {
                await choose(p, F["photo.jpg"]);
                await p.until(`!!document.querySelector("dialog[open] .ac-stage img")`);
                await p.still(".ac-stage");
                await see("crop");
              }
              await p.key("Escape");
              await closed(p);
            }
            if (p.errors.length) bad.push([theme, lang, ...p.errors].join(" "));
            if (w === "admin" && theme !== "emerald" && (theme === "midnight") === (lang === "en")) {
              await p.size(1440, 900);
              await p.until(`innerWidth === 1440`);
              await shot(p, theme === "midnight" ? "dark-desktop" : "khmer-desktop", true);
            }
            await p.close();
          }
        }),
      );
      assert.deepEqual(bad, []);
    });
});
