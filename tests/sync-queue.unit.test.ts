// The sync queue with many members: fair order, priority and its two limits. Fake clock and fake connector.
// Run: npm test
import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { start } from "./fake-connector.ts";

const { broker, beat, settle, approve, signIn, history, answers } = await start("2026-12-19T03:00:00Z", { ATC_SYNC_CONCURRENCY: "1" }, ["s", "s", "s", "s"]);
const { look, refresh } = await import("../lib/server/sync.ts");
const { getDb } = await import("../lib/server/db.ts");
const NOW = "2026-12";
const jobs = () => (getDb().prepare("SELECT COUNT(*) AS n FROM sync_jobs").get() as { n: number }).n;
const net = (user: string, id?: string) => broker.pnl(broker.ownAccount(user, id)!, NOW + "-01", NOW + "-31").totals.net;
const accounts = [
  ["ana", "7770001"],
  ["ana", "7770002"],
  ["ben", "7770003"],
  ["cat", "7770004"],
];
approve(accounts.map(([user, login]) => [user, "s", login]));
const ids: Record<string, string> = {};
for (const [i, [user, login]] of accounts.entries()) {
  history.set(login, [{ ticket: "1", at: "2026-12-03T02:00:00Z", profit: String(i + 1) }]);
  assert.equal((await signIn(user, "s", login)).state, "live");
  await settle();
  ids[login] = broker.ownAccount(user, null)!.id;
}
const acc = (login: string) => broker.ownAccount(accounts.find((a) => a[1] === login)![0], ids[login])!;
/** The Refresh pause passes while the connector keeps answering. */
async function later() {
  mock.timers.tick(31e3);
  await beat();
}

test("fair order: a member with two accounts does not go before members who waited longer", async () => {
  await later();
  answers.reads.length = 0;
  for (const login of ["7770001", "7770002", "7770003", "7770004"]) {
    assert.equal(refresh(acc(login), NOW).started, true);
    mock.timers.tick(10);
  }
  await settle();
  assert.deepEqual(answers.reads.map((r) => r.login), ["7770001", "7770003", "7770004", "7770002"]);
});

test("priority: Refresh goes before a calendar that was only opened", async () => {
  await later();
  await later();
  await later();
  await later(); // the stored copy is now older than two minutes
  answers.reads.length = 0;
  refresh(acc("7770001"), NOW); // takes the only place
  look(acc("7770003"), NOW, NOW, true);
  mock.timers.tick(10);
  assert.equal(refresh(acc("7770004"), NOW).started, true);
  await settle();
  assert.deepEqual(answers.reads.map((r) => r.login), ["7770001", "7770004", "7770003"]);
});

test("a full queue refuses new work, keeps the stored P&L and accepts again when there is room", async () => {
  await later();
  process.env.ATC_SYNC_MAX_QUEUE = "2";
  try {
    assert.equal(refresh(acc("7770001"), NOW).started, true);
    assert.equal(refresh(acc("7770003"), NOW).started, true);
    assert.deepEqual(refresh(acc("7770004"), NOW), { started: false, wait: 0 }, "refused, and the pause does not start");
    assert.equal(jobs(), 2);
    assert.equal(net("cat"), "4.00");
    await settle();
    assert.equal(jobs(), 0);
    assert.equal(refresh(acc("7770004"), NOW).started, true);
    await settle();
  } finally {
    delete process.env.ATC_SYNC_MAX_QUEUE;
  }
});

test("one member can hold at most 12 jobs; the others are still accepted and everything finishes", async () => {
  let accepted = 0;
  for (let m = 1; m <= 8; m++) {
    await later();
    for (const login of ["7770001", "7770002"]) if (refresh(acc(login), "2025-0" + m).started) accepted++;
  }
  assert.equal(accepted, 12);
  assert.equal(jobs(), 12);
  assert.equal(refresh(acc("7770003"), NOW).started, true);
  await settle();
  assert.equal(jobs(), 0);
  assert.deepEqual([net("ana", ids["7770001"]), net("ana", ids["7770002"]), net("ben"), net("cat")], ["1.00", "2.00", "3.00", "4.00"]);
});
