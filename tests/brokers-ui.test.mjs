// The Brokers page in a real browser: guest, member, administrator, the administrators' dialogs, sizes, languages, themes, movement.
// Production build with its own temporary database, MT5 switched off. The broker's website is never opened: a click is read, not followed.
// Answers that the website does not give by itself (away, slow, empty) are put in its place inside the browser; those tests say "answer replaced".
// Run: npm run build && npm run test:brokers-ui       ATC_SHOTS=<folder> also saves pictures
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, beforeEach, test } from "node:test";
import { chrome, launch, sleep } from "./browser.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const PORT = "3134";
const BASE = "http://127.0.0.1:" + PORT;
const LINK = "https://client.lirunextrd.com/auth/signup?partnerId=376601&affiliateId=82020"; // written out: lib/brokers.ts must keep giving exactly this
const dir = mkdtempSync(path.join(tmpdir(), "atc-brokers-ui-"));
const skip = chrome ? false : "Chrome or Edge is not installed (set ATC_CHROME)";
const SHOTS = process.env.ATC_SHOTS;
let site, browser, owner, member;

const form = (url, body) => fetch(BASE + url, { method: "POST", redirect: "manual", headers: { Origin: BASE, "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(body) });
const cookieOf = (r) => r.headers.get("set-cookie").split(";")[0];
const list = async (who = "") => (await fetch(BASE + "/api/brokers", { headers: who ? { Cookie: who } : {} })).json();
const send = (who, body) => fetch(BASE + "/api/brokers", { method: "POST", headers: { "Content-Type": "application/json", "X-Angkor": "broker-editor", ...(who ? { Cookie: who } : {}) }, body: JSON.stringify(body) });

/** window.say = { status, body } | "offline" | "hold" replaces the answer of /api/brokers. */
const SPY = `(() => {
  const real = window.fetch;
  window.fetch = async (u, o) => {
    if (!String(u).endsWith("/api/brokers")) return real(u, o);
    while (window.say === "hold") await new Promise((r) => setTimeout(r, 20));
    if (!window.say) return real(u, o);
    if (window.say === "offline") throw TypeError("Failed to fetch");
    return new Response(JSON.stringify(window.say.body), { status: window.say.status, headers: { "Content-Type": "application/json" } });
  };
})()`;
async function visit({ say = null, ...rest } = {}) {
  const p = await browser.page(BASE, { ...rest, hash: null });
  await p.s("Page.addScriptToEvaluateOnNewDocument", { source: `window.say = ${JSON.stringify(say)};` + SPY });
  await p.open("/#brokers");
  await p.until(`!!document.querySelector(".br-hero")`);
  return p;
}
const loaded = (p) => p.until(`!document.querySelector(".br-wait")`);
const shot = async (p, name) => {
  if (!SHOTS) return;
  mkdirSync(SHOTS, { recursive: true });
  await sleep(500);
  const { data } = await p.s("Page.captureScreenshot", { format: "webp", quality: 88 });
  writeFileSync(path.join(SHOTS, name + ".webp"), Buffer.from(data, "base64"));
};
const text = (p, selector) => p.ev(`document.querySelector(${JSON.stringify(selector)})?.innerText ?? ""`);
/** What a real press on a link would open; the press itself stops there, so nobody's website is visited. */
async function pressed(p, selector, name) {
  await p.ev(`(() => { window.opened = null; document.addEventListener("click", (e) => { const a = e.target.closest("a"); window.opened = a && [a.href, a.target, a.rel]; e.preventDefault(); }, { once: true, capture: true }) })()`);
  await p.click(selector, name);
  return p.until("window.opened");
}

before(async () => {
  if (skip) return;
  site = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", PORT, "-H", "127.0.0.1"], {
    cwd: ROOT,
    env: { ...process.env, ATC_DB_FILE: path.join(dir, "test.db"), ATC_LOCAL_AUTH: "1", ATC_ACCOUNTS: "1", ATC_MT5_SELFHOST: "", ATC_ECON_OFFLINE: "1", ATC_MAIL_OUTBOX: path.join(dir, "outbox") },
    stdio: "ignore",
  });
  for (const end = Date.now() + 40000; !(await list().catch(() => null)); await sleep(200)) if (Date.now() > end) throw Error("the site did not start");
  owner = cookieOf(await form("/signin-with-chatgpt", { as: "owner" }));
  member = cookieOf(await form("/account/register", { email: "brokers@example.test", name: "Member", password: "a-long-test-phrase-9", confirm: "a-long-test-phrase-9" }));
  browser = await launch();
});
// One published listing with the approved link, also after a test that stopped half way.
beforeEach(async () => {
  if (skip) return;
  for (const { id, updated } of (await list(owner)).brokers) await send(owner, { op: "remove", id, updated });
  assert.equal((await send(owner, { op: "save", name: "Lirunex", url: LINK, published: true })).status, 200);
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

test("guest and member: the approved texts, the exact referral link, no control of an administrator", { skip }, async () => {
  for (const [who, cookie] of [["guest", ""], ["member", member]]) {
    const p = await visit({ cookie });
    await loaded(p);
    const page = await text(p, ".brokers");
    for (const part of ["Lirunex", "Supported broker · MetaTrader 5", "Connect your Lirunex MT5 account to track your trade history and P&L.", "Create account", "Connect MT5", "Dlowfinancial may receive a commission if you register through this link.", "Getting started", "Open an account", "Register on the Lirunex website.", "Use your existing Real or Demo account.", "Track your P&L", "View your synced trade history and daily results in Dlowfinancial.", "Review the broker’s terms, fees and risks before registering.", "Visit broker website"]) assert.ok(page.includes(part), who + ": " + part);
    assert.doesNotMatch(page, /Manage|View as|Edit|Delete|Publish|Draft|Owner|Exness|XM|Pepperstone/, who);
    assert.equal(await p.ev(`document.querySelectorAll(".br-admin, .br-controls, .br-list, .br-owner").length`), 0, who);
    await p.until(`[...document.querySelectorAll(".br-hero img")].length === 2 && [...document.querySelectorAll(".br-hero img")].every((i) => i.complete && i.naturalWidth > 0)`);
    assert.equal(await p.ev(`document.querySelector(".br-logo").getAttribute("src")`), "/brokers/lirunex.webp");
    for (const [selector, name] of [[".br-buttons .primary", "Create account"], [".br-step", "Open an account"]]) assert.deepEqual(await pressed(p, selector, name), [LINK, "_blank", "noopener noreferrer nofollow sponsored"], who + ": " + name);
    assert.deepEqual(await pressed(p, ".br-bar a"), ["https://client.lirunextrd.com/", "_blank", "noopener noreferrer nofollow"]);
    assert.deepEqual(p.errors, []);
    await p.close();
  }
});

test("Connect MT5 and Track your P&L open the pages that exist", { skip }, async () => {
  const p = await visit({ cookie: member });
  for (const [selector, name, hash, title] of [[".br-buttons .outline", "Connect MT5", "#accounts", "MT5 accounts"], [".br-step", "Connect MT5", "#accounts", "MT5 accounts"], [".br-step", "Track your P&L", "#calendar", "P&L calendar"]]) {
    await p.ev(`location.hash = "brokers"`);
    await p.click(selector, name);
    await p.until(`location.hash === "${hash}" && document.querySelector(".topbar h1").textContent === "${title}"`);
  }
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("the server refuses every change by a guest or a member, and a request without the page's own header", { skip }, async () => {
  const [{ id, updated }] = (await list(owner)).brokers;
  const before = (await list()).brokers;
  for (const [who, status] of [["", 401], [member, 403], ["atc_session=forged.value", 401]])
    for (const body of [{ op: "save", name: "Lirunex", url: "https://evil.example/", published: true }, { op: "save", name: "Lirunex", url: "https://evil.example/", published: true, prior: { id, updated } }, { op: "hide", id, updated }, { op: "remove", id, updated }]) assert.equal((await send(who, body)).status, status, body.op);
  assert.equal((await fetch(BASE + "/api/brokers", { method: "POST", headers: { "Content-Type": "application/json", Cookie: owner }, body: JSON.stringify({ op: "remove", id, updated }) })).status, 403);
  assert.deepEqual((await list()).brokers, before);
  assert.deepEqual([(await list()).canManage, (await list(member)).canManage, (await list(owner)).canManage], [false, false, true]);
});

test("administrator: manage, edit, unpublish, publish again, and delete only after a question", { skip }, async () => {
  const p = await visit({ cookie: owner });
  await p.click(".br-admin button", "Manage broker");
  await p.until(`document.querySelector("dialog[open] h2")?.textContent === "Manage broker" && document.querySelectorAll("dialog[open] .br-controls").length === 1`);
  assert.match(await text(p, "dialog[open]"), /Lirunex[\s\S]*Published[\s\S]*Edit/);
  await shot(p, "admin-manage");
  await p.click("dialog[open] .br-text", "Edit");
  await p.until(`document.querySelector("dialog[open] h2")?.textContent === "Edit broker"`);
  assert.equal(await p.ev(`document.querySelector("dialog[open] input[inputmode=url]").value`), LINK);
  await p.type("dialog[open] textarea", "A description of the test.");
  await p.until(`/A description of the test/.test(document.querySelector("dialog[open] .br-sample").innerText)`);
  await shot(p, "admin-edit");
  await p.click("dialog[open] .primary", "Publish changes");
  // Back in the list, with the answer; the page behind it shows the new text.
  await p.until(`/Card published/.test(document.querySelector("dialog[open] .br-saved")?.textContent) && /A description of the test/.test(document.querySelector(".br-hero").innerText)`);
  assert.equal((await list()).brokers[0].description, "A description of the test.");

  await p.click('dialog[open] [title="Unpublish"]');
  await p.click("dialog[open] .primary", "Unpublish");
  await p.until(`/Card unpublished/.test(document.querySelector("dialog[open] .br-saved")?.textContent)`);
  assert.deepEqual((await list()).brokers, []);
  assert.equal(await text(p, ".br-draft"), "Draft");
  assert.equal(await p.ev(`!!document.querySelector(".br-buttons .primary")`), false, "a draft has no button to register");
  await p.click("dialog[open] .br-text", "Edit & publish");
  await p.click("dialog[open] .primary", "Publish");
  await p.until(`/Card published/.test(document.querySelector("dialog[open] .br-saved")?.textContent)`);
  assert.equal((await list()).brokers[0].url, LINK);

  await p.click('dialog[open] [title="Delete card"]');
  await p.until(`/Delete this card/.test(document.querySelector("dialog[open]").innerText)`);
  await p.click("dialog[open] .outline", "Cancel");
  await p.until(`document.querySelectorAll("dialog[open] .br-controls").length === 1`);
  assert.equal((await list()).brokers.length, 1, "asked first, nothing deleted");
  await p.key("Escape");
  await p.until(`!document.querySelector("dialog[open]")`);
  await p.until(`document.activeElement?.textContent.trim() === "Manage broker"`);
  await p.click(".br-admin button", "Manage broker");
  await p.click('dialog[open] [title="Delete card"]');
  await p.click("dialog[open] .primary", "Delete card");
  await p.until(`/Add Lirunex/.test(document.querySelector("dialog[open]").innerText)`);
  await p.click("dialog[open] .primary", "Add Lirunex");
  await p.until(`document.querySelector("dialog[open] input[inputmode=url]")?.value === ${JSON.stringify(LINK)}`);
  await p.type("dialog[open] input[name=broker]", "Another broker");
  await p.click("dialog[open] .primary", "Publish");
  await p.until(`/This page is for Lirunex only/.test(document.querySelector("dialog[open] [role=alert]")?.textContent)`);
  assert.deepEqual((await list(owner)).brokers, []);
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("View as visitor shows what a guest sees, and the way back", { skip }, async () => {
  const [a, g] = await Promise.all([visit({ cookie: owner }), visit()]);
  await Promise.all([loaded(a), loaded(g)]);
  assert.equal(await text(a, ".br-admin"), "Manage broker\nView as visitor");
  await a.click(".br-admin button", "View as visitor");
  await a.until(`document.querySelector(".br-admin").innerText.trim() === "Back to admin view"`);
  for (const part of [".br-hero", ".br-page > section", ".br-bar"]) assert.equal(await text(a, part), await text(g, part));
  await a.click(".br-admin button", "Back to admin view");
  await a.until(`/Manage broker/.test(document.querySelector(".br-admin").innerText)`);
  // A draft is not shown in the visitors' view.
  const [{ id, updated }] = (await list(owner)).brokers;
  await send(owner, { op: "hide", id, updated });
  await a.open("/?again#brokers");
  await a.until(`!!document.querySelector(".br-draft")`);
  await a.click(".br-admin button", "View as visitor");
  await a.until(`!document.querySelector(".br-draft") && /available here soon/.test(document.querySelector(".br-note").innerText)`);
  await Promise.all([a.close(), g.close()]);
});

test("while loading, with nothing published and when the website is away (answer replaced)", { skip }, async () => {
  const p = await visit({ say: "hold" });
  assert.equal(await p.ev(`document.querySelector(".br-wait").getAttribute("aria-label") + document.querySelectorAll('.brokers a[href*="signup"]').length`), "Loading…0");
  const top = `document.querySelector(".br-buttons .outline").getBoundingClientRect().x`;
  const x = await p.ev(top);
  await p.ev(`window.say = null`);
  await loaded(p);
  assert.equal(await p.ev(top), x, "nothing jumps when the link arrives");
  await p.close();

  const none = await visit({ say: { status: 200, body: { brokers: [], canManage: false, hasPersonalLinks: false } } });
  await none.until(`/The registration link will be available here soon/.test(document.querySelector(".br-note").innerText)`);
  assert.equal(await none.ev(`document.querySelectorAll('.brokers a[href*="signup"]').length`), 0);
  assert.equal(await none.ev(`document.querySelectorAll("a.br-step").length`), 2);
  await none.close();

  const away = await visit({ say: "offline" });
  await away.until(`/Unable to load/.test(document.querySelector(".br-note[role=alert]")?.innerText)`);
  await away.ev(`window.say = null`);
  await away.click(".br-note button", "Retry");
  await away.until(`!!document.querySelector('.br-buttons a[href*="signup"]') && !document.querySelector("[role=alert]")`);
  await away.close();
});

/** Every size in one language and theme: nothing sticks out, three equal cards, what a thumb must hit is large enough. */
const SIZES = [[360, 780], [390, 844], [430, 932], [768, 1024], [1024, 768], [1440, 900], [1672, 941], [1920, 1080]];
for (const [lang, theme] of [["en", "light"], ["km", "light"], ["en", "midnight"], ["km", "midnight"], ["en", "emerald"]])
  test(`eight sizes, ${lang}, ${theme}`, { skip }, async () => {
    const p = await visit({ cookie: owner, lang, theme });
    await loaded(p);
    assert.equal(await p.ev(`document.querySelector(".app").dataset.theme`), theme);
    if (lang === "km") for (const part of ["Broker ដែលគាំទ្រ", "បង្កើតគណនី", "ភ្ជាប់ MT5", "ចាប់ផ្ដើម", "គ្រប់គ្រង Broker", "ចូលមើលគេហទំព័រ Broker"]) assert.ok((await text(p, ".brokers")).includes(part), part);
    for (const [w, h] of SIZES) {
      await p.size(w, h);
      await p.still(".br-bar");
      const at = `${w} ${lang} ${theme}`;
      const m = await p.ev(`(() => {
        const r = (s) => [...document.querySelectorAll(s)].map((e) => { const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: b.right, b: b.bottom } });
        const page = document.querySelector(".scrollpage");
        return { over: page.scrollWidth - page.clientWidth, out: [...document.querySelectorAll(".brokers *")].filter((e) => !e.closest(".br-hidden") && e.getBoundingClientRect().right > innerWidth + 1).map((e) => e.className), cut: [...document.querySelectorAll(".brokers :is(a, button, p, h2, b)")].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline").map((e) => e.textContent), cards: r(".br-step"), tiles: r(".br-tile"), cta: r(".br-buttons > *"), hero: r(".br-hero")[0], art: r(".br-art")[0], text: r(".br-profile")[0], small: r(".brokers :is(a, button)").filter((b) => b.h < 44) };
      })()`);
      assert.deepEqual([m.over, m.out, m.cut, m.small], [0, [], [], []], at);
      assert.equal(new Set(m.cards.map((c) => c.w)).size, 1, at + ": equal width");
      if (w >= 768) {
        assert.equal(new Set(m.cards.map((c) => c.y + "/" + c.h)).size, 1, at + ": three in a row, equal height");
        assert.ok(m.art.x >= m.text.r - 1, at + ": picture on the right");
      } else {
        assert.equal(new Set(m.cards.map((c) => c.x)).size, 1, at + ": cards below each other");
        assert.ok(m.art.y >= m.text.b - 1, at + ": picture below the text");
        for (const b of m.cta) assert.equal(b.w, m.text.w, at + ": buttons over the whole width");
      }
      if (["en light", "km light", "en midnight"].includes(lang + " " + theme) && [390, 768, 1440, 1672].includes(w)) {
        if (w < 1000) await p.size(w, await p.ev(`(() => { const s = document.querySelector(".scrollpage"); return innerHeight + s.scrollHeight - s.clientHeight })()`));
        await shot(p, `admin-${lang}-${theme}-${w}`);
      }
    }
    assert.deepEqual(p.errors, []);
    await p.close();
  });

test("movement: the approved durations, a visible focus, and none at all for people who ask for less", { skip }, async () => {
  const p = await visit();
  await loaded(p);
  const times = (s) => p.ev(`(() => { const c = getComputedStyle(document.querySelector("${s}")), t = c.transitionDuration.split(", "); return Object.fromEntries(c.transitionProperty.split(", ").map((k, i) => [k, t[i % t.length]])) })()`);
  const button = await times(".br-buttons .primary");
  assert.deepEqual([button["background-color"], button["box-shadow"], button.scale], ["0.15s", "0.15s", "0.1s"]);
  const card = await times(".br-step");
  assert.deepEqual([card.translate, card["box-shadow"], card.scale], ["0.18s", "0.18s", "0.1s"]);
  const box = await p.ev(`(() => { const r = document.querySelector(".br-step").getBoundingClientRect(); return { x: r.x + 40, y: r.y + 40 } })()`);
  await p.s("Input.dispatchMouseEvent", { type: "mouseMoved", ...box });
  await p.until(`getComputedStyle(document.querySelector(".br-step")).translate === "0px -2px"`);
  // The Tab key goes through the page in its order, and each stop can be seen.
  await p.ev(`document.querySelector(".brokers").setAttribute("tabindex", "-1"); document.querySelector(".brokers").focus()`);
  const stops = [];
  for (let i = 0; i < 6; i++) {
    await p.key("Tab");
    stops.push(await p.ev(`(() => { const c = getComputedStyle(document.activeElement); return document.activeElement.innerText.split("\\n")[0].replace(/ \\(opens.*/, "") + "|" + c.outlineStyle + c.outlineWidth })()`));
  }
  assert.deepEqual(stops, ["Create account", "Connect MT5", "Open an account", "Connect MT5", "Track your P&L", "Visit broker website"].map((s) => s + "|solid2px"));
  await p.s("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await p.until(`getComputedStyle(document.querySelector(".br-step")).transitionProperty === "none" || getComputedStyle(document.querySelector(".br-step")).transitionDuration === "0s"`);
  assert.equal(await p.ev(`getComputedStyle(document.querySelector(".brokers")).animationName`), "none");
  await p.close();
});
