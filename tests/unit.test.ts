// Unit tests for shared logic. Run: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { brokerLogo, brokerSite, httpsHost, initials, LIRUNEX_URL } from "../lib/brokers.ts";
import { dailyTotals, demoBars, demoQuotes, fmt, khDate, signed, youtubeId } from "../lib/data.ts";
import { parseFeed } from "../lib/server/news.ts";

test("USD fixture: +12.50 and -3.25 on one day total +9.25; -2.00 day makes the month +7.25", () => {
  const usd = [
    { date: "2026-12-03", amount: 12.5, currency: "USD" },
    { date: "2026-12-03", amount: -3.25, currency: "USD" },
    { date: "2026-12-04", amount: -2.0, currency: "USD" },
  ];
  const days = dailyTotals(usd);
  assert.equal(days["2026-12-03"], 9.25);
  assert.equal(days["2026-12-04"], -2);
  const values = Object.values(days);
  const net = values.reduce((s, v) => s + Math.round(v * 1e6), 0) / 1e6;
  assert.equal(net, 7.25);
  assert.equal(values.filter((v) => v > 0).length, 1, "one winning day");
  assert.equal(values.filter((v) => v < 0).length, 1, "one losing day");
});

test("adding 500 USC leaves the USD ledger unchanged", () => {
  const all = [
    { date: "2026-12-03", amount: 12.5, currency: "USD" },
    { date: "2026-12-03", amount: -3.25, currency: "USD" },
    { date: "2026-12-04", amount: -2.0, currency: "USD" },
    { date: "2026-12-03", amount: 500, currency: "USC" },
  ];
  const usd = dailyTotals(all.filter((e) => e.currency === "USD"));
  assert.deepEqual(usd, { "2026-12-03": 9.25, "2026-12-04": -2 });
  assert.deepEqual(dailyTotals(all.filter((e) => e.currency === "USC")), { "2026-12-03": 500 });
});

test("a zero-net day is kept (distinguishable from an empty day) and is neither win nor loss", () => {
  const d = dailyTotals([
    { date: "2026-12-05", amount: 1.1 },
    { date: "2026-12-05", amount: -1.1 },
  ]);
  assert.equal(d["2026-12-05"], 0);
  assert.equal("2026-12-06" in d, false);
});

test("Cambodia date rolls over at 17:00 UTC", () => {
  assert.equal(khDate(Date.UTC(2026, 11, 3, 16, 59, 59)), "2026-12-03");
  assert.equal(khDate(Date.UTC(2026, 11, 3, 17, 0, 0)), "2026-12-04");
});

test("demo data opens on the V4 sample: XAUUSD 2,658.42, +22.14 (+0.84%)", () => {
  const q = demoQuotes().XAUUSD;
  assert.equal(fmt(q.price, 2), "2,658.42");
  assert.equal(signed(q.price - q.prev!, 2), "+22.14");
  assert.equal(signed(((q.price - q.prev!) / q.prev!) * 100), "+0.84");
  const bars = demoBars("XAUUSD", "1h");
  assert.equal(bars.length, 1400); // ceil(1400 * 3600 / 3600) hourly bars, as in V4
  assert.equal(fmt(bars.at(-1)!.close, 2), "2,658.42");
  assert.equal(fmt(bars.at(-1)!.open, 2), "2,655.24");
  for (const b of bars) assert.ok(b.high >= Math.max(b.open, b.close) && b.low <= Math.min(b.open, b.close));
});

test("demo data is deterministic", () => {
  assert.deepEqual(demoBars("EURUSD", "15m").slice(-5), demoBars("EURUSD", "15m").slice(-5));
});

test("YouTube links: watch, short, embed, live, youtu.be; https only", () => {
  const id = "dQw4w9WgXcQ";
  for (const u of [
    "https://www.youtube.com/watch?v=" + id,
    "https://youtube.com/shorts/" + id,
    "https://www.youtube.com/embed/" + id,
    "https://www.youtube.com/live/" + id,
    "https://youtu.be/" + id,
    "https://m.youtube.com/watch?v=" + id,
  ])
    assert.equal(youtubeId(u), id, u);
  assert.equal(youtubeId("http://youtu.be/" + id), "");
  assert.equal(youtubeId("https://evil.example/watch?v=" + id), "");
});

test("broker links: exact Lirunex URL accepted; unsafe links rejected; logo only for Lirunex domain", () => {
  assert.equal(httpsHost(LIRUNEX_URL), "client.lirunextrd.com");
  assert.equal(LIRUNEX_URL, "https://client.lirunextrd.com/auth/signup?partnerId=376601&affiliateId=82020");
  for (const bad of ["http://client.lirunextrd.com/", "https://user:pw@x.com/", "https://x.com:8443/", "https://intranet.local/", "https://a b.com/", "javascript:alert(1)"])
    assert.equal(httpsHost(bad), "", bad);
  assert.equal(brokerLogo(" lirunex ", "client.lirunextrd.com"), "/brokers/lirunex.webp");
  assert.equal(brokerLogo("Lirunex", "lirunex.evil.com"), null);
  assert.equal(brokerLogo("Other", "client.lirunextrd.com"), null);
  assert.equal(initials("Angkor broker"), "AB");
});

test("the broker's website: the saved link without path and referral code, nothing for an unsafe link", () => {
  assert.equal(brokerSite(LIRUNEX_URL), "https://client.lirunextrd.com/");
  for (const bad of ["", "http://client.lirunextrd.com/", "javascript:alert(1)", "https://user:pw@x.com/"]) assert.equal(brokerSite(bad), "", bad);
});

test("RSS parser keeps only https links on the expected host", () => {
  const xml = `<rss><channel>
    <item><title>Rate decision</title><link><![CDATA[https://www.federalreserve.gov/newsevents/a.htm]]></link><pubDate>Thu, 17 Dec 2026 19:00:00 GMT</pubDate></item>
    <item><title>Phish</title><link>https://evil.example/x</link><pubDate>Thu, 17 Dec 2026 19:00:00 GMT</pubDate></item>
    <item><title>Plain</title><link>http://www.federalreserve.gov/b.htm</link><pubDate>Thu, 17 Dec 2026 19:00:00 GMT</pubDate></item>
  </channel></rss>`;
  const items = parseFeed(xml, "Federal Reserve", "www.federalreserve.gov");
  assert.equal(items.length, 1);
  assert.equal(items[0].title, "Rate decision");
  assert.equal(items[0].at, Date.UTC(2026, 11, 17, 19));
});
