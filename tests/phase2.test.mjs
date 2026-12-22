// Phase 02 integration tests against `next start` with an ISOLATED database and media folder, plus a local
// fake MetaApi on 127.0.0.1 (no real provider, no money, no broker login). Run: npm run test:api
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHmac } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { after, before, test } from "node:test";

const PORT = 3102;
const FAKE = 3199;
const BASE = "http://127.0.0.1:" + PORT;
const SECRET = "phase2-secret-".padEnd(40, "y");
const FX = path.join(import.meta.dirname, "fixtures");
let server;
let dir;

// ---------- fake MetaApi ----------
const fake = { accounts: new Map(), creates: [], deletes: [], deploys: [], seq: 0, symbols: ["XAUUSD.m", "XAUUSD+", "EURUSD"] };
function dealsFor() {
  const d = [];
  // 1000 non-trading filler deals force a second page.
  for (let i = 0; i < 1000; i++) d.push({ id: "f" + i, type: "DEAL_TYPE_BALANCE", time: "2026-12-02T01:00:00.000Z", profit: 0 });
  d.push({ id: "1001", type: "DEAL_TYPE_SELL", symbol: "XAUUSD.m", time: "2026-12-03T02:00:00.000Z", volume: 0.1, profit: 12.5, commission: -0.5, swap: -0.2, fee: -0.05 });
  d.push({ id: "1001", type: "DEAL_TYPE_SELL", symbol: "XAUUSD.m", time: "2026-12-03T02:00:00.000Z", volume: 0.1, profit: 12.5, commission: -0.5, swap: -0.2, fee: -0.05 });
  d.push({ id: "2001", type: "DEAL_TYPE_BALANCE", time: "2026-12-03T03:00:00.000Z", profit: 500 });
  d.push({ id: "1002", type: "DEAL_TYPE_BUY", symbol: "EURUSD", time: "2026-12-04T05:00:00.000Z", volume: 0.1, profit: -2 });
  d.push({ id: "1003", type: "DEAL_TYPE_BUY", symbol: "EURUSD", time: "2026-11-30T16:59:59.000Z", profit: 100 }); // November in Cambodia
  d.push({ id: "1004", type: "DEAL_TYPE_BUY", symbol: "EURUSD", time: "2026-11-30T17:00:00.000Z", profit: 1 }); // 1 December in Cambodia
  return d;
}
const fakeServer = createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  const send = (status, body, headers = {}) => {
    res.writeHead(status, { "Content-Type": "application/json", ...headers });
    res.end(body === undefined ? "" : JSON.stringify(body));
  };
  if (req.headers["auth-token"] !== "test-token") return send(401, { error: "E_AUTH" });
  let raw = "";
  for await (const c of req) raw += c;
  const p = url.pathname;
  if (p === "/known-mt-servers/5/search") {
    const q = (url.searchParams.get("query") || "").toLowerCase();
    return send(200, q.includes("lirunex") ? { "Lirunex Limited": ["Lirunex-Demo", "Lirunex-Live"], "Exness Technologies Ltd": ["Exness-MT5Trial8"] } : {});
  }
  if (p === "/users/current/accounts" && req.method === "POST") {
    const body = JSON.parse(raw);
    const txid = req.headers["transaction-id"];
    fake.creates.push({ txid, body });
    if (fake.creates.filter((c) => c.txid === txid).length === 1) return send(202, { message: "wait" }, { "Retry-After": "1" });
    let acc = [...fake.accounts.values()].find((a) => a.txid === txid);
    if (!acc) {
      acc = { id: "acc" + ++fake.seq + "abcdef", txid, state: "DRAFT", connectionStatus: "DISCONNECTED", info: null };
      fake.accounts.set(acc.id, acc);
    }
    return send(201, { id: acc.id, state: acc.state });
  }
  const m = /^\/users\/current\/accounts\/([^/]+)(\/.*)?$/.exec(p);
  const acc = m && fake.accounts.get(m[1]);
  if (!acc) return send(404, { error: "NotFoundError" });
  const rest = m[2] || "";
  if (rest === "/configuration-link") return send(200, { configurationLink: "https://app.metaapi.cloud/configure-trading-account-credentials/" + acc.id });
  if (rest === "" && req.method === "GET") return send(200, { _id: acc.id, state: acc.state, connectionStatus: acc.connectionStatus, region: "vint-hill" });
  if (rest === "" && req.method === "DELETE") {
    fake.accounts.delete(acc.id);
    fake.deletes.push(acc.id);
    return send(204);
  }
  if (rest === "/deploy") {
    fake.deploys.push(acc.id);
    acc.state = "DEPLOYED";
    acc.connectionStatus = "CONNECTED";
    return send(204);
  }
  if (rest === "/account-information") return send(200, acc.info);
  if (rest.startsWith("/history-deals/time/")) {
    const [, , , s, e] = rest.split("/");
    const [from, to] = [Date.parse(decodeURIComponent(s)), Date.parse(decodeURIComponent(e))];
    const all = dealsFor().filter((d) => Date.parse(d.time) >= from && Date.parse(d.time) < to);
    const off = Number(url.searchParams.get("offset"));
    const lim = Number(url.searchParams.get("limit"));
    return send(200, all.slice(off, off + lim));
  }
  if (rest === "/symbols") return send(200, fake.symbols);
  if (/\/symbols\/[^/]+\/current-price$/.test(rest)) return send(200, { symbol: "EURUSD", bid: 1.08456, ask: 1.08466, time: new Date().toISOString() });
  if (rest.includes("/historical-market-data/")) {
    const n = Number(url.searchParams.get("limit"));
    const start = Date.parse("2026-12-18T00:00:00Z");
    const tf = rest.includes("/1d/") ? 864e5 : 36e5;
    // Newest first, as the provider returns them.
    return send(200, Array.from({ length: Math.min(n, 50) }, (_, i) => ({ time: new Date(start - i * tf).toISOString(), open: 1.08, high: 1.09, low: 1.07, close: 1.0845 + i / 1e5, tickVolume: 10 })));
  }
  return send(404, { error: "unknown" });
});

