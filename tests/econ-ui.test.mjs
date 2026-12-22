// The Economic Calendar in a real browser: production build, headless Chrome or Edge, its own temporary database.
// FIXTURE: every event and figure here is invented and written straight into that database. Nothing is read from outside.
// Run: npm run build && npm run test:econ-ui
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { chrome, launch, sleep } from "./browser.mjs";

const PORT = "3113";
const BASE = "http://127.0.0.1:" + PORT;
const skip = chrome ? false : "Chrome or Edge is not installed (set ATC_CHROME)";
const dir = mkdtempSync(path.join(tmpdir(), "atc-econ-ui-"));
const HOUR = 3600e3;
const DAY = 24 * HOUR;
const now = Date.now();
const kh = (ms) => new Date(ms + 7 * HOUR).toISOString();
const today = kh(now).slice(0, 10);
const noon = Date.parse(today + "T05:00:00Z"); // 12:00 in Cambodia
const soon = now + 30 * HOUR + 5 * 60e3;
const month = (back) => {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - back, 1)).toISOString().slice(0, 7);
};
let site, browser;
let logs = "";

const EVENTS = [
  // id, source, kind, title, impact, starts, tentative, source_local, ref_period, metric
  ["bls|cpi", "bls", "cpi", "FIXTURE Core CPI m/m", "high", now - 2 * 60e3, 0, "local", month(1), "cpi-core"],
  ["bls|late", "bls", "cpi", "FIXTURE CPI without a figure", "high", now - 60e3, 0, "local", month(0), "cpi-headline"],
  ["bea|gdp", "bea", "gdp", "FIXTURE GDP with a very long official title, Industries, Corporate Profits, State GDP, and State Personal Income, 3rd Quarter", "high", soon, 0, "local", null, null],
  ["bea|income", "bea", "pce", "FIXTURE Personal Income", "low", soon, 0, "local", null, null],
  ["fed|min", "fed", "fomc-minutes", "FIXTURE FOMC Meeting Minutes", "medium", now + 10 * DAY, 0, "local", null, null],
  ["fomc|day", "fomc", "fomc", "FIXTURE FOMC Decision", "high", noon + 20 * DAY, 1, kh(noon + 20 * DAY).slice(0, 10), null, null],
];

