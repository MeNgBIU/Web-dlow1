// Read-only MT5 account connections (MetaApi hosted flow, or the owner's self-hosted connector in mt5host.ts)
// and the P&L sync built on them. The provider is recorded per connection and never switched silently.
// One active connection per user. Every query is scoped to the signed-in user. Nothing secret is stored:
// the investor password is entered on MetaApi's page; we keep only the provider account id and masked login.
import { getDb, tx } from "./db.ts";
import * as mp from "./metaapi.ts";
import { mask } from "./mask.ts";
import { disconnectSelf, HostError, isLive, isSelf, SELF_SIM, selfDeals, touch } from "./mt5host.ts";
import { FUNDING_TYPES, normalize, totals, type NormalDeal } from "./pnl.ts";
import { fromMicro } from "../decimal.ts";
import { khMonthRange } from "../time.ts";

export const PROVIDER = "metaapi";
const PENDING_MINUTES = 60;
const MAX_ATTEMPTS_PER_DAY = 5;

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
};

const db = () => getDb();
const now = () => Date.now();

export function activeConnection(user: string): Conn | undefined {
  return db()
    .prepare("SELECT * FROM broker_connections WHERE user = ? AND state IN ('creating', 'pending', 'verified') ORDER BY created DESC LIMIT 1")
    .get(user) as unknown as Conn | undefined;
}

export function connectionView(c: Conn | undefined) {
  if (!c) return null;
  return {
    id: c.id,
    state: c.state,
    provider: isSelf(c.provider) ? "self-hosted" : "MetaApi",
    live: isSelf(c.provider) ? isLive(c.id, c.user) : c.state === "verified",
    simulated: c.provider === SELF_SIM,
    broker: c.broker,
    server: c.server,
    serverType: c.server_type,
    account: c.login_masked,
    currency: c.currency,
    accountType: c.account_type,
    error: c.error,
    expires: c.expires,
    sync: c.state === "verified" ? lastSync(c.id) : null,
  };
}

function setState(id: string, state: Conn["state"], error: string | null = null, extra: Partial<Conn> = {}) {
  const fields = Object.keys(extra);
  db()
    .prepare(`UPDATE broker_connections SET state = ?, error = ?, updated = ?${fields.map((f) => `, ${f} = ?`).join("")} WHERE id = ?`)
    .run(state, error, now(), ...fields.map((f) => (extra as any)[f]), id);
}

/** Release provider accounts of connections the user never finished (pending past their expiry). */
export async function sweepExpired() {
  const stale = db()
    .prepare("SELECT * FROM broker_connections WHERE state IN ('creating', 'pending') AND expires IS NOT NULL AND expires < ?")
    .all(now()) as unknown as Conn[];
  for (const c of stale) {
    try {
      if (c.provider_account) await mp.deleteAccount(c.provider_account);
      setState(c.id, "expired", "not completed in time");
    } catch {
      // Try again on the next sweep; the row stays pending so the provider account is not forgotten.
    }
  }
}

/** Demo/real from the server name only when the name says so; otherwise unknown (never guessed). */
export function serverType(name: string): "demo" | "real" | "unknown" {
  if (/demo|trial|contest/i.test(name)) return "demo";
  if (/live|real/i.test(name)) return "real";
  return "unknown";
}

export async function directory(query: string) {
  const found = await mp.searchServers(query);
  return Object.entries(found).map(([broker, servers]) => ({ broker, servers: servers.map((name) => ({ name, type: serverType(name) })) }));
}

export class FlowError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

