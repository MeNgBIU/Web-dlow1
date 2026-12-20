// Hybrid sync for the self-hosted MT5 connector: a small stored queue with limits, fair order and one job per account.
// Design: docs/HYBRID_SYNC_ARCHITECTURE.md. A job can run only while a verified MT5 session is open; nothing here can
// open one, because no password is stored.
import { getDb } from "./db.ts";
import { HostError, isLive, liveLeases, selfDeals, setHooks, touch } from "./mt5host.ts";
import { normalize, type NormalDeal } from "./pnl.ts";
import { connection, differences, isMonth, markFailed, monthsBetween, monthState, storeMonths, thisMonth, type Conn, type Manifest, type Notes } from "./store.ts";
import { brokerOpen } from "../mt5Brokers.ts";
import { khMonthRange, khParts } from "../time.ts";

const MIN = 60e3;
const PRIORITY = { initial: 0, manual: 1, view: 2, scheduled: 5, backfill: 8 } as const;
type Kind = keyof typeof PRIORITY;
type Job = { id: string; connection_id: string; user: string; kind: Kind; priority: number; from_month: string; to_month: string; state: string; attempts: number; not_before: number; created: number; started: number | null };

const number = (name: string, fallback: number, min: number, max: number) => Math.min(max, Math.max(min, Number(process.env[name]) || fallback));
export const limits = () => ({
  concurrency: number("ATC_SYNC_CONCURRENCY", 4, 1, 50),
  queue: number("ATC_SYNC_MAX_QUEUE", 200, 1, 5000),
  perMember: 12,
  active: number("ATC_SYNC_ACTIVE_MINUTES", 15, 5, 240) * MIN,
  idle: number("ATC_SYNC_IDLE_MINUTES", 60, 5, 480) * MIN,
  cooldown: 30e3,
});
const ACTIVE_FOR = 30 * MIN; // a member counts as active this long after looking at the account
const OPEN_STALE = 2 * MIN; // opening a calendar refreshes a copy older than this
const RETRY = 60e3; // after a failure, a page that stays open asks again at most once a minute
const OVERLAP = 3 * 864e5;
const MAX_ATTEMPTS = 3;
const CHUNK = 5000; // deals per backfill job

type Engine = { running: Map<string, Job>; served: Map<string, number>; manual: Map<string, number>; tried: Map<string, number>; chased: Map<string, string>; timer: ReturnType<typeof setTimeout> | null; ticked: number; cleaned: number };
const KEY = Symbol.for("angkor.sync");
function engine(): Engine {
  const g = globalThis as unknown as Record<symbol, Engine | undefined>;
  if (g[KEY]) return g[KEY];
  // First use in this process: sessions and jobs of the previous process are gone.
  const db = getDb();
  db.prepare("INSERT OR IGNORE INTO sync_history SELECT id, connection_id, user, kind, from_month, to_month, 'cancelled', 'website-restart', 0, created, started, ? FROM sync_jobs").run(Date.now());
  db.prepare("DELETE FROM sync_jobs").run();
  db.prepare("UPDATE worker_leases SET ended = ?, reason = 'website-restart' WHERE ended IS NULL").run(Date.now());
  db.prepare("UPDATE broker_connections SET ended = 'session-expired' WHERE ended IS NULL AND state = 'verified' AND server_key IS NOT NULL").run();
  return (g[KEY] = { running: new Map(), served: new Map(), manual: new Map(), tried: new Map(), chased: new Map(), timer: null, ticked: 0, cleaned: 0 });
}

const queued = (id: string) => getDb().prepare("SELECT * FROM sync_jobs WHERE connection_id = ? AND state = 'queued'").all(id) as unknown as Job[];
const covers = (j: Job, from: string, to: string) => j.from_month <= from && j.to_month >= to;

/** Is a job for this account waiting or running (optionally: one that includes this month)? */
export function jobState(id: string, month?: string): "running" | "queued" | null {
  const r = engine().running.get(id);
  if (r && (!month || covers(r, month, month))) return "running";
  return queued(id).some((j) => !month || covers(j, month, month)) ? "queued" : null;
}

function enqueue(c: Conn, kind: Kind, from: string, to: string) {
  const E = engine();
  if (!brokerOpen(c.broker) || !isLive(c.id, c.user)) return false; // an account of a closed broker keeps its history and is not read again
  const now = E.running.get(c.id);
  if (now && covers(now, from, to)) return true;
  const db = getDb();
  const waiting = queued(c.id).find((j) => covers(j, from, to));
  if (waiting) {
    if (PRIORITY[kind] < waiting.priority) db.prepare("UPDATE sync_jobs SET priority = ?, kind = ? WHERE id = ?").run(PRIORITY[kind], kind, waiting.id);
  } else {
    const { all, mine } = db.prepare("SELECT COUNT(*) AS \"all\", COALESCE(SUM(user = ?), 0) AS mine FROM sync_jobs").get(c.user) as { all: number; mine: number };
    const L = limits();
    if (all >= L.queue || mine >= L.perMember) return false; // full: the stored copy stays on screen and the page asks again
    db.prepare("INSERT INTO sync_jobs (id, connection_id, user, kind, priority, from_month, to_month, state, created) VALUES (?, ?, ?, ?, ?, ?, ?, 'queued', ?)").run(
      crypto.randomUUID(),
      c.id,
      c.user,
      kind,
      PRIORITY[kind],
      from,
      to,
      Date.now(),
    );
  }
  pump();
  return true;
}

