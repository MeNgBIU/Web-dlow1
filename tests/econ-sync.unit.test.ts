// Phase 01: a source page that changes format must never wipe the stored calendar.
// Upstream pages are replaced by small fixtures; nothing is downloaded. Run: npm test
import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";

process.env.ATC_DB_FILE = ":memory:";
process.env.ATC_ECON_OFFLINE = "0";
delete process.env.ATC_BLS_CONTACT;
const econ = await import("../lib/server/econ.ts");
const { getDb } = await import("../lib/server/db.ts");

const YEAR = new Date().getUTCFullYear();
const MONTH = new Date().toISOString().slice(0, 7);
const FED = "https://www.federalreserve.gov/json/calendar.json";
const FOMC = "https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm";
const BEA = "https://www.bea.gov/news/schedule";

const fed = JSON.stringify({ events: [{ title: "Beige Book", time: "2:00 p.m.", month: MONTH, days: "15", type: "Beige" }] });
const fomc = `<h4>${YEAR + 1} FOMC Meetings</h4><div class="fomc-meeting__month"><strong>January</strong></div> <div class="fomc-meeting__date">26-27</div>`;
const bea = (year: number) =>
  `<h2>Year ${year}</h2><tr class="scheduled-releases-type-press"><td class="release-date">December 23 <small>8:30 AM</small></td><td class="release-title">GDP, 3rd Quarter ${year}</td></tr>`;

let pages: Record<string, string | number>;
const realFetch = globalThis.fetch;
beforeEach(() => {
  pages = { [FED]: fed, [FOMC]: fomc, [BEA]: bea(YEAR), [BEA + "/next-year"]: bea(YEAR + 1) };
  globalThis.fetch = (async (input: any) => {
    const page = pages[String(input)] ?? 404;
    return typeof page === "number" ? new Response("", { status: page }) : new Response(page);
  }) as typeof fetch;
  getDb().exec("DELETE FROM econ_events; DELETE FROM econ_sync");
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

const stored = (source: string) => (getDb().prepare("SELECT id FROM econ_events WHERE source = ? ORDER BY starts").all(source) as { id: string }[]).map((r) => r.id);
const status = (source: string) => econ.sourceStatus().find((s) => s.id === source)!;
const later = () => new Promise((r) => setTimeout(r, 5)); // the next sync gets a later timestamp

for (const [source, url, changed] of [
  ["fed", FED, JSON.stringify({ events: [] })],
  ["fomc", FOMC, "<html><body>New page design</body></html>"],
  ["bea", BEA, `<h2>Year ${YEAR}</h2><ul><li>New page design</li></ul>`],
] as const) {
  test(`${source}: a page with no readable events keeps the stored ones and is marked stale`, async () => {
    await econ.syncDue(true);
    const before = stored(source);
    assert.ok(before.length > 0);
    assert.equal(status(source).stale, false);

    pages[url] = changed;
    await later();
    await econ.syncDue(true);
    assert.deepEqual(stored(source), before, "stored events kept");
    assert.equal(status(source).stale, true);
    assert.match(status(source).error || "", /no current events/);

    pages[url] = source === "fed" ? fed : source === "fomc" ? fomc : bea(YEAR);
    await later();
    await econ.syncDue(true);
    assert.equal(status(source).stale, false, "recovers when the page is readable again");
    assert.equal(status(source).error, null);
  });
}

test("a page that lists only old events does not remove upcoming ones", async () => {
  await econ.syncDue(true);
  const before = stored("fomc");
  pages[FOMC] = fomc.replace(String(YEAR + 1), String(YEAR - 2));
  await later();
  await econ.syncDue(true);
  assert.deepEqual(stored("fomc"), before);
  assert.equal(status("fomc").stale, true);
});

test("bea: next year's events survive when only the next-year page fails or changes", async () => {
  await econ.syncDue(true);
  const before = stored("bea");
  assert.equal(before.length, 2, "this year and next year");
  for (const broken of [503, "<html>New page design</html>", `<h2>Year ${YEAR + 1}</h2>`]) {
    pages[BEA + "/next-year"] = broken;
    await later();
    await econ.syncDue(true);
    assert.deepEqual(stored("bea"), before);
    assert.equal(status("bea").error, null, "a missing next-year page is normal for part of the year");
  }
});

test("a release removed from a readable page is still removed here", async () => {
  pages[BEA] = bea(YEAR) + bea(YEAR).replace("GDP, 3rd Quarter", "Personal Income and Outlays, November");
  await econ.syncDue(true);
  assert.equal(stored("bea").length, 3);
  pages[BEA] = bea(YEAR);
  await econ.syncDue(true);
  assert.equal(stored("bea").length, 2);
});
