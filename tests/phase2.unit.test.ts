// Phase 02 unit tests: time zones, official-source parsers (small fixtures shaped like the real
// publications), BLS values and revisions, chart bar merging (labelled replay), MP4 inspection.
// Run: npm test
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { mergeBars } from "../lib/data.ts";
import { addDays, khDayStart, khMonthRange, khParts, khWeekStart, zonedToUtc } from "../lib/time.ts";

process.env.ATC_DB_FILE = ":memory:";
process.env.ATC_ECON_OFFLINE = "1";
const econ = await import("../lib/server/econ.ts");
const media = await import("../lib/server/media.ts");

const NY = "America/New_York";
const kh = (ms: number) => khParts(ms).date + " " + khParts(ms).time;

test("08:30 New York in January is 20:30 Cambodia; in July (daylight time) 19:30", () => {
  assert.equal(kh(zonedToUtc(2027, 1, 13, 8, 30, NY)), "2027-01-13 20:30");
  assert.equal(kh(zonedToUtc(2027, 7, 14, 8, 30, NY)), "2027-07-14 19:30");
  // DST switch weekends: 2027-03-14 and 2027-11-07.
  assert.equal(kh(zonedToUtc(2027, 3, 15, 8, 30, NY)), "2027-03-15 19:30");
  assert.equal(kh(zonedToUtc(2027, 11, 8, 8, 30, NY)), "2027-11-08 20:30");
});

test("FOMC 2:00 p.m. New York crosses midnight into the next Cambodia date", () => {
  assert.equal(kh(zonedToUtc(2027, 1, 27, 14, 0, NY)), "2027-01-28 02:00");
  assert.equal(kh(zonedToUtc(2027, 6, 16, 14, 0, NY)), "2027-06-17 01:00");
});

test("Cambodia day, week and month boundaries", () => {
  assert.equal(khDayStart("2026-12-19"), Date.UTC(2026, 11, 18, 17));
  assert.equal(khWeekStart("2026-12-19"), "2026-12-14"); // Saturday -> Monday
  assert.equal(khWeekStart("2026-12-14"), "2026-12-14");
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.deepEqual(khMonthRange("2026-12"), [Date.UTC(2026, 10, 30, 17), Date.UTC(2026, 11, 31, 17)]);
  assert.throws(() => khMonthRange("2026-13"));
});

test("Fed calendar JSON: FOMC decision, press conference, minutes with times (BOM tolerated)", () => {
  const text =
    "﻿" +
    JSON.stringify({
      events: [
        { title: "FOMC Meeting", time: "2:00 p.m.", month: "2027-01", days: "26-27", type: "FOMC", description: "", link: "https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm" },
        { title: "FOMC Press Conference", time: "2:30 p.m.", month: "2027-01", days: "27", type: "FOMC", description: "", link: "" },
        { title: "FOMC Minutes", time: "2:00 p.m.", month: "2027-02", days: "17", type: "FOMC", description: "Minutes of the meeting of January 26-27", link: "https://evil.example/x" },
        { title: "Speech", time: "9:00 a.m.", month: "2027-01", days: "5", type: "Speeches", description: "", link: "" },
      ],
    });
  const ev = econ.parseFedCalendar(text);
  assert.equal(ev.length, 3);
  assert.equal(ev[0].kind, "fomc");
  assert.equal(kh(ev[0].starts), "2027-01-28 02:00");
  assert.equal(ev[0].tentative, false);
  assert.equal(ev[1].kind, "fomc-press");
  assert.equal(kh(ev[1].starts), "2027-01-28 02:30");
  assert.match(ev[2].title, /January 26-27/);
  assert.ok(ev[2].url.startsWith("https://www.federalreserve.gov/"), "links outside the Fed are not used");
  assert.throws(() => econ.parseFedCalendar("{}"));
});

test("FOMC meeting page: date only -> tentative, decision on the last day, never a hardcoded time", () => {
  const html = `<h4>2027 FOMC Meetings</h4>
    <div class="fomc-meeting__month col-xs-5"><strong>January</strong></div>
    <div class="fomc-meeting__date col-xs-4">26-27</div>
    <div class="fomc-meeting__month col-xs-5"><strong>Apr/May</strong></div>
    <div class="fomc-meeting__date col-xs-4">30-1*</div>`;
  const ev = econ.parseFomcPage(html);
  assert.equal(ev.length, 2);
  assert.equal(ev[0].sourceLocal, "2027-01-27");
  assert.equal(ev[0].tentative, true);
  assert.equal(ev[1].sourceLocal, "2027-05-01");
});

