// The screens in a real browser: production build + simulated MT5 connector + headless Chrome or Edge.
// Invented accounts, its own temporary database, no feed from outside. A pass here is NOT evidence of a broker connection.
// Run: npm run build && npm run test:ui
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { chrome, launch, sleep } from "./browser.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const PORT = "3108";
const BASE = "http://127.0.0.1:" + PORT;
const PAGES = ["dashboard", "chart", "news", "economy", "calendar", "history", "analytics", "accounts", "lessons", "brokers", "settings", "credits"];
const WIDTHS = [360, 390, 430, 768, 1024, 1440];
const dir = mkdtempSync(path.join(tmpdir(), "atc-ui-site-"));
const skip = chrome ? false : "Chrome or Edge is not installed (set ATC_CHROME)";
let site;
let browser;
let logs = "";
let owner = "";

/** Anything wider than the window that nothing scrolls or clips (a control may not be clipped either), plus the page itself moving sideways. */
const SIDEWAYS = `(() => {
  const root = document.querySelector(".scrollpage") || document.documentElement;
  const loose = [...document.querySelectorAll("body *")].filter((e) => {
    const r = e.getBoundingClientRect();
    if (!r.width || !r.height || r.right <= innerWidth + 1 || e.closest("svg, iframe, .quiet")) return false;
    for (let p = e.parentElement; p && !p.matches(".scrollpage, .app, body"); p = p.parentElement) if ((e.matches("button, a, input, select") ? /auto|scroll/ : /auto|scroll|hidden|clip/).test(getComputedStyle(p).overflowX)) return false;
    return getComputedStyle(e).visibility !== "hidden";
  });
  return [root.scrollWidth > root.clientWidth ? "page " + (root.scrollWidth - root.clientWidth) : "", ...loose.slice(0, 3).map((e) => e.tagName + "." + e.className)].filter(Boolean);
})()`;
/** Buttons and links a thumb has to hit that are smaller than 40 px in one direction. Links inside a sentence and TradingView's own credit line do not count.
 *  The native chart's own tool rows are 33 to 36 px high on a phone, so that the candles keep their room; they do not count either. */
const SMALL = `[...document.querySelectorAll(".content button, .content a, .topbar button, .topbar a, .tabbar button, .tabbar a")].filter((e) => {
  const r = (e.closest(".lncard h3") ? e.closest(".lncard") : e).getBoundingClientRect(); // the link of a lesson covers its whole card
  return r.width && r.height && !e.closest("p, .quiet, .tvlink, .native") && (r.height < 40 || r.width < 24) && getComputedStyle(e).visibility !== "hidden";
}).map((e) => (e.getAttribute("aria-label") || e.textContent).trim().slice(0, 24) + " " + Math.round(e.getBoundingClientRect().width) + "x" + Math.round(e.getBoundingClientRect().height))`;