/** Step 1: draft account without credentials, then a short-lived link to the provider's own page. */
export async function startConnection(user: string, broker: string, server: string) {
  const cfg = mp.metaApiConfig();
  if (!cfg.enabled) throw new FlowError(503, cfg.reason || "unavailable");
  await sweepExpired();
  const current = activeConnection(user);
  if (current?.state === "verified") throw new FlowError(409, "already-connected");
  // The server must be listed by the provider directory under this broker (never invented).
  const list = await mp.searchServers(server.length >= 2 ? server : broker);
  if (!(list[broker] || []).includes(server)) throw new FlowError(400, "unknown-server");
  let conn = current && current.server === server && current.broker === broker ? current : undefined;
  if (current && !conn) await cancelConnection(current);
  if (!conn) {
    const attempts = (db().prepare("SELECT COUNT(*) AS n FROM broker_connections WHERE user = ? AND created > ?").get(user, now() - 864e5) as { n: number }).n;
    if (attempts >= MAX_ATTEMPTS_PER_DAY) throw new FlowError(429, "too-many-attempts");
    const id = crypto.randomUUID();
    const txid = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");
    db()
      .prepare(
        `INSERT INTO broker_connections (id, user, provider, transaction_id, broker, server, server_type, state, created, updated, expires)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'creating', ?, ?, ?)`,
      )
      .run(id, user, PROVIDER, txid, broker, server, serverType(server), now(), now(), now() + PENDING_MINUTES * 60e3);
    conn = db().prepare("SELECT * FROM broker_connections WHERE id = ?").get(id) as unknown as Conn;
  }
  if (!conn.provider_account) {
    // Same transaction id on every retry, so the provider never creates a second account.
    const r = await mp.createDraftAccount("Angkor " + conn.id.slice(0, 8), server, conn.transaction_id);
    if (r.pending) return { state: "creating" as const, retryAfter: r.retryAfter, connection: connectionView(conn) };
    if (!r.id) throw new FlowError(502, "provider-error");
    setState(conn.id, "pending", null, { provider_account: r.id });
    conn = { ...conn, provider_account: r.id, state: "pending" };
  }
  const link = await mp.configurationLink(conn.provider_account!, 1);
  // The link is returned to this user's browser only; it is never stored or logged.
  return { state: "pending" as const, link, connection: connectionView(conn) };
}

/** Step 2, after the user returns: confirm on the server that the connection is read-only. */
export async function verifyConnection(user: string) {
  const c = activeConnection(user);
  if (!c || !c.provider_account) throw new FlowError(404, "no-pending-connection");
  if (c.state === "verified") return connectionView(c);
  const acc = await mp.readAccount(c.provider_account);
  const region = acc.region && /^[a-z0-9-]{2,30}$/.test(acc.region) ? acc.region : null;
  if (acc.state === "DRAFT") return { ...connectionView(c)!, step: "waiting-for-user" };
  if (acc.state === "UNDEPLOYED") {
    await mp.deployAccount(c.provider_account);
    return { ...connectionView(c)!, step: "deploying" };
  }
  if (acc.state !== "DEPLOYED" || acc.connectionStatus !== "CONNECTED") return { ...connectionView(c)!, step: "connecting" };
  const info = await mp.accountInformation(c.provider_account, region);
  if (info.investorMode !== true || info.tradeAllowed !== false) {
    // Not provably read-only: block, and release the provider account right away.
    await mp.deleteAccount(c.provider_account).catch(() => {});
    setState(c.id, "blocked", "not-read-only", { expires: null });
    return connectionView({ ...c, state: "blocked", error: "not-read-only" });
  }
  const type = info.type === "ACCOUNT_TRADE_MODE_DEMO" ? "demo" : info.type === "ACCOUNT_TRADE_MODE_REAL" ? "real" : info.type === "ACCOUNT_TRADE_MODE_CONTEST" ? "contest" : "unknown";
  const currency = /^[A-Z]{3,4}$/i.test(String(info.currency || "")) ? String(info.currency).toUpperCase() : "USD";
  setState(c.id, "verified", null, { region, login_masked: mask(info.login), currency, account_type: type, expires: null, broker: String(info.broker || c.broker).slice(0, 80) });
  return connectionView(db().prepare("SELECT * FROM broker_connections WHERE id = ?").get(c.id) as unknown as Conn);
}

async function cancelConnection(c: Conn) {
  if (c.provider_account) await mp.deleteAccount(c.provider_account);
  tx(() => {
    db().prepare("DELETE FROM broker_deals WHERE connection_id = ?").run(c.id);
    db().prepare("DELETE FROM broker_sync WHERE connection_id = ?").run(c.id);
  });
  setState(c.id, "disconnected", null, { expires: null });
}

