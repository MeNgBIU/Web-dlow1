// API integration tests against a running server with an ISOLATED test database.
// Run: npm run test:api   (builds nothing; starts `next start` on port 3101 with a temp DB)
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";

const PORT = 3101;
const BASE = "http://127.0.0.1:" + PORT;
const LIRUNEX = "https://client.lirunextrd.com/auth/signup?partnerId=376601&affiliateId=82020";
let server;
let dir;

before(async () => {
  dir = mkdtempSync(path.join(tmpdir(), "atc-test-"));
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], {
    env: { ...process.env, ATC_DB_FILE: path.join(dir, "test.db"), ATC_LOCAL_AUTH: "1", ATC_SESSION_SECRET: "test-secret-".padEnd(40, "x") },
    stdio: "ignore",
  });
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(BASE + "/api/brokers")).ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw Error("server did not start");
});
after(() => {
  server?.kill();
  try {
    rmSync(dir, { recursive: true, force: true });
  } catch {}
});

async function signIn(as) {
  const r = await fetch(BASE + "/signin-with-chatgpt", {
    method: "POST",
    redirect: "manual",
    body: new URLSearchParams({ as, return_to: "/#calendar" }),
  });
  assert.equal(r.status, 303);
  assert.equal(r.headers.get("location"), "/#calendar");
  return r.headers.get("set-cookie").split(";")[0];
}
const post = (url, cookie, body, header) =>
  fetch(BASE + url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie, "X-Angkor": header },
    body: JSON.stringify(body),
  });

test("guest sees exactly one published Lirunex card, seeded once, with the sign-in link", async () => {
  const a = await (await fetch(BASE + "/api/brokers")).json();
  const b = await (await fetch(BASE + "/api/brokers")).json();
  assert.equal(a.brokers.length, 1);
  assert.equal(b.brokers.length, 1, "not republished on each load");
  assert.equal(a.brokers[0].name, "Lirunex");
  assert.equal(a.brokers[0].url, LIRUNEX);
  assert.equal(a.canManage, false);
  assert.equal(a.signIn, "/signin-with-chatgpt?return_to=%2F%23brokers");
});

test("public pages carry the website name Dlowfinancial and not the old one", async () => {
  const home = await (await fetch(BASE + "/")).text();
  assert.match(home, /<title>Dlowfinancial \| /);
  assert.match(home, /<meta name="application-name" content="Dlowfinancial"/);
  assert.match(home, /<meta property="og:site_name" content="Dlowfinancial"/);
  assert.match(home, /src="\/brand\/logo\.webp"[^>]*\/><b translate="no">Dlow<span>financial<\/span><\/b>/, "logo and name in two colours in the header");
  assert.match(home, /<link rel="icon" href="\/brand\/icon-32\.png"/);
  assert.match(home, /<link rel="apple-touch-icon" href="\/brand\/apple-touch-icon\.png"/);
  assert.doesNotMatch(home, /favicon\.svg|og:image|twitter:image|rel="manifest"/);
  assert.equal((await fetch(BASE + "/favicon.svg")).status, 404);
  const signIn = await (await fetch(BASE + "/signin-with-chatgpt")).text();
  assert.match(signIn, /· Dlowfinancial<\/title>/);
  for (const page of [home, signIn]) assert.doesNotMatch(page, /trading community/i);
});

test("guest cannot read records or change brokers", async () => {
  assert.equal((await fetch(BASE + "/api/entries")).status, 401);
  assert.equal((await post("/api/brokers", "", { op: "save", name: "X", url: "https://x.com/", published: true }, "broker-editor")).status, 401);
});

test("a signed-in non-owner cannot manage brokers", async () => {
  const user = await signIn("user");
  const r = await post("/api/brokers", user, { op: "save", name: "X", url: "https://x.com/", published: true }, "broker-editor");
  assert.equal(r.status, 403);
  const listing = await (await fetch(BASE + "/api/brokers", { headers: { Cookie: user } })).json();
  assert.equal(listing.canManage, false);
});

test("records are private per user and P&L fixtures add up", async () => {
  const user = await signIn("user");
  const owner = await signIn("owner");
  const add = (cookie, e) => post("/api/entries", cookie, e, "editor");
  const fixtures = [
    { id: "t1", kind: "trade", title: "XAUUSD", body: "", url: "", date: "2026-12-03", amount: 12.5, currency: "USD" },
    { id: "t2", kind: "trade", title: "XAUUSD", body: "", url: "", date: "2026-12-03", amount: -3.25, currency: "USD" },
    { id: "t3", kind: "trade", title: "EURUSD", body: "", url: "", date: "2026-12-04", amount: -2, currency: "USD" },
    { id: "t4", kind: "trade", title: "XAUUSD", body: "", url: "", date: "2026-12-03", amount: 500, currency: "USC" },
  ];
  for (const f of fixtures) assert.equal((await add(user, f)).status, 200);
  const mine = await (await fetch(BASE + "/api/entries", { headers: { Cookie: user } })).json();
  const usd = mine.filter((e) => e.currency === "USD");
  const sum = usd.reduce((s, e) => s + Math.round(e.amount * 1e6), 0) / 1e6;
  assert.equal(sum, 7.25);
  assert.equal(mine.filter((e) => e.currency === "USC").length, 1);
  const theirs = await (await fetch(BASE + "/api/entries", { headers: { Cookie: owner } })).json();
  assert.equal(theirs.length, 0, "another account cannot read these records");
  // The owner cannot delete the user's record by id either.
  await post("/api/entries", owner, { remove: true, id: "t1" }, "editor");
  const still = await (await fetch(BASE + "/api/entries", { headers: { Cookie: user } })).json();
  assert.ok(still.some((e) => e.id === "t1"));
});

