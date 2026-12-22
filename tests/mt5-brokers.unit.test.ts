// Broker registry, the Lirunex-only rule, logos, Real/Demo filter and the owner's approval for real accounts. Fake connector, no MT5.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { brokerOpen, loginOf, loginOk, MT5_BROKERS, mt5Broker, pickServers, serverState, type ServerRecord } from "../lib/mt5Brokers.ts";
import { initials } from "../lib/brokers.ts";
import { code, start } from "./fake-connector.ts";

const { host, broker, beat, settle, pass, approve, signIn, page, history } = await start("2026-12-19T03:00:00Z", { ATC_MT5_REAL_MEMBER: "owner", ATC_MT5_REAL_APPROVED: "" }, ["one", "two", "real1", "off-off", "other1", "other-real"]);
const { getDb } = await import("../lib/server/db.ts");
const { look, refresh } = await import("../lib/server/sync.ts");
const me = (id: string) => ({ id, name: id });
approve([
  ["owner", "one", "7770001"],
  ["owner", "real1", "7770002"],
  ["owner", "other1", "7770003"],
  ["ben", "real1", "7770002"],
]);

test("every known broker has a small local logo, and the list equals the registry table", () => {
  for (const b of MT5_BROKERS) {
    assert.match(b.logo!, /^\/brokers\/[a-z]+-icon\.webp$/); // this site's own file, never another site's address
    const file = path.join(import.meta.dirname, "..", "public", b.logo!);
    assert.ok(existsSync(file), b.name);
    const bytes = readFileSync(file);
    assert.equal(bytes.subarray(8, 12).toString(), "WEBP");
    assert.ok(bytes.length < 6000, `${b.name}: ${bytes.length} bytes`);
  }
  const table = getDb().prepare("SELECT slug AS id, name FROM broker_registry ORDER BY slug").all().map((r) => ({ ...r }));
  assert.deepEqual(MT5_BROKERS.map(({ id, name }) => ({ id, name })).sort((a, b) => (a.id < b.id ? -1 : 1)), table);
});

test("a broker without a logo gets initials, and a similar name never borrows a logo", () => {
  assert.deepEqual([mt5Broker("Fusion Example").logo, initials("Fusion Example")], [null, "FE"]);
  for (const name of ["Exness Copy", "XM Global Fake", "", "exnes"]) assert.equal(mt5Broker(name).logo, null);
  assert.equal(mt5Broker("IC Markets").id, "icmarkets");
  assert.equal(mt5Broker("Exness (SIMULATED)").id, "exness");
  assert.equal(mt5Broker("Lirunex Limited").id, "lirunex");
});

test("Lirunex is the only open broker; the others, unknown and similar names are closed", () => {
  assert.deepEqual(MT5_BROKERS.filter((b) => brokerOpen(b.name)).map((b) => b.name), ["Lirunex"]);
  for (const name of ["Lirunex", " lirunex ", "Lirunex Limited", "Lirunex (SIMULATED)"]) assert.equal(brokerOpen(name), true, name);
  for (const name of ["Exness", "XM", "IC Markets", "CXM", "Pepperstone", "FP Markets", "", "Lirunex Copy", "Not Lirunex", "FAKE"]) assert.equal(brokerOpen(name), false, name);
});

test("a server of another broker is neither offered nor accepted, also when the connector and the owner approved it", async () => {
  await beat();
  assert.deepEqual(host.hostConfig("owner").servers.map((s) => s.key), ["one", "two", "real1"]);
  for (const key of ["other1", "other-real"]) assert.throws(() => host.reserve(page, me("owner"), key, "7770003"), code("broker-unsupported"));
  assert.throws(() => host.reserve(page, me("owner"), "nowhere", "7770003"), code("unsupported-server"));
  assert.equal(host.offers("other1", "owner"), false);
  assert.deepEqual(host.workerState().closed, ["other1", "other-real"]);
  assert.deepEqual(getDb().prepare("SELECT DISTINCT broker FROM broker_servers").all().map((r) => r.broker), ["Lirunex"]);
});

test("Real and Demo never mix; unverified servers are not offered; search by broker and by server", () => {
  const s = (broker: string, server: string, type: "demo" | "real", verified = true): ServerRecord => ({ key: server, brokerId: mt5Broker(broker).id, broker, logo: null, server, type, platform: "MT5", support: "untested", verified, free: true });
  const all = [s("Exness", "A-Demo", "demo"), s("Exness", "A-Live", "real"), s("Lirunex", "B-Demo", "demo"), s("Lirunex", "B-Off", "demo", false)];
  const names = (...a: [("demo" | "real"), string?, string?]) => pickServers(all, ...a).map((x) => x.server);
  assert.deepEqual(names("demo"), ["A-Demo", "B-Demo"]);
  assert.deepEqual(names("real"), ["A-Live"]);
  assert.deepEqual(names("demo", "lirunex"), ["B-Demo"]);
  assert.deepEqual(names("real", "lirunex"), []);
  assert.deepEqual(names("demo", "", "lirunex"), ["B-Demo"]);
  assert.deepEqual(names("demo", "", " a-de "), ["A-Demo"]);
  assert.deepEqual(names("demo", "", "exness demo"), ["A-Demo"]);
  assert.deepEqual(names("demo", "", "live"), []);
});