test("BEA schedule: GDP and PCE rows with time; reference period kept", () => {
  const html = `<h2>Year 2026</h2><table>
    <tr class="scheduled-releases-type-press"><td><div class="release-date">December 23</div><small class="text-muted">8:30 AM</small></td>
    <td class="release-title">GDP (Third Estimate), Industries, Corporate Profits, 3rd Quarter 2026</td></tr>
    <tr class="scheduled-releases-type-press"><td><div class="release-date">December 23</div><small class="text-muted">10:00 AM</small></td>
    <td class="release-title">Personal Income and Outlays, November 2026</td></tr>
    <tr class="scheduled-releases-type-data"><td><div class="release-date">December 24</div></td><td class="release-title">Data only</td></tr>
  </table>`;
  const ev = econ.parseBeaSchedule(html);
  assert.equal(ev.length, 2);
  assert.equal(ev[0].kind, "gdp");
  assert.equal(ev[0].refPeriod, "2026-Q3");
  assert.equal(kh(ev[0].starts), "2026-12-23 20:30");
  assert.equal(ev[1].kind, "pce");
  assert.equal(ev[1].refPeriod, "2026-11");
  assert.equal(kh(ev[1].starts), "2026-12-23 22:00");
  assert.throws(() => econ.parseBeaSchedule("<html></html>"));
});

