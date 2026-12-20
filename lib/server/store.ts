// Stored MT5 history: deals, daily totals and which Cambodia months are complete. Nothing here talks to a broker.
import { dailySql, getDb, tx } from "./db.ts";
import type { NormalDeal } from "./pnl.ts";
import { khMonthRange, khParts } from "../time.ts";

export type Conn = {
  id: string;
  user: string;
  provider: string;
  provider_account: string | null;
  transaction_id: string;
  broker: string;
  server: string;
  server_type: string;
  state: "creating" | "pending" | "verified" | "blocked" | "disconnected" | "expired" | "failed";
  region: string | null;
  login_masked: string | null;
  currency: string | null;
  account_type: string | null;
  error: string | null;
  created: number;
  updated: number;
  expires: number | null;
  server_key: string | null;
  ended: string | null; // why the last MT5 session ended; null while one is open
  viewed: number | null;
  synced: number | null; // last successful sync: the checkpoint for the next one
  manifest: string | null; // months the broker has, as {"2026-12": [deals, "sum"]}
  manifest_at: number | null;
};
export type Notes = { missingCosts: number; zoneVerified: boolean; balanced: boolean | null };
export type SyncRow = { month: string; state: string; last_try: number; last_ok: number | null; deals: number; error: string | null; notes: string | null };
export type Manifest = Record<string, [number, string]>;

const MONTH = /^20\d{2}-(0[1-9]|1[0-2])$/;
export const isMonth = (v: unknown): v is string => typeof v === "string" && MONTH.test(v);
export const thisMonth = (t = Date.now()) => khParts(t).date.slice(0, 7);
export const monthAfter = (m: string, n = 1) => {
  const [y, mo] = m.split("-").map(Number);
  return new Date(Date.UTC(y, mo - 1 + n, 1)).toISOString().slice(0, 7);
};
/** Every month from `from` to `to`, both included. */
export function monthsBetween(from: string, to: string) {
  const out: string[] = [];
  for (let m = from; m <= to && out.length < 1200; m = monthAfter(m)) out.push(m);
  return out;
}

export const connection = (id: string) => getDb().prepare("SELECT * FROM broker_connections WHERE id = ?").get(id) as unknown as Conn | undefined;
export const syncRow = (id: string, month: string) => getDb().prepare("SELECT * FROM broker_sync WHERE connection_id = ? AND month = ?").get(id, month) as unknown as SyncRow | undefined;
export const manifestOf = (c: Conn): Manifest | null => (c.manifest ? JSON.parse(c.manifest) : null);

/** What is stored for a month. `lastOk` null means its P&L is unknown: never show that as zero. */
export function monthState(c: Conn, month: string, row = syncRow(c.id, month)) {
  if (row) return { state: row.state, lastOk: row.last_ok, error: row.error, lastTry: row.last_try };
  if (month > thisMonth()) return { state: "ok", lastOk: c.synced ?? c.created, error: null, lastTry: 0 };
  const known = manifestOf(c);
  if (known && !known[month]) return { state: "ok", lastOk: c.manifest_at, error: null, lastTry: 0 }; // the broker has no deals there
  return { state: "never", lastOk: null, error: null, lastTry: 0 };
}

/**
 * Store the broker's answer for whole months in one transaction, then add up those days again.
 * A complete answer replaces the months, so repeating it changes nothing and a removed or corrected deal does not stay.
 */