test("every server record is complete, and a server is confirmed only after a sign-in on it", async () => {
  await beat();
  const one = () => host.hostConfig("owner").servers.find((s) => s.key === "one")!;
  assert.deepEqual(one(), { key: "one", brokerId: "lirunex", broker: "Lirunex", logo: "/brokers/lirunex-icon.webp", server: "FAKE-one", type: "demo", platform: "MT5", support: "untested", verified: true, free: true });
  assert.equal(host.hostConfig("owner").servers.find((s) => s.key === "off-off"), undefined, "not verified: not offered");
  assert.equal((await signIn("owner", "one", "7770001")).state, "live");
  await settle();
  assert.equal(one().support, "confirmed");
  assert.equal(host.hostConfig("owner").servers.find((s) => s.key === "two")!.support, "untested");
  const [a] = broker.accountViews("owner");
  assert.deepEqual([a.broker, a.server, a.real, a.currency, a.status, a.account.includes("7770001")], ["Lirunex", "FAKE-one", false, "USD", "synced", false]);
});

test("real accounts stay locked until the owner approves, even for the named member with an approved login", async () => {
  await beat();
  const real = (id: string) => host.hostConfig(id).servers.filter((s) => s.type === "real");
  assert.deepEqual([real("owner").length, real("owner")[0].free, host.hostConfig("owner").realOpen], [1, false, false]);
  assert.deepEqual([real("ben").length, host.hostConfig("ben").realOpen], [0, false]);
  assert.throws(() => host.reserve(page, me("owner"), "real1", "7770002"), code("real-locked"));
  assert.throws(() => host.reserve(page, me("ben"), "real1", "7770002"), code("unsupported-server"));
  process.env.ATC_MT5_REAL_APPROVED = "1";
  assert.deepEqual([real("owner")[0].free, host.hostConfig("owner").realOpen, host.hostConfig("ben").realOpen], [true, true, false]);
  assert.throws(() => host.reserve(page, me("ben"), "real1", "7770002"), code("unsupported-server"));
});

test("the account type comes from the broker after sign-in, not from a name", async () => {
  assert.deepEqual(await signIn("owner", "real1", "7770002", { type: "demo", demo: true }), { state: "failed", error: "not-real" });
  assert.equal((await signIn("owner", "real1", "7770002", { type: "real", demo: false })).state, "live");
  assert.equal(broker.accountViews("owner").find((a) => a.server === "FAKE-real1")!.real, true);
  // Locked again: no new session, the reason is shown, and the history stays.
  host.endAllSessions("owner", "session-expired");
  process.env.ATC_MT5_REAL_APPROVED = "";
  const a = broker.accountViews("owner").find((x) => x.server === "FAKE-real1")!;
  assert.deepEqual([a.status, a.error, a.live], ["reconnect", "real-locked", false]);
});

test("an account of a closed broker: no sign-in, no sync, its history and totals stay, and the member can still delete it", async () => {
  history.set("7770001", [{ ticket: "1", at: "2026-12-18T04:00:00Z", profit: "12.5" }]);
  host.endAllSessions("owner", "session-expired"); // of the tests before
  await beat();
  assert.equal((await signIn("owner", "one", "7770001")).state, "live");
  await settle();
  const db = getDb();
  const id = broker.accountViews("owner").find((a) => a.server === "FAKE-one")!.id;
  const total = () => broker.pnl(broker.ownAccount("owner", id)!, "2026-12-01", "2026-12-31").totals.net;
  assert.equal(total(), "12.50");
  // Linked before the rule: the stored account belongs to another broker, and here its session is even still open.
  db.prepare("UPDATE broker_connections SET broker = 'Exness' WHERE id = ?").run(id);
  const jobs = () => (db.prepare("SELECT COUNT(*) AS n FROM sync_jobs").get() as { n: number }).n + (db.prepare("SELECT COUNT(*) AS n FROM sync_history").get() as { n: number }).n;
  const before = jobs();
  const account = () => broker.accountViews("owner").find((a) => a.id === id)!;
  assert.deepEqual([account().status, account().error, account().live], ["unsupported-broker", "broker-unsupported", false]);
  const c = broker.ownAccount("owner", id)!;
  look(c, "2026-11", "2026-12", true);
  assert.equal(refresh(c, "2026-12").started, false);
  await pass(70, true); // longer than the scheduled interval, with the connector answering
  assert.equal(jobs(), before, "nothing was queued or read");
  assert.equal(total(), "12.50");
  const month = broker.monthDeals(c, "2026-12");
  assert.deepEqual([month.deals.length, month.totals.month, month.live, month.sync.error], [1, "12.50", false, "broker-unsupported"]);
  await broker.deleteAccount(c);
  assert.equal(broker.accountViews("owner").some((a) => a.id === id), false);
});