/** Revoke: delete the provider account (releases its resources) and the cached history. */
export async function disconnect(user: string) {
  const c = activeConnection(user);
  if (!c || isSelf(c.provider)) {
    disconnectSelf(user, c?.id); // also ends a sign-in that has not finished
    return !!c;
  }
  await cancelConnection(c);
  return true;
}

// ---------- P&L sync ----------

type SyncRow = { connection_id: string; month: string; state: string; last_try: number | null; last_ok: number | null; deals: number; error: string | null; notes: string | null };

function lastSync(connectionId: string) {
  const r = db().prepare("SELECT * FROM broker_sync WHERE connection_id = ? ORDER BY last_try DESC LIMIT 1").get(connectionId) as SyncRow | undefined;
  return r ? { month: r.month, state: r.state, lastOk: r.last_ok, lastTry: r.last_try, error: r.error } : null;
}

const running = new Map<string, Promise<void>>();

/** Fetch every page of the month (Cambodia boundaries), store idempotently by provider + account + ticket. */
export async function syncMonth(c: Conn, month: string, force = false) {
  const key = c.id + "|" + month;
  const row = db().prepare("SELECT * FROM broker_sync WHERE connection_id = ? AND month = ?").get(c.id, month) as SyncRow | undefined;
  const self = isSelf(c.provider);
  if (self) touch(c.id, c.user);
  if (running.has(key)) return running.get(key);
  // Repeated refreshes are combined: at most one request a minute, or one every 5 s when asked for.
  if (row?.last_try && now() - row.last_try < (force ? (self ? 5e3 : 0) : 60e3)) return;
  const job = (async () => {
    const [start, end] = khMonthRange(month);
    const t = now();
    db()
      .prepare(
        `INSERT INTO broker_sync (connection_id, month, state, last_try, deals) VALUES (?, ?, 'syncing', ?, 0)
         ON CONFLICT (connection_id, month) DO UPDATE SET state = 'syncing', last_try = excluded.last_try`,
      )
      .run(c.id, month, t);
    try {
      const got = self ? await selfDeals(c, start, end) : { deals: await mp.historyDeals(c.provider_account!, start, end, c.region), complete: true, notes: null };
      const raw = got.deals;
      const deals = raw.map(normalize).filter((d): d is NormalDeal => !!d && d.timeUtc >= start && d.timeUtc < end);
      // Still connected and still the same user's connection? Then store.
      const still = db().prepare("SELECT state, user FROM broker_connections WHERE id = ?").get(c.id) as { state: string; user: string } | undefined;
      if (still?.state !== "verified" || still.user !== c.user) return;
      tx(() => {
        // The broker's answer for this month replaces ours, so a deal it corrected or removed does not linger.
        if (self && got.complete) db().prepare("DELETE FROM broker_deals WHERE connection_id = ? AND time_utc >= ? AND time_utc < ?").run(c.id, start, end);
        const up = db().prepare(
          `INSERT INTO broker_deals (provider, account, ticket, connection_id, user, time_utc, kh_date, type, included, symbol, volume,
             profit_micro, commission_micro, swap_micro, fee_micro, net_micro, title)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT (provider, account, ticket) DO UPDATE SET time_utc = excluded.time_utc, kh_date = excluded.kh_date, type = excluded.type,
             included = excluded.included, symbol = excluded.symbol, volume = excluded.volume, profit_micro = excluded.profit_micro,
             commission_micro = excluded.commission_micro, swap_micro = excluded.swap_micro, fee_micro = excluded.fee_micro, net_micro = excluded.net_micro`,
        );
        for (const d of deals)
          up.run(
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
          );
        db().prepare("UPDATE broker_sync SET state = ?, last_ok = COALESCE(?, last_ok), deals = ?, error = ?, notes = ? WHERE connection_id = ? AND month = ?").run(
          got.complete ? "ok" : "partial",
          got.complete ? now() : null,
          deals.length,
          got.complete ? null : "history-incomplete",
          got.notes && JSON.stringify(got.notes),
          c.id,
          month,
        );
      });
    } catch (e) {
      const code = e instanceof mp.ProviderError || e instanceof HostError ? e.code : "sync-failed";
      db().prepare("UPDATE broker_sync SET state = 'error', error = ? WHERE connection_id = ? AND month = ?").run(code, c.id, month);
    }
  })().finally(() => running.delete(key));
  running.set(key, job);
  return job;
}

