// Broker registry, logos, Real/Demo filter and the owner's approval for real accounts. Fake connector, no MT5.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { MT5_BROKERS, mt5Broker, pickServers, type ServerRecord } from "../lib/mt5Brokers.ts";
import { initials } from "../lib/brokers.ts";
import { code, start } from "./fake-connector.ts";

const { host, broker, beat, settle, approve, signIn, page } = await start("2026-12-19T03:00:00Z", { ATC_MT5_REAL_MEMBER: "owner", ATC_MT5_REAL_APPROVED: "" }, ["one", "two", "real1", "off-off"]);
const { getDb } = await import("../lib/server/db.ts");
const me = (id: string) => ({ id, name: id });
approve([
  ["owner", "one", "7770001"],
  ["owner", "real1", "7770002"],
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
  assert.deepEqual(one(), { key: "one", brokerId: "fake", broker: "FAKE", logo: null, server: "FAKE-one", type: "demo", platform: "MT5", support: "untested", verified: true, free: true });
  assert.equal(host.hostConfig("owner").servers.find((s) => s.key === "off-off")!.support, "unverified");
  assert.equal((await signIn("owner", "one", "7770001")).state, "live");
  await settle();
  assert.equal(one().support, "confirmed");
  assert.equal(host.hostConfig("owner").servers.find((s) => s.key === "two")!.support, "untested");
  const [a] = broker.accountViews("owner");
  assert.deepEqual([a.broker, a.server, a.real, a.currency, a.status, a.account.includes("7770001")], ["FAKE", "FAKE-one", false, "USD", "synced", false]);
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
