// scripts/mt5-reconcile.mjs against a synthetic report in the layout MT5 uses. Not evidence from a real account.
// Run: npm test
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";

const dir = mkdtempSync(path.join(tmpdir(), "atc-reconcile-"));
process.env.ATC_DB_FILE = path.join(dir, "site.db");
const { dailySql, getDb } = await import("../lib/server/db.ts");
const { normalize } = await import("../lib/server/pnl.ts");
const { reportDeals, toUtc } = await import("../scripts/mt5-reconcile.mjs");
const db = getDb();
after(() => {
  db.close();
  rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
});

// What the website stored (UTC). Server clock of this fixture: UTC+3.
const DEALS = [
  ["1001", "DEAL_TYPE_SELL", "2026-12-03T02:00:00Z", 1234.5, -0.5, -0.2, -0.05],
  ["1002", "DEAL_TYPE_BALANCE", "2026-12-03T03:00:00Z", 500, 0, 0, 0],
  ["1003", "DEAL_TYPE_BUY", "2026-12-04T16:59:59Z", -2, 0, 0, 0],
  ["1004", "DEAL_TYPE_BUY", "2026-12-04T17:00:00Z", 1, 0, 0, 0],
];
db.prepare(
  `INSERT INTO broker_connections (id, user, provider, provider_account, transaction_id, broker, server, server_type, state, login_masked, currency, account_type, created, updated)
   VALUES ('c1', 'ana', 'self-hosted-sim', 'acc', 't1', 'FAKE', 'FAKE-Demo', 'demo', 'verified', '•••001', 'USD', 'demo', 1, 1)`,
).run();
db.prepare("INSERT INTO broker_sync (connection_id, month, state, last_try, deals) VALUES ('c1', '2026-12', 'ok', 1, 4)").run();
for (const [id, type, time, profit, commission, swap, fee] of DEALS) {
  const d = normalize({ id, type, time, profit, commission, swap, fee });
  db.prepare(
    `INSERT INTO broker_deals (provider, account, ticket, connection_id, user, time_utc, kh_date, type, included, symbol, volume, profit_micro, commission_micro, swap_micro, fee_micro, net_micro, title)
     VALUES ('self-hosted-sim', 'acc', ?, 'c1', 'ana', ?, ?, ?, ?, '', ?, ?, ?, ?, ?, ?, 'x')`,
  ).run(id, d.timeUtc, d.khDate, type, d.included ? 1 : 0, d.included ? 0.1 : 0, ...[d.profit, d.commission, d.swap, d.fee, d.net].map(String));
}

db.prepare("UPDATE broker_deals SET entry = 1, position_id = '55' WHERE included = 1").run();
db.exec(dailySql(""));
db.prepare("INSERT INTO account_snapshots VALUES ('c1', '2026-12-05', 1, 1832750000, 1832750000, 0, 0)").run();

const cell = (v) => `<td>${v}</td>`;
function reportHtml(change = {}, login = "5550001") {
  const rows = [
    ["2026.11.20 10:00:00", "900", "", "balance", "", "", "", "", "0.00", "0.00", "0.00", "100.00", "100.00", "", ""],
    ["2026.12.03 05:00:00", "1001", "XAUUSD", "sell", "out", "0.1", "2600.10", "77", "-0.50", "-0.05", "-0.20", "1 234.50", "1 333.75", "tp", ""],
    ["2026.12.03 06:00:00", "1002", "", "balance", "", "", "", "", "0.00", "0.00", "0.00", "500.00", "1 833.75", "", ""],
    ["2026.12.04 19:59:59", "1003", "XAUUSD", "buy", "out", "0.1", "2600.10", "78", "0.00", "0.00", "0.00", "-2.00", "1 831.75", "", ""],
    ["2026.12.04 20:00:00", "1004", "XAUUSD", "buy", "out", "0.1", "2600.10", "79", "0.00", "0.00", "0.00", "1.00", "1 832.75", "", ""],
  ];
  const head = ["Time", "Deal", "Symbol", "Type", "Direction", "Volume", "Price", "Order", "Commission", "Fee", "Swap", "Profit", "Balance", "Comment"];
  const body = rows
    .map((r) => (change[r[1]] ? change[r[1]](r) : r))
    .filter(Boolean)
    .map((r) => `<tr bgcolor="#FFFFFF" align="right">${r.map(cell).join("")}</tr>`)
    .join("\r\n");
  return `<html><table><tr><th>Account:</th><th><b>${login} (USD, FAKE-Demo, demo, Hedge)</b></th></tr>
<tr><th colspan="14"><div><b>Positions</b></div></th></tr><tr><td><b>Time</b></td><td><b>Position</b></td><td><b>Profit</b></td></tr>
<tr><td>2026.12.03 05:00:00</td><td>55</td><td>999.00</td></tr>
<tr><th colspan="14"><b>Deals</b></th></tr><tr>${head.map((h) => `<td><b>${h}</b></td>`).join("")}</tr>
${body}<tr><td colspan="8"></td><td>-0.50</td><td>-0.05</td><td>-0.20</td><td>1 233.50</td><td>1 832.75</td><td></td></tr><tr><td>Balance:</td><td><b>1&nbsp;832.75</b></td></tr></table></html>`;
}
function run(html, ...args) {
  const file = path.join(dir, "report.html");
  writeFileSync(file, Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(html, "utf16le")]));
  const r = spawnSync(process.execPath, [path.join(import.meta.dirname, "../scripts/mt5-reconcile.mjs"), file, ...args], { env: process.env, encoding: "utf8" });
  return { code: r.status, out: r.stdout + r.stderr };
}

