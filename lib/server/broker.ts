// Read-only MT5 account connections (MetaApi hosted flow, or the owner's self-hosted connector in mt5host.ts)
// and the P&L sync built on them. The provider is recorded per connection and never switched silently.
// MetaApi: one connection per user. Self-hosted: several accounts per user, synced by sync.ts.
// Every query is scoped to the signed-in user. Nothing secret is stored:
// the investor password is entered on MetaApi's page; we keep only the provider account id and masked login.
import { getDb, tx } from "./db.ts";
import * as mp from "./metaapi.ts";
import { mask } from "./mask.ts";
import { blocker, endSession, isLive, isSelf, liveLeases, offers, realOpen, removeAccount, SELF_SIM, signingIn } from "./mt5host.ts";
import { FUNDING_TYPES, normalize, totals, type NormalDeal } from "./pnl.ts";
import { markFailed, monthsBetween, monthState, storeMonths, syncRow, type Conn } from "./store.ts";
import { interval, jobState, nextScheduled } from "./sync.ts";
import { fromMicro } from "../decimal.ts";
import { brokerOpen } from "../mt5Brokers.ts";
import type { AccountView, Pnl, Status } from "../status.ts";
import { khMonthRange } from "../time.ts";

export const PROVIDER = "metaapi";
const PENDING_MINUTES = 60;
const MAX_ATTEMPTS_PER_DAY = 5;

const db = () => getDb();
const now = () => Date.now();

const linked = (user: string) =>
  db()
    .prepare("SELECT * FROM broker_connections WHERE user = ? AND state IN ('creating', 'pending', 'verified') ORDER BY COALESCE(viewed, created) DESC, created DESC")
    .all(user) as unknown as Conn[];
/** The account the member used last. */
export const activeConnection = (user: string): Conn | undefined => linked(user)[0];
/** One of this member's own verified accounts, or undefined. Without an id: the one used last. */
export const ownAccount = (user: string, id: string | null | undefined) => linked(user).find((c) => c.state === "verified" && (!id || c.id === id));
/** Remember which account the member chose. */
export const chooseAccount = (c: Conn) => db().prepare("UPDATE broker_connections SET viewed = ? WHERE id = ?").run(now(), c.id);

/** Can new data still arrive for this account? Never for a broker the site no longer takes: its history stays as it is. */
const isOpen = (c: Conn) => brokerOpen(c.broker) && (isSelf(c.provider) ? isLive(c.id, c.user) : c.state === "verified");

/** One true status. "Connected", "Synced" and the like appear only while a verified session is open. */
function statusOf(c: Conn): { status: Status; error: string | null } {
  if (!brokerOpen(c.broker)) return { status: "unsupported-broker", error: "broker-unsupported" };
  if (!isSelf(c.provider)) return { status: c.synced ? "synced" : "connected", error: null };
  if (signingIn(c.user, c.provider_account)) return { status: "connecting", error: null };
  if (!isLive(c.id, c.user)) {
    if (c.ended === "disconnected") return { status: "disconnected", error: null };
    const reason = blocker();
    if (reason) return { status: "vps-offline", error: reason };
    if (c.account_type === "real" && !realOpen(c.user)) return { status: "reconnect", error: "real-locked" };
    return offers(c.server_key, c.user) ? { status: "reconnect", error: c.ended || "session-expired" } : { status: "unsupported-server", error: "unsupported-server" };
  }
  const job = jobState(c.id);
  if (job) return { status: job === "running" ? "synchronizing" : "queued", error: null };
  const last = db().prepare("SELECT result, error FROM sync_history WHERE connection_id = ? AND result <> 'cancelled' ORDER BY finished DESC LIMIT 1").get(c.id) as { result: string; error: string | null } | undefined;
  if (last && last.result !== "ok") return { status: "broker-error", error: last.error };
  if (!c.synced) return { status: "connected", error: null };
  const used = liveLeases().find((l) => l.connection === c.id)?.used ?? 0;
  return { status: now() - c.synced > interval(used) + 5 * 60e3 ? "stale" : "synced", error: null };
}

const money = (micro: number | bigint) => fromMicro(BigInt(micro));

