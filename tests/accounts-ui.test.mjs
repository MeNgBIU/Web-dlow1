// The MT5 accounts page in a real browser: guest, member without MT5, connecting, connected accounts. Production build + SIMULATED connector.
// Invented accounts and its own temporary database. Answers that the simulator cannot give (server away, timeout, no network) are put in place
// of the website's answer inside the browser; those tests say "answer replaced". A pass here is NOT evidence of a broker connection.
// Run: npm run build && npm run test:accounts-ui
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { chrome, launch, sleep } from "./browser.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const PORT = "3132";
const BASE = "http://127.0.0.1:" + PORT;
const dir = mkdtempSync(path.join(tmpdir(), "atc-accounts-ui-"));
const skip = chrome ? false : "Chrome or Edge is not installed (set ATC_CHROME)";
let site, browser, logs = "", owner = "", user = "", count = 0;

const form = (url, body) => fetch(BASE + url, { method: "POST", redirect: "manual", headers: { Origin: BASE, "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(body) });
const cookieOf = (r) => r.headers.get("set-cookie").split(";")[0];
/** A new member of the website, without MT5. */
const member = async () => cookieOf(await form("/account/register", { email: `mt5-${++count}@example.test`, name: "Member " + count, password: "a-long-test-phrase-9", confirm: "a-long-test-phrase-9" }));
const get = async (cookie, url) => {
  const r = await fetch(BASE + url, { headers: cookie ? { Cookie: cookie } : {} });
  return { status: r.status, body: await r.json().catch(() => null) };
};
const mt5 = async (cookie, action, body = {}) => {
  const r = await fetch(BASE + "/api/mt5/" + action, { method: "POST", headers: { Cookie: cookie, Origin: BASE, "Content-Type": "application/json", "x-angkor": "mt5-connect" }, body: JSON.stringify(body) });
  return { status: r.status, body: await r.json().catch(() => null) };
};
const linked = async (cookie) => (await get(cookie, "/api/mt5/accounts")).body.accounts;

/** Runs before the page's own program: keeps what it writes to the console and sends, and can replace an answer of the website.
 *  window.say: { "<part of the address>": { status, body } | "offline" | "hold" } */
const SPY = `(() => {
  window.said = []; window.sent = []; window.say = window.say || {};
  for (const k of ["log", "info", "warn", "error", "debug"]) { const old = console[k]; console[k] = (...a) => { said.push(a.map(String).join(" ")); old.apply(console, a); }; }
  const real = window.fetch;
  window.fetch = async (u, o) => {
    sent.push(String(u) + " " + (o?.body ?? ""));
    const key = Object.keys(window.say).find((k) => String(u).includes(k));
    if (!key) return real(u, o);
    while (window.say[key] === "hold") await new Promise((r) => setTimeout(r, 20));
    const now = window.say[key];
    if (!now) return real(u, o);
    if (now === "offline") throw TypeError("Failed to fetch");
    return new Response(JSON.stringify(now.body), { status: now.status, headers: { "Content-Type": "application/json" } });
  };
})()`;
async function visit(options = {}, say = {}) {
  const { hash = "accounts", ...rest } = options;
  const p = await browser.page(BASE, { ...rest, hash: null });
  await p.s("Page.addScriptToEvaluateOnNewDocument", { source: `window.say = ${JSON.stringify(say)};` + SPY });
  await p.open("/#" + hash);
  return p;
}
const FORM = `!!document.querySelector(".mt5form")`;
const BUTTON = `document.querySelector(".mt5form button.primary")`;
const NOTE = `(document.querySelector(".mt5form .mt5note[role=alert]")?.innerText.trim() || "")`;
/** The panel "Connection & sync": what each step is said to be, and all three verified. */
const STEPS = `[...document.querySelectorAll(".syncsteps li")].map((l) => l.dataset.state).join()`;
const DONE = `${STEPS} === "ok,ok,ok"`;
const FIELDS = `[...document.querySelectorAll('.mt5form input')].map((i) => i.disabled)`;
async function fill(p, { server, login, pass }) {
  if (server) {
    await p.click(".cloudflow .pickerbutton");
    await p.click('.cloudflow [role="option"]', server);
  }
  if (login !== undefined) await p.type('input[name="login"]', login);
  if (pass !== undefined) await p.type("#mt5-secret", pass);
}
const press = (p) => p.click(".mt5form button", "Connect Account");
/** Nowhere outside the password field: address, storage, cookies, console, plain requests, the drawn page. */
async function noTrace(p, ...secrets) {
  const seen = await p.ev(`JSON.stringify({ href: location.href, local: { ...localStorage }, session: { ...sessionStorage }, cookie: document.cookie, said, sent, html: document.documentElement.outerHTML, values: [...document.querySelectorAll("input")].map((i) => i.value) })`);
  const databases = await p.ev(`indexedDB.databases().then((d) => d.length)`);
  for (const s of secrets) assert.equal(seen.includes(s), false, "a password was left behind");
  assert.equal(databases, 0);
  assert.doesNotMatch(p.errors.join("\n"), new RegExp(secrets.join("|")));
}

before(async () => {
  if (skip) return;
  site = spawn(process.execPath, [path.join(ROOT, "scripts/mt5-simulated.mjs"), "--real-approved"], { cwd: ROOT, env: { ...process.env, ATC_SIM_DIR: dir, ATC_SIM_PORT: PORT, ATC_ECON_OFFLINE: "1" }, stdio: ["ignore", "pipe", "pipe", "ipc"] });
  for (const s of [site.stdout, site.stderr]) s.on("data", (d) => (logs += d));
  for (const end = Date.now() + 60000; ; await sleep(200)) {
    if ((await get("", "/api/mt5/config").catch(() => null))?.body?.ready) break;
    if (Date.now() > end) throw Error("the site did not start\n" + logs);
  }
  owner = cookieOf(await form("/signin-with-chatgpt", { as: "owner" }));
  user = cookieOf(await form("/signin-with-chatgpt", { as: "user" }));
  browser = await launch();
});
after(async () => {
  await browser?.close();
  if (site) {
    const gone = new Promise((r) => site.once("exit", r));
    site.disconnect();
    await Promise.race([gone, sleep(8000)]);
  }
  for (let i = 0; i < 20; i++) {
    try {
      return rmSync(dir, { recursive: true, force: true });
    } catch {
      await sleep(250);
    }
  }
});

test("a guest sees the page, can type nothing, and is sent to the website sign-in and back", { skip }, async () => {
  const p = await visit();
  await p.until(FORM);
  const text = await p.ev(`document.querySelector(".mt5page").innerText`);
  for (const part of ["Connect your MT5 account", "Sync your trade history and P&L.", "Real Account", "Demo Account", "View your P&L", "Sync trade history", "Investor access only", "Need help connecting?", "Access is limited to approved accounts during the pilot.", "Use only your investor password. Never enter your trading or withdrawal password.", "SIMULATED"]) assert.ok(text.includes(part), part);
  assert.equal(await p.ev(`!!document.querySelector("dialog[open]")`), false, "no question before anything is pressed");
  assert.deepEqual(await p.ev(FIELDS), [true, true]);
  assert.equal(await p.ev(`[...document.querySelectorAll(".mt5form button")].some((b) => /Connect Account/.test(b.textContent))`), false);
  await p.click('[role="radio"]', "Real");
  await p.until(`/Sign in to the website to see whether you can connect a real account/.test(document.querySelector(".mt5form").innerText)`);
  assert.equal(await p.ev(`document.querySelectorAll(".cloudflow .pickerbutton").length`), 0, "a guest is told of no real server");
  await p.click(".mt5guest button", "Sign in to the website");
  await p.until(`document.querySelector("dialog[open] h2")?.textContent === "Sign in or create an account"`);
  assert.ok((await p.ev(`document.querySelector("dialog[open] a").getAttribute("href")`)).endsWith("return_to=" + encodeURIComponent("/#accounts")));
  // The server refuses a guest too, whatever the page shows.
  assert.equal((await mt5("", "reserve", { server: "sim-lirunex", login: "5550001" })).status, 401);
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("a member who may use demo only: demo servers, no real server, the pilot's refusal in plain words", { skip }, async () => {
  const p = await visit({ cookie: await member() });
  await p.until(FORM);
  assert.equal(await p.ev(`document.querySelector('[role="radio"][aria-checked="true"]').dataset.type`), "demo");
  await p.click(".cloudflow .pickerbutton");
  const rows = await p.ev(`[...document.querySelectorAll('.cloudflow [role="option"]')].map((o) => [...o.children].map((c) => c.textContent).join("|"))`);
  assert.deepEqual(rows.map((r) => r.split("|")[0]).sort(), ["SIM-Lirunex-Demo", "SIM-Lirunex-Demo2"]);
  for (const r of rows) assert.match(r, /\|(Confirmed|Not tested yet)$/, "only what the site knows");
  assert.doesNotMatch(await p.ev(`document.querySelector(".mt5page").innerText`), /Exness|Demo3|SIM-Lirunex-Real/);
  await p.key("Escape");
  await fill(p, { server: "Demo2", login: "5550077", pass: "not-approved-example" });
  await press(p);
  // The site's own rule comes first: a registered member confirms the email address before connecting.
  await p.until(`/Confirm your email address first/.test(${NOTE})`);
  assert.equal(await p.ev(`document.querySelector("#mt5-secret").value`), "");
  assert.equal((await p.ev(`sent`)).some((s) => s.includes("/mt5/connect")), false, "the password was not sent for a refused account");
  await p.click('[role="radio"]', "Real");
  await p.until(`!document.querySelector(".cloudflow .pickerbutton")`);
  assert.match(await p.ev(`document.querySelector(".mt5form").innerText`), /not open yet|No verified Lirunex real server is open to you yet/);
  await noTrace(p, "not-approved-example");
  assert.deepEqual(p.errors, []);
  await p.close();
  const q = await visit({ cookie: user });
  await q.until(FORM);
  await fill(q, { server: "Demo2", login: "5550077", pass: "not-approved-example" });
  await press(q);
  await q.until(`/Ask the administrator to add this MT5 account first/.test(${NOTE})`);
  assert.equal((await q.ev(`sent`)).some((s) => s.includes("/mt5/connect")), false);
  await noTrace(q, "not-approved-example");
  await q.close();
});

test("the account type works with the keyboard and never keeps a server or a password of the other type", { skip }, async () => {
  const p = await visit({ cookie: owner });
  await p.until(FORM);
  await fill(p, { server: "Demo2", login: "5550001", pass: "typed-for-demo" });
  assert.equal(await p.ev(`document.querySelector("#mt5-secret").value.length`), 14);
  await p.ev(`document.querySelector('[data-type="demo"]').focus()`);
  await p.s("Input.dispatchKeyEvent", { type: "keyDown", key: "ArrowRight", code: "ArrowRight", windowsVirtualKeyCode: 39 });
  await p.until(`document.activeElement.dataset.type === "real" && document.activeElement.getAttribute("aria-checked") === "true"`);
  // One real server is open to this member, so it is chosen already.
  await p.until(`/SIM-Lirunex-Real/.test(document.querySelector(".cloudflow .pickerbutton").innerText)`);
  assert.equal(await p.ev(`document.querySelector("#mt5-secret").value`), "");
  assert.match(await p.ev(`document.querySelector(".mt5form").innerText`), /REAL — this is a real-money account/);
  await p.s("Input.dispatchKeyEvent", { type: "keyDown", key: "ArrowLeft", code: "ArrowLeft", windowsVirtualKeyCode: 37 });
  await p.until(`document.activeElement.dataset.type === "demo"`);
  assert.match(await p.ev(`document.querySelector(".cloudflow .pickerbutton").innerText`), /Choose a server/);
  assert.equal(await p.ev(`document.querySelectorAll('[role="radio"][tabindex="0"]').length`), 1);
  await p.close();
});

test("the form refuses missing and wrong input before anything is sent, and shows or hides the password", { skip }, async () => {
  const p = await visit({ cookie: owner });
  await p.until(FORM);
  const bad = `[...document.querySelectorAll(".mt5form .field [role=alert]")].map((e) => e.textContent)`;
  await press(p);
  await p.until(`${bad}.length === 3`);
  assert.deepEqual(await p.ev(bad), ["Choose a trading server.", "Enter your MT5 account number.", "Enter your investor password."]);
  assert.equal(await p.ev(`document.activeElement.classList.contains("pickerbutton")`), true, "the first problem has the focus");
  await fill(p, { server: "Demo2", pass: "show-me-example" });
  for (const wrong of ["12a45", "123", "1234567890123", "5550001.5"]) {
    await p.type('input[name="login"]', wrong);
    assert.equal(await p.ev(`document.querySelector('input[name="login"]').value`), wrong, "never cut or repaired");
    await press(p);
    await p.until(`document.querySelector("#mt5-bad-login")?.textContent === "The MT5 login must be 4–12 digits."`);
    assert.equal(await p.ev(`document.querySelector('input[name="login"]').getAttribute("aria-describedby")`), "mt5-bad-login");
  }
  assert.equal((await p.ev("sent")).some((s) => /mt5\/(reserve|connect)/.test(s.split(" ")[0])), false, "nothing was sent");
  assert.deepEqual(await p.ev(`[document.querySelector('input[name="login"]').inputMode, document.querySelector('input[name="login"]').placeholder, document.querySelector("#mt5-secret").placeholder]`), ["numeric", "Enter MT5 account number", "Enter investor password"]);
  assert.equal(await p.ev(`document.querySelector("#mt5-secret").type`), "password");
  await p.click(".mt5secret button", "Show password");
  assert.equal(await p.ev(`document.querySelector("#mt5-secret").type + document.querySelector("#mt5-secret").value`), "textshow-me-example");
  await p.click(".mt5secret button", "Hide password");
  assert.equal(await p.ev(`document.querySelector("#mt5-secret").type`), "password");
  await p.close();
});

test("answers of the server in plain words (answer replaced)", { skip }, async () => {
  const cookie = await member();
  const says = { "worker-offline": /MT5 server is not answering/, "all-busy": /All MT5 connections are in use/, "unsupported-server": /not verified yet or is not open to you/, "not-approved": /Ask the administrator/, "too-many-attempts": /Too many attempts/, "real-locked": /real accounts is not open yet/, "sign-in required": /sign-in to the website has ended/, "something-new": /Unable to connect\. Please try again/ };
  const p = await visit({ cookie });
  await p.until(FORM);
  await fill(p, { server: "Demo2", login: "5550001" });
  for (const [code, words] of Object.entries(says)) {
    await p.ev(`window.say = { "/api/mt5/reserve": { status: 409, body: { error: ${JSON.stringify(code)} } } }`);
    await fill(p, { pass: "replaced-example" });
    await press(p);
    await p.until(`${words}.test(${NOTE}) && !${BUTTON}.disabled`);
    assert.doesNotMatch(await p.ev(`document.querySelector(".mt5form").innerText`), new RegExp(code + "\\b"), "no code of the program");
  }
  await p.ev(`window.say = { "/api/mt5/reserve": "offline" }`);
  await fill(p, { pass: "replaced-example" });
  await press(p);
  await p.until(`/The website cannot be reached\\. Check your internet connection/.test(${NOTE})`);
  // A sign-in that the broker or MT5 ends: the answer comes from the attempt.
  const key = await p.ev(`crypto.subtle.generateKey({ name: "RSA-OAEP", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["encrypt", "decrypt"]).then((k) => crypto.subtle.exportKey("spki", k.publicKey)).then((b) => btoa(String.fromCharCode(...new Uint8Array(b))))`);
  for (const [code, words] of Object.entries({ timeout: /MT5 took too long to answer/, "terminal-unavailable": /did not answer/, "bad-credentials": /The broker refused the sign-in/, "not-read-only": /That password allows trading, so it was refused/, "not-demo": /demo accounts only/ })) {
    await p.ev(`window.say = { "/api/mt5/reserve": { status: 200, body: { lease: "L", publicKey: ${JSON.stringify(key)} } }, "/api/mt5/connect": { status: 200, body: { state: "connecting" } }, "/api/mt5/attempt": { status: 200, body: { state: "failed", error: ${JSON.stringify(code)} } } }`);
    await fill(p, { pass: "replaced-example" });
    await press(p);
    await p.until(`${words}.test(${NOTE}) && !${BUTTON}.disabled`);
  }
  await noTrace(p, "replaced-example");
  await p.close();

  const off = await visit({ cookie }, { "/api/mt5/config": "offline" });
  await off.until(`/The website cannot be reached/.test(document.querySelector(".mt5card")?.innerText)`);
  await off.close();
});

test("the page follows the site's settings: server away, no pilot, one server (answer replaced)", { skip }, async () => {
  const cookie = await member();
  const cfg = (await get(cookie, "/api/mt5/config")).body;
  const away = await visit({ cookie }, { "/api/mt5/config": { status: 200, body: { ...cfg, ready: false, reason: "worker-offline" } } });
  await away.until(`/MT5 server is not answering right now/.test(document.querySelector(".mt5form")?.innerText)`);
  assert.deepEqual(await away.ev(FIELDS), [true, true]);
  assert.equal(await away.ev(`${BUTTON}.disabled`), true);
  // It comes back by itself, without a reload.
  await away.ev(`window.say = {}`);
  await away.until(`!${FIELDS}[0]`, 15000);
  await away.close();
  const one = await visit({ cookie }, { "/api/mt5/config": { status: 200, body: { ...cfg, pilot: false, servers: cfg.servers.filter((s) => s.server === "SIM-Lirunex-Demo2") } } });
  await one.until(FORM);
  assert.match(await one.ev(`document.querySelector(".cloudflow .pickerbutton").innerText`), /SIM-Lirunex-Demo2/, "the only server is chosen");
  assert.doesNotMatch(await one.ev(`document.querySelector(".mt5page").innerText`), /Access is limited to approved accounts/);
  await one.close();
  const full = await visit({ cookie }, { "/api/mt5/config": { status: 200, body: { ...cfg, servers: cfg.servers.map((s) => ({ ...s, free: false })) } } });
  await full.until(FORM);
  await full.click(".cloudflow .pickerbutton");
  assert.deepEqual([...new Set(await full.ev(`[...document.querySelectorAll(".cloudflow [role=option] em")].map((e) => e.textContent)`))], ["Unavailable"]);
  await full.click('.cloudflow [role="option"]', "Demo2");
  await full.until(`${BUTTON}.disabled && /All MT5 connections are in use/.test(document.querySelector(".mt5form").innerText)`);
  await full.close();
});

test("connecting: a wrong password, Cancel, a double press, then success; no password is left anywhere", { skip }, async () => {
  const p = await visit({ cookie: owner });
  await p.until(FORM);
  await fill(p, { server: "Demo2", login: "5550001", pass: "wrong-example-1" });
  await press(p);
  await p.until(`/The broker refused the sign-in/.test(${NOTE})`, 60000);
  assert.equal(await p.ev(`document.querySelector("#mt5-secret").value + "|" + document.querySelector('input[name="login"]').value`), "|5550001", "the number stays, the password does not");

  await p.ev(`window.say = { "/api/mt5/reserve": "hold" }`);
  await fill(p, { pass: "wrong-example-2" });
  await press(p);
  await p.until(`/Validating/.test(${BUTTON}.innerText) && ${BUTTON}.disabled && ${BUTTON}.getAttribute("aria-busy") === "true"`);
  assert.deepEqual(await p.ev(FIELDS), [true, true]);
  await p.click(".mt5form button", "Cancel");
  await p.ev(`window.say = {}`);
  await p.until(`${NOTE} === "Cancelled."`);
  assert.equal(await p.ev(`document.querySelector(".mt5form .mt5note[role=alert]").classList.contains("bad")`), false, "what the member wanted is no error");

  // Shown on the screen, then sent twice within one moment.
  await fill(p, { pass: "sim-investor-B" });
  await p.click(".mt5secret button", "Show password");
  await p.ev(`(() => { sent.length = 0; window.words = new Set(); (function look() { const b = ${BUTTON}, s = document.querySelector(".mt5form .step small"); if (b) words.add(b.innerText.trim()); if (s) words.add(s.innerText.trim()); requestAnimationFrame(look) })(); const f = document.querySelector(".mt5form"); f.requestSubmit(); f.requestSubmit() })()`);
  assert.equal(await p.ev(`document.querySelector("#mt5-secret")?.type ?? "password"`), "password", "hidden again when it is sent");
  await p.until(`!!document.querySelector(".mt5linked")`, 90000);
  assert.equal((await p.ev("sent")).filter((s) => s.includes("/mt5/connect ")).length, 1, "sent once");
  const words = (await p.ev("[...words]")).join("\n");
  assert.match(words, /Validating…|Waiting for the MT5 server…/);
  assert.match(words, /Connecting…[\s\S]*2\/3 Signing in and checking read-only access|2\/3 Signing in and checking read-only access[\s\S]*Connecting…/);
  await p.until(DONE, 60000);
  const done = await p.ev(`document.querySelector(".mt5page").innerText`);
  for (const part of ["MT5 accounts", "Manage your connected accounts and synchronization.", "Connect another account", "MT5 account connected", "Connected accounts", "DEMO", "SIMULATED", "•••001 · USD", "Synced", "SIM-Lirunex-Demo2", "View P&L calendar", "Refresh", "Manage account", "Connection & sync", "Signed in to MT5", "Investor access confirmed", "Trade history read", "Investor access only", "Analyze your account without placing trades.", "Need help?"]) assert.ok(done.includes(part), part);
  assert.equal(await p.ev(`[...document.querySelectorAll("h1")].filter((h) => h.getClientRects().length).map((h) => h.textContent).join()`), "MT5 accounts", "one heading, not also in the top bar");
  assert.equal(await p.ev(`document.querySelectorAll(".mt5art, .segments").length`), 0, "no large picture, and no filters for one account");
  assert.equal(await p.ev(`document.querySelector(".scrollpage").scrollTop`), 0);
  assert.equal(done.includes("5550001"), false, "the number is masked");
  assert.match(done, /Last successful sync\s+\d\d \w{3}, \d\d:\d\d \(UTC\+7\)\s+Next sync\s+\d\d \w{3}, \d\d:\d\d \(UTC\+7\)/);
  await noTrace(p, "sim-investor-B", "wrong-example-1", "wrong-example-2");
  // Nor on the server: its own output and its database.
  assert.doesNotMatch(logs, /sim-investor-B|wrong-example/);
  for (const f of readdirSync(dir).filter((f) => f.startsWith("site.db"))) assert.equal(/sim-investor-B|wrong-example/.test(readFileSync(path.join(dir, f), "latin1")), false, f);
  assert.deepEqual(p.errors, []);
  // The message can be closed, and stays closed.
  await p.click(".mt5banner button");
  await p.until(`!document.querySelector(".mt5banner")`);
  await p.ev(`(window.old = true, location.reload())`);
  await p.until(`!window.old && ${DONE}`);
  assert.equal(await p.ev(`!!document.querySelector(".mt5banner")`), false, "the closed message does not come back with the page");
  await p.click(".linkedaccount button", "View P&L calendar");
  await p.until(`location.hash.startsWith("#calendar") && /•••001/.test(document.querySelector(".pickerbutton")?.innerText)`);
  await p.close();
});

test("several accounts: Demo and Real apart, Refresh, Disconnect and Remove only after a second yes", { skip }, async () => {
  const p = await visit({ cookie: owner });
  await p.until(`document.querySelectorAll(".mt5list .linkedaccount").length === 1`);
  await p.click(".accountpage button", "Connect another account");
  await p.click('[role="radio"]', "Real");
  await fill(p, { login: "5550001", pass: "sim-investor-R" }); // the only real server is chosen already
  await press(p);
  await p.until(`document.querySelectorAll(".mt5list .linkedaccount").length === 2 && ` + DONE, 90000);
  assert.match(await p.ev(`document.querySelector(".mt5banner").innerText`), /MT5 account connected[\s\S]*•••001[\s\S]*REAL/);
  assert.match(await p.ev(`document.querySelector(".linkedaccount.picked").getAttribute("aria-label")`), /REAL$/, "the panel speaks of the account that was connected");
  const cards = await p.ev(`[...document.querySelectorAll(".linkedaccount")].map((c) => c.innerText.replace(/\\s+/g, " "))`);
  assert.ok(cards.some((c) => /REAL.*•••001 · USD.*SIM-Lirunex-Real/.test(c) && !/DEMO/.test(c)) && cards.some((c) => /DEMO.*•••001 · USD.*SIM-Lirunex-Demo2/.test(c) && !/REAL/.test(c)), cards.join("\n"));
  assert.ok(await p.ev(`[...document.querySelectorAll(".linkedaccount .brokerlogo")].every((i) => i.getAttribute("src").includes("lirunex"))`));

  const card = `.linkedaccount[aria-label$="REAL"]`;
  await p.click(card + " .refresh");
  await p.until(`/Refresh \\(\\d+\\)/.test(document.querySelector('${card} .refresh').textContent) && document.querySelector('${card} .refresh').disabled`);
  const before = await p.ev(`sent.length`);

  // The filters, and the panel for the account that is chosen.
  const seen = `[...document.querySelectorAll(".linkedaccount")].map((c) => c.getAttribute("aria-label").split(" ").pop()).sort().join()`;
  assert.deepEqual(await p.ev(`[...document.querySelectorAll(".mt5listhead .segments button")].map((b) => b.textContent)`), ["All accounts (2)", "Real (1)", "Demo (1)"]);
  await p.click(".mt5listhead .segments button", "Demo");
  await p.until(`${seen} === "DEMO"`);
  assert.doesNotMatch(await p.ev(`document.querySelector(".mt5page").innerText`), /SIM-Lirunex-Real/, "nothing of the real account under Demo");
  await p.click(".mt5listhead .segments button", "Real");
  await p.until(`${seen} === "REAL"`);
  assert.doesNotMatch(await p.ev(`document.querySelector(".mt5page").innerText`), /SIM-Lirunex-Demo/);
  await p.click(".mt5listhead .segments button", "All accounts");
  await p.until(`${seen} === "DEMO,REAL"`);
  // Demo2 and Real share one place in the simulator, so the demo account is no longer signed in: its stored history is not a session.
  await p.ev(`(() => { const s = document.querySelector(".syncwhose"); const o = [...s.options].find((o) => /DEMO/.test(o.text)); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set.call(s, o.value); s.dispatchEvent(new Event("change", { bubbles: true })); })()`);
  await p.until(`${STEPS} === "off,off,old"`);
  assert.match(await p.ev(`document.querySelector(".syncsteps").innerText`), /Not signed in to MT5 now[\s\S]*Stored history up to \d/);
  assert.equal(await p.ev(`!!document.querySelector(".mt5banner")`), false, "nothing is announced for an account that is not signed in");
  await p.click(card + " header");
  await p.until(`${STEPS} === "ok,ok,ok"`);

  const box = "dialog[open] .managed";
  await p.click(card + " .manage");
  const facts = await p.ev(`document.querySelector("${box}").innerText.replace(/\\s+/g, " ")`);
  for (const part of ["Broker Lirunex", "Account number •••001", "Account type REAL", "Currency USD", "Trading server SIM-Lirunex-Real", "Status Synced", "Last successful sync"]) assert.ok(facts.includes(part), part + " | " + facts);
  await p.click(box + " button", "Disconnect");
  await p.until(`/enter the investor password again/.test(document.querySelector("${box} .manageask").innerText)`);
  await p.click(box + " button", "No, keep it");
  assert.equal((await p.ev(`sent.slice(${before})`)).some((s) => /disconnect|delete/.test(s)), false, "one press ends nothing");
  await p.click(box + " button", "Disconnect");
  await p.click(box + " button", "Yes, disconnect");
  await p.until(`[...document.querySelectorAll("${box} button")].some((b) => b.textContent.trim() === "Reconnect")`, 30000);
  assert.equal(await p.ev(`${STEPS} + !!document.querySelector(".mt5banner")`), "off,off,oldfalse", "a disconnected account has no check marks and no message");
  assert.equal((await linked(owner)).length, 2, "the history stays");

  // Reconnect asks for the same account again; Back changes nothing.
  await p.click(box + " button", "Reconnect");
  await p.until(`!document.querySelector("dialog[open]") && document.querySelector(".mt5head h2")?.textContent === "Reconnect your MT5 account" && /SIM-Lirunex-Real/.test(document.querySelector(".cloudflow .pickerbutton")?.innerText)`);
  assert.match(await p.ev(`document.querySelector('input[name="login"]').placeholder`), /•••001/);
  await p.click(".accountpage button", "Back to my accounts");

  // Remove says that the history goes too, and cannot be pressed before that is ticked.
  await p.click(card + " .manage");
  await p.click(box + " button", "Remove account");
  await p.until(`/All trade history and P&L imported from this account is deleted/.test(document.querySelector("${box} .manageask").innerText)`);
  assert.equal(await p.ev(`[...document.querySelectorAll("${box} button")].find((b) => /Yes, remove/.test(b.textContent)).disabled`), true);
  await p.click(box + " .managesure");
  await p.until(`![...document.querySelectorAll("${box} button")].find((b) => /Yes, remove/.test(b.textContent)).disabled`);
  await p.click(box + " button", "Yes, remove");
  await p.until(`document.querySelectorAll(".linkedaccount").length === 1 && !document.querySelector("dialog[open]")`);
  assert.deepEqual((await linked(owner)).map((a) => a.server), ["SIM-Lirunex-Demo2"]);
  await p.click(".linkedaccount button", "View P&L calendar");
  await p.until(`location.hash.startsWith("#calendar")`);
  await noTrace(p, "sim-investor-R");
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("one member sees and changes nothing of another member", { skip }, async () => {
  const [mine] = await linked(owner);
  assert.deepEqual(await linked(user), []);
  for (const action of ["choose", "refresh", "disconnect", "delete"]) assert.ok((await mt5(user, action, { account: mine.id, month: "" })).status >= 400, action);
  assert.deepEqual((await linked(owner)).map((a) => a.id), [mine.id]);
  const p = await visit({ cookie: user });
  await p.until(FORM);
  assert.doesNotMatch(await p.ev(`document.body.innerText`), /•••001|SIM-Lirunex-Real/);
  await p.close();
});

test("a member who opens another page meanwhile still gets the account", { skip }, async () => {
  const p = await visit({ cookie: user });
  await p.until(FORM);
  await p.click(".cloudflow .pickerbutton");
  await p.ev(`[...document.querySelectorAll('.cloudflow [role="option"]')].find((o) => o.querySelector(".servername").textContent === "SIM-Lirunex-Demo").click()`);
  await fill(p, { login: "5550001", pass: "sim-investor-A" });
  await press(p);
  await p.until(`/2\\/3/.test(document.querySelector(".step")?.innerText)`, 60000);
  await p.ev(`location.hash = "lessons"`);
  await p.until(`/•••001|001/.test(document.querySelector(".mt5chip")?.innerText)`, 60000);
  assert.equal(await p.ev("location.hash"), "#lessons", "nobody is moved to another page");
  await p.ev(`location.hash = "accounts"`);
  await p.until(`document.querySelectorAll(".mt5list .linkedaccount").length === 1`);
  await noTrace(p, "sim-investor-A");
  assert.deepEqual(p.errors, []);
  await p.close();
});

/** Accounts as the server would describe them, for what the simulator does not do by itself. */
const NOW = Date.now();
const fake = (id, more) => ({ id, broker: "Lirunex", server: "SIM-Lirunex-Demo", account: "•••" + id.slice(1), currency: "USD", real: false, simulated: true, provider: "self-hosted", live: true, status: "synced", error: null, lastSync: NOW - 6e5, nextSync: NOW + 3e5, sessionEnds: NOW + 36e5, snapshot: null, ...more });
const answer = (accounts) => ({ status: 200, body: { signedIn: true, name: "Owner", accounts, chosen: accounts[0]?.id ?? null } });
const cardOf = (id) => `.linkedaccount[data-account="${id}"]`;
const pill = (id) => `document.querySelector('${cardOf(id)} .statuspill').innerText.trim()`;

test("every status in its own words, a check mark only for what is verified (answer replaced)", { skip }, async () => {
  const off = { live: false, nextSync: null, sessionEnds: null };
  const cases = [
    // status, words, the three steps, message on top, buttons
    [{ status: "connecting", ...off, lastSync: null }, "Connecting", "wait,wait,off", false, "Manage account"],
    [{ status: "queued", lastSync: null, nextSync: null }, "Synchronizing", "ok,ok,wait", true, "Refresh,Manage account"],
    [{ status: "synchronizing" }, "Synchronizing", "ok,ok,wait", true, "Refresh,Manage account"],
    [{ status: "synced" }, "Synced", "ok,ok,ok", true, "Refresh,Manage account"],
    [{ status: "stale" }, "Stale data", "ok,ok,old", false, "Refresh,Manage account"],
    [{ status: "broker-error", error: "timeout" }, "Sync failed", "ok,ok,bad", false, "Refresh,Manage account"],
    [{ status: "reconnect", error: "session-expired", ...off }, "Session expired", "off,off,old", false, "Reconnect,Manage account"],
    [{ status: "reconnect", error: "replaced", ...off }, "Reconnection required", "off,off,old", false, "Reconnect,Manage account"],
    [{ status: "vps-offline", error: "worker-offline", ...off }, "Offline", "bad,off,old", false, "Reconnect,Manage account"],
    [{ status: "disconnected", ...off }, "Disconnected", "off,off,old", false, "Reconnect,Manage account"],
  ];
  const p = await visit({ cookie: owner }, { "/api/mt5/accounts": answer([fake("a101", cases[0][0])]) });
  for (const [more, words, steps, told, buttons] of cases) {
    await p.ev(`window.say = { "/api/mt5/accounts": ${JSON.stringify(answer([fake("a101", more)]))} }`);
    await p.until(`document.querySelector('${cardOf("a101")}') && ${pill("a101")} === ${JSON.stringify(words)} && ${STEPS} === "${steps}" && /Last successful sync\\s+${more.lastSync === null ? "—" : "\\d\\d"}/.test(document.querySelector('${cardOf("a101")}').innerText)`, 9000);
    assert.equal(await p.ev(`!!document.querySelector(".mt5banner")`), told, words + ": message");
    assert.equal(await p.ev(`[...document.querySelectorAll(".accountacts button")].slice(1).map((b) => b.textContent.trim()).join()`), buttons, words);
    const text = await p.ev(`document.querySelector('${cardOf("a101")}').innerText`);
    if (more.status === "broker-error") assert.match(text, /MT5 took too long to answer[\s\S]*The data of the last successful sync is kept/);
    if (more.status === "stale") assert.match(text, /may be out of date/);
  }
  // The website itself does not answer: what was received stays, and nothing is called connected.
  await p.ev(`window.say = { "/api/mt5/accounts": ${JSON.stringify(answer([fake("a101")]))} }`);
  await p.until(DONE, 9000);
  await p.ev(`window.say = { "/api/mt5/accounts": "offline" }`);
  await p.until(`${pill("a101")} === "Offline" && ${STEPS} === "off,off,old" && !document.querySelector(".mt5banner")`, 9000);
  assert.match(await p.ev(`document.querySelector(".mt5list").innerText`), /The website cannot be reached[\s\S]*received last/);
  await p.ev(`window.say = {}`);
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("two accounts: each button speaks of its own account, and slow or failed answers change nothing else (answer replaced)", { skip }, async () => {
  const [a, b] = [fake("a101"), fake("b202", { real: true, server: "SIM-Lirunex-Real", currency: "EUR" })];
  const list = answer([a, b]);
  const p = await visit({ cookie: owner }, { "/api/mt5/accounts": list });
  await p.until(`document.querySelectorAll(".linkedaccount").length === 2`);
  const say = (more) => p.ev(`window.say = ${JSON.stringify({ "/api/mt5/accounts": list, ...more })}`);
  const posts = (what) => p.ev(`sent.filter((s) => s.startsWith("/api/mt5/${what} "))`);

  // Refresh pressed twice while the server is slow: one request, for that account; the other card stays as it is.
  await say({ "/api/mt5/refresh": "hold" });
  await p.ev(`(() => { const b = document.querySelector('${cardOf("b202")} .refresh'); b.click(); b.click(); })()`);
  await p.until(`document.querySelector('${cardOf("b202")} .refresh').disabled`);
  assert.deepEqual(await posts("refresh"), ['/api/mt5/refresh {"account":"b202","month":""}']);
  assert.equal(await p.ev(`document.querySelector('${cardOf("a101")} .refresh').disabled`), false);
  await say({ "/api/mt5/refresh": { status: 200, body: { started: true, wait: 0, account: b } } });
  await p.until(`/Refresh \\(\\d+\\)/.test(document.querySelector('${cardOf("b202")} .refresh').textContent)`);
  assert.equal(await p.ev(`document.querySelector('${cardOf("a101")} .refresh').textContent.trim()`), "Refresh");

  // A press that fails: words on that card, nothing opens.
  await say({ "/api/mt5/choose": { status: 500, body: { error: "unavailable" } } });
  await p.click(cardOf("b202") + " .primary");
  await p.until(`/That did not work/.test(document.querySelector('${cardOf("b202")}').innerText)`);
  assert.equal(await p.ev(`location.hash + document.querySelectorAll('${cardOf("a101")} [role=alert]').length`), "#accounts0");

  // The calendar waits for the server to store the choice, and opens with that account, not with the one from before.
  await say({ "/api/mt5/choose": "hold", "/api/mt5/pnl": "hold", "/api/mt5/deals": "hold" });
  await p.click(cardOf("b202") + " .primary");
  await p.until(`document.querySelector('${cardOf("b202")} .primary').getAttribute("aria-busy") === "true" && document.querySelector('${cardOf("a101")} .primary').disabled`);
  await sleep(300);
  assert.equal(await p.ev("location.hash"), "#accounts", "not before the answer");
  await p.ev(`sent.length = 0`);
  await say({ "/api/mt5/choose": { status: 200, body: { chosen: true } }, "/api/mt5/pnl": "hold", "/api/mt5/deals": "hold" });
  await p.until(`location.hash.startsWith("#calendar") && /•••202/.test(document.querySelector(".mt5chip").innerText)`);
  await p.until(`sent.some((s) => /mt5\\/pnl/.test(s))`);
  assert.deepEqual((await p.ev("sent")).filter((s) => /pnl\?account=/.test(s) && !s.includes("account=b202")), [], "no figure of another account is asked for");

  // A member who leaves while the answer is on its way is not pulled back.
  await p.ev(`location.hash = "accounts"`);
  await say({ "/api/mt5/choose": "hold" });
  await p.until(`document.querySelectorAll(".linkedaccount").length === 2`);
  await p.click(cardOf("a101") + " .primary");
  await p.ev(`location.hash = "lessons"`);
  await p.until(`!document.querySelector(".linkedaccount")`);
  await say({ "/api/mt5/choose": { status: 200, body: { chosen: true } } });
  await p.until(`/•••101/.test(document.querySelector(".mt5chip").innerText)`);
  assert.equal(await p.ev("location.hash"), "#lessons");
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("only demo accounts: the filter Real says so, and Manage works with the keyboard (answer replaced)", { skip }, async () => {
  const p = await visit({ cookie: owner }, { "/api/mt5/accounts": answer([fake("a101"), fake("a303")]) });
  await p.until(`document.querySelectorAll(".linkedaccount").length === 2`);
  await p.click(".mt5listhead .segments button", "Real");
  await p.until(`/No real account is linked/.test(document.querySelector(".mt5list").innerText) && !document.querySelector(".linkedaccount, .syncsteps")`);
  assert.ok(await p.ev(`/Need help/.test(document.querySelector(".mt5side").innerText)`));
  await p.click(".mt5listhead .segments button", "All accounts");
  await p.until(`document.querySelectorAll(".linkedaccount").length === 2`);
  await p.ev(`(() => { const b = document.querySelector('${cardOf("a303")} .manage'); b.focus(); b.click(); })()`);
  await p.until(`/•••303/.test(document.querySelector("dialog[open]")?.innerText)`);
  await p.key("Escape");
  await p.until(`!document.querySelector("dialog[open]") && document.activeElement === document.querySelector('${cardOf("a303")} .manage')`);
  assert.equal((await p.ev("sent")).some((s) => /mt5\/(delete|disconnect)/.test(s)), false);
  await p.close();
});

/** Text that is hard to read against what lies behind it, wider than the window, or a control too small for a thumb. */
const LOOK = `(() => {
  const c = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const rgb = (x, over = [255, 255, 255]) => { c.clearRect(0, 0, 1, 1); c.fillStyle = "rgb(" + over + ")"; c.fillRect(0, 0, 1, 1); c.fillStyle = x; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3); };
  const light = (p) => p.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const behind = (e) => { const all = []; for (; e; e = e.parentElement) all.unshift(getComputedStyle(e).backgroundColor); return all.reduce((under, x) => rgb(x, under), [255, 255, 255]); };
  const out = [];
  for (const e of document.querySelectorAll(".mt5page *")) {
    if (e.closest("svg, :disabled, .onebroker") || !e.getClientRects().length || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    const back = behind(e), [a, b] = [light(rgb(getComputedStyle(e).color, back)), light(back)].sort((x, y) => y - x), ratio = (a + 0.05) / (b + 0.05);
    if (ratio < 4.5) out.push("contrast " + ratio.toFixed(2) + " " + e.className + " " + e.textContent.trim().slice(0, 30));
  }
  const root = document.querySelector(".scrollpage");
  if (root.scrollWidth > root.clientWidth) out.push("sideways " + (root.scrollWidth - root.clientWidth));
  for (const e of document.querySelectorAll(".mt5page *")) { const r = e.getBoundingClientRect(); if (r.width && r.right > innerWidth + 1) { out.push("wide " + e.tagName + "." + e.className); break; } }
  if (innerWidth < 600) for (const e of document.querySelectorAll(".mt5page :is(button, a, summary, input)")) { const r = (e.closest("label") ?? e).getBoundingClientRect(); if (r.width && (r.height < 40 || r.width < 40)) out.push("small " + e.textContent.trim().slice(0, 24) + " " + Math.round(r.width) + "x" + Math.round(r.height)); }
  return out;
})()`;
test("readable, inside the screen and large enough: three themes, two languages, five widths", { skip }, async () => {
  const who = { guest: "", member: await member(), owner };
  const jobs = Object.keys(who).flatMap((w) => ["light", "midnight", "emerald"].flatMap((theme) => ["en", "km"].map((lang) => [w, theme, lang])));
  const bad = [];
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      for (let job; (job = jobs.shift()); ) {
        const [w, theme, lang] = job;
        const p = await visit({ cookie: who[w], theme, lang });
        await p.until(w === "owner" ? `!!document.querySelector(".linkedaccount")` : FORM);
        await p.ev(`document.querySelectorAll(".mt5page details").forEach((d) => (d.open = true))`);
        for (const width of [360, 390, 768, 1024, 1440]) {
          await p.size(width);
          await p.until(`innerWidth === ${width}`);
          await sleep(260); // colours and unfolding come to rest
          for (const x of await p.ev(LOOK)) bad.push([w, theme, lang, width, x].join(" "));
          if (w !== "owner") continue;
          // The Manage dialog, and its question before removing, are held to the same.
          await p.ev(`document.querySelector(".manage").click()`);
          await sleep(320);
          for (const x of await p.ev(LOOK)) bad.push([w, theme, lang, width, "manage", x].join(" "));
          await p.ev(`document.querySelector(".manageacts .neg").click()`);
          await sleep(220);
          for (const x of await p.ev(LOOK)) bad.push([w, theme, lang, width, "remove", x].join(" "));
          await p.ev(`document.querySelector("dialog[open] .modalhead button").click()`);
        }
        if (p.errors.length) bad.push(job + ": " + p.errors);
        await p.close();
      }
    }),
  );
  assert.deepEqual(bad, []);
});

test("order on a phone, the picture below the form, and nothing moves when less motion is asked for", { skip }, async () => {
  const p = await visit({ cookie: await member(), width: 390, height: 844 });
  await p.until(FORM);
  const tops = await p.ev(`[".mt5head h2", ".onebroker", ".mt5types", ".cloudflow .pickerbutton", 'input[name="login"]', "#mt5-secret", ".mt5safe", ".mt5form button.primary", ".mt5help", ".mt5about"].map((s) => Math.round(document.querySelector(s).getBoundingClientRect().top))`);
  assert.deepEqual(tops, [...tops].sort((a, b) => a - b), "" + tops);
  await p.s("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await p.click(".mt5help > summary");
  assert.equal(await p.ev(`document.getAnimations().length`), 0);
  assert.equal(await p.ev(`document.querySelector(".mt5help").open && document.querySelectorAll(".mt5help details").length`), 6);
  await p.until(`/never/i.test(document.querySelector(".mt5help").innerText)`, 2000);
  await p.close();
});