test("a matching report: per-day totals agree, deposits left out, other months named as not checked", () => {
  const r = run(reportHtml(), "--zone", "UTC+3");
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /all 4 deals and 3 day\(s\) match/);
  assert.match(r.out, /2026-12-03.*1233\.75.*1233\.75.*0\.00/);
  assert.match(r.out, /2026-12-04.*-2\.00.*-2\.00/); // 23:59:59 in Cambodia
  assert.match(r.out, /2026-12-05.*1\.00.*1\.00/); // midnight in Cambodia
  assert.match(r.out, /NOT CHECKED.*2026-11/);
  assert.match(r.out, /SIMULATED/);
  assert.doesNotMatch(r.out, /5550001/);
});

test("only a match of a live account is noted as proof, under the type of that account", () => {
  const proof = ["demo", "real"].map((t) => path.join(dir, t + "-report-matched"));
  const noted = () => proof.map((f) => existsSync(f));
  process.env.ATC_MATCHED_DIR = dir;
  const set = (provider, type) => getDb().prepare("UPDATE broker_connections SET provider = ?, account_type = ? WHERE id = 'c1'").run(provider, type);
  const match = () => run(reportHtml(), "--zone", "UTC+3").code;
  assert.deepEqual([match(), noted()], [0, [false, false]], "simulated data proves nothing");
  set("self-hosted", "demo");
  assert.equal(run(reportHtml({ 1003: (r) => r.with(11, "-2.10") }), "--zone", "UTC+3").code, 1);
  assert.deepEqual(noted(), [false, false], "a difference is no match");
  assert.deepEqual([match(), noted()], [0, [true, false]]);
  set("self-hosted-sim", "demo");
  delete process.env.ATC_MATCHED_DIR;
});

test("a wrong amount, a missing deal, an extra deal and a wrong zone are all reported", () => {
  const amount = run(reportHtml({ 1003: (r) => r.with(11, "-2.10") }), "--zone", "UTC+3");
  assert.equal(amount.code, 1);
  assert.match(amount.out, /deal 1003 \(2026-12-04\): MT5 -2\.10, website -2\.00/);
  assert.match(run(reportHtml({ 1004: () => null }), "--zone", "UTC+3").out, /deal 1004 .*not in the MT5 report/);
  assert.match(run(reportHtml({ 1004: (r) => r.with(1, "1099") }), "--zone", "UTC+3").out, /deal 1099 .*not on the website/);
  const zone = run(reportHtml(), "--zone", "UTC");
  assert.equal(zone.code, 1);
  assert.match(zone.out, /differs by -3 h from zone UTC/);
});

