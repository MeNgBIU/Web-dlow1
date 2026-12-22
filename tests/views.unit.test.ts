// Display helpers of the P&L calendar, News and Economic Calendar.
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { test } from "node:test";
import { artOf, categoriesOf, topicOf } from "../lib/newsView.ts";
import { routeOf } from "../lib/data.ts";
import { dayCosts, dealParts, journalPeriod, journalStats, monthCells, monthsBetween, niceScale, shortMoney } from "../lib/pnlView.ts";
import { accountLook, linkSteps, STATUS_TEXT, syncLook, type Status } from "../lib/status.ts";

test("a deal's text is split into its parts, and other text is not guessed", () => {
  assert.deepEqual(dealParts("SELL 0.1 · P 12.5 · C -0.5 · S -0.2 · F -0.05"), { side: "SELL", volume: "0.1", profit: 12.5, commission: -0.5, swap: -0.2, fee: -0.05 });
  assert.deepEqual(dealParts("COMMISSION_DAILY · P -0.25 · C 0 · S 0 · F 0"), { side: "COMMISSION_DAILY", volume: "", profit: -0.25, commission: 0, swap: 0, fee: 0 });
  assert.equal(dealParts("BUY 0.30000000000000004 · P 1 · C 0 · S 0 · F 0")?.volume, "0.3");
  assert.equal(dealParts("my own note"), null);
  assert.equal(dealParts(undefined), null);
});

test("a day's costs add up without floating error, and one unknown deal makes them unknown", () => {
  const row = { body: "BUY 0.1 · P 1 · C -0.1 · S 0.2 · F 0" };
  assert.deepEqual(dayCosts([row, row, row]), { commission: -0.3, swap: 0.6, fee: 0 });
  assert.deepEqual(dayCosts([row, { body: "COMMISSION_DAILY · P -0.25 · C 0 · S 0 · F 0" }]), { commission: -0.35, swap: 0.2, fee: 0 }, "a separate commission posting is commission, as on the server");
  assert.equal(dayCosts([row, { body: "?" }]), null);
});

test("manual entries: win rate and profit factor", () => {
  assert.deepEqual(journalStats([10, -5, 20, 0]), { winRate: 50, profitFactor: 6 });
  assert.deepEqual(journalStats([10]), { winRate: 100, profitFactor: null });
  assert.deepEqual(journalStats([]), { winRate: null, profitFactor: null });
});

test("short amounts for a phone's calendar cell", () => {
  const cases: [number, string][] = [[0, "0.00"], [48.05, "+48.05"], [-5.6, "-5.60"], [99.999, "+100"], [-924.3, "-924"], [999.7, "+1K"], [1302.85, "+1.3K"], [-150_000, "-150K"], [2_500_000, "+2.5M"]];
  for (const [v, text] of cases) assert.equal(shortMoney(v), text);
});

test("the squares of a month: whole weeks from Monday, 28 to 31 days, leap years, a new year", () => {
  const cases: [string, number, string, string][] = [
    ["2026-12", 31, "2026-11-30", "2027-01-03"], // starts on a Tuesday, ends in the next year
    ["2027-02", 28, "2027-02-01", "2027-02-28"], // four weeks exactly
    ["2028-02", 29, "2028-01-31", "2028-03-05"], // a leap year
    ["2100-02", 28, "2100-02-01", "2100-02-28"], // not a leap year
    ["2026-11", 30, "2026-10-26", "2026-12-06"], // starts on a Sunday: six weeks
  ];
  for (const [month, days, first, last] of cases) {
    const cells = monthCells(month);
    const inside = cells.filter((c) => c.inside);
    assert.deepEqual([cells.length % 7, inside.length, cells[0].date, cells.at(-1)!.date], [0, days, first, last], month);
    assert.deepEqual(inside.map((c) => c.day), Array.from({ length: days }, (_, i) => i + 1), month);
    assert.equal(new Date(cells[0].date + "T00:00:00Z").getUTCDay(), 1, "Monday first");
    assert.ok(inside.every((c) => c.date.startsWith(month + "-")));
    cells.forEach((c, i) => i && assert.equal(Date.parse(c.date) - Date.parse(cells[i - 1].date), 864e5, "no day twice, none left out"));
  }
});