test("BLS schedule (.ics): CPI expands into headline and core rows; date-only events are tentative", () => {
  const ics = [
    "BEGIN:VCALENDAR",
    "BEGIN:VEVENT",
    "DTSTART;TZID=US-Eastern:20270113T083000",
    "SUMMARY:Consumer Price Index for December 2026",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "DTSTART;TZID=US-Eastern:20270108T083000",
    "SUMMARY:Employment Situation for Dece",
    " mber 2026",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "DTSTART;VALUE=DATE:20270120",
    "SUMMARY:County Employment and Wages for 3rd Quarter 2026",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const ev = econ.parseBlsIcs(ics);
  const cpi = ev.filter((e) => e.kind === "cpi");
  assert.deepEqual(cpi.map((e) => e.metric).sort(), ["cpi-core", "cpi-headline"]);
  assert.equal(kh(cpi[0].starts), "2027-01-13 20:30");
  assert.equal(cpi[0].refPeriod, "2026-12");
  assert.equal(ev.filter((e) => e.kind === "nfp").length, 2, "folded SUMMARY line is unfolded");
  const qcew = ev.find((e) => e.kind === "bls")!;
  assert.equal(qcew.tentative, true);
  assert.throws(() => econ.parseBlsIcs("not a calendar"));
});

test("BLS API values: CPI m/m, payroll change in K, unemployment level", () => {
  const api = JSON.stringify({
    status: "REQUEST_SUCCEEDED",
    Results: {
      series: [
        { seriesID: "CUSR0000SA0", data: [{ year: "2026", period: "M11", value: "337.196", footnotes: [{}] }, { year: "2026", period: "M10", value: "337.476", footnotes: [] }, { year: "2026", period: "M13", value: "1", footnotes: [] }] },
        { seriesID: "CES0000000001", data: [{ year: "2026", period: "M11", value: "159209", footnotes: [{ code: "P" }] }, { year: "2026", period: "M10", value: "159215", footnotes: [] }] },
        { seriesID: "LNS14000000", data: [{ year: "2026", period: "M11", value: "4.0", footnotes: [] }] },
      ],
    },
  });
  const obs = econ.parseBlsApi(api);
  assert.equal(obs.length, 5, "annual average M13 skipped");
  assert.equal(obs.find((o) => o.series === "CES0000000001" && o.period === "2026-11")!.footnote, "P");
  const look = (s: string, p: string) => obs.find((o) => o.series === s && o.period === p)?.value;
  assert.equal(econ.metricValue("cpi-headline", "2026-11", look), "-0.1%");
  assert.equal(econ.metricValue("nfp-payrolls", "2026-11", look), "-6K");
  assert.equal(econ.metricValue("nfp-unemployment", "2026-11", look), "4.0%");
  assert.equal(econ.metricValue("cpi-headline", "2026-10", look), null, "unknown stays unknown");
  assert.throws(() => econ.parseBlsApi(JSON.stringify({ status: "REQUEST_NOT_PROCESSED", message: ["limit"] })));
});

test("stored events: actual only after release, previous with revision, forecast always empty, stale marking", async () => {
  const { getDb } = await import("../lib/server/db.ts");
  const db = getDb();
  const release = zonedToUtc(2027, 1, 13, 8, 30, NY);
  const ics = "BEGIN:VCALENDAR\nBEGIN:VEVENT\nDTSTART;TZID=US-Eastern:20270113T083000\nSUMMARY:Consumer Price Index for December 2026\nEND:VEVENT\nEND:VCALENDAR";
  // Store as if "now" were before the release, so the event is kept.
  assert.ok(econ.importBlsIcs(ics) >= 2);
  const put = db.prepare("INSERT INTO econ_obs (series, period, value, footnote, first_seen, last_seen) VALUES (?, ?, ?, '', ?, ?)");
  put.run("CUSR0000SA0", "2026-10", "337.476", 1, 1);
  put.run("CUSR0000SA0", "2026-11", "337.100", 1, 1); // first published
  put.run("CUSR0000SA0", "2026-11", "337.196", 2, 5); // revised
  put.run("CUSR0000SA0", "2026-12", "337.870", 3, 6);
  const before = econ.readEvents(release - 864e5, release + 864e5, release - 60e3).find((e) => e.key.startsWith("cpi:cpi-headline"))!;
  assert.equal(before.actual, null, "no actual before the release time");
  assert.equal(before.forecast, null);
  assert.equal(before.previous, "-0.1%");
  assert.equal(before.revisedFrom, null, "a revision that does not change the rounded figure is not flagged");
  const afterRelease = econ.readEvents(release - 864e5, release + 864e5, release + 60e3).find((e) => e.key.startsWith("cpi:cpi-headline"))!;
  assert.equal(afterRelease.actual, "+0.2%");
  // Revision: first-published Nov value gives -0.1% too here, so check a value that changes the rounding.
  put.run("CUSR0000SA0", "2026-11", "336.700", 0, 0);
  const revised = econ.readEvents(release - 864e5, release + 864e5, release + 60e3).find((e) => e.key.startsWith("cpi:cpi-headline"))!;
  assert.equal(revised.previous, "-0.1%");
  assert.equal(revised.revisedFrom, "-0.2%", "original publication kept as a revision note");
  // Source status: an old success with a newer failure is stale; it is not shown as an empty day.
  db.prepare("INSERT OR REPLACE INTO econ_sync (source, last_ok, last_try, error, count, origin) VALUES ('fed', ?, ?, 'HTTP 503', 3, 'fetch')").run(1000, 2000);
  const fed = econ.sourceStatus(3000).find((s) => s.id === "fed")!;
  assert.equal(fed.stale, true);
  assert.equal(fed.error, "HTTP 503");
  const bls = econ.sourceStatus().find((s) => s.id === "bls")!;
  assert.equal(bls.enabled, true, "owner import enables the BLS schedule without a contact setting");
  assert.equal(bls.origin, "owner-import");
});

test("chart bars (labelled replay): open candle update, one new bar, duplicate, out-of-order", () => {
  const b = (time: number, close: number) => ({ time, open: close, high: close, low: close, close, volume: 0 });
  const start = [b(100, 1), b(200, 2), b(300, 3)];
  const live = mergeBars(start, [b(300, 3.5)]);
  assert.deepEqual(live.map((x) => x.close), [1, 2, 3.5], "the open candle is updated in place");
  const next = mergeBars(live, [b(300, 3.6), b(400, 4)]);
  assert.equal(next.length, 4, "exactly one new bar at the boundary");
  assert.equal(mergeBars(next, [b(400, 4), b(400, 4)]).length, 4, "duplicates do not add bars");
  assert.equal(mergeBars(next, [b(200, 9)]), next, "a late, out-of-order response is ignored");
  const gap = mergeBars(next, [b(600, 6), b(500, 5)]);
  assert.deepEqual(gap.map((x) => x.time), [100, 200, 300, 400, 500, 600], "backfilled gap is sorted");
  assert.equal(mergeBars(gap, [b(700, 7)], 3).length, 3, "capped to the newest bars");
});

test("MP4 inspection: H.264+AAC accepted with duration; HEVC and non-MP4 rejected", async () => {
  const fx = path.join(import.meta.dirname, "fixtures");
  const ok = await media.probeMp4(path.join(fx, "h264-aac.mp4"));
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.video, "avc1");
    assert.equal(ok.audio, "mp4a");
    assert.ok(Math.abs(ok.duration - 3) < 0.2);
    assert.equal(ok.width, 320);
  }
  const hevc = await media.probeMp4(path.join(fx, "hevc.mp4"));
  assert.equal(hevc.ok, false);
  const tmp = mkdtempSync(path.join(tmpdir(), "atc-probe-"));
  const { writeFileSync } = await import("node:fs");
  writeFileSync(path.join(tmp, "fake.mp4"), "<html>not a video</html>".repeat(4));
  assert.equal((await media.probeMp4(path.join(tmp, "fake.mp4"))).ok, false);
  writeFileSync(path.join(tmp, "a.png"), Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]));
  assert.equal(await media.sniffImage(path.join(tmp, "a.png")), "image/png");
  assert.equal(await media.sniffImage(path.join(tmp, "fake.mp4")), null);
});