/** Start jobs while there is room: best priority first, then the member who was served longest ago. */
function pump() {
  const E = engine();
  const t = Date.now();
  while (E.running.size < limits().concurrency) {
    const list = (getDb().prepare("SELECT * FROM sync_jobs WHERE state = 'queued' ORDER BY priority, created").all() as unknown as Job[]).filter((j) => !E.running.has(j.connection_id));
    const ready = list.filter((j) => j.not_before <= t);
    if (!ready.length) {
      if (list.length && !E.timer) {
        E.timer = setTimeout(() => ((E.timer = null), pump()), Math.max(50, Math.min(...list.map((j) => j.not_before)) - t));
        E.timer.unref?.();
      }
      return;
    }
    const last = (j: Job) => E.served.get(j.user) || 0;
    const job = ready.reduce((best, j) => (j.priority < best.priority || (j.priority === best.priority && last(j) < last(best)) ? j : best));
    E.running.set(job.connection_id, job);
    E.served.set(job.user, t);
    void run(job).finally(() => {
      E.running.delete(job.connection_id);
      E.tried.set(job.connection_id, Date.now());
      pump();
    });
  }
}

const alive = (id: string) => connection(id)?.state === "verified";

async function run(job: Job) {
  const db = getDb();
  job.attempts++;
  job.started = Date.now();
  db.prepare("UPDATE sync_jobs SET state = 'running', attempts = ?, started = ? WHERE id = ?").run(job.attempts, job.started, job.id);
  const c = connection(job.connection_id);
  if (!c || c.state !== "verified") return finish(job, "cancelled", "cancelled", 0);
  try {
    const [start, end] = [khMonthRange(job.from_month)[0], khMonthRange(job.to_month)[1]];
    const got = await selfDeals(c, start, end);
    if (!alive(c.id)) return finish(job, "cancelled", "cancelled", 0); // deleted while MT5 was reading
    const missing: Record<string, number> = {};
    const deals: NormalDeal[] = [];
    for (const raw of got.deals) {
      const d = normalize(raw);
      if (!d || d.timeUtc < start || d.timeUtc >= end) continue;
      deals.push(d);
      if (raw.missing) missing[d.khDate.slice(0, 7)] = (missing[d.khDate.slice(0, 7)] || 0) + 1;
    }
    const notes = (m: string): Notes => ({ missingCosts: missing[m] || 0, zoneVerified: got.notes.zoneVerified, balanced: got.notes.balanced });
    storeMonths(c, job.from_month, job.to_month, deals, got.complete, true, notes);
    if (got.snapshot) {
      const s = got.snapshot;
      const t = Date.now();
      db.prepare(
        `INSERT INTO account_snapshots VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (connection_id, kh_date) DO UPDATE SET at = excluded.at, balance_micro = excluded.balance_micro,
           equity_micro = excluded.equity_micro, floating_micro = excluded.floating_micro, credit_micro = excluded.credit_micro`,
      ).run(c.id, khParts(t).date, t, String(s.balance), String(s.equity), String(s.floating), String(s.credit));
    }
    if (!got.complete) {
      if (retry(job, 3e3)) return;
      return finish(job, "partial", "history-incomplete", deals.length);
    }
    if (job.kind !== "backfill" && job.to_month >= thisMonth()) db.prepare("UPDATE broker_connections SET synced = ? WHERE id = ?").run(Date.now(), c.id);
    if (got.manifest) {
      db.prepare("UPDATE broker_connections SET manifest = ?, manifest_at = ? WHERE id = ?").run(JSON.stringify(got.manifest), Date.now(), c.id);
      chase(c, got.manifest, job);
    }
    finish(job, "ok", null, deals.length);
  } catch (e) {
    const code = e instanceof HostError ? e.code : "sync-failed";
    if (code === "timeout" || code === "busy") if (retry(job, 5e3 * job.attempts)) return;
    if (alive(c.id) && code !== "cancelled") markFailed(c, job.from_month, job.to_month, code);
    finish(job, code === "cancelled" ? "cancelled" : "failed", code, 0);
  }
}

/** Put the same job back for a later attempt. False when it has been tried enough or its session is gone. */
function retry(job: Job, wait: number) {
  if (job.attempts >= MAX_ATTEMPTS || !isLive(job.connection_id, job.user)) return false;
  return getDb().prepare("UPDATE OR IGNORE sync_jobs SET state = 'queued', not_before = ? WHERE id = ?").run(Date.now() + wait, job.id).changes === 1;
}