test("the months a range touches, the newest first", () => {
  assert.deepEqual(monthsBetween("2026-11-30", "2027-01-01"), ["2027-01", "2026-12", "2026-11"]);
  assert.deepEqual(monthsBetween("2026-12-05", "2026-12-05"), ["2026-12"]);
  assert.deepEqual([monthsBetween("2026-12-05", "2026-12-04"), monthsBetween("", "2026-12-04"), monthsBetween("2026-12-05", "")], [[], [], []]);
});

test("manual entries of a period: days and months add up exactly, break-even days count, days outside do not", () => {
  const rows = [
    { date: "2026-11-30", amount: 5 }, { date: "2026-12-01", amount: 0.1 }, { date: "2026-12-01", amount: 0.2 },
    { date: "2026-12-02", amount: 10 }, { date: "2026-12-02", amount: -10 }, { date: "2027-01-01", amount: -1 }, { amount: 7 },
  ];
  assert.deepEqual(journalPeriod(rows, "2026-12-01", "2026-12-31"), { days: [{ date: "2026-12-01", net: "0.3", trades: 2 }, { date: "2026-12-02", net: "0", trades: 2 }], months: [{ month: "2026-12", net: "0.3", trades: 4 }] });
  assert.deepEqual(journalPeriod(rows, "2026-11-01", "2027-01-31").months.map((m) => [m.month, m.net]), [["2026-11", "5"], ["2026-12", "0.3"], ["2027-01", "-1"]]);
  assert.deepEqual(journalPeriod([], "2026-12-01", "2026-12-31"), { days: [], months: [] });
});

test("the connection's status: a check mark only for the server's own synced, never while something is running", () => {
  assert.deepEqual((Object.keys(STATUS_TEXT) as Status[]).filter((s) => syncLook(s).kind === "ok"), ["synced"]);
  assert.equal(syncLook("synced", { asked: true }).en, "Synchronizing");
  assert.equal(syncLook("synced", { offline: true }).en, "Offline");
  assert.equal(syncLook(null).kind, "busy");
  const says = (s: Status) => syncLook(s).en;
  assert.deepEqual([says("queued"), says("connecting"), says("synchronizing"), says("synced"), says("broker-error"), says("vps-offline"), says("stale")], ["Connecting", "Connecting", "Synchronizing", "Synced", "Connection failed", "Offline", "Stale data"]);
  assert.equal(syncLook("reconnect", { asked: true }).kind, "warn", "a press on Refresh does not hide that the account needs a new sign-in");
});

test("the MT5 accounts page: a verified step only while the account is signed in, stored history never looks like a session", () => {
  const all = Object.keys(STATUS_TEXT) as Status[];
  const at = (status: Status, live: boolean, error: string | null = null) => ({ status, live, error, lastSync: 1 });
  assert.deepEqual(all.filter((s) => linkSteps(at(s, true)).history === "ok"), ["synced"]);
  for (const s of all) {
    const ended = linkSteps(at(s, false));
    assert.ok(![ended.signedIn, ended.readOnly, ended.history].includes("ok"), s + " without a session");
    assert.deepEqual(linkSteps(at(s, true), true), { signedIn: "off", readOnly: "off", history: "old" }, s + " while the website does not answer");
    assert.equal(accountLook(at(s, false), true).en, "Offline");
  }
  assert.equal(linkSteps({ status: "reconnect", live: false, lastSync: null }).history, "off");
  assert.deepEqual(all.filter((s) => accountLook(at(s, true)).kind === "ok"), ["synced"]);
  assert.equal(accountLook(at("reconnect", false, "session-expired")).en, "Session expired");
  assert.equal(accountLook(at("reconnect", false, "replaced")).en, "Reconnection required");
  assert.equal(accountLook(at("queued", true)).en, "Synchronizing");
  assert.equal(accountLook(at("broker-error", true, "timeout")).en, "Sync failed");
});

test("a topic comes only from the publisher's address", () => {
  const fed = (p: string) => topicOf({ source: "Federal Reserve", url: "https://www.federalreserve.gov/newsevents/pressreleases/" + p })?.[1];
  assert.equal(fed("monetary20261209a.htm"), "Monetary policy");
  assert.equal(fed("bcreg20261217a.htm"), "Banking regulation");
  assert.equal(fed("other20261217a.htm"), undefined);
  assert.equal(topicOf({ source: "ECB", url: "https://www.ecb.europa.eu/press/govcdec/otherdec/2026/html/x.en.html" })?.[1], "Governing Council");
  assert.equal(topicOf({ source: "ECB", url: "https://www.ecb.europa.eu/press/pr/date/2026/html/x.en.html" }), null);
  assert.equal(topicOf({ source: "ECB", url: "bad" }), null);
});