export function accountView(c: Conn): AccountView {
  const s = db().prepare("SELECT * FROM account_snapshots WHERE connection_id = ? ORDER BY kh_date DESC LIMIT 1").get(c.id) as any;
  return {
    id: c.id,
    broker: c.broker,
    server: c.server,
    account: c.login_masked || "",
    currency: c.currency || "",
    real: c.account_type === "real",
    simulated: c.provider === SELF_SIM,
    provider: isSelf(c.provider) ? "self-hosted" : "MetaApi",
    live: isOpen(c),
    ...statusOf(c),
    lastSync: c.synced,
    nextSync: nextScheduled(c),
    sessionEnds: liveLeases().find((l) => l.connection === c.id)?.ends ?? null,
    snapshot: s ? { at: s.at, balance: money(s.balance_micro), equity: money(s.equity_micro), floating: money(s.floating_micro), credit: money(s.credit_micro) } : null,
  };
}
/** Every account this member has linked, in a fixed order. */
export const accountViews = (user: string) =>
  linked(user)
    .filter((c) => c.state === "verified")
    .sort((a, b) => a.created - b.created)
    .map(accountView);

/** End the session and keep the history (self-hosted only). */
export function disconnectAccount(c: Conn) {
  if (!isSelf(c.provider)) return false;
  endSession(c.user, c.id);
  return true;
}
/** Remove the account and everything stored for it. */
export async function deleteAccount(c: Conn) {
  if (isSelf(c.provider)) removeAccount(c.user, c.id);
  else await cancelConnection(c);
}

/** Realized P&L between two Cambodia dates, from the daily totals. Amounts are exact decimals in the account's currency. */
export function pnl(c: Conn, from: string, to: string): Pnl {
  const rows = db().prepare("SELECT * FROM daily_pnl WHERE connection_id = ? AND kh_date BETWEEN ? AND ? ORDER BY kh_date").all(c.id, from, to) as any[];
  const sum = (k: string) => rows.reduce((t, r) => t + BigInt(r[k]), 0n);
  const count = (k: string) => rows.reduce((t, r) => t + Number(r[k]), 0) as number;
  const months = new Map<string, { net: bigint; trades: number }>();
  for (const r of rows) {
    const m = months.get(r.kh_date.slice(0, 7)) || { net: 0n, trades: 0 };
    months.set(r.kh_date.slice(0, 7), { net: m.net + BigInt(r.net_micro), trades: m.trades + r.trades });
  }
  const [gain, loss, trades, wins] = [sum("gain_micro"), sum("loss_micro"), count("trades"), count("wins")];
  const pick = (better: (a: number, b: number) => boolean) => rows.reduce((best, r) => (!best || better(r.net_micro, best.net_micro) ? r : best), null);
  const day = (r: any) => r && { date: r.kh_date, net: money(r.net_micro) };
  return {
    currency: c.currency || "",
    from,
    to,
    days: rows.map((r) => ({ date: r.kh_date, net: money(r.net_micro), trades: r.trades })),
    months: [...months].map(([month, v]) => ({ month, net: fromMicro(v.net), trades: v.trades })),
    totals: {
      net: fromMicro(sum("net_micro")),
      profit: fromMicro(sum("profit_micro")),
      gain: fromMicro(gain),
      loss: fromMicro(loss),
      commission: fromMicro(sum("commission_micro")),
      swap: fromMicro(sum("swap_micro")),
      fee: fromMicro(sum("fee_micro")),
      deals: count("deals"),
      trades,
      wins,
      losses: count("losses"),
      winRate: trades ? Math.round((wins / trades) * 1000) / 10 : null,
      profitFactor: loss < 0n ? Math.round((Number(gain) / -Number(loss)) * 100) / 100 : null,
      best: day(pick((a, b) => a > b)),
      worst: day(pick((a, b) => a < b)),
    },
    missing: monthsBetween(from.slice(0, 7), to.slice(0, 7)).filter((m) => !monthState(c, m).lastOk),
  };
}

