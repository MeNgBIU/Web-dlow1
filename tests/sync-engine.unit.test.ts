// Hybrid sync: schedule, queue, incremental reads, late deals, several accounts. Fake clock and fake connector.
// Run: npm test
import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { code, MIN, start } from "./fake-connector.ts";

const { host, broker, settle, pass, rotate, approve, signIn, page, history, answers, beat } = await start("2026-12-19T03:00:00Z", { ATC_SYNC_CONCURRENCY: "1" }, ["one", "two", "two"]);
const { look, refresh } = await import("../lib/server/sync.ts");
const { getDb } = await import("../lib/server/db.ts");
const store = await import("../lib/server/store.ts");
const own = (user: string, id?: string) => broker.ownAccount(user, id)!;
const view = (user: string, id?: string) => broker.accountView(own(user, id));
const net = (user: string, from: string, to: string, id?: string) => broker.pnl(own(user, id), from, to).totals.net;
const kinds = () => (getDb().prepare("SELECT kind FROM sync_history ORDER BY finished, started").all() as { kind: string }[]).map((r) => r.kind);

approve([
  ["ana", "one", "7770001"],
  ["ana", "two", "7770005"],
  ["ben", "two", "7770002"],
  ["ben", "two", "7770003"],
  ["cat", "two", "7770004"],
  ["dan", "two", "7770006"],
]);
history.set("7770001", [
  { ticket: "1", at: "2026-12-03T02:00:00Z", profit: "12.5", commission: "-0.5", swap: "-0.2", fee: "-0.05" },
  { ticket: "2", at: "2026-12-04T02:00:00Z", profit: "-2" },
  { ticket: "3", at: "2026-12-04T03:00:00Z", profit: "500", type: "DEAL_TYPE_BALANCE", entry: 0 },
  { ticket: "4", at: "2026-11-10T16:59:59Z", profit: "1" }, // 10 November in Cambodia
  { ticket: "5", at: "2026-11-10T17:00:00Z", profit: "2" }, // 11 November
  { ticket: "6", at: "2024-05-01T02:00:00Z", profit: "7" },
]);

test("after sign-in: first the current month, then every older month with deals; no other month is read", async () => {
  assert.equal((await signIn("ana", "one", "7770001")).state, "live");
  assert.equal(view("ana").lastSync, null, "nothing is claimed before the first answer");
  await settle();
  assert.deepEqual(answers.reads.map((r) => [r.from, r.to]), [["2026-12", "2026-12"], ["2024-05", "2026-11"]]);
  const p = broker.pnl(own("ana"), "2024-01-01", "2026-12-31");
  assert.deepEqual(p.missing, []);
  assert.deepEqual(p.days.map((d) => [d.date, d.net]), [["2024-05-01", "7.00"], ["2026-11-10", "1.00"], ["2026-11-11", "2.00"], ["2026-12-03", "11.75"], ["2026-12-04", "-2.00"]]);
  const t = p.totals;
  assert.deepEqual([t.net, t.gain, t.loss, t.commission, t.swap, t.fee], ["19.75", "22.50", "-2.00", "-0.50", "-0.20", "-0.05"]);
  assert.deepEqual([t.trades, t.wins, t.losses, t.winRate, t.profitFactor], [5, 4, 1, 80, 11.25]);
  assert.deepEqual([t.best, t.worst], [{ date: "2026-12-03", net: "11.75" }, { date: "2026-12-04", net: "-2.00" }]);
  const a = view("ana");
  assert.deepEqual([a.status, a.snapshot!.balance, a.snapshot!.equity, a.snapshot!.floating], ["synced", "1000.50", "990.25", "-10.25"]); // floating is never in the totals
  assert.equal(a.nextSync! - a.lastSync!, 15 * MIN);
});

test("scheduled: every 15 minutes while active, every 60 while idle", async () => {
  answers.reads.length = 0;
  await pass(16, true);
  assert.equal(answers.reads.length, 1, "15 min");
  await pass(31, true); // active ends 30 min after the last look
  const active = answers.reads.length;
  await pass(50, true);
  assert.ok(answers.reads.length - active <= 1, "idle: at most one more in 50 min");
  await pass(20, true);
  assert.ok(answers.reads.length - active >= 1, "idle: still synced every hour");
  assert.ok(kinds().filter((k) => k === "scheduled").length >= 2);
  assert.deepEqual([...new Set(answers.reads.map((r) => r.from + " " + r.to))], ["2026-12 2026-12"], "only the current month is read again");
});