test("every page has one address, earlier addresses still work, and unknown ones open the dashboard", () => {
  assert.deepEqual(routeOf("#calendar/2026-12-18"), { route: "calendar", detail: "2026-12-18" });
  assert.deepEqual(routeOf("#news"), { route: "news", detail: "" });
  assert.deepEqual(routeOf("#tradingview"), { route: "chart", detail: "public" }, "the address used before the redesign");
  for (const hash of ["", "#", "#nothing", "#__proto__", "#constructor/x"]) assert.equal(routeOf(hash).route, "dashboard", hash);
});

test("the axis of the P&L chart has round steps, covers every value and has no negative zero", () => {
  assert.deepEqual(niceScale(-924.3, 1335.8), { min: -1000, max: 2000, ticks: [-1000, 0, 1000, 2000] });
  for (const [low, high] of [[0, 0], [0, 0.07], [-3.25, 19.75], [-1e6, 0], [-5, 250_000]]) {
    const { min, max, ticks } = niceScale(low, high);
    assert.ok(min <= low && max >= high && ticks.length >= 2 && ticks.length <= 8, `${low}..${high}`);
    assert.ok(!ticks.some((n) => Object.is(n, -0)) && (low > 0 || ticks.includes(0)));
  }
});

test("every headline gets a drawing that exists", () => {
  const files = new Set(readdirSync(new URL("../public/art", import.meta.url)).map((f) => "/art/" + f));
  const fed = "https://www.federalreserve.gov/newsevents/pressreleases/";
  for (const [source, url, art] of [
    ["ECB", "https://www.ecb.europa.eu/press/govcdec/otherdec/2026/html/x.en.html", "ecb"],
    ["ECB", "https://www.ecb.europa.eu/press/pr/date/2026/html/x.en.html", "coins"],
    ["Federal Reserve", fed + "enforcement20261217a.htm", "gavel"],
    ["Federal Reserve", fed + "monetary20261209a.htm", "coins"],
    ["Federal Reserve", fed + "other20261209a.htm", "fed"],
    ["Somebody else", "bad", "fed"],
  ]) {
    assert.equal(artOf({ source, url }), `/art/news-${art}.webp`);
    assert.ok(files.has(artOf({ source, url })));
  }
});

test("a story's categories come from its source and its own words, never from a guess", () => {
  const fed = "https://www.federalreserve.gov/newsevents/pressreleases/";
  const ecb = "https://www.ecb.europa.eu/press/pr/date/2026/html/x.en.html";
  // Real headlines of 2026-12 (Federal Reserve and ECB feeds).
  assert.deepEqual(categoriesOf({ source: "ECB", title: "ECB wage tracker at 2.7% in 2027", url: ecb }), ["banks", "economy"]);
  assert.deepEqual(categoriesOf({ source: "ECB", title: "ECB selects design for new euro banknotes", url: ecb }), ["banks"]);
  assert.deepEqual(categoriesOf({ source: "ECB", title: "Monetary policy decisions", url: ecb }), ["banks", "economy"]);
  assert.deepEqual(categoriesOf({ source: "Federal Reserve", title: "Federal Reserve Board issues enforcement action with former employee of Heritage State Bank", url: fed + "enforcement20261217a.htm" }), ["banks"]);
  assert.deepEqual(categoriesOf({ source: "Federal Reserve", title: "Federal Reserve issues FOMC statement", url: fed + "monetary20261209a.htm" }), ["banks", "economy"]);
  // "fixed-dollar thresholds" is not about currencies.
  assert.deepEqual(categoriesOf({ source: "Federal Reserve", title: "Board invites comment on fixed-dollar thresholds to reflect changes in the economy", url: fed + "bcreg20261217a.htm" }), ["banks", "economy"]);
  // Words only, in the chips' order; a community post is never a central bank.
  assert.deepEqual(categoriesOf({ source: "community", title: "Gold and the dollar index", body: "Bitcoin and stablecoins fell; exchange rates moved" }), ["gold", "forex", "crypto"]);
  assert.deepEqual(categoriesOf({ source: "community", title: "Weekly plan", body: "" }), []);
  assert.deepEqual(categoriesOf({ source: "community", title: "Goldman notes", body: "" }), [], "a word inside another word does not count");
});