export function connectionView(c: Conn | undefined) {
  if (!c) return null;
  return {
    id: c.id,
    state: c.state,
    provider: isSelf(c.provider) ? "self-hosted" : "MetaApi",
    live: isOpen(c),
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
  return Object.entries(found).filter(([broker]) => brokerOpen(broker)).map(([broker, servers]) => ({ broker, servers: servers.map((name) => ({ name, type: serverType(name) })) }));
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
  if (!brokerOpen(broker)) throw new FlowError(403, "broker-unsupported");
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
  if (!brokerOpen(String(info.broker || c.broker))) {
    await mp.deleteAccount(c.provider_account).catch(() => {});
    setState(c.id, "blocked", "broker-unsupported", { expires: null });
    return connectionView({ ...c, state: "blocked", error: "broker-unsupported" });
  }
  const type = info.type === "ACCOUNT_TRADE_MODE_DEMO" ? "demo" : info.type === "ACCOUNT_TRADE_MODE_REAL" ? "real" : info.type === "ACCOUNT_TRADE_MODE_CONTEST" ? "contest" : "unknown";
  const currency = /^[A-Z]{3,4}$/i.test(String(info.currency || "")) ? String(info.currency).toUpperCase() : "USD";
  setState(c.id, "verified", null, { region, login_masked: mask(info.login), currency, account_type: type, expires: null, broker: String(info.broker || c.broker).slice(0, 80) });
  return connectionView(db().prepare("SELECT * FROM broker_connections WHERE id = ?").get(c.id) as unknown as Conn);
}

async function cancelConnection(c: Conn) {
  if (c.provider_account) await mp.deleteAccount(c.provider_account);
  tx(() => {
    for (const t of ["broker_deals", "broker_sync", "daily_pnl"]) db().prepare(`DELETE FROM ${t} WHERE connection_id = ?`).run(c.id);
  });
  setState(c.id, "disconnected", null, { expires: null });
}

/** Remove the account used last, with its stored history. */
export async function disconnect(user: string) {
  const c = activeConnection(user);
  if (c) await deleteAccount(c);
  return !!c;
}

// ---------- P&L sync ----------

function lastSync(connectionId: string) {
  const r = db().prepare("SELECT * FROM broker_sync WHERE connection_id = ? ORDER BY last_try DESC LIMIT 1").get(connectionId) as any;
  return r ? { month: r.month, state: r.state, lastOk: r.last_ok, lastTry: r.last_try, error: r.error } : null;
}

const running = new Map<string, Promise<void>>();

/** MetaApi only: fetch every page of the month (Cambodia boundaries) and store it by provider + account + ticket. */
export async function syncMonth(c: Conn, month: string, force = false) {
  if (!brokerOpen(c.broker)) return;
  const key = c.id + "|" + month;
  if (running.has(key)) return running.get(key);
  const row = syncRow(c.id, month);
  if (row?.last_try && now() - row.last_try < (force ? 0 : 60e3)) return; // at most one request a minute unless asked for
  const job = (async () => {
    const [start, end] = khMonthRange(month);
    try {
      const raw = await mp.historyDeals(c.provider_account!, start, end, c.region);
      const deals = raw.map(normalize).filter((d): d is NormalDeal => !!d && d.timeUtc >= start && d.timeUtc < end);
      // Still connected and still the same user's connection? Then store.
      const still = db().prepare("SELECT state, user FROM broker_connections WHERE id = ?").get(c.id) as { state: string; user: string } | undefined;
      if (still?.state !== "verified" || still.user !== c.user) return;
      storeMonths(c, month, month, deals, true, false, null);
      db().prepare("UPDATE broker_connections SET synced = ? WHERE id = ?").run(now(), c.id);
    } catch (e) {
      markFailed(c, month, month, e instanceof mp.ProviderError ? e.code : "sync-failed");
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
  const s = syncRow(c.id, month);
  const left = db()
    .prepare("SELECT type, COUNT(*) AS n FROM broker_deals WHERE connection_id = ? AND user = ? AND included = 0 AND time_utc >= ? AND time_utc < ? GROUP BY type")
    .all(c.id, c.user, start, end) as { type: string; n: number }[];
  const notes = s?.notes ? JSON.parse(s.notes) : {};
  const kept = monthState(c, month, s);
  let sync = { state: kept.state, lastOk: kept.lastOk, lastTry: kept.lastTry, error: kept.error, complete: kept.state === "ok", refreshing: false };
  if (!brokerOpen(c.broker)) sync = { ...sync, state: "error", complete: false, error: "broker-unsupported" };
  else if (isSelf(c.provider)) {
    const job = jobState(c.id, month);
    const now = statusOf(c);
    // The stored copy is shown at once; "refreshing" says that a newer one is on its way.
    if (job) sync = { ...sync, state: kept.lastOk ? "ok" : "syncing", complete: !!kept.lastOk, error: null, refreshing: true };
    else if (!isLive(c.id, c.user)) sync = { ...sync, state: "error", complete: false, error: now.error || c.ended || "session-expired" };
  }
  return {
    live: isOpen(c),
    simulated: c.provider === SELF_SIM,
    // Not part of the total, shown so the member can judge it: other ledger rows, unknown adjustments, missing costs.
    ledger: {
      funding: left.filter((x) => FUNDING_TYPES.has(x.type)).reduce((sum, x) => sum + x.n, 0),
      adjustments: left.filter((x) => !FUNDING_TYPES.has(x.type)).map((x) => ({ type: x.type.replace(/^DEAL_(TYPE_)?/, ""), count: x.n })),
      missingCosts: Number(notes.missingCosts) || 0,
      zoneVerified: notes.zoneVerified !== false,
      balanced: typeof notes.balanced === "boolean" ? notes.balanced : null,
    },
    account: c.login_masked,
    currency: c.currency,
    deals,
    totals: sum,
    sync,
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
