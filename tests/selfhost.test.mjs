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
const B = "sim-exness";
const PASSWORDS = ["sim-investor-A", "sim-investor-B", "sim-investor-C", "sim-master-A", "sim-real", "sim-mismatch", "sim-unproven", "sim-nohistory", "sim-changes", "sim-slow", "wrong-password"];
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
      const slot = await me.reserve(server, login);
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
      servers: [server(A, "SIM-Lirunex-Demo", "Lirunex (SIMULATED)", "NY+7"), server(B, "SIM-Exness-Demo", "Exness (SIMULATED)", "UTC"), { ...server("sim-unverified", "SIM-Other-Demo", "Other (SIMULATED)", "UTC"), verified: false }],
      slots: [
        { id: "slot-1", servers: [A] },
        { id: "slot-2", servers: [B] },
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
      ok("eve", "sim-unverified", 5550001),
      ok("pilot-test", "fake-demo", 7770001),
    ]),
  );
  await Promise.all([startSite(3103, "a.db", { ATC_LOCAL_AUTH: "1", ATC_MT5_SELFHOST: "1", ATC_MT5_ALLOW_SIMULATED: "1" }), startSite(3104, "b.db", { ATC_LOCAL_AUTH: "0", ATC_PILOT_AUTH: "1", ATC_MT5_SELFHOST: "1", ATC_MT5_PUBLIC_ORIGIN: "https://pilot.example.test" })]);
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

test("account change: new totals and currency, old data gone, the other member untouched", async () => {
  const r = await ben.connect(B, "5550002", "sim-investor-C").then(async (x) => (x.error === "all-busy" ? (await freeAgain(B), ben.connect(B, "5550002", "sim-investor-C")) : x));
  assert.equal(r.state, "live");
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
  assert.equal((await dan.connect(A, "5550008", "sim-changes")).state, "live");
  await dan.month("2026-12");
  const changed = (await dan.month("2026-11")).body;
  assert.deepEqual([changed.sync.error, changed.live], ["not-read-only", false]);
  assert.equal((await dan.month("2026-12")).body.totals.month, "9.75"); // earlier read-only data stays, marked not live
  await freeAgain(A);
});

test("connector stopped: useful error, earlier data kept with its time; restart never revives a session", async () => {
  const before = (await ben.month("2026-12")).body;
  await stopConnector();
  await until("offline", async () => (await ben.get("mt5/config")).body.reason === "worker-offline", 60000);
  const stale = (await ben.month("2026-12", true)).body;
  assert.deepEqual([stale.sync.state, stale.sync.error, stale.sync.lastOk, stale.live], ["error", "worker-offline", before.sync.lastOk, false]);
  assert.equal(stale.totals.month, "150.00");
  startConnector();
  await freeAgain(B);
  const back = (await ben.month("2026-12", true)).body;
  assert.equal(back.live, false);
  assert.match(back.sync.error, /session-expired|worker-offline/);
});

test("no password, sealed text or full login in the database, logs or slot folders", () => {
  const files = [];
  const walk = (d) => readdirSync(d).forEach((f) => (statSync(path.join(d, f)).isDirectory() ? walk(path.join(d, f)) : files.push(path.join(d, f))));
  walk(dir);
  const skip = /pilots\.json$|worker\.secret$/;
  let scanned = 0;
  for (const f of files.filter((f) => !skip.test(f))) {
    const raw = readFileSync(f);
    const text = raw.toString("latin1") + raw.toString("utf16le");
    for (const p of PASSWORDS) assert.ok(!text.includes(p), `${path.basename(f)} contains a password`);
    assert.ok(!/555000[1-9]/.test(text), `${path.basename(f)} contains a full login`);
    assert.ok(!text.includes(WORKER_SECRET));
    scanned++;
  }
  assert.ok(scanned >= 4);
  for (const p of [...PASSWORDS, "5550001", "5550002", WORKER_SECRET]) assert.ok(!(logs + connectorLogs).includes(p), "a log contains a secret");
});

// ---------- real-mode gates, with a fake connector driven by this test (no MT5 anywhere) ----------

test("live mode needs HTTPS, a pilot member and an exact identity answer", async () => {
  await fetch("http://127.0.0.1:3104/api/brokers"); // the first page view creates and migrates the database
  const cli = (...a) => spawnSync(process.execPath, [path.join(ROOT, "scripts/pilot-user.mjs"), ...a], { env: { ...process.env, ATC_DB_FILE: path.join(dir, "b.db") }, encoding: "utf8" }).stdout;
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
    signed(3104, { boot, seq: ++seq, mode, wait, results, slots: [slot], servers: [{ key: "fake-demo", broker: "FAKE", server: "FAKE-Demo", type: "demo", verified: true, zoneVerified: false }] }).then((r) => r.json());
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

  cli("revoke", id);
  assert.equal((await https.get("mt5/config")).body.signedIn, false);
});