/** Deals of a month for this user's connection, in the calendar's shape, plus sync status. */
export function monthDeals(c: Conn, month: string) {
  const [start, end] = khMonthRange(month);
  const rows = db()
    .prepare(
      "SELECT ticket, time_utc, kh_date, type, symbol, volume, profit_micro, commission_micro, swap_micro, fee_micro, net_micro, title FROM broker_deals WHERE connection_id = ? AND user = ? AND included = 1 AND time_utc >= ? AND time_utc < ? ORDER BY time_utc",
    )
    .all(c.id, c.user, start, end) as any[];
  const deals = rows.map((r) => ({
    id: String(r.ticket),
    title: r.title,
    date: r.kh_date,
    amount: Number(fromMicro(BigInt(r.net_micro))),
    net: fromMicro(BigInt(r.net_micro)),
    body: `${r.type.replace("DEAL_TYPE_", "")}${r.volume ? " " + r.volume : ""} · P ${fromMicro(BigInt(r.profit_micro))} · C ${fromMicro(BigInt(r.commission_micro))} · S ${fromMicro(BigInt(r.swap_micro))} · F ${fromMicro(BigInt(r.fee_micro))}`,
  }));
  const sum = totals(
    rows.map((r) => ({
      ticket: String(r.ticket),
      timeUtc: r.time_utc,
      khDate: r.kh_date,
      type: r.type,
      included: true,
      symbol: r.symbol,
      volume: r.volume,
      profit: BigInt(r.profit_micro),
      commission: BigInt(r.commission_micro),
      swap: BigInt(r.swap_micro),
      fee: BigInt(r.fee_micro),
      net: BigInt(r.net_micro),
    })),
  );
  const s = db().prepare("SELECT * FROM broker_sync WHERE connection_id = ? AND month = ?").get(c.id, month) as SyncRow | undefined;
  const left = db()
    .prepare("SELECT type, COUNT(*) AS n FROM broker_deals WHERE connection_id = ? AND user = ? AND included = 0 AND time_utc >= ? AND time_utc < ? GROUP BY type")
    .all(c.id, c.user, start, end) as { type: string; n: number }[];
  const notes = s?.notes ? JSON.parse(s.notes) : {};
  return {
    live: isSelf(c.provider) ? isLive(c.id, c.user) : true,
    simulated: c.provider === SELF_SIM,
    // Not part of the total, shown so the member can judge it: other ledger rows, unknown adjustments, missing costs.
    ledger: {
      funding: left.filter((x) => FUNDING_TYPES.has(x.type)).reduce((sum, x) => sum + x.n, 0),
      adjustments: left.filter((x) => !FUNDING_TYPES.has(x.type)).map((x) => ({ type: x.type.replace(/^DEAL_(TYPE_)?/, ""), count: x.n })),
      missingCosts: Number(notes.missingCosts) || 0,
      zoneVerified: notes.zoneVerified !== false,
    },
    account: c.login_masked,
    currency: c.currency,
    deals,
    totals: sum,
    sync: s ? { state: s.state, lastOk: s.last_ok, lastTry: s.last_try, error: s.error, complete: s.state === "ok" } : { state: "never", lastOk: null, lastTry: null, error: null, complete: false },
  };
}

/** Map an app symbol (XAUUSD) to the broker's instrument (XAUUSD, XAUUSD.m, XAUUSDm, ...). */
export function resolveSymbol(sym: string, list: string[], chosen?: string | null): { name: string } | { choices: string[] } | null {
  if (chosen && list.includes(chosen)) return { name: chosen };
  if (list.includes(sym)) return { name: sym };
  const norm = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const candidates = list.filter((s) => norm(s).startsWith(sym) && norm(s).length <= sym.length + 4);
  if (candidates.length === 1) return { name: candidates[0] };
  if (candidates.length > 1) return { choices: candidates.slice(0, 20) };
  return null;
}