test("pilot and production: only production drops the approval by hand, and the website role never opens real accounts", async () => {
  const set = (mode: string, real: string) => Object.assign(process.env, { ATC_MT5_MODE: mode, ATC_MT5_REAL_APPROVED: real });
  const real = (id: string) => host.hostConfig(id).servers.some((s) => s.type === "real");
  for (const id of ["owner", "kim", "local-owner"]) host.endAllSessions(id, "session-expired");
  await beat();
  set("", "");
  assert.deepEqual([host.operation().mode, host.operation().real, host.hostConfig("kim").pilot], ["pilot", "locked", true]);
  assert.throws(() => host.reserve(page, me("kim"), "one", "7770010"), code("not-approved"));
  // The admin adds a demo login; a real one cannot be added there.
  assert.equal(host.setApproval({ user: "kim", server: "real1", login: "7770011" }, true), "bad");
  assert.equal(host.setApproval({ user: "kim", server: "one", login: "not-a-login" }, true), "bad");
  assert.equal(host.setApproval({ user: "kim", server: "one", login: "7770010" }, true), "ok");
  assert.equal((await signIn("kim", "one", "7770010")).state, "live");
  await settle();
  host.endAllSessions("kim", "session-expired");
  assert.equal(host.setApproval({ user: "kim", server: "one", login: "7770010" }, false), "ok");
  await beat();
  assert.throws(() => host.reserve(page, me("kim"), "one", "7770010"), code("not-approved"));

  set("production", "1"); // demo for everyone; real still only the authorized test account
  assert.deepEqual([host.operation().mode, host.operation().real, host.hostConfig("kim").pilot], ["production", "test", false]);
  assert.deepEqual([real("kim"), real("local-owner"), host.hostConfig("local-owner").realOpen, real("owner")], [false, false, false, true]);
  assert.throws(() => host.reserve(page, me("kim"), "real1", "7770011"), code("unsupported-server"));
  assert.throws(() => host.reserve(page, me("owner"), "real1", "7770099"), code("not-approved"));
  assert.throws(() => host.reserve(page, me("kim"), "other1", "7770003"), code("broker-unsupported"));
  assert.equal((await signIn("kim", "one", "7770010")).state, "live", "no approval needed");
  await settle();

  set("production", "all");
  assert.deepEqual([host.operation().real, real("kim"), host.hostConfig("kim").realOpen], ["everyone", true, true]);
  assert.deepEqual(await signIn("kim", "real1", "7770011", { type: "demo", demo: true }), { state: "failed", error: "not-real" });
  await beat();
  assert.equal((await signIn("kim", "real1", "7770011", { type: "real", demo: false })).state, "live");
  await settle();
  host.endAllSessions("kim", "session-expired");

  set("pilot", "all"); // back to pilot: "all" counts only in production
  assert.deepEqual([host.operation().real, real("kim")], ["test", false]);
  set("", "");
});

test("production: one address cannot try logins through many accounts", async () => {
  process.env.ATC_MT5_MODE = "production";
  await beat();
  const from = (ip: string) => new Request(page.url, { headers: { Origin: "http://localhost:3000", "X-Forwarded-For": ip } });
  const tries = (ip: string, n: number) =>
    Array.from({ length: n }, (_, i) => {
      const id = `${ip}-${i}`;
      try {
        host.reserve(from(ip), me(id), "two", String(8000000 + i));
        host.cancelSignIn(id);
        return "ok";
      } catch (e) {
        return (e as { code: string }).code;
      }
    });
  const first = tries("203.0.113.9", 31);
  assert.deepEqual([first.slice(0, 30).every((r) => r === "ok"), first[30]], [true, "too-many-attempts"]);
  assert.deepEqual(tries("203.0.113.10", 1), ["ok"], "another address is not affected");
  process.env.ATC_MT5_MODE = "";
});

test("the page says about a server only what the site reported", () => {
  const s = (support: "confirmed" | "untested", free: boolean) => ({ support, free }) as ServerRecord;
  assert.equal(serverState(s("confirmed", true), false), "confirmed");
  assert.equal(serverState(s("untested", true), false), "untested", "nobody has signed in there yet");
  assert.equal(serverState(s("confirmed", false), false), "unavailable", "every place is taken");
  assert.equal(serverState(s("confirmed", true), true), "unavailable", "not open to this member");
});

test("the MT5 number stays exactly as typed, and a wrong one is refused instead of repaired", () => {
  assert.equal(loginOf(" 0012345 "), "0012345", "leading zeros are part of the text");
  for (const ok of ["1234", "0012345", "123456789012"]) assert.ok(loginOk(ok), ok);
  for (const bad of ["", "123", "1234567890123", "12 345", "12-345", "+12345", "1e5", "12345.0", "១២៣៤៥", "abc123"]) assert.equal(loginOk(loginOf(bad)), false, bad);
});