function finish(job: Job, result: string, error: string | null, deals: number) {
  const db = getDb();
  db.prepare("DELETE FROM sync_jobs WHERE id = ?").run(job.id);
  if (!alive(job.connection_id)) return; // its records were deleted with the account
  db.prepare("INSERT OR REPLACE INTO sync_history VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").run(
    job.id,
    job.connection_id,
    job.user,
    job.kind,
    job.from_month,
    job.to_month,
    result,
    error,
    deals,
    job.created,
    job.started,
    Date.now(),
  );
}

/** Fetch months that differ from the broker's summary. The same difference is chased once, so it can never loop. */
function chase(c: Conn, broker: Manifest, done: Job) {
  const E = engine();
  const todo = differences(c, broker).filter((m) => {
    if (covers(done, m, m)) return false;
    const key = c.id + "|" + m;
    const now = JSON.stringify(broker[m] ?? null);
    if (E.chased.get(key) === now) return false;
    E.chased.set(key, now);
    return true;
  });
  const size = (from: string, to: string) => monthsBetween(from, to).reduce((n, m) => n + (broker[m]?.[0] || 0), 0);
  for (let i = 0; i < todo.length; ) {
    const to = todo[i];
    let from = to;
    while (++i < todo.length && size(todo[i], to) <= CHUNK) from = todo[i];
    if (!enqueue(c, "backfill", from, to)) for (const m of monthsBetween(from, to)) E.chased.delete(c.id + "|" + m); // queue full: next time
  }
}

/** Start of the next incremental read: the month of the last success, with three days of overlap. */
const incrementalFrom = (c: Conn) => (c.synced ? thisMonth(c.synced - OVERLAP) : thisMonth());

/**
 * A member is looking at these months. Never waits: fetch what is missing or old, and let the page ask again.
 * `open` is the first look (calendar opened, account or month switched); later looks refresh only on the schedule.
 */
export function look(c: Conn, from: string, to: string, open: boolean) {
  const E = engine();
  touch(c.id, c.user);
  if (!isLive(c.id, c.user)) return;
  const t = Date.now();
  const now = thisMonth();
  const missing = monthsBetween(from, to < now ? to : now).filter((m) => {
    const s = monthState(c, m);
    return !s.lastOk && t - s.lastTry > RETRY;
  });
  if (missing.length) return void enqueue(c, "view", missing[0], missing[missing.length - 1]);
  const age = t - Math.max(c.synced || 0, E.tried.get(c.id) || 0);
  if (to >= now && age > (open ? OPEN_STALE : limits().active)) enqueue(c, "view", incrementalFrom(c), now);
}

/** The Refresh button. Returns the seconds to wait when it was pressed less than 30 s ago. */
export function refresh(c: Conn, month: string) {
  const E = engine();
  touch(c.id, c.user);
  const wait = limits().cooldown - (Date.now() - (E.manual.get(c.id) || 0));
  if (wait > 0) return { started: false, wait: Math.ceil(wait / 1000) };
  const start = incrementalFrom(c);
  const started = isMonth(month) && month < start ? enqueue(c, "manual", month, month) : enqueue(c, "manual", start, thisMonth());
  if (started) E.manual.set(c.id, Date.now());
  return { started, wait: 0 };
}

/** When the next scheduled sync is due, or null when the session will have ended by then. */
export function nextScheduled(c: Conn) {
  const l = liveLeases().find((x) => x.connection === c.id);
  if (!l || !c.synced) return null;
  const at = Math.max(c.synced, engine().tried.get(c.id) || 0) + interval(l.used);
  return at < l.ends ? Math.max(at, Date.now()) : null;
}
export const interval = (used: number) => (Date.now() - used < ACTIVE_FOR ? limits().active : limits().idle);

/** Runs on the connector's own heartbeat (at least every 20 s), so there is no timer when there is no connector. */
export function tick() {
  const E = engine();
  const t = Date.now();
  if (t - E.ticked < 10e3) return;
  E.ticked = t;
  for (const l of liveLeases()) {
    const c = connection(l.connection);
    if (!c?.synced) continue; // the first sync is already on its way, or failed and the page shows it
    if (t - Math.max(c.synced, E.tried.get(c.id) || 0) >= interval(l.used)) enqueue(c, "scheduled", incrementalFrom(c), thisMonth());
  }
  if (t - E.cleaned > 864e5) {
    E.cleaned = t;
    const db = getDb();
    db.prepare("DELETE FROM sync_history WHERE finished < ?").run(t - 90 * 864e5);
    db.prepare("DELETE FROM worker_leases WHERE ended < ?").run(t - 90 * 864e5);
    db.prepare("DELETE FROM audit_events WHERE at < ?").run(t - 365 * 864e5);
  }
}

setHooks({
  tick,
  /** A session has just been verified: read the month the member is looking at first. */
  verified(id, month) {
    const c = connection(id);
    const now = thisMonth();
    if (!c) return;
    engine().tried.delete(id);
    if (isMonth(month) && month < now) enqueue(c, "initial", month, month);
    enqueue(c, "initial", incrementalFrom(c), now);
  },
  /** A session ended: its waiting jobs can no longer run. */
  ended(id) {
    for (const j of queued(id)) finish(j, "cancelled", "session-ended", 0);
  },
});
