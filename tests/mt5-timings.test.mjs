// scripts/mt5-timings.mjs on invented rows. Run: npm test
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";

test("sign-in, waiting and sync times, and the most sessions open at once, come from the stored times", async () => {
  const dir = mkdtempSync(path.join(tmpdir(), "atc-timings-"));
  process.env.ATC_DB_FILE = path.join(dir, "site.db");
  const { getDb } = await import("../lib/server/db.ts");
  const { mostOpen, spread, timings } = await import("../scripts/mt5-timings.mjs");
  const db = getDb();
  try {
    assert.deepEqual(timings(process.env.ATC_DB_FILE, 0), { simulated: false, signIn: { count: 0 }, wait: { count: 0 }, sync: {}, open: 0, ended: {}, refused: {}, results: {} });
    db.prepare("INSERT INTO broker_connections (id, user, provider, transaction_id, broker, server, server_type, state, created, updated) VALUES ('c', 'ana', 'self-hosted-sim', 't', 'Lirunex', 'S', 'demo', 'verified', 1, 1)").run();
    const lease = db.prepare("INSERT INTO worker_leases VALUES (?, ?, 'c', 'slot-1', 'k', ?, ?, ?)");
    lease.run("1", "ana", 10_000, 60_000, "disconnected");
    lease.run("2", "ben", 20_000, null, null);
    const audit = db.prepare("INSERT INTO audit_events (at, user, action, target) VALUES (?, ?, ?, ?)");
    audit.run(18_000, "ana", "mt5-connected", "k");
    audit.run(32_000, "ben", "mt5-connected", "k");
    audit.run(33_000, "ben", "mt5-refused", "k bad-credentials");
    const job = db.prepare("INSERT INTO sync_history VALUES (?, 'c', 'ana', ?, '2026-12', '2026-12', ?, ?, 1, ?, ?, ?)");
    job.run("a", "initial", "ok", null, 18_000, 18_500, 20_500);
    job.run("b", "manual", "ok", null, 30_000, 33_000, 34_000);
    job.run("c", "manual", "failed", "timeout", 40_000, 41_000, 99_000); // its length is not a sync time
    const t = timings(process.env.ATC_DB_FILE, 0);
    assert.equal(t.simulated, true);
    assert.deepEqual(t.signIn, { count: 2, median: 8, p95: 12, slowest: 12 });
    assert.deepEqual(t.wait, { count: 3, median: 1, p95: 3, slowest: 3 });
    assert.deepEqual(t.sync, { initial: { count: 1, median: 2, p95: 2, slowest: 2 }, manual: { count: 1, median: 1, p95: 1, slowest: 1 } });
    assert.equal(t.open, 2);
    assert.deepEqual([t.ended, t.refused, t.results], [{ disconnected: 1 }, { "bad-credentials": 1 }, { ok: 2, "failed (timeout)": 1 }]);
    assert.equal(mostOpen([{ from: 1, to: 5 }, { from: 5, to: 9 }]), 1); // one slot used twice, not two
    assert.deepEqual(spread([]), { count: 0 });
  } finally {
    db.close();
    rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  }
});
