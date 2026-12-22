// The Economic Calendar page: days, time zones (daylight saving included), filters, states and comparisons. Invented events.
import assert from "node:assert/strict";
import { test } from "node:test";
import { against, askRange, cleanFilter, daysProblem, eventDay, matches, MAX_DAYS, nextEvent, nextHigh, periodDays, periodOf, stateOf, stepDays, tidyEvents, timeLeft, zoneKey, zoneName, zoneOf } from "../lib/econView.ts";
import { askFor, type EconEvent } from "../lib/newsView.ts";
import { addDays, offsetName, zoneDayStart, zoneParts } from "../lib/time.ts";

const at = (s: string) => Date.parse(s);
const KH = "Asia/Phnom_Penh", NY = "America/New_York", LONDON = "Europe/London";
const en = (_: string, x: string) => x;
let n = 0;
const event = (e: Partial<EconEvent>): EconEvent => ({ id: "e" + n++, source: "bea", sourceName: "BEA", kind: "gdp", title: "GDP (Third Estimate)", currency: "USD", impact: "high", starts: at("2026-12-23T13:30Z"), tentative: false, sourceLocal: "2026-12-23 08:30", refPeriod: null, metric: null, seen: 0, actual: null, forecast: null, previous: null, revisedFrom: null, url: "https://www.bea.gov/", ...e });

test("periods: today, tomorrow, weeks from Monday to Sunday, over the end of a year", () => {
  assert.deepEqual(periodDays("today", "2026-12-22"), ["2026-12-22", "2026-12-22"]);
  assert.deepEqual(periodDays("tomorrow", "2026-12-31"), ["2027-01-01", "2027-01-01"]);
  assert.deepEqual(periodDays("week", "2026-12-22"), ["2026-12-21", "2026-12-27"]);
  assert.deepEqual(periodDays("week", "2026-12-27"), ["2026-12-21", "2026-12-27"], "Sunday belongs to the week before it");
  assert.deepEqual(periodDays("next", "2026-12-22"), ["2026-12-28", "2027-01-03"]);
});

test("steps keep the number of days and the tab follows the days", () => {
  const week = periodDays("week", "2026-12-22");
  assert.equal(periodOf(stepDays(week, 1), "2026-12-22"), "next");
  assert.equal(periodOf(stepDays(stepDays(week, 1), -1), "2026-12-22"), "week");
  assert.equal(periodOf(stepDays(week, -1), "2026-12-22"), "custom");
  assert.equal(periodOf(stepDays(["2026-12-22", "2026-12-22"], 1), "2026-12-22"), "tomorrow");
  assert.deepEqual(stepDays(["2026-12-01", "2026-12-10"], 1), ["2026-12-11", "2026-12-20"]);
});

test("a custom range says what is wrong with it", () => {
  assert.equal(daysProblem(["2026-12-22", "2026-12-22"]), null);
  assert.equal(daysProblem(["2026-12-22", "2026-12-21"]), "order");
  assert.equal(daysProblem(["", "2026-12-21"]), "date");
  assert.equal(daysProblem(["2026-13-40", "2026-12-21"]), "date");
  assert.equal(daysProblem(["2026-01-01", addDays("2026-01-01", MAX_DAYS - 1)]), null);
  assert.equal(daysProblem(["2026-01-01", addDays("2026-01-01", MAX_DAYS)]), "long");
});

test("no request is longer than the server allows, in every zone and over both clock changes", () => {
  for (const tz of [KH, "UTC", LONDON, NY, "Asia/Tokyo"])
    for (const first of ["2026-02-20", "2026-10-01", "2026-12-22", "2025-03-01"]) {
      const range = askRange([first, addDays(first, MAX_DAYS - 1)], tz);
      for (const [a, b] of askFor(range, at("2026-12-22T04:00Z"))) assert.ok(b > a && b - a <= 62 * 864e5, tz + " " + first);
    }
  assert.equal(askFor(askRange(["2026-12-21", "2026-12-27"], KH), at("2026-12-22T04:00Z")).length, 1, "this week and the next event come together");
});

test("days and times follow the clocks of the zone, daylight saving included", () => {
  assert.deepEqual(zoneParts(at("2026-12-23T19:30Z"), KH), { date: "2026-12-24", time: "02:30" });
  assert.deepEqual(zoneParts(at("2026-12-23T13:30Z"), NY), { date: "2026-12-23", time: "08:30" });
  assert.deepEqual(zoneParts(at("2026-07-14T12:30Z"), NY), { date: "2026-07-14", time: "08:30" }, "08:30 in New York is an hour earlier in UTC in summer");
  // New York 2026: forward on 8 March, back on 1 November. London: 29 March and 25 October.
  assert.equal(zoneDayStart("2026-03-09", NY) - zoneDayStart("2026-03-08", NY), 23 * 3600e3);
  assert.equal(zoneDayStart("2026-11-02", NY) - zoneDayStart("2026-11-01", NY), 25 * 3600e3);
  assert.equal(zoneDayStart("2026-03-30", LONDON) - zoneDayStart("2026-03-29", LONDON), 23 * 3600e3);
  assert.equal(zoneDayStart("2026-12-22", KH), at("2026-12-21T17:00Z"));
  assert.equal(offsetName(at("2026-12-22T00:00Z"), KH), "UTC+7");
  assert.equal(offsetName(at("2026-01-15T00:00Z"), NY), "UTC-5");
  assert.equal(offsetName(at("2026-07-15T00:00Z"), NY), "UTC-4");
  assert.equal(offsetName(at("2026-07-15T00:00Z"), "Asia/Kolkata"), "UTC+5:30");
  assert.deepEqual(zoneParts(zoneDayStart("2026-04-24", "Africa/Cairo"), "Africa/Cairo").date, "2026-04-24", "clocks that change at midnight");
});

