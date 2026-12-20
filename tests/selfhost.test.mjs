// Self-hosted MT5 integration tests: `next start` + the real Python connector in SIMULATED mode.
// Synthetic accounts only (mt5-connector/angkor_mt5/simulator.py). A pass here is NOT evidence of a broker connection.
// Run: npm run build && npm run test:mt5
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { createHash, createHmac, generateKeyPairSync, randomBytes, randomUUID, webcrypto } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { after, before, test } from "node:test";

const ROOT = path.resolve(import.meta.dirname, "..");
const PY = path.join(ROOT, "mt5-connector", ".venv", "Scripts", "python.exe");
const SESSION_SECRET = randomBytes(32).toString("hex");
const WORKER_SECRET = randomBytes(32).toString("hex");
const A = "sim-lirunex";
const B = "sim-lirunex-2";
const R = "sim-lirunex-live"; // invented "real-money" accounts
const X = "sim-exness"; // a broker this website does not take
const PASSWORDS = ["sim-investor-A", "sim-investor-B", "sim-investor-C", "sim-master-A", "sim-real", "sim-mismatch", "sim-unproven", "sim-nohistory", "sim-changes", "sim-slow", "sim-loading", "sim-archived", "sim-partial", "wrong-password", "sim-investor-R", "sim-master-R", "sim-demo-on-real"];
const dir = mkdtempSync(path.join(tmpdir(), "atc-mt5-"));
const servers = [];
let connector;
let logs = "";
let connectorLogs = "";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(what, fn, ms = 30000) {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(200)) {
    const v = await fn();
    if (v) return v;
  }
  throw Error("timed out: " + what);
}

async function startSite(port, db, env) {
  const p = spawn(process.execPath, [path.join(ROOT, "node_modules/next/dist/bin/next"), "start", "-p", String(port), "-H", "127.0.0.1"], {
    cwd: ROOT,
    env: { ...process.env, ATC_DB_FILE: path.join(dir, db), ATC_SESSION_SECRET: SESSION_SECRET, ATC_MT5_WORKER_SECRET: WORKER_SECRET, ATC_MT5_PILOTS_FILE: path.join(dir, "pilots.json"), ATC_ECON_OFFLINE: "1", ATC_METAAPI_TOKEN: "", ATC_METAAPI_ENABLED: "", ...env },
  });
  servers.push(p);
  for (const s of [p.stdout, p.stderr]) s.on("data", (d) => (logs += d));
  await until("site " + port, () => fetch(`http://127.0.0.1:${port}/api/mt5/config`).then((r) => r.ok, () => false));
}

function startConnector() {
  connector = spawn(PY, ["-m", "angkor_mt5", "--config", path.join(dir, "config.json"), "--log", path.join(dir, "connector.log")], { cwd: path.join(ROOT, "mt5-connector") });
  for (const s of [connector.stdout, connector.stderr]) s.on("data", (d) => (connectorLogs += d));
}
const stopConnector = () =>
  new Promise((r) => {
    if (connector.exitCode !== null || connector.signalCode !== null) return r(); // already gone
    connector.once("exit", r);
    connector.kill();
  });

function cookie(id) {
  const data = Buffer.from(JSON.stringify({ id, name: id, exp: Date.now() + 36e5 })).toString("base64url");
  return "atc_session=" + data + "." + createHmac("sha256", SESSION_SECRET).update(data).digest("base64url");
}