export function storeMonths(c: Conn, from: string, to: string, deals: NormalDeal[], complete: boolean, replace: boolean, notes: ((month: string) => Notes) | null) {
  const db = getDb();
  const start = khMonthRange(from)[0];
  const end = khMonthRange(to)[1];
  const t = Date.now();
  const count: Record<string, number> = {};
  tx(() => {
    if (replace && complete) db.prepare("DELETE FROM broker_deals WHERE connection_id = ? AND time_utc >= ? AND time_utc < ?").run(c.id, start, end);
    const put = db.prepare(
      `INSERT INTO broker_deals (provider, account, ticket, connection_id, user, time_utc, kh_date, type, included, symbol, volume,
         profit_micro, commission_micro, swap_micro, fee_micro, net_micro, title, entry, position_id, open_cost_micro)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (provider, account, ticket) DO UPDATE SET connection_id = excluded.connection_id, time_utc = excluded.time_utc, kh_date = excluded.kh_date, type = excluded.type,
         included = excluded.included, symbol = excluded.symbol, volume = excluded.volume, profit_micro = excluded.profit_micro,
         commission_micro = excluded.commission_micro, swap_micro = excluded.swap_micro, fee_micro = excluded.fee_micro, net_micro = excluded.net_micro,
         title = excluded.title, entry = excluded.entry, position_id = excluded.position_id, open_cost_micro = excluded.open_cost_micro`,
    );
    for (const d of deals) {
      const month = d.khDate.slice(0, 7);
      count[month] = (count[month] || 0) + 1;
      put.run(
        c.provider,
        c.provider_account,
        d.ticket,
        c.id,
        c.user,
        d.timeUtc,
        d.khDate,
        d.type,
        d.included ? 1 : 0,
        d.symbol,
        d.volume,
        String(d.profit),
        String(d.commission),
        String(d.swap),
        String(d.fee),
        String(d.net),
        (d.symbol || d.type.replace("DEAL_TYPE_", "")).slice(0, 40),
        d.entry ?? null,
        d.position ?? null,
        String(d.openCost ?? 0n),
      );
    }
    db.prepare("DELETE FROM daily_pnl WHERE connection_id = ? AND kh_date >= ? AND kh_date < ?").run(c.id, from + "-01", monthAfter(to) + "-01");
    db.prepare(dailySql("AND connection_id = ? AND kh_date >= ? AND kh_date < ?")).run(c.id, from + "-01", monthAfter(to) + "-01");
    const mark = db.prepare(
      `INSERT INTO broker_sync (connection_id, month, state, last_try, last_ok, deals, error, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (connection_id, month) DO UPDATE SET state = excluded.state, last_try = excluded.last_try, last_ok = COALESCE(excluded.last_ok, last_ok),
         deals = excluded.deals, error = excluded.error, notes = excluded.notes`,
    );
    for (const m of monthsBetween(from, to)) mark.run(c.id, m, complete ? "ok" : "partial", t, complete ? t : null, count[m] || 0, complete ? null : "history-incomplete", notes && JSON.stringify(notes(m)));
  });
}

/** A failed sync never touches what is stored; it only says that it failed. */
export function markFailed(c: Conn, from: string, to: string, error: string) {
  const mark = getDb().prepare(
    `INSERT INTO broker_sync (connection_id, month, state, last_try, deals, error) VALUES (?, ?, 'error', ?, 0, ?)
     ON CONFLICT (connection_id, month) DO UPDATE SET state = 'error', last_try = excluded.last_try, error = excluded.error`,
  );
  tx(() => monthsBetween(from, to).forEach((m) => mark.run(c.id, m, Date.now(), error)));
}

/** Months whose stored deals differ from the broker's own summary, newest first. */
export function differences(c: Conn, broker: Manifest) {
  const rows = getDb()
    .prepare("SELECT substr(kh_date, 1, 7) AS month, COUNT(*) AS n, SUM(profit_micro + commission_micro + swap_micro + fee_micro) AS sum FROM broker_deals WHERE connection_id = ? GROUP BY 1")
    .all(c.id) as { month: string; n: number; sum: number }[];
  const mine = new Map(rows.map((r) => [r.month, r.n + "|" + r.sum]));
  return [...new Set([...Object.keys(broker), ...mine.keys()])]
    .filter((m) => {
      const b = broker[m];
      return (mine.get(m) ?? "0|0") !== (b ? b[0] + "|" + b[1] : "0|0");
    })
    .sort()
    .reverse();
}

/** Delete everything stored for an account. The row stays, marked as removed, for the owner's records. */
export function forget(id: string) {
  const db = getDb();
  for (const table of ["broker_deals", "broker_sync", "daily_pnl", "account_snapshots", "sync_jobs", "sync_history"]) db.prepare(`DELETE FROM ${table} WHERE connection_id = ?`).run(id);
  db.prepare("UPDATE broker_connections SET state = 'disconnected', error = NULL, login_masked = NULL, manifest = NULL, manifest_at = NULL, synced = NULL, updated = ? WHERE id = ?").run(Date.now(), id);
}