test("a late deal in an old month is found by the next sync, a removed one disappears, nothing is doubled", async () => {
  const list = history.get("7770001")!;
  list.push({ ticket: "9", at: "2026-11-20T02:00:00Z", profit: "-0.25", type: "DEAL_TYPE_COMMISSION_DAILY", entry: 0 });
  list.splice(list.findIndex((d) => d.ticket === "6"), 1);
  assert.equal(refresh(own("ana"), "2026-12").started, true);
  await settle();
  assert.equal(net("ana", "2026-11-01", "2026-11-30"), "2.75");
  const nov = broker.pnl(own("ana"), "2026-11-01", "2026-11-30").totals;
  assert.deepEqual([nov.commission, nov.loss, nov.trades], ["-0.25", "0.00", 2], "a separate cost posting is a cost, not a losing trade");
  assert.equal(net("ana", "2024-01-01", "2024-12-31"), "0.00");
  mock.timers.tick(31e3);
  refresh(own("ana"), "2026-12");
  await settle();
  assert.equal(net("ana", "2026-01-01", "2026-12-31"), "12.50");
  assert.equal((getDb().prepare("SELECT COUNT(*) AS n FROM broker_deals").get() as { n: number }).n, 6);
});

test("Refresh: once in 30 seconds, and the same read is never queued twice", async () => {
  mock.timers.tick(31e3);
  answers.silent = true;
  const c = own("ana");
  assert.deepEqual(refresh(c, "2026-12"), { started: true, wait: 0 });
  assert.equal(refresh(c, "2026-12").started, false);
  mock.timers.tick(10e3);
  assert.equal(refresh(c, "2026-12").wait, 20);
  for (let i = 0; i < 5; i++) look(c, "2026-12", "2026-12", true);
  assert.equal((getDb().prepare("SELECT COUNT(*) AS n FROM sync_jobs").get() as { n: number }).n, 1);
  assert.equal(view("ana").status, "synchronizing");
  assert.equal(broker.monthDeals(own("ana"), "2026-12").totals.month, "9.75", "the stored copy is shown meanwhile");
  answers.silent = false;
});

test("the queue: one job at a time here, the other member waits and is served next", async () => {
  history.set("7770002", [{ ticket: "1", at: "2026-12-05T02:00:00Z", profit: "3" }]); // same ticket number as ana's
  assert.equal((await signIn("ben", "two", "7770002")).state, "live");
  assert.equal(view("ben").status, "queued");
  assert.equal(net("ben", "2026-12-01", "2026-12-31"), "0.00");
  assert.deepEqual(broker.pnl(own("ben"), "2026-12-01", "2026-12-31").missing, ["2026-12"], "unknown, not zero");
  host.endSession("ana", own("ana").id); // ana's read never answers; ending her session frees the place
  await settle();
  assert.deepEqual([view("ben").status, net("ben", "2026-12-01", "2026-12-31")], ["synced", "3.00"]);
  assert.deepEqual([view("ana").status, view("ana").nextSync, net("ana", "2026-12-01", "2026-12-31")], ["disconnected", null, "9.75"]);
});

test("a failed sync keeps the earlier P&L and says so", async () => {
  mock.timers.tick(31e3);
  answers.fail = "history-unavailable";
  refresh(own("ben"), "2026-12");
  await settle();
  const a = view("ben");
  assert.deepEqual([a.status, a.error, a.live, net("ben", "2026-12-01", "2026-12-31")], ["broker-error", "history-unavailable", true, "3.00"]);
  const m = broker.monthDeals(own("ben"), "2026-12");
  assert.deepEqual([m.sync.state, m.sync.complete, m.sync.lastOk! > 0, m.totals.month], ["error", false, true, "3.00"]);
  answers.fail = "";
});