const form = (url, body) => fetch(BASE + url, { method: "POST", redirect: "manual", headers: { Origin: BASE, "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(body) });
const at = (p, route) => p.until(`location.hash.startsWith("#${route}")`);

before(async () => {
  if (skip) return;
  site = spawn(process.execPath, [path.join(ROOT, "scripts/mt5-simulated.mjs")], { cwd: ROOT, env: { ...process.env, ATC_SIM_DIR: dir, ATC_SIM_PORT: PORT, ATC_ECON_OFFLINE: "1" }, stdio: ["ignore", "pipe", "pipe", "ipc"] });
  for (const s of [site.stdout, site.stderr]) s.on("data", (d) => (logs += d));
  const ready = async () => (await (await fetch(BASE + "/api/mt5/config", { headers: { Cookie: owner } })).json()).ready;
  for (const end = Date.now() + 60000; ; await sleep(200)) {
    if (await ready().catch(() => false)) break;
    if (Date.now() > end) throw Error("the site did not start\n" + logs);
  }
  owner = (await form("/signin-with-chatgpt", { as: "owner" })).headers.get("set-cookie").split(";")[0];
  browser = await launch();
});
after(async () => {
  await browser?.close();
  if (site) {
    const gone = new Promise((r) => site.once("exit", r));
    site.disconnect(); // the script stops the site and the connector, then itself
    await Promise.race([gone, sleep(8000)]);
  }
  for (let i = 0; i < 20; i++) {
    try {
      return rmSync(dir, { recursive: true, force: true });
    } catch {
      await sleep(250); // Windows lets go of the database a moment after the program ends
    }
  }
});

test("a visitor can open every page from the menu, and the active page is marked", { skip }, async () => {
  const p = await browser.page(BASE);
  for (const r of PAGES.filter((r) => !["history", "analytics", "credits"].includes(r))) {
    await p.click(`.sidebar a[href="#${r}"]`);
    await p.until(`document.querySelector('.sidebar a[href="#${r}"]').getAttribute("aria-current") === "page"`);
    assert.equal(await p.ev(`document.querySelectorAll('.sidebar [aria-current="page"]').length`), 1, r);
    // The MT5 accounts page is open to a visitor too: the sign-in is offered in the form, and nothing can be typed before it.
    if (r === "accounts") await p.until(`document.querySelector(".mt5guest button")?.textContent.trim() === "Sign in to the website" && document.querySelector('input[name="login"]').disabled`);
    await p.until(`!document.querySelector("dialog[open]")`);
  }
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("addresses from before the redesign still open the right page", { skip }, async () => {
  const p = await browser.page(BASE, { hash: "tradingview" });
  await p.until(`document.querySelector('.sidebar a[href="#chart"]').getAttribute("aria-current") === "page"`);
  for (const [hash, title] of [["calendar", "P&L calendar"], ["news", "Market news"], ["lessons", "Academy"], ["brokers", "Brokers"], ["nothing-here", "Dashboard"]]) {
    await p.ev(`location.hash = "${hash}"`);
    await p.until(`document.querySelector(".topbar h1").textContent.trim() === "${title}"`);
  }
  await p.close();
});

test("the sidebar folds, stays folded, and its links keep a name", { skip }, async () => {
  const p = await browser.page(BASE);
  const wide = () => p.ev(`document.querySelector(".sidebar").offsetWidth`);
  const open = await wide();
  await p.click(".collapse");
  await p.until(`document.querySelector(".sidebar").offsetWidth < ${open / 2}`);
  assert.ok(await p.ev(`[...document.querySelectorAll(".sidebar a")].every((a) => a.title)`));
  await p.open("/?again#news");
  await p.until(`document.querySelector(".sidebar").offsetWidth < ${open / 2}`);
  await p.close();
});

test("the logo and the two-coloured name: menu open and folded, tablet, phones, dark, and the account pages", { skip }, async () => {
  const LOOK = `(() => { const box = (e) => { const r = e?.getClientRects()[0]; return r ? { l: r.left, r: r.right, w: Math.round(r.width), h: Math.round(r.height), y: r.top + r.height / 2 } : null; };
    const link = document.querySelector(".brand, .name"), img = link.querySelector("img"), name = link.querySelector("b, span"), c = getComputedStyle(name);
    return { logo: box(img), name: box(name), loaded: img.naturalWidth > 0, text: name.textContent, shown: c.opacity === "1", size: c.fontSize, weight: c.fontWeight, space: c.letterSpacing, outfit: c.fontFamily.startsWith("Outfit"),
      colours: [c.color, getComputedStyle(name.firstElementChild).color], fold: box(document.querySelector(".collapse")),
      next: box([...document.querySelectorAll(".topbar button, .top button, .tools summary")].find((e) => e.getClientRects().length)),
      small: [...document.querySelectorAll(".topbar button, .topbar a")].map(box).filter((b) => b && b.w < 42).length, icon: document.querySelector('link[rel="icon"]').getAttribute("href") }; })()`;
  const LIGHT = ["rgb(15, 23, 42)", "rgb(0, 135, 127)"];
  const DARK = ["rgb(248, 250, 252)", "rgb(45, 212, 191)"];
  const look = async (p) => {
    await p.until("document.fonts.ready.then(() => document.fonts.check('700 22px Outfit')) && document.querySelector('.brand img, .name img').complete");
    const v = await p.ev(LOOK);
    assert.ok(v.loaded && v.outfit, "the logo and the font are there");
    assert.equal(v.text, "Dlowfinancial");
    assert.ok(Math.abs(v.logo.y - v.name.y) < 1, "on one line");
    assert.equal(v.icon, "/brand/icon-32.png");
    return v;
  };
  const p = await browser.page(BASE);
  const open = await look(p);
  assert.deepEqual([open.logo.w, open.logo.h, open.size, open.weight, open.space, open.colours], [36, 36, "22px", "700", "-0.5px", LIGHT]);
  assert.equal(Math.round(open.name.l - open.logo.r), 10);
  assert.ok(open.name.r + 8 < open.fold.l, "clear of the fold button");
  await p.click(".collapse");
  await p.still(".brand");
  const folded = await look(p);
  assert.deepEqual([folded.shown, folded.logo], [false, open.logo], "only the logo, in its place");
  await p.close();
  for (const [width, lang, theme] of [[900, "en", "light"], [390, "km", "light"], [360, "en", "midnight"], [360, "km", "emerald"], [320, "en", "light"], [320, "km", "light"]]) {
    const q = await browser.page(BASE, { width, lang, theme });
    await q.until(`document.querySelector(".app").dataset.theme === "${theme}"`);
    const v = await look(q);
    const at = [width, lang, theme].join(" ");
    assert.equal(v.shown, width < 761, at);
    assert.deepEqual(v.colours, theme === "light" ? LIGHT : DARK, at);
    assert.equal(v.logo.w, width < 761 ? 32 : 36, at);
    if (width < 761) assert.ok(v.name.r <= v.next.l && v.small === 0, at + ": the buttons beside the name keep their size");
    if (width >= 360 && width < 761) assert.equal(v.size, "22px", at);
    await q.close();
  }
  // The sign-in and register pages show the name on the navy part, in the colours for dark, and on a phone above the form.
  for (const [url, theme, width, colours, logo] of [["/account/login", "light", 1440, DARK, 44], ["/account/register", "midnight", 1440, DARK, 44], ["/account/login", "light", 390, LIGHT, 36], ["/account/register", "midnight", 360, DARK, 36], ["/account/forgot", "light", 1440, LIGHT, 36], ["/admin/login", "emerald", 360, DARK, 32]]) {
    const q = await browser.page(BASE, { width, hash: null, cookie: "atc_theme=" + theme });
    await q.open(url);
    const v = await look(q);
    assert.deepEqual([v.colours, v.logo.w, v.size], [colours, logo, "22px"], url);
    assert.ok(v.name.r <= v.next.l, url);
    await q.close();
  }
});

test("register, see the profile, sign out, sign in again", { skip }, async () => {
  const p = await browser.page(BASE, { hash: null });
  const email = "ui-member@example.test";
  const pass = "a-long-test-phrase-9";
  await p.open("/account/register");
  assert.deepEqual(await p.ev(SIDEWAYS), []);
  await p.type('input[name="name"]', "UI Member");
  await p.type('input[name="email"]', email);
  await p.type('input[name="password"]', pass);
  await p.type('input[name="confirm"]', pass);
  await p.click(".go");
  await p.until(`!!document.querySelector(".app .content")`);
  await p.open("/account");
  await p.until(`document.querySelector(".ac-who h2 span")?.textContent === "UI Member"`);
  assert.equal(await p.ev(`document.querySelector(".ac-role").textContent`), "USER");
  // Settings show who is signed in, the role and the way out; a user gets no admin entry.
  await p.open("/#settings");
  await p.until(`/Role: User/.test(document.querySelector(".settings")?.innerText)`);
  const account = await p.ev(`document.querySelector(".settings").innerText`);
  for (const text of ["UI Member", email, "Sign out"]) assert.ok(account.includes(text), text);
  assert.doesNotMatch(account, /Admin/);
  await p.open("/account");
  await p.click(".ac-out", "Sign out");
  // My account is a page of the app too: only the address tells that the sign-out has been answered.
  await p.until(`location.pathname === "/" && !!document.querySelector(".app .content")`);
  await p.open("/account/login");
  await p.type('input[name="email"]', email);
  await p.type('input[name="password"]', "not-the-password");
  await p.click(".go");
  await p.until(`!!document.querySelector('[role="alert"]')`);
  await p.type('input[name="email"]', email);
  await p.type('input[name="password"]', pass);
  await p.click(".go");
  await p.until(`!!document.querySelector(".app .content")`);
  await p.open("/account");
  await p.until(`document.querySelector(".ac-who h2 span")?.textContent === "UI Member"`);
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("the language and the theme are kept, also on the account pages", { skip }, async () => {
  const p = await browser.page(BASE, { hash: "settings" });
  await p.click(".themeChoice", "Midnight Blue");
  await p.until(`document.querySelector(".app").dataset.theme === "midnight"`);
  await p.click(".topbar .lang");
  await p.until(`document.documentElement.lang === "km" || document.querySelector(".app").classList.contains("kh")`);
  await p.until(`/atc_lang=km/.test(document.cookie) && /atc_theme=midnight/.test(document.cookie)`);
  await p.open("/account/login");
  assert.equal(await p.ev(`document.body.className`), "km");
  assert.equal(await p.ev(`document.querySelector("h1").innerText.trim()`), "សូមស្វាគមន៍ការត្រឡប់មកវិញ");
  assert.equal(await p.ev(`getComputedStyle(document.body).colorScheme`), "dark");
  await p.click(".lang summary");
  await p.click(".lang button", "English");
  await p.until(`document.body.className === "en"`);
  assert.ok((await p.ev("location.href")).endsWith("/account/login"), "back on the same page");
  await p.close();
});

test("the connect form: Lirunex is fixed, Real and Demo show their own servers, no other broker is named", { skip }, async () => {
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const p = await browser.page(BASE, { cookie: owner, hash: "accounts", width, height });
    await p.until(`!!document.querySelector(".onebroker img")?.naturalWidth`);
    assert.equal(await p.ev(`document.querySelector(".onebroker img").getAttribute("src") + "|" + document.querySelector(".onebroker img").alt`), "/brokers/lirunex.webp|Lirunex");
    const names = `[...document.querySelectorAll('.cloudflow [role="option"]')].map((o) => o.querySelector("span").textContent.trim()).sort()`;
    await p.click(".cloudflow .pickerbutton");
    await p.until(`document.querySelectorAll('.cloudflow [role="option"]').length === 2`);
    assert.deepEqual(await p.ev(names), ["SIM-Lirunex-Demo", "SIM-Lirunex-Demo2"]);
    await p.key("Escape");
    await p.click('[role="radio"]', "Real");
    await p.click(".cloudflow .pickerbutton");
    await p.until(`document.querySelectorAll('.cloudflow [role="option"]').length === 1`);
    assert.deepEqual(await p.ev(names), ["SIM-Lirunex-Real"]);
    await p.key("Escape");
    assert.equal(await p.ev(`!!document.querySelector('input[name="login"], input[type="password"]')`), false, "real accounts stay locked");
    await p.click('[role="radio"]', "Demo");
    const page = await p.ev(`document.querySelector(".accountpage").innerText`);
    assert.doesNotMatch(page, /Exness|XM|IC Markets|CXM|Pepperstone|FP Markets|Windows Bridge/);
    assert.deepEqual(await p.ev(`[...document.querySelectorAll(".accountpage .pickerbutton")].map((b) => b.getAttribute("aria-label").split(":")[0]).concat([...document.querySelectorAll(".accountpage .ways")].map(() => "ways"))`), ["Trading server"], "one list, and it is not a Broker list");
    assert.ok(await p.ev(`document.documentElement.scrollWidth <= innerWidth`), width + " px: nothing sticks out");
    assert.deepEqual(p.errors, []);
    await p.close();
  }
});

test("connect a simulated MT5 account in the form, then read its P&L", { skip }, async () => {
  const p = await browser.page(BASE, { cookie: owner, hash: "accounts" });
  await p.click('[role="radio"]', "Demo");
  await p.click(".cloudflow .pickerbutton");
  await p.click('[role="option"]', "SIM-Lirunex-Demo2");
  await p.type('input[name="login"]', "5550001");
  await p.type('input[type="password"]', "sim-investor-B");
  // While it connects: bars for the steps of the server, and no field that looks wrong (the password is emptied on purpose).
  await p.ev(`(() => { window.steps = new Set(); window.reds = 0; const e = document.createElement("i"); e.style.color = "var(--down)"; document.querySelector(".app").append(e); const red = getComputedStyle(e).color; e.remove(); (function look() { const b = document.querySelectorAll(".steps i"); if (b.length) steps.add([...b].map((x) => x.className || "-").join(" ")); document.querySelectorAll(".cloudflow input").forEach((x) => getComputedStyle(x).borderTopColor === red && reds++); requestAnimationFrame(look) })() })()`);
  await p.click("button", "Connect Account");
  // The page says what the server reported; the calendar opens when the member asks for it.
  await p.until(`/Investor access confirmed/.test(document.querySelector(".syncpanel")?.innerText)`);
  await p.click(".linkedaccount button", "View P&L calendar");
  await at(p, "calendar");
  const steps = await p.ev("[...steps]");
  assert.ok(steps.length && steps.every((x) => ["now - -", "done now -", "done done done"].includes(x)), "" + steps);
  assert.equal(await p.ev("reds"), 0);
  await p.until(`!!document.querySelector(".mt5chip")`);
  assert.match(await p.ev(`document.querySelector(".topbar").innerText`), /001[\s\S]*DEMO/);

  await p.ev(`location.hash = "calendar/2026-12-08"`);
  await p.until(`document.querySelector(".day.picked b")?.textContent === "+19.75"`);
  assert.match(await p.ev(`document.querySelector(".daynet").innerText`), /\+19\.75/);
  assert.equal(await p.ev(`document.querySelectorAll(".day.win").length + "/" + document.querySelectorAll(".day.loss").length`), "1/1");
  assert.match(await p.ev(`document.querySelector(".stats").innerText`), /\+16\.50/);
  assert.match(await p.ev(`document.body.innerText`), /SIMULATED/, "simulated data says so");

  await p.click('.subtabs a[href="#history"]');
  await p.until(`document.querySelectorAll("tbody tr").length === 3`);
  await p.click(".tradebar button", "Loss");
  await p.until(`[...document.querySelectorAll("tbody tr")].every((r) => r.lastElementChild.textContent.startsWith("-"))`);
  await p.click(".tradebar button", "All");
  await p.type('.tradebar input[type="search"]', "sell");
  await p.until(`document.querySelectorAll("tbody tr").length === 1 && /SELL/.test(document.querySelector("tbody tr").textContent)`);

  await p.click('.subtabs a[href="#analytics"]');
  await p.until(`document.querySelectorAll(".figuregroup").length >= 4`);
  assert.match(await p.ev(`document.querySelector(".figuregrid").innerText`), /\+16\.50/);

  await p.click(".acct button", "Refresh");
  await p.until(`/Refresh \\(\\d+\\)/.test(document.querySelector(".acct .refresh").textContent)`);
  assert.deepEqual(p.errors, []);
  await p.close();
});

/** The four cards: colour, label and value with its unit. */
const CARDS = `[...document.querySelectorAll(".metric")].map((m) => [m.dataset.color, m.querySelector(":scope > small").textContent, m.querySelector("b").innerText.replace(/\\s+/g, " ").trim()].join("|"))`;
const HERE = new Date(Date.now() + 252e5).toISOString().slice(0, 7); // this month in Cambodia
const monthBefore = (n) => new Date(Date.UTC(+HERE.slice(0, 4), +HERE.slice(5) - 1 - n, 1)).toISOString().slice(0, 7);

test("the P&L cards take their colour and icon from the real result, in every period and account", { skip }, async () => {
  const fields = new URLSearchParams({ email: "cards@example.test", name: "Cards", password: "a-long-test-phrase-9", confirm: "a-long-test-phrase-9" });
  const r = await fetch(BASE + "/account/register", { method: "POST", redirect: "manual", headers: { Origin: BASE, "Content-Type": "application/x-www-form-urlencoded" }, body: fields });
  const cookie = r.headers.get("set-cookie").split(";")[0];
  // This month ends above zero, the month before below zero, the one before that has nothing.
  for (const [id, date, amount] of [["a", HERE + "-01", 120], ["b", HERE + "-01", -20], ["c", monthBefore(1) + "-10", -75.5]]) {
    const put = await fetch(BASE + "/api/entries", { method: "POST", headers: { Cookie: cookie, Origin: BASE, "Content-Type": "application/json", "x-angkor": "editor" }, body: JSON.stringify({ id, kind: "trade", title: "test", date, amount, currency: "USD" }) });
    assert.equal(put.status, 200);
  }
  const p = await browser.page(BASE, { cookie, hash: "calendar" });
  const icon = `document.querySelector(".metricicon svg").getAttribute("class")`;
  await p.until(`/\\+100\\.00/.test(document.querySelector(".stats").innerText)`);
  assert.deepEqual(await p.ev(CARDS), ["positive|Monthly Net P&L|+100.00 USD", "purple|Win Rate|50%", "blue|Total Trades|2", "amber|Profit Factor|6"]);
  assert.match(await p.ev(icon), /trending-up(?!-down)/);
  await p.click('button[aria-label="Previous month"]');
  await p.until(`/-75\\.50/.test(document.querySelector(".stats").innerText)`);
  assert.deepEqual(await p.ev(CARDS), ["negative|Monthly Net P&L|-75.50 USD", "purple|Win Rate|0%", "blue|Total Trades|1", "amber|Profit Factor|0"]);
  assert.match(await p.ev(icon), /trending-down/);
  await p.click('button[aria-label="Previous month"]');
  await p.until(`/0\\.00/.test(document.querySelector(".metric b").innerText) && document.querySelector(".metric").dataset.color === "neutral"`);
  assert.deepEqual(await p.ev(CARDS), ["neutral|Monthly Net P&L|0.00 USD", "purple|Win Rate|—", "blue|Total Trades|0", "amber|Profit Factor|—"]);
  assert.match(await p.ev(icon), /trending-up-down/);
  await p.click(".segments button", "USC");
  await p.until(`/USC/.test(document.querySelector(".metric b").innerText)`);
  assert.deepEqual(p.errors, []);
  await p.close();

  // The simulated MT5 account of the test before, its periods, and the change to the journal and back.
  const q = await browser.page(BASE, { cookie: owner, hash: "calendar/2026-12-08" });
  await q.until(`/\\+16\\.50/.test(document.querySelector(".stats").innerText) && !document.querySelector(".metricwait")`);
  const month = await q.ev(CARDS);
  assert.deepEqual([month[0], month[1].split("|")[1], month[2].split("|")[1]], ["positive|Monthly Net P&L|+16.50 USD", "Win Rate", "Total Trades"]);
  const figures = await (await fetch(BASE + "/api/mt5/accounts", { headers: { Cookie: owner } })).json();
  const id = figures.accounts.find((a) => a.provider === "self-hosted").id;
  const { pnl } = await (await fetch(BASE + "/api/mt5/pnl?account=" + id + "&from=2026-12-01&to=2026-12-31", { headers: { Cookie: owner } })).json();
  assert.deepEqual(month.slice(1).map((x) => x.split("|")[2]), [pnl.totals.winRate + "%", String(pnl.totals.trades), String(pnl.totals.profitFactor)], "the server's own figures");
  await q.click(".period button", "Year");
  await q.until(`document.querySelector(".metric > small").textContent === "Yearly Net P&L" && /\\+16\\.50/.test(document.querySelector(".metric b").innerText)`);
  await q.click(".period button", "Range");
  await q.until(`document.querySelector(".metric > small").textContent === "Net P&L for this range" && !document.querySelector(".metric[data-empty]")`);
  await q.click(".period button", "Month");
  await q.click(".pickerbutton");
  await q.click('[role="option"]', "Manual journal");
  await q.until(`!!document.querySelector('.acct .segments[aria-label="Currency"]') && document.querySelectorAll(".metric b")[2].innerText === "0"`);
  await q.click(".pickerbutton");
  await q.click('[role="option"]', "SIM-Lirunex-Demo2");
  await q.until(`/\\+16\\.50/.test(document.querySelector(".stats").innerText)`);
  await q.click(".topbar .lang");
  await q.until(`document.querySelector(".metric > small").textContent === "ចំណេញខាតប្រចាំខែ"`);
  assert.deepEqual(await q.ev(`[...document.querySelectorAll(".metric > small")].map((x) => x.textContent)`), ["ចំណេញខាតប្រចាំខែ", "អត្រាឈ្នះ", "ការជួញដូរសរុប", "Profit Factor"]);
  assert.deepEqual(q.errors, []);
  await q.close();
});

test("the P&L cards: a loading bar while waiting, a dash after a failure, four, two or one beside each other, nothing cut off", { skip }, async () => {
  const p = await browser.page(BASE, { cookie: owner, hash: null });
  // The answers for the figures are held back, then refused, then let through.
  await p.s("Page.addScriptToEvaluateOnNewDocument", {
    source: `window.gate = "hold"; const real = window.fetch; window.fetch = async (u, o) => {
      if (/mt5\\/(pnl|cloud|deals)|deals\\?/.test(String(u))) { while (window.gate === "hold") await new Promise((r) => setTimeout(r, 30)); if (window.gate === "fail") throw TypeError("offline"); }
      return real(u, o);
    };`,
  });
  await p.open("/#calendar/2026-12-08");
  await p.until(`document.querySelectorAll(".metricwait").length === 4`);
  assert.equal(await p.ev(`document.querySelector(".metric").dataset.color + document.querySelectorAll('.metric[aria-busy="true"] [aria-label]').length`), "neutral4");
  assert.doesNotMatch(await p.ev(`document.querySelector(".stats").innerText`), /\d/, "no figure before there is one");
  const high = `Math.round(document.querySelector(".metric").getBoundingClientRect().height)`;
  const before = await p.ev(high);
  await p.ev(`window.gate = "fail"`);
  await p.until(`!document.querySelector(".metricwait")`);
  assert.deepEqual((await p.ev(CARDS)).map((x) => x.split("|")[2]), ["—", "—", "—", "—"]);
  assert.equal(await p.ev(`document.querySelector(".metric").dataset.color`), "neutral", "a missing result is not a loss");
  await p.ev(`window.gate = "open"`);
  await p.open("/?again#calendar/2026-12-08");
  await p.ev(`window.gate = "open"`);
  await p.until(`/\\+16\\.50/.test(document.querySelector(".stats").innerText) && !document.querySelector(".metricwait")`);
  assert.equal(await p.ev(high), before, "the card does not jump when the value arrives");
  const CUT = `[...document.querySelectorAll(".metric")].flatMap((m) => { const b = m.getBoundingClientRect(); return [...m.querySelectorAll("*")].filter((e) => { const r = e.getBoundingClientRect(); return r.right > b.right || r.left < b.left || r.bottom > b.bottom || e.scrollWidth > e.clientWidth + 1 && e.clientWidth; }).map((e) => e.tagName + " " + e.textContent); })`;
  for (const lang of ["en", "km"]) {
    if (lang === "km") await p.click(".topbar .lang");
    for (const [width, columns] of [[1920, 4], [1440, 4], [1240, 4], [1024, 4], [768, 2], [430, 2], [390, 2], [360, 2], [320, 1]]) {
      await p.size(width);
      await p.until(`innerWidth === ${width}`);
      // A very long amount, put in the page only: no simulated account has one.
      for (const amount of ["+16.50", "-12,345,678.90"]) {
        await p.ev(`document.querySelector(".metric b > span").textContent = "${amount}"; new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))`);
        const at = lang + " " + width + " " + amount;
        assert.deepEqual(await p.ev(CUT), [], at);
        assert.equal(await p.ev(`new Set([...document.querySelectorAll(".metric")].map((m) => Math.round(m.getBoundingClientRect().left))).size`), columns, at);
        assert.equal(await p.ev(`new Set([...document.querySelectorAll(".metric")].map((m) => Math.round(m.getBoundingClientRect().height))).size`), 1, at + ": one height");
      }
    }
  }
  await p.close();
});

test("the dashboard is the same page for everyone; only the heading and the button of the banner change", { skip }, async () => {
  const name = "Sok <b>Dara</b>"; // shown as it is written, never as a tag
  const fields = new URLSearchParams({ email: "banner@example.test", name, password: "a-long-test-phrase-9", confirm: "a-long-test-phrase-9" });
  const r = await fetch(BASE + "/account/register", { method: "POST", redirect: "manual", headers: { Origin: BASE, "Content-Type": "application/x-www-form-urlencoded" }, body: fields });
  const fresh = r.headers.get("set-cookie").split(";")[0];
  const PARTS = `[...document.querySelector(".dash").children].map((e) => e.className + ":" + e.querySelector("h2").id).join()`;
  for (const width of [1440, 390]) {
    const seen = [];
    // the owner's simulated account was connected by an earlier test
    for (const [cookie, heading, button] of [["", "Connect your MT5 account", "Connect MT5"], [fresh, "Welcome, " + name, "Connect MT5"], [owner, "Welcome, Local test owner", "View P&L Calendar"]]) {
      const p = await browser.page(BASE, { cookie, width });
      await p.until(`document.querySelector(".mt5hero h2")?.textContent === ${JSON.stringify(heading)}`);
      assert.equal(await p.ev(`[...document.querySelectorAll(".mt5hero .primary")].map((b) => b.textContent.trim()).join()`), button);
      assert.equal(await p.ev(`document.querySelectorAll(".mt5hero svg").length`), 1, "the button's own icon, no shield");
      const text = await p.ev(`document.querySelector(".content").innerText`);
      assert.doesNotMatch(text, /Read-only access|Balance|Equity|Net P&L|Closed trades|Win rate/);
      assert.equal(await p.ev(`document.querySelectorAll(".stats, .mt5chip").length`), 0);
      seen.push(await p.ev(PARTS));
      await p.click(".mt5hero .primary");
      if (cookie === owner) await at(p, "calendar");
      else await p.until(`!!document.querySelector("dialog[open]")`);
      assert.deepEqual(p.errors, []);
      await p.close();
    }
    assert.equal(seen[0], "mt5hero:mt5hero,:quickcharts,dashgrid:upcoming,block academyline:nextlesson");
    assert.deepEqual(seen, [seen[0], seen[0], seen[0]], "same parts, same order");
  }
  // Khmer, and the figures are still on the pages they belong to
  const p = await browser.page(BASE, { cookie: owner, hash: "calendar" });
  await p.until(`/Net P&L/.test(document.querySelector(".stats")?.innerText)`);
  await p.ev(`location.hash = "analytics"`);
  await p.until(`["Balance", "Equity", "Win rate"].every((x) => document.querySelector(".content").innerText.includes(x))`);
  await p.ev(`location.hash = "dashboard"`);
  await p.click(".topbar .lang");
  await p.until(`document.querySelector(".mt5hero h2")?.textContent === "សូមស្វាគមន៍ Local test owner"`);
  assert.match(await p.ev(`document.querySelector(".mt5hero .primary").textContent`), /មើលប្រតិទិន P&L/);
  assert.doesNotMatch(await p.ev(`document.querySelector(".dash").innerText`), /អានតែប៉ុណ្ណោះ/);
  await p.close();
});

test("the visitor's dashboard: one Connect button, five symbols, the lesson plays", { skip }, async () => {
  const p = await browser.page(BASE);
  await p.until(`!!document.querySelector(".mt5hero h2")`);
  assert.equal(await p.ev(`[...document.querySelectorAll("button")].filter((b) => /Connect MT5/.test(b.textContent)).length`), 1);
  assert.ok(await p.ev(`(() => { const h = document.querySelector(".topbar h1"); return h.textContent === "Dashboard" && h.offsetWidth <= 1 })()`), "the heading is for screen readers only");
  assert.ok(await p.ev(`[...document.querySelectorAll(".dash img")].every((i) => i.complete && i.naturalWidth > 0)`), "every picture loads");
  assert.deepEqual(await p.ev(`[...document.querySelectorAll(".instruments button b")].map((b) => b.textContent)`), ["XAUUSD", "EURUSD", "GBPUSD", "USDJPY", "BTCUSD"]);
  assert.doesNotMatch(await p.ev(`document.querySelector(".instruments").innerText`), /\d/, "no prices");
  await p.click(".mt5hero button");
  await p.until(`!!document.querySelector("dialog[open]")`);
  await p.key("Escape");
  await p.until(`!document.querySelector("dialog[open]")`);
  await p.click(".instruments button", "GBPUSD");
  await at(p, "chart");
  await p.until(`/GBPUSD/.test(document.querySelector(".native .pair").textContent)`);
  await p.ev(`location.hash = "dashboard"`);
  await p.click(".academyline a");
  // Since the Academy redesign a lesson has a page of its own instead of a dialog, so its address stays.
  await p.until(`document.querySelector(".lnhead h2")?.textContent === "How to read a candlestick" && document.querySelector("video.lnplayer").readyState > 0`);
  assert.match(await p.ev("location.hash"), /^#lessons\/[0-9a-f-]{36}$/);
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("the dashboard cards hold their content with the menu open and folded", { skip }, async () => {
  const OUT = `[...document.querySelectorAll(".instruments button, .mt5hero > div, .dashrow, .academyline")].flatMap((box) => {
    const b = box.getBoundingClientRect();
    return [...box.children].filter((c) => { const r = c.getBoundingClientRect(); return r.width && (r.right > b.right + 1 || r.left < b.left - 1 || r.bottom > b.bottom + 1); }).map((c) => box.className + " " + box.textContent.slice(0, 20));
  })`;
  for (const width of [360, 390, 430, 768, 1024, 1110, 1240, 1440, 1920]) {
    const p = await browser.page(BASE, { width });
    await p.until(`document.querySelectorAll(".instruments button").length === 5`);
    assert.deepEqual(await p.ev(OUT), [], String(width));
    if (width > 1100) {
      await p.click(".collapse");
      await p.until(`document.querySelector(".sidebar").offsetWidth < 80`);
      assert.deepEqual(await p.ev(OUT), [], width + " folded");
    }
    await p.close();
  }
});

test("on a phone: bottom bar, the More sheet, the day sheet, Escape closes it", { skip }, async () => {
  const p = await browser.page(BASE, { cookie: owner, width: 390, height: 800 });
  assert.equal(await p.ev(`getComputedStyle(document.querySelector(".sidebar")).display`), "none");
  await p.click(".tabbar button");
  await p.click('dialog[open] a[href="#economy"]');
  await at(p, "economy");
  await p.until(`!document.querySelector("dialog[open]")`);
  await p.click('.tabbar a[href="#calendar"]');
  await at(p, "calendar");
  await p.ev(`location.hash = "calendar/2026-12-08"`);
  await p.until(`/\\+19\\.75/.test(document.querySelector("dialog[open]")?.innerText)`);
  await p.still("dialog[open]");
  const r = await p.ev(`(() => { const b = document.querySelector("dialog[open]").getBoundingClientRect(); return [Math.round(b.left), Math.round(innerWidth - b.right), Math.round(innerHeight - b.bottom)] })()`);
  assert.deepEqual(r, [0, 0, 0], "the sheet stands on the bottom edge");
  await p.key("Escape");
  await p.until(`!document.querySelector("dialog[open]")`);
  await p.click(".day.loss");
  await p.until(`/-3\\.25/.test(document.querySelector("dialog[open]")?.innerText)`);
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("News and Economic Calendar say when a feed is missing and never invent rows", { skip }, async () => {
  const p = await browser.page(BASE, { hash: "news" });
  await p.until(`!!document.querySelector(".newsmain .notice, .newsmain .newscard, .leadstory")`);
  await p.type('input[aria-label="Search news"]', "zzzz-no-such-story");
  await p.until(`!document.querySelector(".newsmain .newscard, .leadstory")`);
  await p.ev(`location.hash = "economy"`);
  await p.until(`document.querySelector(".econtabs [aria-pressed=true]")?.textContent === "This week"`);
  assert.match(await p.ev(`document.querySelector(".econ").innerText`), /UTC\+7/);
  assert.equal(await p.ev(`document.querySelectorAll(".econ .econrow").length`), 0, "this copy has no feed, so there is no event");
  assert.equal(await p.ev(`document.querySelectorAll(".econ [role=timer]").length`), 0, "and nothing to count down to");
  await p.close();
});

test("a lesson plays, and the search narrows the list", { skip }, async () => {
  const p = await browser.page(BASE, { hash: "lessons" });
  await p.type(".lntools input", "zzzz");
  await p.until(`!!document.querySelector(".lnfound .lnempty") && !document.querySelector(".lncard")`);
  await p.type(".lntools input", "candle");
  await p.click(".lncard h3 a");
  await p.until(`document.querySelector("video.lnplayer")?.readyState > 0`);
  assert.equal(await p.ev(`document.querySelector("video.lnplayer").paused`), true, "nothing plays by itself");
  await p.click(".lnback");
  await p.until(`!!document.querySelector(".lncard") && location.hash === "#lessons"`);
  await p.close();
});

test("the broker page keeps the exact referral link", { skip }, async () => {
  const p = await browser.page(BASE, { hash: "brokers" });
  await p.until(`!!document.querySelector('.br-buttons a[href*="lirunex"]')`);
  assert.equal(await p.ev(`document.querySelector('.br-buttons a[href*="lirunex"]').href`), "https://client.lirunextrd.com/auth/signup?partnerId=376601&affiliateId=82020");
  await p.close();
});

test("the practice chart fills its frame and says that its prices are simulated", { skip }, async () => {
  const p = await browser.page(BASE, { hash: "tradingview" });
  await p.click(".source");
  await p.click("dialog[open] .option", "Demo practice");
  await p.until(`!!document.querySelector(".plotarea canvas")`);
  for (const [w, h] of [[1440, 900], [390, 800]]) {
    await p.size(w, h);
    await p.until(`document.querySelector(".plotarea canvas").offsetHeight > 0.8 * document.querySelector(".plotarea").offsetHeight && document.querySelector(".plotarea").offsetHeight > ${h / 2}`);
  }
  assert.match(await p.ev(`document.querySelector(".content").innerText`), /Demo/);
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("a dialog keeps the focus inside, and gives it back when it closes", { skip }, async () => {
  const p = await browser.page(BASE, { hash: "tradingview" });
  await p.click(".symbolnow");
  await p.until(`!!document.querySelector("dialog[open]")`);
  for (let i = 0; i < 5; i++) await p.key("Tab");
  assert.ok(await p.ev(`document.activeElement === document.body || !!document.activeElement.closest("dialog[open]")`));
  await p.key("Escape");
  await p.until(`document.activeElement.classList.contains("symbolnow")`);
  await p.close();
});

test("no page is wider than the screen at six widths; phone buttons are large enough", { skip }, async () => {
  const bad = [];
  const queue = [...PAGES];
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      for (let r; (r = queue.shift()); ) {
        const p = await browser.page(BASE, { cookie: owner, hash: r, lang: "km", theme: "midnight" });
        await p.until(`!!document.querySelector(".scrollpage, .tv, .terminal") && document.querySelector(".content").innerText.length > 20`);
        await p.until(`!document.querySelector(".waiting")`);
        for (const w of WIDTHS) {
          await p.size(w);
          await p.until(`innerWidth === ${w}`);
          await p.ev("new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))");
          await sleep(120);
          const wide = await p.ev(SIDEWAYS);
          if (wide.length) bad.push(`${r} ${w}: ${wide}`);
          const small = w < 600 ? await p.ev(SMALL) : [];
          if (small.length) bad.push(`${r} ${w} small: ${small}`);
        }
        if (p.errors.length) bad.push(`${r}: ${p.errors}`);
        await p.close();
      }
    }),
  );
  const admin = ["", "/users", "/accounts", "/workers", "/market", "/errors", "/content", "/security"].map((x) => "/admin" + x);
  for (const url of ["/account/login", "/account/register", "/account/forgot", "/admin/login", "/account", ...admin]) {
    const p = await browser.page(BASE, { cookie: url === "/account" || admin.includes(url) ? owner : "", hash: null });
    await p.open(url);
    for (const w of WIDTHS) {
      await p.size(w);
      await p.until(`innerWidth === ${w}`);
      const wide = await p.ev(SIDEWAYS);
      if (wide.length) bad.push(`${url} ${w}: ${wide}`);
    }
    await p.close();
  }
  assert.deepEqual(bad, []);
});

test("with reduced motion nothing animates for longer than a blink", { skip }, async () => {
  const p = await browser.page(BASE, { cookie: owner });
  await p.s("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  const slow = await p.ev(`[...document.querySelectorAll("*")].filter((e) => { const s = getComputedStyle(e); return Math.max(...(s.transitionDuration + "," + s.animationDuration).split(",").map(parseFloat)) > 0.05 }).length`);
  assert.equal(slow, 0);
  await p.close();
});

// ---------- movement (docs/MOTION_SYSTEM.md) ----------
test("a dialog that closes leaves a picture without function, and the page works at once", { skip }, async () => {
  const p = await browser.page(BASE, { hash: "settings" });
  await p.click(".settings .option", "Chart source");
  await p.until(`!!document.querySelector("dialog[open]")`);
  await p.still("dialog[open]");
  await p.key("Escape");
  // Right after the key: the dialog is closed, its copy cannot be pressed, focused or read out, and the focus is back.
  const r = await p.ev(`(() => { const c = document.querySelector("dialog.leaving"), x = innerWidth / 2, y = innerHeight / 2; return { open: !!document.querySelector("dialog[open]"), copy: !!c, inert: c?.inert, hidden: c?.getAttribute("aria-hidden"), ids: c?.querySelectorAll("[id], [name], iframe, video").length, below: !document.elementFromPoint(x, y).closest(".leaving"), focus: document.activeElement.textContent.includes("Chart source") } })()`);
  assert.deepEqual(r, { open: false, copy: true, inert: true, hidden: "true", ids: 0, below: true, focus: true });
  await p.until(`!document.querySelector(".leaving")`, 2000);
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("with less motion asked for, nothing moves and nothing is left behind", { skip }, async () => {
  const p = await browser.page(BASE, { hash: "settings" });
  await p.s("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  const moving = `document.getAnimations().length + document.querySelectorAll(".leaving").length`;
  await p.click(".settings .option", "Chart source");
  await p.until(`!!document.querySelector("dialog[open]")`);
  assert.equal(await p.ev(moving), 0);
  await p.key("Escape");
  assert.equal(await p.ev(moving), 0);
  await p.click(".collapse");
  assert.equal(await p.ev(moving), 0);
  assert.equal(await p.ev(`document.querySelector(".sidebar").offsetWidth`), 68);
  await p.close();
});

test("the menu folds without moving its icons sideways, and the page takes its size at once", { skip }, async () => {
  const p = await browser.page(BASE, { hash: "news" });
  const icons = `JSON.stringify([...document.querySelectorAll(".sidebar svg")].map((e) => Math.round(e.getBoundingClientRect().x)))`;
  const before = await p.ev(icons);
  const [first, next] = await p.ev(`(async () => { document.querySelector(".collapse").click(); await new Promise(requestAnimationFrame); const w = () => document.querySelector(".content").offsetWidth; const a = w(); await new Promise((r) => setTimeout(r, 120)); return [a, w()] })()`);
  assert.equal(first, next, "no new layout of the page on every frame");
  assert.equal(await p.ev(icons), before, "half way");
  await p.still(".sidebar");
  assert.equal(await p.ev(icons), before, "folded");
  // Half way open: the page is not cut off at the left.
  const cut = await p.ev(`(async () => { document.querySelector(".collapse").click(); await new Promise((r) => setTimeout(r, 90)); const l = (s) => document.querySelector(s).getBoundingClientRect().left; return l(".inner") - l(".scrollpage") })()`);
  assert.ok(cut >= 0, "cut off by " + cut);
  await p.close();
});

test("on a phone the mark lies behind the icon of the open page", { skip }, async () => {
  const p = await browser.page(BASE, { hash: "news", width: 390, height: 800 });
  await p.still(".tabbar");
  const off = await p.ev(`(() => { const a = document.querySelector(".tabbar .active"), s = getComputedStyle(a, "::before"), r = a.getBoundingClientRect(), i = a.querySelector("svg").getBoundingClientRect(); return [r.x + parseFloat(s.left) - i.x, r.y + parseFloat(s.top) - i.y, parseFloat(s.width) - i.width, parseFloat(s.height) - i.height].map(Math.abs) })()`);
  assert.ok(Math.max(...off) <= 1.5, "off by " + off);
  await p.close();
});

test("a press shows on buttons; figures do not react to the pointer; a choice does not push its neighbours", { skip }, async () => {
  const p = await browser.page(BASE, { hash: "settings" });
  const mouse = (type, at) => p.s("Input.dispatchMouseEvent", { type, ...at, button: type === "mouseMoved" ? "none" : "left", clickCount: 1 });
  const middle = (sel) => p.ev(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })()`);
  await p.until(`!!document.querySelector(".topbar .primary")`);
  const at = await middle(".topbar .primary");
  await mouse("mouseMoved", at);
  await mouse("mousePressed", at);
  await p.until(`getComputedStyle(document.querySelector(".topbar .primary")).scale === "0.98"`, 2000);
  await mouse("mouseMoved", { x: 5, y: 500 });
  await mouse("mouseReleased", { x: 5, y: 500 });
  const lefts = `[...document.querySelectorAll(".segments button")].map((e) => { const r = e.getBoundingClientRect(); return r.x.toFixed(1) + " " + r.width.toFixed(1) }).join()`;
  await p.still(".segments");
  const before = await p.ev(lefts);
  await p.click(".segments button:not([aria-pressed=true])");
  await p.still(".segments");
  assert.equal(await p.ev(lefts), before);
  await p.close();
  const q = await browser.page(BASE, { cookie: owner, hash: "calendar" });
  await q.until(`!!document.querySelector(".metric") && !document.querySelector(".metricwait")`, 60000); // the colour follows the figure
  await q.still(".metric");
  const look = `(() => { const s = getComputedStyle(document.querySelector(".metric")); return s.boxShadow + s.borderColor + s.scale + s.transform })()`;
  await sleep(400);
  const calm = await q.ev(look);
  const card = await q.ev(`(() => { const r = document.querySelector(".metric").getBoundingClientRect(); return { x: r.x + 20, y: r.y + 20 } })()`);
  await q.s("Input.dispatchMouseEvent", { type: "mouseMoved", ...card });
  await sleep(250);
  assert.equal(await q.ev(look), calm);
  await q.close();
});

test("Refresh shows that it works, and two quick presses ask the server once", { skip }, async () => {
  const p = await browser.page(BASE, { cookie: owner, hash: "calendar" });
  await p.until(`!!document.querySelector(".refresh:not(:disabled)")`, 60000);
  await p.ev(`(() => { const real = fetch; window.asked = 0; window.fetch = (u, o) => (String(u).includes("/api/mt5/refresh") ? (asked++, new Promise((r) => (window.answer = () => r(real(u, o))))) : real(u, o)) })()`);
  await p.ev(`(async () => { const b = document.querySelector(".refresh"); b.click(); await 0; await 0; b.click() })()`);
  await p.until(`document.querySelector(".refresh").disabled && !!document.querySelector(".refresh .spin")`);
  assert.equal(await p.ev("asked"), 1);
  assert.match(await p.ev(`document.querySelector(".stats").innerText`), /\d/, "the figures stay while it asks");
  await p.ev("answer()");
  await p.until(`!document.querySelector(".refresh .spin")`, 30000);
  await p.close();
});

test("on a phone a sheet can be pulled down, and a short pull brings it back", { skip }, async () => {
  const p = await browser.page(BASE, { hash: "settings", width: 390, height: 800 });
  await p.s("Emulation.setTouchEmulationEnabled", { enabled: true });
  const pull = async (by) => {
    await p.still("dialog[open]");
    const r = await p.ev(`(() => { const r = document.querySelector("dialog[open] h2").getBoundingClientRect(); return { x: r.x + 20, y: r.y + r.height / 2 } })()`);
    await p.s("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [r] });
    for (let i = 1; i <= 8; i++) {
      await p.s("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: r.x, y: r.y + (by * i) / 8 }] });
      await sleep(30);
    }
    await p.s("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  };
  await p.click(".settings .option", "Chart source");
  await p.until(`!!document.querySelector("dialog[open]")`);
  await pull(40);
  await sleep(300);
  assert.equal(await p.ev(`document.querySelector("dialog[open]")?.style.translate`), "", "a short pull is not a close");
  await pull(160);
  await p.until(`!document.querySelector("dialog[open]")`);
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("a quick tap right after a dialog closed is not lost", { skip }, async () => {
  const p = await browser.page(BASE, { hash: "settings", width: 390, height: 800 });
  await p.until(`!!document.querySelector(".settings")`);
  await p.s("Emulation.setTouchEmulationEnabled", { enabled: true });
  const middle = (e) => p.ev(`(() => { const r = ${e}.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })()`);
  const tap = async (at) => {
    await p.s("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [at] });
    await p.s("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  };
  for (const wait of [0, 60, 150, 230]) {
    await p.ev(`document.querySelector(".scrollpage").scrollTo({ top: 0, behavior: "instant" })`);
    const target = await middle(`document.querySelector('.tabbar a[href="#news"]')`);
    await p.click(".settings .option", "Chart source");
    await p.until(`!!document.querySelector("dialog[open]")`);
    await p.still("dialog[open]");
    await tap(await middle(`document.querySelector("dialog[open] .modalhead .ic")`));
    await p.until(`!document.querySelector("dialog[open]")`);
    await sleep(wait);
    await tap(target);
    await at(p, "news");
    await p.ev(`location.hash = "settings"`);
    await p.until(`!!document.querySelector(".settings")`);
  }
  await p.close();
});