test("the saved zone is one of the list, otherwise Cambodia", () => {
  assert.equal(zoneOf("Europe/London"), LONDON);
  for (const bad of ["", null, 7, "Mars/Base", {}]) assert.equal(zoneOf(bad), KH);
  assert.equal(zoneKey("local"), "local");
  assert.ok(zoneOf("local"));
  assert.equal(zoneName(en, KH, at("2026-12-22T00:00Z")), "Cambodia (UTC+7)");
  assert.equal(zoneName(en, LONDON, at("2026-07-01T00:00Z")), "London (UTC+1)");
  assert.equal(zoneName(en, "UTC", 0), "UTC");
});

test("a date without a time stays that date in every zone", () => {
  const fomc = event({ tentative: true, starts: at("2027-01-27T05:00Z"), sourceLocal: "2027-01-27" });
  for (const tz of [KH, NY, "America/Los_Angeles", "Pacific/Auckland"]) assert.equal(eventDay(fomc, tz), "2027-01-27", tz);
  assert.equal(eventDay(event({ starts: at("2026-12-30T19:00Z") }), KH), "2026-12-31", "02:00 the next day in Cambodia");
});

test("states: nothing is called released without its figure", () => {
  const now = at("2026-12-23T14:00Z");
  assert.equal(stateOf(event({ starts: now + 1 }), now), "upcoming");
  assert.equal(stateOf(event({}), now), "past");
  assert.equal(stateOf(event({ metric: "cpi-core" }), now), "waiting");
  assert.equal(stateOf(event({ metric: "cpi-core", actual: "0.0%" }), now), "released");
  assert.equal(stateOf(event({ tentative: true, starts: now - 3600e3 }), now), "tentative", "some time today");
  assert.equal(stateOf(event({ tentative: true, starts: now - 25 * 3600e3 }), now), "past");
});

test("every release once, in order of time and then impact", () => {
  const list = tidyEvents([event({ title: "B", impact: "low" }), event({ title: "A" }), event({ title: "a", id: "again" }), event({ title: "C", starts: 1 })]);
  assert.deepEqual(list.map((e) => e.title), ["C", "A", "B"]);
});

test("the next event has a set time and follows the filters; the high-impact list keeps dates without a time", () => {
  const now = at("2026-12-22T04:00Z");
  const all = tidyEvents([
    event({ title: "gone", starts: now - 1 }),
    event({ title: "date only", tentative: true, starts: now + 1e6 }),
    event({ title: "minutes", kind: "fomc-minutes", impact: "medium", starts: now + 3e6 }),
    event({ title: "GDP", starts: now + 4e6 }),
  ]);
  assert.equal(nextEvent(all, now)?.title, "minutes");
  assert.equal(nextEvent(all.filter((e) => matches(e, { impact: ["high"], currency: [], query: "" })), now)?.title, "GDP");
  assert.equal(nextEvent([], now), undefined);
  assert.deepEqual(nextHigh(all, now).map((e) => e.title), ["date only", "GDP"]);
});

test("search finds the usual names of a release; several choices of one kind are added up", () => {
  const f = (query: string, impact: string[] = [], currency: string[] = []) => ({ query, impact, currency });
  const fomc = event({ kind: "fomc", title: "FOMC Statement & Rate Decision", sourceName: "Federal Reserve" });
  assert.ok(matches(fomc, f("Interest Rate")));
  assert.ok(matches(event({ kind: "nfp", title: "Unemployment rate (SA)" }), f("NFP")));
  assert.ok(matches(event({ kind: "cpi", title: "Core CPI m/m" }), f("inflation")));
  assert.ok(!matches(fomc, f("CPI")));
  assert.ok(matches(fomc, f("", ["high", "low"], ["USD"])));
  assert.ok(!matches(fomc, f("", ["medium"])) && !matches(fomc, f("", [], ["EUR"])));
  assert.deepEqual(cleanFilter({ impact: ["low", "x", "high"], currency: ["EUR", "USD"] }), { impact: ["high", "low"], currency: ["USD"] });
  for (const bad of [null, 5, "x", { impact: "high" }]) assert.deepEqual(cleanFilter(bad), { impact: [], currency: [] });
});

test("the countdown never goes below zero", () => {
  assert.deepEqual(timeLeft(((1 * 24 + 21) * 3600 + 40 * 60 + 25) * 1000), ["01", "21", "40", "25"]);
  assert.deepEqual(timeLeft(-5000), ["00", "00", "00", "00"]);
  assert.deepEqual(timeLeft(120 * 864e5), ["120", "00", "00", "00"]);
});

test("actual against forecast: numbers of one unit only, and a missing figure is not zero", () => {
  assert.equal(against("+0.3%", "0.2%"), 1);
  assert.equal(against("-0.1%", "+0.1%"), -1);
  assert.equal(against("+144K", "144K"), 0);
  assert.equal(against("$1,250.5B", "$1,300B"), -1);
  assert.equal(against("49.8", "50"), -1);
  assert.equal(against("0.0%", null), null);
  assert.equal(against(null, "0.1%"), null);
  assert.equal(against("1.2M", "900K"), null, "other units are not compared");
});