test("several accounts for one member: separate history, currency and session; a session gives way, its history stays", async () => {
  history.set("7770003", [{ ticket: "1", at: "2026-12-06T02:00:00Z", profit: "150" }]);
  const first = own("ben").id;
  answers.currency = "USC";
  assert.equal((await signIn("ben", "two", "7770003")).state, "live");
  await settle();
  const second = own("ben").id;
  assert.notEqual(first, second);
  assert.deepEqual([view("ben", first).live, view("ben", second).live], [true, true]);
  assert.deepEqual([net("ben", "2026-12-01", "2026-12-31", first), net("ben", "2026-12-01", "2026-12-31", second)], ["3.00", "150.00"]);
  assert.deepEqual([view("ben", first).currency, view("ben", second).currency], ["USD", "USC"]);
  answers.currency = "USD";
  // Both "two" slots are ben's. Nobody is pushed out while he uses them.
  look(own("ben", first), "2026-12", "2026-12", false);
  assert.throws(() => host.reserve(page, { id: "cat", name: "" }, "two", "7770004"), code("all-busy"));
  await pass(31);
  look(own("ben", second), "2026-12", "2026-12", false); // he still looks at the second one
  assert.throws(() => host.reserve(page, { id: "cat", name: "" }, "two", "7770004"), code("switching"));
  assert.deepEqual([view("ben", first).status, view("ben", first).error, view("ben", second).live], ["reconnect", "reclaimed", true]);
  assert.equal(net("ben", "2026-12-01", "2026-12-31", first), "3.00");
  await beat(); // the connector empties the slot and offers it again
  assert.equal((await signIn("cat", "two", "7770004")).state, "live");
  await settle();
  assert.deepEqual(broker.accountViews("cat").length, 1);
  assert.equal(broker.ownAccount("cat", first), undefined, "an account id of another member is not found");
});

test("signing in again keeps the history of that account, also after the worker secret was changed", async () => {
  const id = broker.accountViews("ana")[0].id;
  rotate();
  assert.equal((await signIn("ana", "one", "7770001")).state, "live");
  assert.equal(own("ana").id, id);
  assert.equal(net("ana", "2026-11-01", "2026-12-31"), "12.50");
  await settle();
});

test("deleting an account during a sync: the late answer is dropped and nothing is left", async () => {
  mock.timers.tick(31e3);
  const id = own("ana").id;
  refresh(own("ana"), "2026-12");
  await new Promise((r) => setImmediate(r));
  const job = (await beat([], 1)).jobs.find((j) => j.type === "sync");
  await broker.deleteAccount(own("ana"));
  await beat([{ job: job.id, lease: job.lease, ok: true, login: "7770001", server: "FAKE-one", currency: "USD", complete: true, balanced: true, deals: [] }]);
  await settle();
  for (const t of ["broker_deals", "broker_sync", "daily_pnl", "account_snapshots", "sync_jobs", "sync_history"])
    assert.equal((getDb().prepare(`SELECT COUNT(*) AS n FROM ${t} WHERE connection_id = ?`).get(id) as { n: number }).n, 0, t);
  assert.equal(broker.ownAccount("ana", id), undefined);
});

test("when the background time is over there is no automatic sync, only Reconnect Required", async () => {
  const id = view("cat").id;
  await pass(8 * 60 + 1);
  answers.reads.length = 0;
  await pass(70, true);
  assert.equal(answers.reads.length, 0);
  const a = view("cat", id);
  assert.deepEqual([a.status, a.live, a.nextSync], ["reconnect", false, null]);
  look(own("cat", id), "2026-12", "2026-12", true);
  assert.deepEqual(refresh(own("cat", id), "2026-12"), { started: false, wait: 0 });
});

test("the connector goes silent: VPS Offline, never Synced", async () => {
  assert.equal((await signIn("dan", "two", "7770006")).state, "live");
  await settle();
  assert.equal(view("dan").status, "synced");
  mock.timers.tick(MIN);
  assert.deepEqual([view("dan").status, view("dan").error, view("dan").live], ["vps-offline", "worker-offline", false]);
});

test("daily totals equal the sum of the deals, for every account", () => {
  const rows = getDb().prepare("SELECT connection_id, SUM(net_micro) AS n FROM broker_deals WHERE included = 1 GROUP BY 1 ORDER BY 1").all();
  assert.deepEqual(getDb().prepare("SELECT connection_id, SUM(net_micro) AS n FROM daily_pnl GROUP BY 1 ORDER BY 1").all(), rows);
  assert.ok(rows.length >= 2);
  assert.deepEqual(store.monthsBetween("2026-11", "2027-02"), ["2026-11", "2026-12", "2027-01", "2027-02"]);
});
