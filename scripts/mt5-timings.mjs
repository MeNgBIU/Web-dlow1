// How long MT5 sign-ins, waiting and syncs took, from the times the website already stores. Reads only, sends nothing.
//   node scripts/mt5-pilot.mjs timings [--hours 24]
// No login, balance or deal is printed. CPU, RAM and disk are measured on the VPS itself: vps\Measure-AngkorMT5.ps1.
import { existsSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { pathToFileURL } from "node:url";

/** Count, middle value, 95th percentile and slowest, in seconds. */
export function spread(ms) {
  const s = [...ms].sort((a, b) => a - b);
  if (!s.length) return { count: 0 };
  const at = (p) => s[Math.max(0, Math.ceil(p * s.length) - 1)] / 1000;
  return { count: s.length, median: at(0.5), p95: at(0.95), slowest: at(1) };
}

/** The most sessions that were open at the same moment. `ended` null: still open. */
export function mostOpen(sessions) {
  const steps = sessions.flatMap((s) => [[s.from, 1], [s.to ?? Infinity, -1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  let open = 0;
  let most = 0;
  for (const [, d] of steps) most = Math.max(most, (open += d));
  return most;
}

export function timings(file, since) {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const leases = db.prepare("SELECT user, created, ended, reason FROM worker_leases WHERE created >= ? ORDER BY created").all(since);
    const live = db.prepare("SELECT at, user FROM audit_events WHERE action = 'mt5-connected' AND at >= ? ORDER BY at").all(since);
    // A lease starts when the member presses Connect; the audit entry is written when MT5 has signed in.
    const sessions = leases.map((l) => ({ from: live.find((e) => e.user === l.user && e.at >= l.created)?.at ?? l.created, to: l.ended, asked: l.created }));
    const jobs = db.prepare("SELECT kind, result, error, created, started, finished FROM sync_history WHERE finished >= ?").all(since);
    const simulated = db.prepare("SELECT COUNT(*) AS n FROM broker_connections WHERE provider = 'self-hosted-sim'").get().n > 0;
    const ran = jobs.filter((j) => j.started);
    const good = ran.filter((j) => j.result === "ok");
    const count = (list) => list.reduce((o, k) => ((o[k] = (o[k] || 0) + 1), o), {});
    return {
      simulated,
      signIn: spread(sessions.map((s) => s.from - s.asked).filter((n) => n > 0)),
      wait: spread(ran.map((j) => j.started - j.created)),
      sync: Object.fromEntries([...new Set(good.map((j) => j.kind))].sort().map((k) => [k, spread(good.filter((j) => j.kind === k).map((j) => j.finished - j.started))])),
      open: mostOpen(sessions),
      ended: count(leases.filter((l) => l.ended).map((l) => l.reason)),
      refused: count(db.prepare("SELECT target FROM audit_events WHERE action = 'mt5-refused' AND at >= ?").all(since).map((e) => e.target.split(" ").pop())),
      results: count(jobs.map((j) => (j.error ? `${j.result} (${j.error})` : j.result))),
    };
  } finally {
    db.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const hours = args.includes("--hours") ? Number(args[args.indexOf("--hours") + 1]) : 24;
  const file = process.env.ATC_DB_FILE || path.join(import.meta.dirname, "..", "data", "angkor.db");
  if (!(hours > 0) || !existsSync(file)) {
    console.error(existsSync(file) ? "Usage: node scripts/mt5-timings.mjs [--hours 24]" : "No website database at " + file);
    process.exit(2);
  }
  const t = timings(file, Date.now() - hours * 3600e3);
  console.log(`${t.simulated ? "SIMULATED DATA. " : ""}Last ${hours} h, in seconds`);
  console.table({ "MT5 sign-in": t.signIn, "waiting in the queue": t.wait, ...Object.fromEntries(Object.entries(t.sync).map(([k, v]) => ["sync: " + k, v])) });
  console.log("Most accounts open at the same time:", t.open);
  for (const [name, o] of [["Sessions ended", t.ended], ["Sign-ins refused", t.refused], ["Sync results", t.results]]) console.log(name + ":", Object.entries(o).map(([k, n]) => `${k} ${n}`).join(", ") || "none");
  if (!t.signIn.count && !t.wait.count) console.log("NOT MEASURED: no sign-in and no sync in this time.");
}