/** One independent browser session. */
function member(id, port = 3103, origin = "http://127.0.0.1:" + port) {
  const base = `http://127.0.0.1:${port}/api/`;
  const call = async (method, url, body, headers = {}) => {
    const r = await fetch(base + url, {
      method,
      headers: { Cookie: id ? cookie(id) : "", ...(method === "POST" ? { "Content-Type": "application/json", Origin: origin, "X-Forwarded-Host": new URL(origin).host, "X-Angkor": "mt5-connect" } : {}), ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: r.status, body: await r.json().catch(() => null) };
  };
  const me = {
    get: (url) => call("GET", url),
    post: (url, body = {}, headers) => call("POST", url, body, headers),
    reserve: (server, login) => me.post("mt5/reserve", { server, login }),
    async connect(server, login, password) {
      let slot = await me.reserve(server, login);
      // Like the page: the slot of a finished session is emptied first.
      for (const end = Date.now() + 3e4; slot.body.error === "switching" && Date.now() < end; slot = await me.reserve(server, login)) await sleep(300);
      if (slot.status !== 200) return { state: "refused", error: slot.body.error };
      const c = await me.post("mt5/connect", { lease: slot.body.lease, sealed: await seal(slot.body, password) });
      if (c.status !== 202) return { state: "refused", error: c.body.error };
      return until("sign-in", async () => {
        const a = (await me.get("mt5/attempt?id=" + slot.body.lease)).body;
        return a.state !== "connecting" && { ...a, lease: slot.body.lease };
      });
    },
    month: (m, refresh) => until("month " + m, async () => {
      const r = await me.get(`broker/mt5/deals?month=${m}${refresh ? "&refresh=1" : ""}`);
      return r.body?.sync?.state !== "syncing" && r;
    }),
    disconnect: () => me.post("broker/disconnect", {}, { "X-Angkor": "broker-connect" }),
  };
  return me;
}

async function seal({ publicKey, lease }, password) {
  const key = await webcrypto.subtle.importKey("spki", Buffer.from(publicKey, "base64"), { name: "RSA-OAEP", hash: "SHA-256" }, false, ["encrypt"]);
  return Buffer.from(await webcrypto.subtle.encrypt({ name: "RSA-OAEP" }, key, Buffer.from(JSON.stringify({ lease, password })))).toString("base64");
}

const freeAgain = (key) => until("slot " + key, async () => (await member("x").get("mt5/config")).body.servers.find((s) => s.key === key)?.free);

/** A signed connector request made by the test itself. */
function signed(port, body, { secret = WORKER_SECRET, stamp = Math.floor(Date.now() / 1000), nonce = randomBytes(16).toString("hex"), tamper = "" } = {}) {
  const raw = JSON.stringify(body);
  const text = ["POST", "/api/mt5-relay", stamp, nonce, createHash("sha256").update(raw).digest("hex")].join("\n");
  return fetch(`http://127.0.0.1:${port}/api/mt5-relay`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Worker-Time": String(stamp), "X-Worker-Nonce": nonce, "X-Worker-Signature": createHmac("sha256", secret).update(text).digest("hex") },
    body: raw + tamper,
  });
}

before(async () => {
  assert.ok(existsSync(PY), "create mt5-connector/.venv first (see mt5-connector/README.md)");
  const server = (key, name, broker, zone) => ({ key, broker, server: name, type: "demo", verified: true, server_timezone: zone, timezone_verified: key === A });
  writeFileSync(
    path.join(dir, "config.json"),
    JSON.stringify({
      mode: "simulated",
      site_url: "http://127.0.0.1:3103",
      slots_root: "slots",
      evidence_wait_seconds: 0.5,
      servers: [server(A, "SIM-Lirunex-Demo", "Lirunex (SIMULATED)", "NY+7"), server(B, "SIM-Lirunex-Demo2", "Lirunex (SIMULATED)", "UTC"), { ...server("sim-unverified", "SIM-Lirunex-Demo3", "Lirunex (SIMULATED)", "UTC"), verified: false }, { ...server(R, "SIM-Lirunex-Real", "Lirunex (SIMULATED)", "UTC"), type: "real" }, server(X, "SIM-Exness-Demo", "Exness (SIMULATED)", "UTC")],
      allow_real_accounts: true,
      slots: [
        { id: "slot-1", servers: [A] },
        { id: "slot-2", servers: [B, R, X] },
      ],
    }),
  );
  writeFileSync(path.join(dir, "worker.secret"), WORKER_SECRET);
  for (const s of ["slot-1", "slot-2"]) {
    mkdirSync(path.join(dir, "slots", s), { recursive: true });
    writeFileSync(path.join(dir, "slots", s, "ANGKOR_SLOT.txt"), "test");
  }
  const ok = (user, server, login) => ({ user, server, login: String(login) });
  writeFileSync(
    path.join(dir, "pilots.json"),
    JSON.stringify([
      ok("ana", A, 5550001),
      ok("ben", B, 5550001),
      ok("ben", B, 5550002),
      ok("cat", A, 5550001),
      ...[3, 4, 5, 6, 7, 8].map((n) => ok("dan", A, 5550000 + n)),
      ok("eve", A, 5550001),
      ok("eve", A, 5550009),
      ok("fay", B, 5550009),
      ok("gus", A, 5550001),
      ok("hal", A, 5550001),
      ok("ivy", A, 5550001),
      ok("kim", A, 5550010),
      ok("eve", "sim-unverified", 5550001),
      ok("eve", R, 5550001),
      ok("eve", X, 5550001),
      ok("rae", R, 5550001),
      ok("rae", R, 5550002),
      ok("pilot-test", "fake-demo", 7770001),
    ]),
  );
  await Promise.all([startSite(3103, "a.db", { ATC_LOCAL_AUTH: "1", ATC_MT5_SELFHOST: "1", ATC_MT5_ALLOW_SIMULATED: "1", ATC_MT5_REAL_MEMBER: "rae", ATC_MT5_REAL_APPROVED: "1" }), startSite(3104, "b.db", { ATC_LOCAL_AUTH: "0", ATC_PILOT_AUTH: "1", ATC_MT5_SELFHOST: "1", ATC_MT5_PUBLIC_ORIGIN: "https://pilot.example.test" })]);
});

after(async () => {
  if (connector && connector.exitCode === null && connector.signalCode === null) await stopConnector();
  for (const s of servers) s.kill();
  await sleep(500);
  rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
});

const ana = member("ana");
const ben = member("ben");

test("no connector: not ready, with a reason, and no slot is given", async () => {
  const c = (await ana.get("mt5/config")).body;
  assert.deepEqual([c.enabled, c.ready, c.reason, c.servers], [true, false, "worker-offline", []]);
  assert.equal((await ana.reserve(A, "5550001")).body.error, "worker-offline");
});

test("connector channel: unsigned, wrong key, old, replayed and altered requests are refused", async () => {
  const body = { boot: randomUUID(), seq: 1, mode: "simulated", slots: [], servers: [], wait: 0, results: [] };
  assert.equal((await fetch("http://127.0.0.1:3103/api/mt5-relay", { method: "POST", body: "{}" })).status, 401);
  assert.equal((await signed(3103, body, { secret: "x".repeat(64) })).status, 401);
  assert.equal((await signed(3103, body, { stamp: Math.floor(Date.now() / 1000) - 300 })).status, 401);
  assert.equal((await signed(3103, body, { tamper: " " })).status, 401);
  const nonce = randomBytes(16).toString("hex");
  assert.equal((await signed(3103, body, { nonce })).status, 200);
  assert.equal((await signed(3103, body, { nonce })).status, 401);
});

test("gates before any secret: sign-in, CSRF, origin, server, approval, plain passwords", async () => {
  startConnector();
  await Promise.all([freeAgain(A), freeAgain(B)]);
  const config = (await ana.get("mt5/config")).body;
  assert.equal(config.simulated, true);
  assert.doesNotMatch(JSON.stringify(config), /slot|path|[A-Z]:\\|127\.0\.0\.1/);
  assert.equal((await member("").reserve(A, "5550001")).status, 401);
  assert.equal((await ana.post("mt5/reserve", { server: A, login: "5550001" }, { "X-Angkor": "no" })).status, 403);
  assert.equal((await ana.post("mt5/reserve", { server: A, login: "5550001" }, { Origin: "https://evil.example" })).status, 403);
  const eve = member("eve");
  assert.equal((await eve.reserve("sim-unverified", "5550001")).body.error, "unsupported-server");
  assert.equal((await eve.reserve("10.0.0.5:443", "5550001")).body.error, "unsupported-server");
  assert.equal((await eve.reserve(A, "5550003")).body.error, "not-approved");
  assert.equal((await eve.reserve(A, "12; rm")).body.error, "bad-login");
  assert.equal((await eve.post("mt5/connect", { lease: "x", password: "sim-investor-A" })).body.error, "plain-password-refused");
  assert.equal((await ana.get("broker/mt5/deals?month=2026-12")).status, 404);
});

test("Lirunex only: servers of another broker are neither listed nor accepted, even verified and approved ones", async () => {
  const { servers: offered } = (await ana.get("mt5/config")).body;
  assert.deepEqual(offered.map((s) => [s.key, s.brokerId, s.type, s.verified]).sort(), [[A, "lirunex", "demo", true], [B, "lirunex", "demo", true]]);
  const refused = await member("eve").reserve(X, "5550001");
  assert.deepEqual([refused.status, refused.body.error], [403, "broker-unsupported"]);
  const cloud = await member("eve").post("broker/connect", { broker: "Exness", server: "Exness-MT5Trial8" }, { "X-Angkor": "broker-connect" });
  assert.notEqual(cloud.status, 200);
  const db = new DatabaseSync(path.join(dir, "a.db"), { readOnly: true });
  assert.deepEqual(db.prepare("SELECT DISTINCT broker FROM broker_servers").all().map((r) => r.broker), ["Lirunex (SIMULATED)"]);
  db.close();
});

test("two members at once: same login and ticket numbers, separate totals", async () => {
  const [a, b] = await Promise.all([ana.connect(A, "5550001", "sim-investor-A"), ben.connect(B, "5550001", "sim-investor-B")]);
  assert.deepEqual([a.state, b.state], ["live", "live"]);
  assert.equal(a.connection.account, "•••001");
  assert.equal(a.connection.simulated, true);
  const [x, y] = (await Promise.all([ana.month("2026-12"), ben.month("2026-12")])).map((r) => r.body);
  assert.ok(x.sync.complete && y.sync.complete);
  assert.deepEqual(x.totals, { days: { "2026-12-03": "11.75", "2026-12-04": "-2.00" }, month: "9.75", count: 2 });
  assert.deepEqual(y.totals, { days: { "2026-12-03": "-3.25", "2026-12-08": "19.75" }, month: "16.50", count: 3 });
  assert.equal(x.ledger.funding, 1); // the +500 deposit is seen and left out
  assert.deepEqual(y.ledger.adjustments, [{ type: "CORRECTION", count: 1 }]);
  assert.deepEqual([x.ledger.zoneVerified, y.ledger.zoneVerified], [true, false]);
  assert.deepEqual([x.ledger.balanced, y.ledger.balanced], [true, true]); // all history adds up to the account balance
  // one member cannot look at, finish or cancel the other's sign-in
  assert.equal((await ben.get("mt5/attempt?id=" + a.lease)).status, 404);
  assert.equal((await ben.post("mt5/connect", { lease: a.lease, sealed: "A".repeat(342) + "==" })).body.error, "reservation-expired");
});

test("Cambodia midnight, funding-only month, empty month", async () => {
  assert.deepEqual((await ana.month("2026-11")).body.totals.days, { "2026-11-10": "1.00", "2026-11-11": "2.00" });
  const oct = (await ana.month("2026-10")).body;
  assert.deepEqual([oct.sync.complete, oct.deals.length, oct.ledger.funding], [true, 0, 1]);
  const sep = (await ana.month("2026-09")).body;
  assert.deepEqual([sep.sync.complete, sep.deals.length, sep.ledger.funding], [true, 0, 0]);
});

test("repeated refreshes by both members never mix or change totals", async () => {
  const all = await Promise.all(Array.from({ length: 12 }, (_, i) => (i % 2 ? ben : ana).get("broker/mt5/deals?month=2026-12&refresh=1")));
  all.forEach((r, i) => assert.equal(r.body.totals.month, i % 2 ? "16.50" : "9.75"));
});

test("one isolated slot: a second member is told it is busy, not given the first member's session", async () => {
  assert.equal((await member("cat").reserve(A, "5550001")).body.error, "all-busy");
  assert.equal((await member("cat").get("broker/mt5/deals?month=2026-12")).status, 404);
});

test("the self-hosted connection never falls back to the paid provider", async () => {
  assert.equal((await ana.get("broker/mt5/bars?symbol=XAUUSD&period=1h&count=10")).status, 404);
  assert.equal((await ana.get("broker/mt5/quotes?symbols=XAUUSD")).status, 404);
});

test("second account: its own totals and currency, the first one keeps its history, the other member untouched", async () => {
  assert.equal((await ben.connect(B, "5550002", "sim-investor-C")).state, "live");
  const { accounts, chosen } = (await ben.get("mt5/accounts")).body;
  assert.deepEqual(accounts.map((a) => [a.account, a.currency, a.live, a.error]).sort(), [["•••001", "USD", false, "replaced"], ["•••002", "USC", true, null]]);
  const first = accounts.find((a) => a.account === "•••001").id;
  assert.notEqual(chosen, first);
  const old = (await ben.get("broker/mt5/deals?month=2026-12&account=" + first)).body;
  assert.deepEqual([old.currency, old.totals.month, old.live], ["USD", "16.50", false]);
  assert.equal((await ana.get("broker/mt5/deals?month=2026-12&account=" + first)).status, 404);
  const m = (await ben.month("2026-12")).body;
  assert.deepEqual([m.currency, m.totals.month, m.ledger.missingCosts], ["USC", "150.00", 1]);
  assert.equal((await ana.month("2026-12", true)).body.totals.month, "9.75");
});

test("disconnect: session ended, cached history deleted, slot reusable, other member unaffected", async () => {
  const pending = ben.get("broker/mt5/deals?month=2026-12&refresh=1");
  assert.equal((await ana.disconnect()).body.disconnected, true);
  assert.equal((await ana.get("broker/mt5/deals?month=2026-12")).status, 404);
  assert.equal((await pending).body.totals.month, "150.00");
  const db = new DatabaseSync(path.join(dir, "a.db"), { readOnly: true });
  assert.deepEqual(db.prepare("SELECT DISTINCT user FROM broker_deals").all().map((x) => x.user), ["ben"]);
  db.close();
  await freeAgain(A);
  const cat = member("cat");
  assert.equal((await cat.connect(A, "5550001", "sim-investor-A")).state, "live");
  assert.equal((await cat.month("2026-12")).body.totals.month, "9.75");
  await cat.disconnect();
  await freeAgain(A);
});

test("refused sign-ins give a clear code and leave no connection", async () => {
  const dan = member("dan");
  const eve = member("eve");
  for (const [who, login, password, code] of [
    [eve, "5550001", "wrong-password", "bad-credentials"],
    [eve, "5550001", "sim-master-A", "not-read-only"],
    [dan, "5550003", "sim-real", "not-demo"],
    [dan, "5550004", "sim-mismatch", "identity-mismatch"],
    [dan, "5550005", "sim-unproven", "readonly-unproven"],
  ]) {
    const r = await who.connect(A, login, password);
    assert.deepEqual([r.state, r.error], ["failed", code]);
    assert.equal((await who.get("broker/connection")).body.connection, null);
    await freeAgain(A);
  }
});

test("history error, cancelled sync and changed permissions are never shown as zero", async () => {
  const dan = member("dan");
  assert.equal((await dan.connect(A, "5550006", "sim-nohistory")).state, "live");
  const none = (await dan.month("2026-12")).body;
  assert.deepEqual([none.sync.state, none.sync.error, none.sync.complete, none.live], ["error", "history-unavailable", false, true]);
  await dan.disconnect();
  await freeAgain(A);
  assert.equal((await dan.connect(A, "5550007", "sim-slow")).state, "live");
  const slow = dan.get("broker/mt5/deals?month=2026-12");
  await sleep(500);
  await dan.disconnect();
  await slow;
  const db = new DatabaseSync(path.join(dir, "a.db"), { readOnly: true });
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM broker_deals WHERE user = 'dan'").get().n, 0);
  db.close();
  await freeAgain(A);
  // This account turns out to allow trading a moment after the sign-in. The first automatic reads may already notice it.
  const opened = await dan.connect(A, "5550008", "sim-changes");
  assert.ok(opened.state === "live" || opened.error === "not-read-only");
  const changed = await until("the session to be ended", async () => {
    const m = (await dan.month("2026-11")).body;
    return !m.live && m;
  });
  assert.deepEqual([changed.sync.error, changed.live], ["not-read-only", false]);
  assert.equal((await dan.month("2026-12")).body.totals.month, "9.75"); // earlier read-only data stays, marked not live
  await freeAgain(A);
});

test("history that is still loading is waited for; archived history is flagged", async () => {
  const eve = member("eve");
  assert.equal((await eve.connect(A, "5550009", "sim-loading")).state, "live");
  const full = (await eve.month("2026-12")).body;
  assert.deepEqual([full.sync.complete, full.totals.month, full.ledger.balanced], [true, "9.75", true]);
  await eve.disconnect();
  await freeAgain(A);
});

test("analytics: costs, partial closes, balance and open profit; deposits left out; Refresh once in 30 s", async () => {
  const kim = member("kim");
  assert.equal((await kim.connect(A, "5550010", "sim-partial")).state, "live");
  const { pnl, account } = await until("all months", async () => {
    const r = (await kim.get("mt5/pnl?from=2026-11-01&to=2026-12-31&open=1")).body;
    return !r.pnl.missing.length && r.account.status === "synced" && r;
  });
  assert.deepEqual(pnl.days.map((d) => [d.date, d.net]), [["2026-11-30", "-1.00"], ["2026-12-01", "10.00"], ["2026-12-02", "0.40"]]);
  const t = pnl.totals;
  assert.deepEqual([t.net, t.gain, t.loss, t.commission, t.swap, t.fee], ["9.40", "10.50", "0.00", "-1.00", "-0.10", "0.00"]);
  assert.deepEqual([t.trades, t.wins, t.losses], [2, 1, 1], "the second part lost money once its share of the opening cost is counted");
  assert.deepEqual([account.snapshot.balance, account.snapshot.equity, account.snapshot.floating], ["1009.40", "1005.15", "-4.25"]);
  assert.ok(account.nextSync > Date.now());
  const pressed = [await kim.post("mt5/refresh", { account: account.id, month: "2026-12" }), await kim.post("mt5/refresh", { account: account.id, month: "2026-12" })].map((r) => r.body);
  assert.deepEqual([pressed[0].started, pressed[1].started, pressed[1].wait > 25], [true, false, true]);
  // Disconnect keeps the history; delete removes it.
  assert.equal((await kim.post("mt5/disconnect", { account: account.id })).body.disconnected, true);
  const kept = (await kim.get("mt5/pnl?from=2026-12-01&to=2026-12-31")).body;
  assert.deepEqual([kept.account.status, kept.account.nextSync, kept.pnl.totals.net], ["disconnected", null, "10.40"]);
  assert.equal((await kim.post("mt5/delete", { account: account.id })).body.deleted, true);
  assert.deepEqual((await kim.get("mt5/accounts")).body.accounts, []);
  await freeAgain(A);
});

test("real-money account: hidden from and refused for everyone except the one member the owner named", async () => {
  await ben.disconnect();
  await freeAgain(B);
  const rae = member("rae");
  const eve = member("eve");
  assert.deepEqual([(await rae.get("mt5/config")).body.realOpen, (await eve.get("mt5/config")).body.realOpen], [true, false]);
  for (const who of [eve, ben, member(null)]) assert.ok(!(await who.get("mt5/config")).body.servers.some((s) => s.key === R || s.type === "real"));
  assert.equal((await rae.get("mt5/config")).body.servers.find((s) => s.key === R).type, "real");
  assert.equal((await eve.reserve(R, "5550001")).body.error, "unsupported-server"); // even with an approval
  assert.equal((await rae.reserve(R, "5550009")).body.error, "not-approved");
  assert.equal((await rae.connect(R, "5550001", "sim-master-R")).error, "not-read-only");
  await freeAgain(B);
  assert.equal((await rae.connect(R, "5550002", "sim-demo-on-real")).error, "not-real");
  await freeAgain(B);
  const live = await rae.connect(R, "5550001", "sim-investor-R");
  assert.deepEqual([live.state, live.connection.serverType, live.connection.accountType], ["live", "real", "real"]);
  const { totals } = (await rae.month("2026-12")).body;
  assert.equal(totals.month, "7.25");
  await rae.disconnect();
  await freeAgain(B);
  assert.equal((await ben.connect(B, "5550002", "sim-investor-C")).state, "live"); // as it was before this test
  assert.equal((await ben.month("2026-12")).body.totals.month, "150.00");
});

test("connector stopped: useful error, earlier data kept with its time; restart never revives a session", async () => {
  const before = (await ben.month("2026-12")).body;
  const account = path.join(dir, "slots", "slot-2", "config", "accounts.dat");
  assert.ok(existsSync(account), "the simulated terminal is signed in");
  await stopConnector(); // killed, not asked: the slot process must still forget the account
  await until("account data removed", () => !existsSync(account), 20000);
  await until("offline", async () => (await ben.get("mt5/config")).body.reason === "worker-offline", 60000);
  const stale = (await ben.month("2026-12", true)).body;
  assert.deepEqual([stale.sync.state, stale.sync.error, stale.sync.lastOk, stale.live], ["error", "worker-offline", before.sync.lastOk, false]);
  assert.equal(stale.totals.month, "150.00");
  startConnector();
  await freeAgain(B);
  const back = (await ben.month("2026-12", true)).body;
  assert.equal(back.live, false);
  assert.match(back.sync.error, /session-expired|worker-offline/);
  // The same account again: one entry, with its earlier history.
  const ids = async () => (await ben.get("mt5/accounts")).body.accounts.map((a) => a.id).sort();
  const known = await ids();
  assert.equal((await ben.connect(B, "5550002", "sim-investor-C")).state, "live");
  assert.deepEqual(await ids(), known);
  await ben.post("mt5/disconnect", { account: (await ben.get("mt5/accounts")).body.chosen });
  await freeAgain(B);
  const fay = member("fay");
  assert.equal((await fay.connect(B, "5550009", "sim-archived")).state, "live");
  assert.equal((await fay.month("2026-12")).body.ledger.balanced, false);
  await fay.disconnect();
  await freeAgain(B);
});

test("no password, sealed text or full login in the database, logs or slot folders", () => {
  const files = [];
  const walk = (d) => readdirSync(d).forEach((f) => (statSync(path.join(d, f)).isDirectory() ? walk(path.join(d, f)) : files.push(path.join(d, f))));
  walk(dir);
  const skip = /pilots\.json$|worker\.secret$/;
  let scanned = 0;
  for (const f of files.filter((f) => !skip.test(f))) {
    if (path.basename(f) === "ANGKOR_SLOT.lock") {
      assert.equal(statSync(f).size, 0); // held by the running slot process, and always empty
      continue;
    }
    const raw = readFileSync(f);
    const text = raw.toString("latin1") + raw.toString("utf16le");
    for (const p of PASSWORDS) assert.ok(!text.includes(p), `${path.basename(f)} contains a password`);
    assert.ok(!/55500(0[1-9]|10)/.test(text), `${path.basename(f)} contains a full login`);
    assert.ok(!text.includes(WORKER_SECRET));
    scanned++;
  }
  assert.ok(scanned >= 4);
  for (const p of [...PASSWORDS, "5550001", "5550002", WORKER_SECRET]) assert.ok(!(logs + connectorLogs).includes(p), "a log contains a secret");
});

test("two members on the same broker server, with the same login, at the same moment", async () => {
  const file = path.join(dir, "config.json");
  const config = JSON.parse(readFileSync(file, "utf8"));
  await stopConnector();
  for (const s of config.slots) s.servers = [A]; // both slots now serve one broker
  writeFileSync(file, JSON.stringify(config));
  startConnector();
  const list = async () => (await member("x").get("mt5/config")).body.servers;
  await until("new slots", async () => (await list()).find((s) => s.key === B)?.free === false && (await list()).find((s) => s.key === A).free, 60000);
  const [gus, hal, ivy] = ["gus", "hal", "ivy"].map((id) => member(id));
  const join = (who) => until("a ready slot", async () => {
    const r = await who.connect(A, "5550001", "sim-investor-A");
    return r.error !== "all-busy" && r;
  });
  const both = await Promise.all([join(gus), join(hal)]);
  assert.deepEqual(both.map((r) => r.state), ["live", "live"]);
  assert.notEqual(both[0].connection.id, both[1].connection.id);
  assert.equal((await ivy.reserve(A, "5550001")).body.error, "all-busy"); // the third waits; nobody is pushed out
  const months = await Promise.all([gus.month("2026-12"), hal.month("2026-12")]);
  assert.deepEqual(months.map((r) => r.body.totals.month), ["9.75", "9.75"]);
  await gus.disconnect();
  assert.equal((await gus.get("broker/mt5/deals?month=2026-12")).status, 404);
  const left = (await hal.month("2026-12")).body;
  assert.deepEqual([left.live, left.totals.month, left.deals.length], [true, "9.75", 2]); // gus's deletion took nothing of hal's
  await hal.disconnect();
});

// ---------- real-mode gates, with a fake connector driven by this test (no MT5 anywhere) ----------

test("live mode needs HTTPS, a pilot member and an exact identity answer", async () => {
  await fetch("http://127.0.0.1:3104/api/brokers"); // the first page view creates and migrates the database
  const cli = (...a) => spawnSync(process.execPath, [path.join(ROOT, "scripts/pilot-user.mjs"), ...a], { env: { ...process.env, ATC_DB_FILE: path.join(dir, "b.db"), ATC_MT5_PILOTS_FILE: path.join(dir, "pilots.json") }, encoding: "utf8" }).stdout;
  const out = cli("add", "Test member");
  const id = /pilot-[a-f0-9]{8}/.exec(out)[0];
  const code = /ATM-[\w-]{27}/.exec(out)[0];
  const signIn = (value) =>
    fetch("http://127.0.0.1:3104/signin-with-chatgpt", { method: "POST", redirect: "manual", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ as: "pilot", code: value, return_to: "/" }) });
  assert.equal((await signIn("ATM-" + "x".repeat(27))).status, 401);
  const ok = await signIn(code);
  assert.equal(ok.status, 303);
  assert.match(ok.headers.get("set-cookie"), /HttpOnly; SameSite=Lax; Max-Age=\d+; Secure/);
  const asOwner = await fetch("http://127.0.0.1:3104/signin-with-chatgpt", { method: "POST", redirect: "manual", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "as=owner" });
  assert.equal(asOwner.status, 403); // the password-free test sign-in is off
  assert.equal((await member("local-owner", 3104).get("mt5/config")).body.signedIn, false);

  writeFileSync(path.join(dir, "pilots.json"), JSON.stringify([{ user: id, server: "fake-demo", login: "7770001" }]));
  const boot = randomUUID();
  let seq = 0;
  let slot = { id: "s1", state: "free", lease: null, servers: ["fake-demo"], keyId: randomUUID(), publicKey: generateKeyPairSync("rsa", { modulusLength: 2048 }).publicKey.export({ type: "spki", format: "der" }).toString("base64") };
  const beat = (results = [], wait = 0, mode = "live") =>
    signed(3104, { boot, seq: ++seq, mode, wait, results, slots: [slot], servers: [{ key: "fake-demo", broker: "Lirunex", server: "FAKE-Demo", type: "demo", verified: true, zoneVerified: false }] }).then((r) => r.json());
  await beat([], 0, "simulated");
  const https = member(id, 3104, "https://pilot.example.test");
  assert.equal((await https.get("mt5/config")).body.reason, "simulated-refused");
  await beat();
  assert.deepEqual([(await https.get("mt5/config")).body.ready, (await https.get("mt5/config")).body.signedIn], [true, true]);
  assert.equal((await member(id, 3104).reserve("fake-demo", "7770001")).body.error, "https-required"); // plain http page
  const r = await https.reserve("fake-demo", "7770001");
  assert.equal(r.status, 200);
  const sealed = await seal(r.body, "fake-secret");
  assert.equal((await https.post("mt5/connect", { lease: r.body.lease, sealed })).status, 202);
  const job = (await beat([], 5)).jobs[0];
  assert.deepEqual([job.type, job.login, job.server, job.sealed], ["login", "7770001", "fake-demo", sealed]);
  slot = { ...slot, state: "live", lease: r.body.lease, keyId: undefined, publicKey: undefined };
  // The connector answers for a different server: the website refuses it as well.
  await beat([{ job: job.id, lease: r.body.lease, ok: true, login: "7770001", server: "OTHER-Demo", currency: "USD", demo: true, access: "investor" }]);
  assert.deepEqual((await https.get("mt5/attempt?id=" + r.body.lease)).body, { state: "failed", error: "identity-mismatch", connection: null });
  assert.deepEqual((await beat()).leases, []);

  // The owner's approval list is kept by the same tool; only active members can be approved.
  const list = () => JSON.parse(readFileSync(path.join(dir, "pilots.json"), "utf8"));
  cli("approve", id, "fake-demo", "7770002");
  cli("approve", id, "fake-demo", "7770002");
  cli("approve", "pilot-00000000", "fake-demo", "7770003");
  assert.deepEqual(list().map((p) => p.login), ["7770001", "7770002"]);
  assert.doesNotMatch(cli("list"), /7770001|ATM-/);
  cli("unapprove", id, "fake-demo", "7770001");
  assert.deepEqual(list(), [{ user: id, server: "fake-demo", login: "7770002" }]);
  cli("revoke", id);
  assert.deepEqual(list(), []);
  assert.equal((await https.get("mt5/config")).body.signedIn, false);
});