test("P&L fixtures: +12.50 -0.50 -0.20 -0.05 = +11.75; duplicate and deposit ignored; -2.00 day -> month +9.75", async () => {
  const { normalize, totals } = await import("../lib/server/pnl.ts");
  const trade = { id: "1001", type: "DEAL_TYPE_SELL", symbol: "XAUUSD", time: "2026-12-03T02:00:00.000Z", profit: 12.5, commission: -0.5, swap: -0.2, fee: -0.05 };
  const one = totals([normalize(trade)!]);
  assert.equal(one.days["2026-12-03"], "11.75");
  const withNoise = totals([
    normalize(trade)!,
    normalize({ ...trade })!, // same ticket again
    normalize({ id: "2001", type: "DEAL_TYPE_BALANCE", time: "2026-12-03T03:00:00.000Z", profit: 500 })!, // deposit
    normalize({ id: "2002", type: "DEAL_TYPE_CREDIT", time: "2026-12-03T03:00:00.000Z", profit: 50 })!,
    normalize({ id: "2003", type: "DEAL_TYPE_BONUS", time: "2026-12-03T03:00:00.000Z", profit: 25 })!,
  ]);
  assert.equal(withNoise.days["2026-12-03"], "11.75");
  assert.equal(withNoise.count, 1);
  const month = totals([normalize(trade)!, normalize({ id: "1002", type: "DEAL_TYPE_BUY", time: "2026-12-04T05:00:00.000Z", profit: -2 })!]);
  assert.equal(month.days["2026-12-04"], "-2.00");
  assert.equal(month.month, "9.75");
  // Separate commission charge deals count; floating P&L is never part of deals.
  const fees = totals([normalize({ id: "3001", type: "DEAL_TYPE_COMMISSION_DAILY", time: "2026-12-05T05:00:00.000Z", profit: -1.25 })!]);
  assert.equal(fees.month, "-1.25");
  // Decimal arithmetic: 0.1 + 0.2 is exactly 0.30.
  const dec = totals([normalize({ id: "a", type: "DEAL_TYPE_BUY", time: "2026-12-05T05:00:00Z", profit: 0.1 })!, normalize({ id: "b", type: "DEAL_TYPE_BUY", time: "2026-12-05T06:00:00Z", profit: 0.2 })!]);
  assert.equal(dec.month, "0.30");
});

test("P&L: 16:59:59 UTC and 17:00:00 UTC fall on different Cambodia dates", async () => {
  const { normalize } = await import("../lib/server/pnl.ts");
  assert.equal(normalize({ id: "1", type: "DEAL_TYPE_BUY", time: "2026-12-03T16:59:59Z", profit: 1 })!.khDate, "2026-12-03");
  assert.equal(normalize({ id: "2", type: "DEAL_TYPE_BUY", time: "2026-12-03T17:00:00Z", profit: 1 })!.khDate, "2026-12-04");
  assert.equal(normalize({ id: "3", type: "DEAL_TYPE_BUY", time: "not a date", profit: 1 }), null);
});

test("broker helpers: server type only from the name; instrument resolution asks when several match", async () => {
  const b = await import("../lib/server/broker.ts");
  assert.equal(b.serverType("Lirunex-Demo"), "demo");
  assert.equal(b.serverType("Lirunex-Live2"), "real");
  assert.equal(b.serverType("LirunexLimited-Server"), "unknown");
  assert.deepEqual(b.resolveSymbol("XAUUSD", ["EURUSD", "XAUUSD"]), { name: "XAUUSD" });
  assert.deepEqual(b.resolveSymbol("XAUUSD", ["XAUUSD.m"]), { name: "XAUUSD.m" });
  assert.deepEqual(b.resolveSymbol("XAUUSD", ["XAUUSD.m", "XAUUSD+"]), { choices: ["XAUUSD.m", "XAUUSD+"] });
  assert.deepEqual(b.resolveSymbol("XAUUSD", ["XAUUSD.m", "XAUUSD+"], "XAUUSD+"), { name: "XAUUSD+" });
  assert.equal(b.resolveSymbol("XAUUSD", ["XAUEUR", "XAUUSDVERYLONGNAME"]), null);
});