test("weeks, months, gross figures, costs, balance, deposits and partial closes are compared too", () => {
  const { out, code } = run(reportHtml(), "--zone", "UTC+3");
  assert.equal(code, 0, out);
  for (const line of [/2026-11-30.*1232\.75.*1232\.75.*0\.00/, /2026-12 .*1232\.75/, /gross profit.*1235\.50/, /gross loss.*-2\.00/, /commission.*-0\.50/, /swap.*-0\.20/, /fee.*-0\.05/, /net profit.*1232\.75/]) assert.match(out, line);
  assert.match(out, /Balance: MT5 1832\.75, website 1832\.75/);
  assert.match(out, /1 deposits and withdrawals \(in 500\.00, out 0\.00\)/);
  assert.match(out, /Closed in parts: 1 positions/);
  const swapped = run(reportHtml({ 1001: (r) => r.with(8, "-0.05").with(9, "-0.50") }), "--zone", "UTC+3"); // the sum is right, the costs are not
  assert.equal(swapped.code, 1);
  assert.match(swapped.out, /deal 1001 .*commission MT5 -0\.05, website -0\.50/);
  assert.match(run(reportHtml({ 1002: (r) => r.with(11, "400.00") }), "--zone", "UTC+3").out, /deal 1002 .*profit MT5 400\.00, website 500\.00/);
  assert.match(run(reportHtml({ 1003: (r) => r.with(5, "0.2") }), "--zone", "UTC+3").out, /deal 1003 .*volume MT5 0\.2, website 0\.1/);
  assert.match(run(reportHtml({ 1003: (r) => r.with(4, "in") }), "--zone", "UTC+3").out, /deal 1003 .*direction MT5 "in", website "out"/);
  assert.match(run(reportHtml().replace("(USD,", "(EUR,"), "--zone", "UTC+3").out, /currency: MT5 EUR, website USD/);
  assert.match(run(reportHtml().replace("1&nbsp;832.75", "1&nbsp;832.00"), "--zone", "UTC+3").out, /balance: MT5 1832\.00, website 1832\.75/);
  // A wrong stored daily total is found even when every deal is right: the calendar shows these totals.
  db.exec("UPDATE daily_pnl SET gain_micro = gain_micro + 1000000 WHERE kh_date = '2026-12-03'");
  const daily = run(reportHtml(), "--zone", "UTC+3");
  db.exec("UPDATE daily_pnl SET gain_micro = gain_micro - 1000000 WHERE kh_date = '2026-12-03'");
  assert.equal(daily.code, 1);
  assert.match(daily.out, /Days, 2026-12-03: gross profit MT5 1234\.50, website 1235\.50/);
});

test("nothing to compare is never called a match", () => {
  const funding = run(reportHtml({ 1001: () => null, 1003: () => null, 1004: () => null }), "--zone", "UTC+3");
  assert.notEqual(funding.code, 0);
  assert.equal(run(reportHtml({}, "5550002"), "--zone", "UTC+3").code, 2); // another account's report
  assert.equal(run("<html>no table</html>", "--zone", "UTC+3").code, 2);
  assert.equal(run(reportHtml(), "--zone", "Nowhere/City").code, 2);
  assert.equal(run(reportHtml(), "--zone", "UTC+3", "--member", "ben").code, 2);
});

test("several accounts of one member: the report chooses its own account", () => {
  const add = db.prepare(
    `INSERT INTO broker_connections (id, user, provider, provider_account, transaction_id, broker, server, server_type, state, login_masked, currency, account_type, created, updated)
     VALUES (?, ?, 'self-hosted-sim', ?, ?, 'FAKE', ?, 'demo', 'verified', ?, 'USD', 'demo', 1, 1)`,
  );
  add.run("c2", "ana", "acc2", "t2", "FAKE-Demo", "•••002"); // another login, nothing read yet
  add.run("c3", "ana", "acc3", "t3", "OTHER-Demo", "•••001"); // the same last digits on another server
  try {
    const r = run(reportHtml(), "--zone", "UTC+3", "--member", "ana");
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /all 4 deals/);
    const empty = run(reportHtml({}, "5550002"), "--zone", "UTC+3");
    assert.equal(empty.code, 2);
    assert.match(empty.out, /not finished reading/);
    assert.match(run(reportHtml({}, "5550003"), "--zone", "UTC+3").out, /another account/);
    add.run("c4", "ana", "acc4", "t4", "FAKE-Demo", "•••001"); // cannot be told apart: never guess
    const same = run(reportHtml(), "--zone", "UTC+3");
    assert.equal(same.code, 2);
    assert.match(same.out, /same last digits/);
    db.prepare("UPDATE broker_connections SET user = 'ben' WHERE id = 'c4'").run();
    assert.match(run(reportHtml(), "--zone", "UTC+3").out, /--member/);
    assert.equal(run(reportHtml(), "--zone", "UTC+3", "--member", "ana").code, 0);
  } finally {
    db.prepare("DELETE FROM broker_connections WHERE id <> 'c1'").run();
  }
});

test("server clocks: fixed, New York close and IANA zones, summer and winter", () => {
  const utc = (zone, ...c) => new Date(toUtc(c, zone)).toISOString();
  assert.equal(utc("UTC+3", 2026, 12, 1, 2, 0, 5), "2026-11-30T23:00:05.000Z");
  assert.equal(utc("NY+7", 2026, 12, 1, 2, 0, 5), "2026-12-01T00:00:05.000Z");
  assert.equal(utc("NY+7", 2026, 7, 1, 3, 0, 5), "2026-07-01T00:00:05.000Z");
  assert.equal(utc("Europe/Athens", 2026, 7, 1, 3, 0, 5), "2026-07-01T00:00:05.000Z");
  assert.equal(reportDeals(reportHtml()).length, 5);
});
