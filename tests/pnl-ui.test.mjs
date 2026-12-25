// The P&L page in a real browser: guest, member without MT5, connected accounts. Production build + SIMULATED connector + headless Chrome.
// Invented accounts, its own temporary database. A pass here is NOT evidence of a broker connection.
// Run: npm run build && npm run test:pnl-ui
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { chrome, launch, sleep } from "./browser.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const PORT = "3131";
const BASE = "http://127.0.0.1:" + PORT;
const dir = mkdtempSync(path.join(tmpdir(), "atc-pnl-ui-"));
const skip = chrome ? false : "Chrome or Edge is not installed (set ATC_CHROME)";
let site, browser, logs = "", owner = "", count = 0;

const form = (url, body) => fetch(BASE + url, { method: "POST", redirect: "manual", headers: { Origin: BASE, "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(body) });
/** A new member of the website, without MT5. */
const member = async () => (await form("/account/register", { email: `pnl-${++count}@example.test`, name: "Pnl " + count, password: "a-long-test-phrase-9", confirm: "a-long-test-phrase-9" })).headers.get("set-cookie").split(";")[0];
const put = async (cookie, date, amount, more = {}) => {
  const r = await fetch(BASE + "/api/entries", { method: "POST", headers: { Cookie: cookie, Origin: BASE, "Content-Type": "application/json", "x-angkor": "editor" }, body: JSON.stringify({ id: "e" + ++count, kind: "trade", title: "XAUUSD", date, amount, currency: "USD", ...more }) });
  assert.equal(r.status, 200);
};
const get = async (cookie, url) => {
  const r = await fetch(BASE + url, { headers: cookie ? { Cookie: cookie } : {} });
  return { status: r.status, body: await r.json().catch(() => null) };
};
const VALUES = `[...document.querySelectorAll(".metric b")].map((b) => b.innerText.replace(/\\s+/g, " ").trim())`;
const cards = (p, want) => p.until(`JSON.stringify(${VALUES}) === ${JSON.stringify(JSON.stringify(want))}`);
const NO_DIALOG = `!document.querySelector("dialog[open]")`;
const TODAY = new Date(Date.now() + 252e5).toISOString().slice(0, 10); // in Cambodia
const HERE = TODAY.slice(0, 7);

before(async () => {
  if (skip) return;
  site = spawn(process.execPath, [path.join(ROOT, "scripts/mt5-simulated.mjs"), "--real-approved"], { cwd: ROOT, env: { ...process.env, ATC_SIM_DIR: dir, ATC_SIM_PORT: PORT, ATC_ECON_OFFLINE: "1" }, stdio: ["ignore", "pipe", "pipe", "ipc"] });
  for (const s of [site.stdout, site.stderr]) s.on("data", (d) => (logs += d));
  for (const end = Date.now() + 60000; ; await sleep(200)) {
    if ((await get("", "/api/mt5/config").catch(() => null))?.body?.ready) break;
    if (Date.now() > end) throw Error("the site did not start\n" + logs);
  }
  owner = (await form("/signin-with-chatgpt", { as: "owner" })).headers.get("set-cookie").split(";")[0];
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

test("a guest can use the page: no dialog in the way, a banner to sign in or connect, a truly empty journal", { skip }, async () => {
  const p = await browser.page(BASE, { hash: "calendar" });
  await p.until(`!!document.querySelector(".pnlbanner")`);
  await cards(p, ["0.00 USD", "—", "0", "—"]);
  assert.deepEqual(await p.ev(`[...document.querySelectorAll(".pnlbanner .banneracts button")].map((b) => b.textContent.trim())`), ["Connect MT5", "Sign in"]);
  assert.match(await p.ev(`document.querySelector(".daypanel").innerText`), /Daily details[\s\S]*Select a day to view details\.[\s\S]*No entries yet\.[\s\S]*Add P&L/);
  assert.equal(await p.ev(`document.querySelectorAll(".day b").length`), 0, "no figure on a day without trades");
  assert.equal(await p.ev(`document.querySelector(".day.current span").textContent`), String(Number(TODAY.slice(8))));
  assert.match(await p.ev(`document.querySelector(".pnllegend").innerText.replace(/\\s+/g, " ")`), /Profit.*Loss.*No trades.*Today/);
  for (const part of ["history", "analytics", "calendar"]) {
    await p.click(`.subtabs a[href="#${part}"]`);
    await p.until(`document.querySelector('.subtabs [aria-current]').getAttribute("href") === "#${part}"`);
    assert.ok(await p.ev(NO_DIALOG), part);
  }
  for (const view of ["Year", "Range", "Month"]) await p.click(".period button", view);
  // Everything that needs a person leads to the one sign-in dialog; nothing is written before.
  for (const [box, text] of [[".pnlbanner button", "Sign in"], [".pnlbanner button", "Connect MT5"], [".acct button", "Add P&L"], [".noday button", "Add P&L"]]) {
    await p.click(box, text);
    await p.until(`document.querySelector("dialog[open] h2")?.textContent === "Sign in or create an account"`);
    await p.key("Escape");
    await p.until(NO_DIALOG);
  }
  await p.click('.pnlbanner [aria-label="Close"]');
  await p.until(`!document.querySelector(".pnlbanner")`);
  await p.click('.subtabs a[href="#history"]');
  assert.equal(await p.ev(`document.querySelectorAll(".pnlbanner").length`), 0, "it stays closed");
  assert.deepEqual([(await get("", "/api/entries")).status, (await get("", "/api/mt5/pnl?account=x&from=2026-12-01&to=2026-12-31")).status, (await get("", "/api/broker/mt5/deals?month=2026-12")).status], [401, 401, 401]);
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("a member without MT5: add, change and delete an entry; wrong input is explained; USD and USC stay apart", { skip }, async () => {
  const cookie = await member();
  const p = await browser.page(BASE, { cookie, hash: "calendar" });
  await p.until(`!!document.querySelector(".pnlbanner")`);
  assert.deepEqual(await p.ev(`[...document.querySelectorAll(".pnlbanner .banneracts button")].map((b) => b.textContent.trim())`), ["Connect MT5"], "already signed in");
  assert.match(await p.ev(`document.querySelector(".pnlbanner").innerText`), /signed in to the website, but no MT5 account is connected/);

  await p.click(".acct button", "Add P&L");
  await p.click("dialog button", "Cancel");
  await p.until(NO_DIALOG);
  await p.click(".acct button", "Add P&L");
  await p.ev(`document.querySelector('dialog [name="title"]').value = ""`);
  await p.click("dialog button", "Save");
  await p.until(`/Enter a symbol[\\s\\S]*Enter an amount/.test(document.querySelector("dialog").innerText)`);
  assert.equal(await p.ev(`document.querySelectorAll("dialog [aria-invalid]").length`), 2);
  assert.equal((await get(cookie, "/api/entries")).body.length, 0, "nothing was saved");
  await p.type('dialog [name="title"]', "EURUSD");
  await p.type('dialog [name="amount"]', "120.5");
  await p.type('dialog [name="body"]', "first <b>note</b>");
  await p.click("dialog button", "Save");
  await p.until(NO_DIALOG);
  await p.until(`/Saved: EURUSD \\+120\\.50 USD/.test(document.querySelector(".pnlsaved").innerText)`);
  await cards(p, ["+120.50 USD", "100%", "1", "—"]);
  await p.until(`document.querySelector(".day.picked.win b")?.textContent === "+120.50" && /1 entry/.test(document.querySelector(".day.picked").innerText)`);
  assert.match(await p.ev(`document.querySelector(".daypanel").innerText`), /EURUSD[\s\S]*first <b>note<\/b>/, "a note is text, never HTML");

  await p.click('.daypanel [aria-label="Edit EURUSD"]');
  await p.until(`document.querySelector("dialog h2")?.textContent === "Edit P&L"`);
  assert.equal(await p.ev(`document.querySelectorAll("dialog .segments").length + document.querySelector("dialog .fixed").textContent`), "0USD", "the currency of an entry does not change");
  await p.type('dialog [name="amount"]', "-30");
  await p.click("dialog button", "Save");
  await cards(p, ["-30.00 USD", "0%", "1", "0"]);
  assert.ok(await p.ev(`!!document.querySelector(".day.picked.loss")`));

  // The other currency is another ledger.
  await p.click('.acct .segments button', "USC");
  await cards(p, ["0.00 USC", "—", "0", "—"]);
  await p.click(".acct button", "Add P&L");
  await p.type('dialog [name="amount"]', "5000");
  await p.click("dialog button", "Save");
  await cards(p, ["+5,000.00 USC", "100%", "1", "—"]);
  await p.click('.acct .segments button', "USD");
  await cards(p, ["-30.00 USD", "0%", "1", "0"]);

  await p.click('.daypanel [aria-label="Delete EURUSD"]');
  await p.click("dialog button", "Cancel");
  await p.until(NO_DIALOG);
  await cards(p, ["-30.00 USD", "0%", "1", "0"]);
  await p.click('.daypanel [aria-label="Delete EURUSD"]');
  await p.click("dialog button", "Confirm delete");
  await cards(p, ["0.00 USD", "—", "0", "—"]);
  await p.until(`/Entry deleted/.test(document.querySelector(".pnlsaved").innerText)`);
  assert.deepEqual((await get(cookie, "/api/entries")).body.map((e) => [e.amount, e.currency]), [[5000, "USC"]]);

  // Saving fails: the dialog stays, says so, and keeps what was typed.
  await p.ev(`window.realFetch = window.fetch; window.fetch = (u, o) => (o?.method === "POST" ? Promise.reject(TypeError("offline")) : realFetch(u, o))`);
  await p.click(".acct button", "Add P&L");
  await p.type('dialog [name="amount"]', "77");
  await p.click("dialog button", "Save");
  await p.until(`/Could not save/.test(document.querySelector('dialog [role="alert"]')?.innerText)`);
  assert.equal(await p.ev(`document.querySelector('dialog [name="amount"]').value`), "77");
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("profit, loss, break-even and empty days; month, year and range of the journal; a leap year and a new year", { skip }, async () => {
  const cookie = await member();
  for (const [date, amount] of [["2024-02-29", 50], ["2024-02-28", 10], ["2024-02-28", -10], ["2024-02-01", -20.25], ["2024-03-01", 5], ["2023-12-31", 7], ["2024-02-10", 12345678.9]]) await put(cookie, date, amount);
  const p = await browser.page(BASE, { cookie, hash: "calendar/2024-02-29" });
  await p.until(`document.querySelector(".day.picked b")?.textContent === "+50.00"`);
  assert.equal(await p.ev(`document.querySelectorAll(".monthgrid button.day").length + "/" + document.querySelectorAll(".monthgrid .blank").length`), "29/6");
  assert.deepEqual(await p.ev(`[...document.querySelectorAll(".day.even")].map((d) => d.querySelector("b").textContent + "|" + d.querySelector("small").textContent)`), ["0.00|2 entries"], "trades that cancel out are 0.00, not an empty day");
  assert.equal(await p.ev(`[...document.querySelectorAll(".monthgrid button.day")].filter((d) => !d.querySelector("b")).length`), 25);
  assert.match(await p.ev(`document.querySelector(".daypanel h2").textContent`), /^Thursday, 29 February 2024$/);
  await p.click(".monthgrid .day", "15");
  await p.until(`/15 February 2024/.test(document.querySelector(".daypanel h2").textContent) && /No entries for this day/.test(document.querySelector(".daypanel").innerText)`);
  await cards(p, ["+12,345,708.65 USD", "60%", "5", "408123.6"]);

  // A very large amount: shown whole or shortened, never cut off; its day has the exact one.
  for (const width of [1920, 1440, 1240, 1180, 1024, 768]) {
    await p.size(width);
    await p.until(`innerWidth === ${width}`);
    await sleep(60);
    const cut = await p.ev(`[...document.querySelectorAll(".monthgrid .day")].filter((d) => { const b = d.querySelector("b"); if (!b) return false; const r = b.getBoundingClientRect(), c = d.getBoundingClientRect(); return r.right > c.right - 1 || r.left < c.left || parseFloat(getComputedStyle(b).fontSize) < 10.9 }).map((d) => d.innerText)`);
    assert.deepEqual(cut, [], String(width));
  }
  await p.size(1440);

  await p.click('button[aria-label="Previous month"]');
  await p.click('button[aria-label="Previous month"]');
  await p.until(`document.querySelector('.pick select[aria-label="Year"]').value === "2023" && document.querySelector(".day.win b")?.textContent === "+7.00"`);
  await p.click(".period button", "Year");
  await p.click('button[aria-label="Next year"]');
  await cards(p, ["+12,345,713.65 USD", "66.7%", "6", "408123.77"]);
  assert.deepEqual(await p.ev(`[...document.querySelectorAll(".periodgrid .day")].slice(0, 4).map((d) => d.innerText.replace(/\\s+/g, " "))`), ["January No trades", "February +12,345,708.65", "March +5.00", "April No trades"]);
  await p.click(".periodgrid .day", "March");
  await cards(p, ["+5.00 USD", "100%", "1", "—"]);
  await p.click(".period button", "Range");
  await p.until(`!!document.querySelector(".rangepick")`);
  const day = (label, v) => p.ev(`(() => { const e = document.querySelector('.rangepick [aria-label="${label}"]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(e, "${v}"); e.dispatchEvent(new Event("input", { bubbles: true })) })()`);
  await day("From", "2023-12-31");
  await day("To", "2024-02-01");
  await cards(p, ["-13.25 USD", "50%", "2", "0.35"]);
  assert.equal(await p.ev(`document.querySelector(".metric > small").textContent`), "Net P&L for this range");
  await p.click('.subtabs a[href="#analytics"]');
  await p.until(`/31 Dec 2023 – 1 Feb 2024/.test(document.querySelector(".periodname")?.innerText)`);
  await p.click('.subtabs a[href="#calendar"]');
  await p.click(".period button", "Month");
  await p.click(".today");
  await p.until(`document.querySelector('.pick select[aria-label="Year"]').value + "-" + document.querySelector('.pick select[aria-label="Month"]').value.padStart(2, "0") === "${HERE}" && !!document.querySelector(".day.current.picked")`);
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("one busy day: a short preview, then the whole list of that day, filters and pages; a failed journal is not zero", { skip }, async () => {
  const cookie = await member();
  for (let i = 0; i < 60; i++) await put(cookie, HERE + "-01", i % 2 ? -1 : 2, { title: i % 3 ? "XAUUSD" : "EURUSD" });
  await put(cookie, HERE + "-02", 9, { title: "BTCUSD" });
  const p = await browser.page(BASE, { cookie, hash: "calendar" });
  await cards(p, ["+39.00 USD", "50.8%", "61", "2.3"]);
  await p.click(".monthgrid button.day");
  await p.until(`/Entries 60/.test(document.querySelector(".daypanel .historytitle")?.innerText)`);
  assert.equal(await p.ev(`document.querySelectorAll(".daypanel .deal").length`), 5, "never an endless list");
  await p.click(".dayhistory");
  await p.until(`location.hash === "#history/${HERE}-01" && document.querySelectorAll("tbody tr").length === 50`);
  assert.match(await p.ev(`document.querySelector(".pager").innerText`), /1–50 \/ 60/);
  await p.click('.pager [aria-label="Next page"]');
  await p.until(`document.querySelectorAll("tbody tr").length === 10`);
  await p.ev(`(() => { const s = document.querySelector('.tradebar select'); s.value = "EURUSD"; s.dispatchEvent(new Event("change", { bubbles: true })) })()`);
  await p.until(`document.querySelectorAll("tbody tr").length === 20 && !document.querySelector(".pager")`);
  await p.click(".tradebar button", "Loss");
  await p.until(`document.querySelectorAll("tbody tr").length === 10 && /-10\\.00/.test(document.querySelector(".found").innerText)`);
  await p.click(".tradebar button", "All");
  await p.click(".onlyday");
  await p.until(`location.hash === "#history" && !document.querySelector(".onlyday")`);
  await p.type('.tradebar input[type="search"]', "btc");
  await p.ev(`(() => { const s = document.querySelector('.tradebar select'); s.value = ""; s.dispatchEvent(new Event("change", { bubbles: true })) })()`);
  await p.until(`document.querySelectorAll("tbody tr").length === 1`);
  assert.deepEqual(p.errors, []);
  await p.close();

  const q = await browser.page(BASE, { cookie, hash: null });
  await q.s("Page.addScriptToEvaluateOnNewDocument", { source: `const real = window.fetch; window.fetch = (u, o) => (String(u).includes("/api/entries") ? Promise.reject(TypeError("offline")) : real(u, o))` });
  await q.open("/#calendar");
  await q.until(`/Unable to load entries/.test(document.querySelector(".inner").innerText)`);
  await cards(q, ["—", "—", "—", "—"]);
  await q.close();
});

/** Connects one of the invented accounts of mt5-connector/angkor_mt5/simulator.py in the real form. */
async function link(type, server, login, pass) {
  const p = await browser.page(BASE, { cookie: owner, hash: "accounts" });
  await p.until(`!!document.querySelector('.accountpage [role="radio"], .accountpage button')`);
  if (!(await p.ev(`!!document.querySelector('.accountpage [role="radio"]')`))) await p.click(".accountpage button", "Connect another account");
  await p.click('[role="radio"]', type);
  await p.click(".cloudflow .pickerbutton");
  await p.click('.cloudflow [role="option"]', server);
  await p.type('input[name="login"]', login);
  await p.type('input[type="password"]', pass);
  await p.click("button", "Connect Account");
  await p.until(`!!document.querySelector(".mt5linked")`, 60000);
  await p.click(".linkedaccount.picked button, .linkedaccount:only-of-type button", "View P&L calendar");
  await p.until(`location.hash.startsWith("#calendar")`);
  await p.close();
}
const accounts = async () => (await get(owner, "/api/mt5/accounts")).body.accounts.filter((a) => a.provider === "self-hosted");

test("connected accounts: Demo and Real apart, the status of each in the list, no figure of the other account after a change", { skip }, async () => {
  await link("Demo", "SIM-Lirunex-Demo2", "5550002", "sim-investor-C"); // USC
  await link("Real", "SIM-Lirunex-Real", "5550001", "sim-investor-R");
  await link("Demo", "SIM-Lirunex-Demo2", "5550001", "sim-investor-B"); // USD
  const p = await browser.page(BASE, { cookie: owner, hash: "calendar/2026-12-08" });
  await cards(p, ["+16.50 USD", "50%", "2", "6.45"]);
  assert.equal(await p.ev(`document.querySelectorAll(".pnlbanner").length`), 0);
  await p.until(`document.querySelector(".syncstate").dataset.kind === "ok" && /Last sync \\d.*next \\d.*UTC\\+7/.test(document.querySelector(".acctstate small").innerText)`);
  const top = await p.ev(`document.querySelector(".pickerbutton").innerText`);
  assert.match(top, /•••001 · USD[\s\S]*SIM-Lirunex-Demo2[\s\S]*DEMO/);
  assert.doesNotMatch(await p.ev(`document.body.innerText`), /5550001|5550002/, "the number stays masked");
  assert.equal(await p.ev(`document.querySelector(".pickerbutton img").getAttribute("src").includes("lirunex")`), true);
  await p.click(".pickerbutton");
  const list = await p.ev(`[...document.querySelectorAll('.pickermenu [role="option"]')].map((o) => o.innerText.replace(/\\s+/g, " ").trim())`);
  assert.equal(list.length, 5);
  assert.ok(list.some((x) => /•••002 · USC SIM-Lirunex-Demo2 .+ DEMO/.test(x)) && list.some((x) => /•••001 · USD SIM-Lirunex-Real .+ REAL/.test(x)), list.join("\n"));
  await p.key("Escape");

  // Every figure and the account of each frame is written down while the account changes twice, with the answers of the server held back.
  await p.ev(`(() => { const real = window.fetch; window.fetch = async (u, o) => { if (/pnl\\?|deals\\?/.test(String(u))) await new Promise((r) => setTimeout(r, 120 + Math.random() * 250)); return real(u, o) };
    window.frames2 = new Set(); (function look() { const a = document.querySelector(".pickerbutton").innerText.replace(/\\s+/g, " "); for (const e of document.querySelectorAll(".metric b, .monthgrid .day b")) frames2.add(a + " => " + e.innerText.replace(/\\s+/g, " ")); requestAnimationFrame(look) })() })()`);
  await p.click(".pickerbutton");
  await p.click('.pickermenu [role="option"]', "REAL");
  await cards(p, ["+7.25 USD", "100%", "1", "—"]);
  assert.match(await p.ev(`document.querySelector(".pickerbutton").innerText + document.querySelector(".topbar").innerText`), /REAL[\s\S]*REAL/);
  await p.click(".pickerbutton");
  await p.click('.pickermenu [role="option"]', "USC");
  await cards(p, ["+150.00 USC", "100%", "1", "—"]);
  assert.equal(await p.ev(`document.querySelector('.pick select[aria-label="Month"]').value`), "12", "the month is kept");
  const mixed = (await p.ev("[...frames2]")).filter((x) => (/REAL/.test(x) && /16\.50|19\.75|3\.25|150|50%|6\.45/.test(x.split("=>")[1])) || (/USC/.test(x.split("=>")[0]) && /16\.50|19\.75|3\.25|7\.25|50%|USD/.test(x.split("=>")[1])));
  assert.deepEqual(mixed, []);

  // The journal is a ledger of its own beside the accounts.
  await p.click(".pickerbutton");
  await p.click('.pickermenu [role="option"]', "Manual journal");
  await cards(p, ["0.00 USD", "—", "0", "—"]);
  await p.click(".pickerbutton");
  await p.click('.pickermenu [role="option"]', "REAL");
  await cards(p, ["+7.25 USD", "100%", "1", "—"]);
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("Refresh, a failure, stale data and the way back: the check mark only when synced, the last figures stay", { skip }, async () => {
  const demo = (await accounts()).find((a) => a.server === "SIM-Lirunex-Demo2" && a.currency === "USD");
  await fetch(BASE + "/api/mt5/choose", { method: "POST", headers: { Cookie: owner, Origin: BASE, "Content-Type": "application/json", "x-angkor": "mt5-connect" }, body: JSON.stringify({ account: demo.id }) });
  const p = await browser.page(BASE, { cookie: owner, hash: null });
  await p.s("Page.addScriptToEvaluateOnNewDocument", {
    source: `window.gate = "open"; window.say = ""; const real = window.fetch; window.fetch = async (u, o) => {
      const mt5 = /mt5\\/(pnl|refresh)|deals\\?/.test(String(u));
      if (mt5) while (window.gate === "hold") await new Promise((r) => setTimeout(r, 20));
      if (mt5 && window.gate === "fail") throw TypeError("offline");
      const r = await real(u, o);
      if (!window.say || !/mt5\\/pnl/.test(String(u))) return r;
      const j = await r.json(); return Response.json({ ...j, account: { ...j.account, status: window.say } });
    };`,
  });
  await p.open("/#calendar/2026-12-08");
  await cards(p, ["+16.50 USD", "50%", "2", "6.45"]);
  const state = (kind, text) => p.until(`(() => { const s = document.querySelector(".syncstate"); return s.dataset.kind === "${kind}" && s.innerText.trim() === "${text}" })()`);
  const again = () => p.ev(`window.dispatchEvent(new Event("atc:accounts"))`); // asks for the status now instead of at the next poll
  await state("ok", "Synced");
  await p.ev(`window.gate = "hold"`);
  await p.click(".acct .refresh");
  await state("busy", "Synchronizing");
  assert.equal(await p.ev(`document.querySelectorAll(".syncstate .lucide-circle-check, .syncstate .lucide-circle-check-big").length + "/" + document.querySelectorAll(".syncstate .spin").length + "/" + document.querySelector(".refresh").disabled`), "0/1/true");
  assert.deepEqual((await p.ev(VALUES))[0], "+16.50 USD", "the last figures stay while the new ones come");
  await p.ev(`window.gate = "fail"`);
  await state("off", "Offline");
  await p.until(`/Showing the last data received/.test(document.querySelector(".pnlproblem")?.innerText)`);
  assert.deepEqual((await p.ev(VALUES))[0], "+16.50 USD");
  await p.ev(`window.gate = "open"`);
  await again();
  await state("ok", "Synced");
  assert.equal(await p.ev(`document.querySelectorAll(".pnlproblem").length`), 0);
  for (const [status, kind, text] of [["connecting", "busy", "Connecting"], ["synchronizing", "busy", "Synchronizing"], ["stale", "warn", "Stale data"], ["broker-error", "warn", "Connection failed"], ["vps-offline", "off", "Offline"], ["synced", "ok", "Synced"]]) {
    await p.ev(`window.say = "${status}"`);
    await again();
    await state(kind, text);
    assert.equal((await p.ev(VALUES))[0], "+16.50 USD", status);
  }
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("the history of a day, a year and a range of a connected account; analytics say their period", { skip }, async () => {
  const p = await browser.page(BASE, { cookie: owner, hash: "calendar/2026-12-08" });
  await p.until(`/View trade history/.test(document.querySelector(".daypanel")?.innerText)`);
  assert.match(await p.ev(`document.querySelector(".daypanel").innerText`), /Closed trades\s*1[\s\S]*Trade history 2/, "deals and closed trades are two numbers");
  assert.notEqual(await p.ev(`getComputedStyle(document.querySelector(".daypanel .side.sell")).color`), await p.ev(`getComputedStyle(document.querySelector(".daypanel .deal .side:not(.sell), .daypanel .daynet small")).color`));
  await p.click(".dayhistory");
  await p.until(`location.hash === "#history/2026-12-08" && document.querySelectorAll("tbody tr").length === 2`);
  await p.click(".onlyday");
  await p.until(`document.querySelectorAll("tbody tr").length === 3`);
  assert.deepEqual(await p.ev(`[...document.querySelectorAll(".tradebar select option")].map((o) => o.textContent)`).catch(() => []), [], "one symbol needs no choice");
  await p.click(".period button", "Year");
  await p.until(`document.querySelector(".metric > small").textContent === "Yearly Net P&L" && document.querySelectorAll("tbody tr").length === 3`);
  // One month cannot be read: the list says that it is not complete.
  await p.ev(`(() => { const real = window.fetch; window.fetch = (u, o) => (/deals\\?month=2026-11/.test(String(u)) ? Promise.reject(TypeError("offline")) : real(u, o)); window.dispatchEvent(new Event("atc:accounts")) })()`);
  await p.until(`/The deals of 2026-11 could not be read/.test(document.querySelector(".inner").innerText)`);
  await p.click('.subtabs a[href="#analytics"]');
  await p.until(`/Period: 2026 · •••001 · USD/.test(document.querySelector(".periodname")?.innerText) && document.querySelectorAll(".figuregroup").length >= 3`);
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("nobody sees another member's account, history or entries", { skip }, async () => {
  const [a, b] = [await member(), await member()];
  await put(a, HERE + "-01", 111, { title: "PRIVATE" });
  for (const x of await accounts())
    for (const url of [`/api/mt5/pnl?account=${x.id}&from=2026-12-01&to=2026-12-31`, `/api/broker/mt5/deals?month=2026-12&account=${x.id}`]) assert.equal((await get(b, url)).status, 404, url.split("?")[0]);
  assert.deepEqual([(await get(b, "/api/entries")).body, (await get(b, "/api/mt5/accounts")).body.accounts], [[], []]);
  const p = await browser.page(BASE, { cookie: b, hash: "calendar" });
  await cards(p, ["0.00 USD", "—", "0", "—"]);
  assert.doesNotMatch(await p.ev(`document.body.innerText`), /PRIVATE|111\.00|•••00/);
  await p.close();
});

test("every width, both languages and three themes: nothing sticks out, thumbs can hit the buttons, the phone's order is right", { skip }, async () => {
  const cookie = (await form("/signin-with-chatgpt", { as: "user" })).headers.get("set-cookie").split(";")[0]; // the site takes only a few registrations in a row
  await put(cookie, HERE + "-01", -12345678.9);
  await put(cookie, HERE + "-02", 25.5);
  const WIDE = `(() => { const root = document.querySelector(".scrollpage"), edge = root.getBoundingClientRect().right; return root.scrollWidth <= root.clientWidth ? [] : [...root.querySelectorAll("*")].filter((e) => e.getBoundingClientRect().right > edge + 0.5).slice(0, 4).map((e) => e.tagName + "." + e.getAttribute("class")) })()`;
  const wrong = [];
  const SMALL = `[...document.querySelectorAll(".pnl button, .pnl a, dialog[open] button")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.height && (r.height < 40 || r.width < 24) && getComputedStyle(e).visibility !== "hidden" }).map((e) => (e.getAttribute("aria-label") || e.textContent).slice(0, 20) + " " + Math.round(e.getBoundingClientRect().height))`;
  await Promise.all(
    [["en", "light"], ["km", "midnight"], ["km", "light"], ["en", "emerald"]].map(async ([lang, theme]) => {
      for (const [who, c] of [["guest", ""], ["member", cookie], ["owner", owner]]) {
        const p = await browser.page(BASE, { cookie: c, lang, theme, hash: "calendar" });
        await p.until(`!!document.querySelector(".metric b > span") && document.querySelector(".app").dataset.theme === "${theme}"`);
        for (const width of [320, 360, 390, 430, 768, 1024, 1180, 1440, 1920]) {
          await p.size(width);
          await p.until(`innerWidth === ${width}`);
          for (const part of ["calendar", "history", "analytics"]) {
            await p.ev(`location.hash = "${part}"`);
            await p.until(`document.querySelector('.subtabs [aria-current]').getAttribute("href") === "#${part}"`);
            const at = [who, lang, theme, width, part].join(" ");
            for (const x of await p.ev(WIDE)) wrong.push(at + ": sticks out: " + x);
            if (width < 500) for (const x of await p.ev(SMALL)) wrong.push(at + ": too small: " + x);
          }
        }
        if (who === "owner") {
          // Demo is blue and Real is green in every theme, never the same.
          const [demo, real] = await p.ev(`(() => { const b = document.querySelector(".topbar .typebadge, .pickerbutton .typebadge"); return ["demo", "real"].map((x) => { b.className = "typebadge " + x; return getComputedStyle(b).color.match(/\\d+/g).map(Number) }) })()`);
          assert.ok(demo[2] > demo[1] && real[1] > real[2], `${theme}: ${demo} ${real}`);
        }
        assert.deepEqual(p.errors, []);
        await p.close();
      }
    }),
  );
  assert.deepEqual(wrong, []);
  const p = await browser.page(BASE, { cookie, hash: "calendar", width: 390, height: 844 });
  await p.until(`!!document.querySelector(".day.loss")`);
  const tops = await p.ev(`[".pickerbutton", ".acctstate", ".subtabs", ".stats", ".monthnav", ".period", ".monthgrid", ".pnllegend"].map((s) => document.querySelector(s).getBoundingClientRect().top)`);
  assert.deepEqual(tops, [...tops].sort((x, y) => x - y), "account, status, parts, figures, period, calendar, legend");
  assert.equal(await p.ev(`document.querySelector(".day.loss b").textContent`), "-12.3M");
  await p.click(".day.loss");
  await p.until(`/-12,345,678\\.90/.test(document.querySelector("dialog[open]")?.innerText)`);
  await p.still("dialog[open]");
  assert.deepEqual(await p.ev(`(() => { const b = document.querySelector("dialog[open]").getBoundingClientRect(); return [Math.round(b.left), Math.round(innerWidth - b.right), Math.round(innerHeight - b.bottom)] })()`), [0, 0, 0]);
  await p.click('dialog[open] [aria-label="Close"]');
  await p.until(NO_DIALOG);
  await p.close();
});