// ---------- server under test ----------
async function startServer() {
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], {
    env: {
      ...process.env,
      ATC_DB_FILE: path.join(dir, "test.db"),
      ATC_MEDIA_DIR: path.join(dir, "media"),
      ATC_LOCAL_AUTH: "1",
      ATC_SESSION_SECRET: SECRET,
      ATC_ECON_OFFLINE: "1",
      ATC_TEST_MODE: "1",
      ATC_METAAPI_TEST_URL: "http://127.0.0.1:" + FAKE,
      ATC_METAAPI_TOKEN: "test-token",
      ATC_METAAPI_ENABLED: "1",
      ATC_MAX_UPLOAD_MB: "5",
    },
    stdio: "ignore",
  });
  for (let i = 0; i < 80; i++) {
    try {
      if ((await fetch(BASE + "/api/brokers")).ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw Error("server did not start");
}
async function stopServer() {
  if (!server) return;
  const done = new Promise((r) => server.once("exit", r));
  server.kill();
  await done;
}
before(async () => {
  dir = mkdtempSync(path.join(tmpdir(), "atc-p2-"));
  await new Promise((r) => fakeServer.listen(FAKE, "127.0.0.1", r));
  await startServer();
});
after(async () => {
  await stopServer();
  fakeServer.close();
  try {
    rmSync(dir, { recursive: true, force: true });
  } catch {}
});

// Session cookies signed with the test secret (same format as the app's local sign-in).
function cookie(id, days = 1) {
  const data = Buffer.from(JSON.stringify({ id, name: id, exp: Date.now() + days * 864e5 })).toString("base64url");
  return "atc_session=" + data + "." + createHmac("sha256", SECRET).update(data).digest("base64url");
}
const OWNER = cookie("local-owner");
const call = (url, who, init = {}) => fetch(BASE + url, { ...init, headers: { ...(init.headers || {}), ...(who ? { Cookie: who } : {}) } });
const postJson = (url, who, body, header) => call(url, who, { method: "POST", headers: { "Content-Type": "application/json", "X-Angkor": header }, body: JSON.stringify(body) });
/** The lessons made in these tests. The one that comes with the website (migration 8) has its own tests in academy.test.mjs. */
const INTRO = "00000000-0000-4000-8000-000000000001";
const lessons = async (who) => {
  const j = await (await call("/api/lessons", who)).json();
  return { ...j, lessons: j.lessons.filter((l) => l.id !== INTRO), intro: j.lessons.some((l) => l.id === INTRO) };
};

async function upload(who, lessonId, kind, file, name, { stopAfter } = {}) {
  const bytes = readFileSync(file);
  const r = await postJson("/api/uploads", who, { lessonId, kind, filename: name, size: bytes.length }, "lesson-editor");
  const up = await r.json();
  if (!r.ok) return { status: r.status, body: up };
  const cut = Math.floor(bytes.length / 2);
  const put = (from, to) =>
    call(`/api/uploads/${up.id}?offset=${from}`, who, { method: "PUT", headers: { "X-Angkor": "lesson-editor", "Content-Type": "application/octet-stream" }, body: bytes.subarray(from, to) });
  assert.equal((await put(0, cut)).status, 200);
  if (stopAfter === "half") return { id: up.id, bytes, cut };
  assert.equal((await put(cut, bytes.length)).status, 200);
  const done = await call(`/api/uploads/${up.id}`, who, { method: "POST", headers: { "X-Angkor": "lesson-editor" }, body: "{}" });
  return { status: done.status, body: await done.json(), id: up.id };
}

// ---------- Stage 2: video lessons ----------

test("lessons: roles enforced on the server; URL sources refused", async () => {
  const guest = await lessons();
  assert.deepEqual(guest.lessons, []);
  assert.equal(guest.intro, true, "only the lesson that comes with the website");
  assert.equal(guest.canManage, false);
  const user = cookie("member-1");
  assert.equal((await postJson("/api/lessons", null, { action: "save", lesson: { titleEn: "x" } }, "lesson-editor")).status, 401);
  assert.equal((await postJson("/api/lessons", user, { action: "save", lesson: { titleEn: "x" } }, "lesson-editor")).status, 403);
  assert.equal((await postJson("/api/uploads", user, { lessonId: "x", kind: "video", filename: "a.mp4", size: 10 }, "lesson-editor")).status, 403);
  assert.equal((await postJson("/api/lessons", OWNER, { action: "save", lesson: { titleEn: "x" } }, "wrong")).status, 403, "custom header required");
  for (const k of ["url", "youtube", "embed", "iframe"])
    assert.equal((await postJson("/api/lessons", OWNER, { action: "save", lesson: { titleEn: "x", [k]: "https://youtu.be/dQw4w9WgXcQ" } }, "lesson-editor")).status, 400, k);
  const expired = cookie("local-owner", -1);
  assert.equal((await postJson("/api/lessons", expired, { action: "save", lesson: { titleEn: "x" } }, "lesson-editor")).status, 401, "expired session");
});

test("lessons: draft hidden, interrupted upload resumes, publish, guest plays and seeks, unpublish removes access, survives restart", async () => {
  const saved = await (await postJson("/api/lessons", OWNER, { action: "save", lesson: { titleKm: "មេរៀន ១", titleEn: "Lesson 1", description: "d", category: "Basics", sort: 1 } }, "lesson-editor")).json();
  const id = saved.lesson.id;
  assert.equal(saved.lesson.status, "draft");
  assert.equal((await postJson("/api/lessons", OWNER, { action: "publish", id }, "lesson-editor")).status, 409, "no publish without a playable video");

  // Interrupted upload: half sent, then resume from the server's offset.
  const half = await upload(OWNER, id, "video", path.join(FX, "h264-aac.mp4"), "lesson.mp4", { stopAfter: "half" });
  const progress = await (await call("/api/uploads/" + half.id, OWNER)).json();
  assert.equal(progress.received, half.cut);
  const wrong = await call(`/api/uploads/${half.id}?offset=0`, OWNER, { method: "PUT", headers: { "X-Angkor": "lesson-editor" }, body: half.bytes.subarray(0, 10) });
  assert.equal(wrong.status, 409);
  assert.equal((await wrong.json()).received, half.cut);
  assert.equal((await call(`/api/uploads/${half.id}`, OWNER, { method: "POST", headers: { "X-Angkor": "lesson-editor" }, body: "{}" })).status, 409, "incomplete upload cannot finish");
  await call(`/api/uploads/${half.id}?offset=${half.cut}`, OWNER, { method: "PUT", headers: { "X-Angkor": "lesson-editor" }, body: half.bytes.subarray(half.cut) });
  const done = await call(`/api/uploads/${half.id}`, OWNER, { method: "POST", headers: { "X-Angkor": "lesson-editor" }, body: "{}" });
  const ready = await done.json();
  assert.equal(done.status, 200);
  assert.equal(ready.state, "ready");
  assert.match(ready.codecs, /^avc1\+mp4a 320x180$/);
  const video = ready.video;
  assert.match(video, /^\/api\/media\/v-[0-9a-f-]{36}$/, "opaque key");

  assert.equal((await lessons()).lessons.length, 0, "draft hidden from guests");
  assert.equal((await call(video, null)).status, 404, "draft media hidden even by direct URL");
  assert.equal((await call(video, cookie("member-1"))).status, 404);
  assert.equal((await call(video, OWNER)).status, 200, "owner can preview the draft");

  assert.equal((await postJson("/api/lessons", OWNER, { action: "publish", id }, "lesson-editor")).status, 200);
  const list = await lessons();
  assert.equal(list.lessons.length, 1);
  assert.equal(list.lessons[0].status, undefined, "visitors do not get editor fields");
  const range = await call(video, null, { headers: { Range: "bytes=100-199" } });
  assert.equal(range.status, 206);
  assert.equal(range.headers.get("content-range"), `bytes 100-199/${half.bytes.length}`);
  assert.equal((await range.arrayBuffer()).byteLength, 100);
  assert.equal(range.headers.get("accept-ranges"), "bytes");
  assert.equal(range.headers.get("x-content-type-options"), "nosniff");
  assert.equal((await call(video, null, { headers: { Range: "bytes=999999-" } })).status, 416);
  const full = await call(video, null);
  assert.equal(full.headers.get("content-type"), "video/mp4");
  assert.equal((await full.arrayBuffer()).byteLength, half.bytes.length);

  // Progress is per user.
  const a = cookie("member-a");
  const b = cookie("member-b");
  assert.equal((await postJson("/api/lessons/progress", a, { id, position: 2, completed: true }, "editor")).status, 200);
  assert.deepEqual((await lessons(a)).progress[id], { position: 2, completed: true });
  assert.equal((await lessons(b)).progress[id], undefined);

  // Restart: the published lesson and its file persist.
  await stopServer();
  await startServer();
  const again = await lessons();
  assert.equal(again.lessons.length, 1);
  assert.equal((await call(video, null, { headers: { Range: "bytes=0-9" } })).status, 206);

  assert.equal((await postJson("/api/lessons", OWNER, { action: "unpublish", id }, "lesson-editor")).status, 200);
  assert.equal((await lessons()).lessons.length, 0);
  assert.equal((await call(video, null)).status, 404, "unpublish removes direct access");

  // Replacement keeps the old video until the new one is ready; then the old file is gone.
  const replaced = await upload(OWNER, id, "video", path.join(FX, "h264-aac.mp4"), "v2.mp4");
  assert.equal(replaced.status, 200);
  assert.notEqual(replaced.body.video, video);
  assert.equal((await call(video, OWNER)).status, 404, "old asset removed after the swap");

  assert.equal((await postJson("/api/lessons", OWNER, { action: "delete", id }, "lesson-editor")).status, 200);
  assert.equal((await call(replaced.body.video, OWNER)).status, 404);
});

test("lessons: invalid files rejected and cleaned up", async () => {
  const saved = await (await postJson("/api/lessons", OWNER, { action: "save", lesson: { titleEn: "Bad files" } }, "lesson-editor")).json();
  const id = saved.lesson.id;
  const hevc = await upload(OWNER, id, "video", path.join(FX, "hevc.mp4"), "hevc.mp4");
  assert.equal(hevc.status, 422);
  assert.match(hevc.body.error, /hvc1|H\.264/);
  const fake = await upload(OWNER, id, "video", path.join(import.meta.dirname, "api.test.mjs"), "renamed.mp4");
  assert.equal(fake.status, 422, "a non-MP4 renamed to .mp4 is rejected by signature");
  assert.equal((await postJson("/api/uploads", OWNER, { lessonId: id, kind: "video", filename: "x.mov", size: 100 }, "lesson-editor")).status, 415);
  assert.equal((await postJson("/api/uploads", OWNER, { lessonId: id, kind: "video", filename: "x.mp4", size: 6 * 1024 * 1024 }, "lesson-editor")).status, 413, "byte limit");
  const thumb = await upload(OWNER, id, "thumb", path.join(FX, "h264-aac.mp4"), "t.png");
  assert.equal(thumb.status, 422, "thumbnail must really be an image");
  const listed = await lessons(OWNER);
  assert.equal(listed.lessons.find((l) => l.id === id).ready, false);
  const db = new DatabaseSync(path.join(dir, "test.db"));
  const states = db.prepare("SELECT state FROM uploads WHERE lesson_id = ?").all(id).map((r) => r.state);
  db.close();
  assert.ok(states.every((s) => s === "failed"), "failed uploads are recorded as failed and their files removed");
  await postJson("/api/lessons", OWNER, { action: "delete", id }, "lesson-editor");
});

// ---------- Stage 3: calendar API ----------

test("economic calendar API answers offline with sources and no invented values", async () => {
  const r = await call("/api/econ");
  assert.equal(r.status, 200);
  const j = await r.json();
  assert.ok(Array.isArray(j.events));
  assert.ok(j.sources.some((s) => s.id === "bls" && !s.enabled && s.reason), "BLS schedule honestly not configured");
  assert.equal((await call("/api/econ?from=10&to=5")).status, 400);
  assert.equal((await call("/api/econ", cookie("member-1"), { method: "POST", headers: { "X-Angkor": "econ-import" }, body: "x" })).status, 403);
  const ics = "BEGIN:VCALENDAR\nBEGIN:VEVENT\nDTSTART;TZID=US-Eastern:20270113T083000\nSUMMARY:Consumer Price Index for December 2026\nEND:VEVENT\nEND:VCALENDAR";
  const imp = await call("/api/econ", OWNER, { method: "POST", headers: { "X-Angkor": "econ-import" }, body: ics });
  assert.equal(imp.status, 200);
  const from = Date.UTC(2027, 0, 13);
  const ev = (await (await call(`/api/econ?from=${from}&to=${from + 864e5}`)).json()).events;
  const cpi = ev.find((e) => e.title.startsWith("CPI m/m"));
  assert.ok(cpi, "imported CPI event listed");
  assert.equal(cpi.forecast, null);
  assert.equal(cpi.tentative, false);
});

// ---------- Stage 4: broker connection ----------

test("broker: guest and bad input refused; servers only from the provider directory; no credential fields", async () => {
  const cfg = await (await call("/api/broker/config")).json();
  assert.equal(cfg.available, true);
  assert.equal((await call("/api/broker/servers?q=lirunex")).status, 401);
  assert.equal((await postJson("/api/broker/connect", null, { broker: "Lirunex Limited", server: "Lirunex-Demo" }, "broker-connect")).status, 401);
  const u = cookie("trader-x");
  const dir = await (await call("/api/broker/servers?q=lirunex", u)).json();
  assert.deepEqual(dir.brokers, [{ broker: "Lirunex Limited", servers: [{ name: "Lirunex-Demo", type: "demo" }, { name: "Lirunex-Live", type: "real" }] }]);
  const other = await postJson("/api/broker/connect", u, { broker: "Exness Technologies Ltd", server: "Exness-MT5Trial8" }, "broker-connect");
  assert.deepEqual([other.status, (await other.json()).error], [403, "broker-unsupported"]);
  const bad = await postJson("/api/broker/connect", u, { broker: "Lirunex Limited", server: "Lirunex-Made-Up" }, "broker-connect");
  assert.equal(bad.status, 400);
  assert.equal((await bad.json()).error, "unknown-server");
  assert.equal((await postJson("/api/broker/connect", u, { broker: "Lirunex Limited", server: "Lirunex-Demo", password: "x" }, "broker-connect")).status, 400);
  assert.equal((await postJson("/api/broker/connect", u, { broker: "Lirunex Limited", server: "Lirunex-Demo" }, "nope")).status, 403);
  assert.equal((await postJson("/api/broker/verify", u, {}, "broker-connect")).status, 404, "nothing to verify");
});

test("broker: hosted flow, read-only verification, idempotent P&L sync, isolation, disconnect", async () => {
  const a = cookie("trader-a");
  const b = cookie("trader-b");
  const pick = { broker: "Lirunex Limited", server: "Lirunex-Demo" };
  const first = await (await postJson("/api/broker/connect", a, pick, "broker-connect")).json();
  assert.equal(first.state, "creating", "provider answered 202");
  const second = await (await postJson("/api/broker/connect", a, pick, "broker-connect")).json();
  assert.equal(second.state, "pending");
  assert.match(second.link, /^https:\/\/app\.metaapi\.cloud\//);
  const creates = fake.creates.filter((c) => c.body.name.startsWith("Angkor"));
  assert.equal(new Set(creates.slice(-2).map((c) => c.txid)).size, 1, "same transaction id reused");
  for (const c of creates) assert.ok(!("login" in c.body) && !("password" in c.body), "draft has no credentials");
  const accId = [...fake.accounts.values()].at(-1).id;

  // Not finished on the provider page yet.
  let v = await (await postJson("/api/broker/verify", a, {}, "broker-connect")).json();
  assert.equal(v.connection.step, "waiting-for-user");
  assert.equal((await call("/api/broker/mt5/deals?month=2026-12", a)).status, 404, "no data before verification");
  // Credentials entered on MetaApi: account becomes UNDEPLOYED, we deploy it, then verify.
  fake.accounts.get(accId).state = "UNDEPLOYED";
  v = await (await postJson("/api/broker/verify", a, {}, "broker-connect")).json();
  assert.equal(v.connection.step, "deploying");
  assert.ok(fake.deploys.includes(accId));
  fake.accounts.get(accId).info = { broker: "Lirunex Limited", currency: "USD", server: "Lirunex-Demo", login: 51234567, type: "ACCOUNT_TRADE_MODE_DEMO", tradeAllowed: false, investorMode: true };
  v = await (await postJson("/api/broker/verify", a, {}, "broker-connect")).json();
  assert.equal(v.connection.state, "verified");
  assert.equal(v.connection.account, "•••567", "account number masked");
  assert.equal(v.connection.accountType, "demo");

  const deals = await (await call("/api/broker/mt5/deals?month=2026-12", a)).json();
  assert.equal(deals.sync.complete, true);
  assert.equal(deals.totals.days["2026-12-03"], "11.75");
  assert.equal(deals.totals.days["2026-12-04"], "-2.00");
  assert.equal(deals.totals.days["2026-12-01"], "1.00", "17:00:00 UTC on 30 Nov is 1 Dec in Cambodia");
  assert.equal(deals.totals.month, "10.75", "16:59:59 UTC deal stays in November; deposit and duplicate excluded");
  assert.equal(deals.deals.length, 3);
  const again = await (await call("/api/broker/mt5/deals?month=2026-12&refresh=1", a)).json();
  assert.equal(again.totals.month, "10.75", "re-sync is idempotent");
  assert.equal(again.deals.length, 3);

  const status = await (await call("/api/broker/mt5/status", a)).json();
  assert.deepEqual(status, { account: "•••567", currency: "USD", broker: "Lirunex Limited", server: "Lirunex-Demo" });
  const conn = await (await call("/api/broker/connection", a)).json();
  assert.ok(!JSON.stringify(conn).includes("51234567") && !JSON.stringify(conn).includes(accId), "no full account number or provider id to the browser");

  // Instrument resolution: two XAUUSD variants -> the user chooses.
  const amb = await call("/api/broker/mt5/bars?symbol=XAUUSD&period=1h&count=10", a);
  assert.equal(amb.status, 409);
  assert.deepEqual((await amb.json()).choices, ["XAUUSD.m", "XAUUSD+"]);
  const bars = await (await call("/api/broker/mt5/bars?symbol=XAUUSD&period=1h&count=10&resolved=XAUUSD.m", a)).json();
  assert.equal(bars.symbol, "XAUUSD.m");
  assert.equal(bars.bars.length, 10);
  assert.ok(bars.bars.every((x, i) => i === 0 || x.time > bars.bars[i - 1].time), "ascending, de-duplicated");
  const quotes = await (await call("/api/broker/mt5/quotes?symbols=XAUUSD,EURUSD", a)).json();
  assert.equal(quotes.EURUSD.price, 1.08456);
  assert.equal(quotes.XAUUSD, undefined, "ambiguous instrument not guessed");

  // Another user sees nothing of A's.
  assert.equal((await call("/api/broker/mt5/deals?month=2026-12", b)).status, 404);
  assert.equal((await call("/api/broker/mt5/quotes?symbols=EURUSD", b)).status, 404);
  assert.equal((await (await call("/api/broker/connection", b)).json()).connection, null);
  assert.equal((await postJson("/api/broker/disconnect", b, {}, "broker-connect")).status, 200);
  assert.ok(fake.accounts.has(accId), "B's disconnect cannot touch A's account");

  // Disconnect releases the provider account and clears cached history.
  assert.equal((await postJson("/api/broker/disconnect", a, {}, "broker-connect")).status, 200);
  assert.ok(fake.deletes.includes(accId));
  assert.equal((await call("/api/broker/mt5/deals?month=2026-12", a)).status, 404);
  const db = new DatabaseSync(path.join(dir, "test.db"));
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM broker_deals WHERE user = 'trader-a'").get().n, 0);
  db.close();
});

test("broker: a connection that can trade is blocked and removed; abandoned connections expire", async () => {
  const c = cookie("trader-c");
  const pick = { broker: "Lirunex Limited", server: "Lirunex-Live" };
  await postJson("/api/broker/connect", c, pick, "broker-connect");
  await postJson("/api/broker/connect", c, pick, "broker-connect");
  const acc = [...fake.accounts.values()].at(-1);
  acc.state = "DEPLOYED";
  acc.connectionStatus = "CONNECTED";
  acc.info = { broker: "Lirunex Limited", currency: "USD", login: 777001, type: "ACCOUNT_TRADE_MODE_REAL", tradeAllowed: true, investorMode: false };
  const v = await (await postJson("/api/broker/verify", c, {}, "broker-connect")).json();
  assert.equal(v.connection.state, "blocked");
  assert.ok(fake.deletes.includes(acc.id), "provider account released");
  assert.equal((await call("/api/broker/mt5/status", c)).status, 404);

  const d = cookie("trader-d");
  await postJson("/api/broker/connect", d, pick, "broker-connect");
  await postJson("/api/broker/connect", d, pick, "broker-connect");
  const pending = [...fake.accounts.values()].at(-1);
  const db = new DatabaseSync(path.join(dir, "test.db"));
  db.prepare("UPDATE broker_connections SET expires = 1 WHERE user = 'trader-d'").run();
  db.close();
  await postJson("/api/broker/connect", d, { broker: "Lirunex Limited", server: "Lirunex-Demo" }, "broker-connect");
  assert.ok(fake.deletes.includes(pending.id), "expired pending connection released");
});

test("broker: an account that turns out to belong to another broker is refused and released", async () => {
  const e = cookie("trader-e");
  const pick = { broker: "Lirunex Limited", server: "Lirunex-Demo" };
  await postJson("/api/broker/connect", e, pick, "broker-connect");
  await postJson("/api/broker/connect", e, pick, "broker-connect");
  const acc = [...fake.accounts.values()].at(-1);
  acc.state = "DEPLOYED";
  acc.connectionStatus = "CONNECTED";
  acc.info = { broker: "Exness Technologies Ltd", currency: "USD", login: 888001, type: "ACCOUNT_TRADE_MODE_DEMO", tradeAllowed: false, investorMode: true };
  const v = await (await postJson("/api/broker/verify", e, {}, "broker-connect")).json();
  assert.deepEqual([v.connection.state, v.connection.error], ["blocked", "broker-unsupported"]);
  assert.ok(fake.deletes.includes(acc.id), "provider account released");
});
