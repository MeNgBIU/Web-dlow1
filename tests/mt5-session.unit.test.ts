// Self-hosted MT5 sessions: time limits and lock-outs, with a fake clock and a fake connector. No MT5, no network.
// Run: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { code, start } from "./fake-connector.ts";

// No background time here: an idle session ends at the idle limit. The default keeps it longer (sync-engine.unit.test.ts).
const { host, broker, beat, pass, approve, signIn, page } = await start("2026-12-19T03:00:00Z", { ATC_MT5_BACKGROUND_MINUTES: "0" });
const { activeConnection } = broker;

test("a session ends after 30 idle minutes, and reading history then asks for a new sign-in", async () => {
  approve([["ana", "one", "7770001"]]);
  assert.equal((await signIn("ana", "one", "7770001")).state, "live");
  const c = activeConnection("ana")!;
  await pass(29);
  assert.equal(host.isLive(c.id, "ana"), true);
  assert.equal(host.isLive(c.id, "ben"), false, "another member never owns the session");
  await pass(2);
  assert.equal(host.isLive(c.id, "ana"), false);
  await assert.rejects(host.selfDeals(c, 0, 1000), code("session-expired"));
  assert.deepEqual((await beat()).leases, [], "the connector is told to forget the account");
});

test("an open calendar keeps the session, but never longer than 8 hours", async () => {
  assert.equal((await signIn("ana", "one", "7770001")).state, "live");
  const c = activeConnection("ana")!;
  for (let i = 0; i < 23; i++) {
    await pass(20);
    host.touch(c.id, "ana");
  }
  assert.equal(host.isLive(c.id, "ana"), true, "7 h 40 min");
  await pass(19);
  host.touch(c.id, "ana");
  await pass(2);
  assert.equal(host.isLive(c.id, "ana"), false, "over 8 h");
});

test("an unused reservation is released after 2 minutes and cannot be used later", async () => {
  await beat();
  const ana = { id: "ana", name: "" };
  const { lease } = host.reserve(page, ana, "one", "7770001");
  assert.throws(() => host.reserve(page, { id: "ben", name: "" }, "one", "7770002"), code("not-approved"));
  await pass(2.5);
  assert.throws(() => host.connect(page, ana, lease, "A".repeat(342) + "=="), code("reservation-expired"));
  assert.equal(host.hostConfig().servers.find((s) => s.key === "one")!.free, true);
});

test("three refused passwords lock that account for an hour, for every member", async () => {
  approve([["cat", "two", "7770002"], ["dan", "two", "7770002"]]);
  for (let i = 0; i < 3; i++) assert.deepEqual(await signIn("cat", "two", "7770002", { ok: false, error: "bad-credentials" }), { state: "failed", error: "bad-credentials" });
  await beat();
  assert.throws(() => host.reserve(page, { id: "dan", name: "" }, "two", "7770002"), code("too-many-attempts"));
  await pass(61);
  assert.equal((await signIn("dan", "two", "7770002")).state, "live");
});

test("taking back the owner's approval ends an open session at the next read", async () => {
  const c = activeConnection("dan")!;
  assert.equal(host.isLive(c.id, "dan"), true);
  approve([]);
  await assert.rejects(host.selfDeals(c, 0, 1000), code("not-approved"));
  assert.equal(host.isLive(c.id, "dan"), false);
});

test("a late answer for one member never reaches the next member on the same slot", async () => {
  approve([["ana", "one", "7770001"], ["ben", "one", "7770001"]]); // the same login, approved for both
  assert.equal((await signIn("ana", "one", "7770001")).state, "live");
  const a = activeConnection("ana")!;
  const deal = (net: string) => ({ ticket: "1", type: "DEAL_TYPE_BUY", time: 100, symbol: "X", volume: 1, profit: net, commission: "0", swap: "0", fee: "0" });
  const answer = (job: any, net: string) => ({ job: job.id, lease: job.lease, ok: true, login: "7770001", server: "FAKE-one", currency: "USD", complete: true, balanced: true, deals: [deal(net)] });
  const cancelled = assert.rejects(host.selfDeals(a, 0, 1000));
  const jobA = (await beat([], 1)).jobs.find((j) => j.type === "sync" && j.end === 1); // not the automatic first sync
  host.removeAccount("ana", a.id);
  await cancelled;
  await beat();
  assert.equal((await signIn("ben", "one", "7770001")).state, "live");
  const b = activeConnection("ben")!;
  const reading = host.selfDeals(b, 0, 1000);
  const jobB = (await beat([], 1)).jobs.find((j) => j.type === "sync" && j.end === 1); // not the automatic first sync
  assert.notEqual(jobA.lease, jobB.lease);
  // ana's answer arrives late, then again pretending to belong to ben's job: both are dropped.
  await beat([answer(jobA, "111"), { ...answer(jobA, "111"), job: jobB.id }]);
  await beat([answer(jobB, "222")]);
  assert.equal((await reading).deals[0].profit, "222");
});