test("entry validation: missing header, bad YouTube link, http link", async () => {
  const user = await signIn("user");
  assert.equal((await post("/api/entries", user, { id: "x1", kind: "news", title: "t", body: "b", url: "" }, "wrong")).status, 403);
  assert.equal((await post("/api/entries", user, { id: "x2", kind: "lesson", title: "t", body: "", url: "https://example.com/v" }, "editor")).status, 400);
  assert.equal((await post("/api/entries", user, { id: "x3", kind: "news", title: "t", body: "b", url: "http://example.com/" }, "editor")).status, 400);
  // Phase 02: new lesson records are uploaded video files; a new YouTube lesson record is refused.
  const yt = await post("/api/entries", user, { id: "x4", kind: "lesson", title: "t", body: "", url: "https://youtu.be/dQw4w9WgXcQ", done: true }, "editor");
  assert.equal(yt.status, 400);
  const ok = await post("/api/entries", user, { id: "x5", kind: "news", title: "t", body: "b", url: "https://example.com/", done: true }, "editor");
  assert.equal(ok.status, 200);
});

test("owner: publish, stale edit rejected, unpublish and delete without recreation", async () => {
  const owner = await signIn("owner");
  const send = (b) => post("/api/brokers", owner, b, "broker-editor");
  const created = await (await send({ op: "save", name: "Lirunex Limited", url: "https://broker.example.com/r?a=1", published: true, accent: "teal" })).json();
  assert.equal(created.published, true);
  const edited = await (await send({ op: "save", name: "LIRUNEX", url: created.url, published: true, prior: { id: created.id, updated: created.updated } })).json();
  assert.equal(edited.name, "LIRUNEX");
  // Another broker cannot be listed, as a card, a draft or a renamed card.
  for (const body of [{ name: "Exness", published: true }, { name: "Exness", published: false }, { name: "XM", published: true, prior: { id: edited.id, updated: edited.updated } }]) {
    const r = await send({ op: "save", url: created.url, ...body });
    assert.deepEqual([r.status, (await r.json()).error], [400, "broker-unsupported"]);
  }
  const stale = await send({ op: "save", name: "Lirunex", url: created.url, published: true, prior: { id: created.id, updated: created.updated } });
  assert.equal(stale.status, 409);
  const hidden = await (await send({ op: "hide", id: edited.id, updated: edited.updated })).json();
  assert.equal(hidden.published, false);
  let guest = await (await fetch(BASE + "/api/brokers")).json();
  assert.ok(!guest.brokers.some((b) => b.id === created.id), "unpublished card hidden from visitors");
  assert.equal((await send({ op: "remove", id: hidden.id, updated: hidden.updated })).status, 200);
  guest = await (await fetch(BASE + "/api/brokers")).json();
  const ownerView = await (await fetch(BASE + "/api/brokers", { headers: { Cookie: owner } })).json();
  assert.ok(!ownerView.brokers.some((b) => b.id === created.id), "deleted, not recreated");
  assert.equal(guest.brokers.filter((b) => b.name === "Lirunex").length, 1);
});

test("market news endpoint answers with items[] and at", async () => {
  const j = await (await fetch(BASE + "/api/market-news")).json();
  assert.ok(Array.isArray(j.items));
  assert.ok(j.items.length <= 12);
  assert.equal(typeof j.at, "number");
});

// Phase 01: bad input gets a clear refusal, never a server error.
test("impossible dates are refused with 400", async () => {
  const user = await signIn("user");
  const trade = (date) => post("/api/entries", user, { id: "d1", kind: "trade", title: "XAUUSD", date, amount: 1, currency: "USD" }, "editor");
  for (const date of ["2026-13-45", "2026-00-10", "2026-02-30", "2027-02-29", "2026-12-32", "", null]) assert.equal((await trade(date)).status, 400, String(date));
  assert.equal((await trade("2028-02-29")).status, 200, "a real leap day is accepted");
});

test("a damaged session cookie counts as signed out", async () => {
  for (const value of ["%E0%A4%A", "%", "%zz.abc", "a.b", "", "."]) {
    const headers = { Cookie: "atc_session=" + value };
    const brokers = await fetch(BASE + "/api/brokers", { headers });
    assert.equal(brokers.status, 200, value);
    assert.equal((await brokers.json()).canManage, false);
    assert.equal((await fetch(BASE + "/api/entries", { headers })).status, 401, value);
  }
});

test("sign-in from a blank, unreadable or foreign origin is refused with 403", async () => {
  const send = (origin) =>
    fetch(BASE + "/signin-with-chatgpt", { method: "POST", redirect: "manual", headers: { Origin: origin }, body: new URLSearchParams({ as: "user" }) });
  for (const origin of ["null", "not a url", "https://evil.example"]) {
    const r = await send(origin);
    assert.equal(r.status, 403, origin);
    assert.equal(r.headers.get("set-cookie"), null);
  }
  assert.equal((await send(BASE)).status, 303, "the site's own sign-in page still works");
});