before(async () => {
  if (skip) return;
  const file = path.join(dir, "site.db");
  site = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", PORT, "-H", "127.0.0.1"], {
    cwd: path.resolve(import.meta.dirname, ".."),
    env: { ...process.env, ATC_DB_FILE: file, ATC_MEDIA_DIR: path.join(dir, "media"), ATC_SESSION_SECRET: "x".repeat(40), ATC_LOCAL_AUTH: "1", ATC_ECON_OFFLINE: "1", ATC_BLS_CONTACT: "" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  for (const s of [site.stdout, site.stderr]) s.on("data", (d) => (logs += d));
  for (const end = Date.now() + 60000; ; await sleep(200)) {
    if (await fetch(BASE + "/api/econ").then((r) => r.ok, () => false)) break;
    if (Date.now() > end) throw Error("the site did not start\n" + logs);
  }
  const db = new DatabaseSync(file);
  const add = db.prepare("INSERT INTO econ_events (id, source, kind, title, currency, impact, starts, tentative, source_tz, source_local, ref_period, metric, url, seen) VALUES (?, ?, ?, ?, 'USD', ?, ?, ?, 'America/New_York', ?, ?, ?, 'https://www.bea.gov/news/schedule', ?)");
  for (const [id, source, kind, title, impact, starts, tentative, local, ref, metric] of EVENTS) add.run(id, source, kind, title, impact, starts, tentative, local, ref, metric, now);
  // the same release from a second source
  add.run("fed|gdp", "fed", "gdp", EVENTS[2][3], "high", soon, 0, "local", null, null, now);
  const obs = db.prepare("INSERT INTO econ_obs (series, period, value, footnote, first_seen, last_seen) VALUES ('CUSR0000SA0L1E', ?, ?, '', ?, ?)");
  obs.run(month(1), "101.5", now, now); // 0.5 % above the month before
  obs.run(month(2), "101", now - DAY, now); // 1.0 % above
  obs.run(month(2), "100.7", now - 9 * DAY, now - 2 * DAY); // first published: 0.7 %
  obs.run(month(3), "100", now - DAY, now);
  db.prepare("INSERT INTO econ_sync (source, last_ok, last_try, error, count, origin) VALUES ('fed', ?, ?, NULL, 6, 'fetch'), ('bea', ?, ?, NULL, 6, 'fetch')").run(now, now, now, now);
  db.close();
  browser = await launch();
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

const TITLES = `[...document.querySelectorAll(".econrow b")].map((b) => b.textContent)`;
const WIDER = `(() => { const r = document.querySelector(".scrollpage"); return r.scrollWidth - r.clientWidth; })()`;
/** All days that hold the fixtures. */
async function wide(p, rows = 6) {
  await p.click(".econtabs button", "Custom range");
  for (const [i, ms] of [now - DAY, now + 25 * DAY].entries())
    await p.ev(`(() => { const e = document.querySelectorAll(".econrange input")[${i}]; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(e, "${kh(ms).slice(0, 10)}"); e.dispatchEvent(new Event("input", { bubbles: true })); })()`);
  await p.until(`${TITLES}.length === ${rows}`);
}

test("this week first; every tab, the arrows and the date field show their own days", { skip }, async () => {
  const p = await browser.page(BASE, { hash: "economy" });
  const head = () => p.ev(`document.querySelector("#econdays").textContent`);
  const tab = (name) => p.until(`document.querySelector('.econtabs [aria-pressed="true"]')?.textContent === "${name}"`);
  await tab("This week");
  const week = await head();
  await p.click(".econtabs button", "Next week");
  await tab("Next week");
  assert.notEqual(await head(), week);
  await p.click(".econhead button", "Previous period");
  await tab("This week");
  assert.equal(await head(), week);
  await p.click(".econtabs button", "Today");
  await p.until(`${TITLES}.length > 0 && ${TITLES}.every((x) => /CPI/.test(x))`);
  await p.click(".econhead button", "Next period");
  await tab("Tomorrow");
  await p.click(".econtabs button", "Tomorrow");
  await wide(p);
  assert.deepEqual(await p.ev(`[...document.querySelectorAll(".econdate")].length`), new Set(EVENTS.map((e) => kh(e[5]).slice(0, 10))).size, "one heading for each day");
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("figures: actual, a revised previous, a late one, and a dash for what no source gives", { skip }, async () => {
  const p = await browser.page(BASE, { hash: "economy" });
  await wide(p);
  const row = (name) => p.ev(`(() => { const r = [...document.querySelectorAll(".econrow")].find((r) => r.textContent.includes("${name}")); return [r.querySelector("em").textContent, ...[...r.querySelectorAll(".num")].map((x) => x.textContent)]; })()`);
  assert.deepEqual(await row("Core CPI"), ["Released", "+0.5%", "—", "+1.0%from +0.7%"]);
  assert.deepEqual(await row("without a figure"), ["Awaiting figure", "—", "—", "—"]);
  assert.deepEqual(await row("GDP"), ["Upcoming", "—", "—", "—"]);
  assert.deepEqual(await row("FOMC Decision"), ["Time not set", "—", "—", "—"]);
  assert.equal(await p.ev(`${TITLES}.filter((x) => x.includes("GDP with")).length`), 1, "one release from two sources is one row");
  await p.close();
});

test("the countdown is right, runs each second, follows the filters, and the filters stay after a reload", { skip }, async () => {
  const p = await browser.page(BASE, { hash: "economy" });
  const left = async () => {
    const [text, at] = await p.ev(`[document.querySelector(".econnext [role=timer]").textContent, Date.now()]`);
    const [d, h, m, s] = text.match(/\d+/g).map(Number);
    return { ms: (((d * 24 + h) * 60 + m) * 60 + s) * 1000, at, text };
  };
  await p.until(`!!document.querySelector(".econnext [role=timer]")`);
  const first = await left();
  assert.match(first.text, /^\d\dd\d\dh\d\dm\d\ds$/);
  assert.ok(Math.abs(first.ms - (soon - first.at)) < 2100, "against the time of the event");
  await sleep(2100);
  assert.ok(first.ms - (await left()).ms >= 1000);
  assert.match(await p.ev(`document.querySelector(".econnext .what").textContent`), /GDP.*\+1 at the same time/);
  await p.click(".econfilters button", "Medium");
  await p.until(`document.querySelector(".econnext .what")?.textContent.includes("Minutes")`);
  await p.click(".econfilters button", "Low");
  await p.until(`document.querySelector(".econnext .what")?.textContent.includes("Personal Income")`);
  await wide(p, 2);
  assert.deepEqual(await p.ev(TITLES), ["FIXTURE Personal Income", "FIXTURE FOMC Meeting Minutes"], "two impacts are added up");
  await p.open("/?again#economy");
  await p.until(`[...document.querySelectorAll('.econfilters [aria-pressed="true"]')].map((b) => b.textContent).join() === "All,Medium,Low"`);
  await p.click(".econhead button", "Clear filters");
  await p.until(`[...document.querySelectorAll('.econfilters [aria-pressed="true"]')].map((b) => b.textContent).join() === "All,All"`);
  await p.type(".econfilters input", "interest rate decision");
  await p.until(`/No event in the next 45 days/.test(document.querySelector(".econnext").textContent)`); // only a date is known: nothing to count to
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("another time zone moves times and days, but not a date without a time; the choice is kept and News follows it", { skip }, async () => {
  const p = await browser.page(BASE, { hash: "economy" });
  await wide(p);
  const when = (tz) => new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(soon);
  const seen = () => p.ev(`[...document.querySelectorAll(".econrow")].find((r) => r.textContent.includes("GDP with")).querySelector(".clock").textContent`);
  const fomcDay = `[...document.querySelectorAll(".econlist tbody")].find((b) => b.textContent.includes("FOMC Decision")).querySelector("th").textContent`;
  assert.equal(await seen(), when("Asia/Phnom_Penh"));
  const day = await p.ev(fomcDay);
  for (const tz of ["America/New_York", "Asia/Tokyo", "UTC", "Europe/London"]) {
    await p.ev(`(() => { const e = document.querySelector(".econzone select"); e.value = "${tz}"; e.dispatchEvent(new Event("change", { bubbles: true })); })()`);
    await p.until(`document.querySelector(".econzone select").value === "${tz}"`);
    await p.until(`!!document.querySelector(".econrow")`);
    assert.equal(await seen(), when(tz), tz);
    assert.equal(await p.ev(fomcDay), day, tz);
  }
  await p.open("/?again#news");
  await p.until(`/London \\(UTC/.test(document.querySelector(".tzline")?.textContent)`);
  await p.until(`!!document.querySelector(".nevent")`);
  assert.equal(await p.ev(`[...document.querySelectorAll(".nevent")].find((r) => r.textContent.includes("GDP with")).querySelector(".when small").textContent`), when("Europe/London"));
  await p.close();
});

test("details: a press on the row or a key opens them, they say what is missing, Escape gives the focus back", { skip }, async () => {
  const p = await browser.page(BASE, { hash: "economy" });
  await wide(p);
  // the button of the name lies over the whole row, so a press anywhere in it counts
  assert.ok(await p.ev(`(() => { const r = document.querySelector(".econrow"); return [".clock", ".imp", ".go"].every((c) => { const b = r.querySelector(c).getBoundingClientRect(); return document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2) === r.querySelector("button"); }); })()`));
  await p.click(".econrow button");
  await p.until(`document.querySelector("dialog[open] .econmore h3")?.textContent.includes("Core CPI")`);
  const text = await p.ev(`document.querySelector("dialog[open]").innerText`);
  for (const x of ["+0.5%", "revised from +0.7%", "Earlier months", month(1), "Forecast: no licensed source", "Description: the source's schedule has none"]) assert.ok(text.includes(x), x);
  assert.equal(await p.ev(`document.querySelector("dialog[open] a.primary").rel`), "noopener noreferrer");
  await p.key("Escape");
  await p.until(`!document.querySelector("dialog[open]")`);
  await p.ev(`document.querySelector(".econside li button").focus()`);
  await p.key("Enter");
  await p.until(`document.querySelector("dialog[open] .econmore h3")?.textContent.includes("GDP")`);
  assert.match(await p.ev(`document.querySelector("dialog[open]").innerText`), /Actual: not released yet/);
  await p.key("Escape");
  await p.until(`!document.querySelector("dialog[open]") && !!document.activeElement.closest(".econside")`);
  // from the News page straight to one event
  await p.ev(`location.hash = "news"`);
  await p.click(".nevent", "Minutes");
  await p.until(`location.hash === "#economy" && document.querySelector("dialog[open] h3")?.textContent.includes("Minutes")`);
  await p.key("Escape");
  await p.until(`${TITLES}.some((x) => x.includes("Minutes"))`);
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("an answer that fails is said, and what was loaded stays; Refresh asks again", { skip }, async () => {
  const p = await browser.page(BASE, { hash: "economy" });
  await wide(p);
  await p.ev(`window.real = fetch; window.fetch = (u, o) => String(u).includes("/api/econ") ? Promise.resolve(new Response("", { status: 503 })) : real(u, o)`);
  await p.click(".econset button", "Refresh");
  await p.until(`/could not be loaded: HTTP 503/.test(document.querySelector(".econ .notice")?.textContent)`);
  assert.equal(await p.ev(`${TITLES}.length`), 6);
  await p.ev(`window.fetch = window.real`);
  await p.click(".econset button", "Refresh");
  await p.until(`!document.querySelector(".econ .notice")`);
  await p.close();
});

test("phones, tablets and landscape in both languages and every theme: nothing is wider than the page, buttons fit a thumb", { skip }, async () => {
  for (const [width, height, lang, theme] of [[360, 780, "km", "light"], [390, 844, "en", "midnight"], [430, 932, "km", "emerald"], [768, 1024, "en", "light"], [844, 390, "km", "midnight"], [1024, 768, "km", "light"], [1440, 900, "km", "emerald"]]) {
    const p = await browser.page(BASE, { width, height, lang, theme, hash: "economy" });
    await p.until(`!!document.querySelector(".econnext [role=timer]") && !!document.querySelector(".econside li")`);
    const name = [width, lang, theme].join(" ");
    assert.equal(await p.ev(WIDER), 0, name);
    const small = `[...document.querySelectorAll(".econ button, .econ select, .econ input, dialog[open] button")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.height && (Math.round(r.height) < 40 || Math.round(r.width) < 40); }).map((e) => (e.textContent || e.ariaLabel) + " " + [e.getBoundingClientRect().width, e.getBoundingClientRect().height])`;
    assert.deepEqual(await p.ev(small), [], name);
    const cut = `[...document.querySelectorAll(".econnext, .econside li button, .econrow")].filter((e) => e.scrollWidth > e.clientWidth + 1).length`;
    assert.equal(await p.ev(cut), 0, name + ": cut off");
    if (width <= 760) {
      await p.click(".filterbutton");
      await p.until(`!!document.querySelector("dialog[open].sheet .chips")`);
      await p.click("dialog[open] .chips button", lang === "km" ? "ខ្ពស់" : "High");
      await p.click("dialog[open] .econdone .primary");
      await p.until(`!document.querySelector("dialog[open]") && document.querySelector(".filterbutton b")?.textContent === "1"`);
    }
    assert.deepEqual(p.errors, [], name);
    await p.close();
  }
});
