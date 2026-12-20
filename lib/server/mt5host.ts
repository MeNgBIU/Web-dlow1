// Self-hosted MT5 provider: the owner's Windows connector calls this site (outbound HTTPS, signed requests),
// and members' requests become jobs for it. Off unless ATC_MT5_SELFHOST=1. Independent of MetaApi.
//
// The investor password is sealed in the browser to a one-time key that lives in the connector's slot process.
// This server relays the sealed text once, in memory, and can never read it. Sessions ("leases") are memory
// only, so a restart ends them and members sign in to MT5 again. Run ONE server process.
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { account, mailEnabled } from "./accounts.ts";
import { accountsEnabled, localAuthEnabled, memberActive, pilotAuthEnabled, type User } from "./auth.ts";
import { audit, getDb, tx } from "./db.ts";
import { toMicro } from "../decimal.ts";
import { brokerOpen, mt5Broker, type ServerRecord } from "../mt5Brokers.ts";
import { clientIp } from "./limit.ts";
import { mask } from "./mask.ts";
import type { RawDeal } from "./pnl.ts";
import { forget, type Manifest } from "./store.ts";

export const SELF = "self-hosted";
export const SELF_SIM = "self-hosted-sim"; // simulated connector: kept apart from real data for good
export const isSelf = (provider: string) => provider === SELF || provider === SELF_SIM;

const MIN = 60e3;
const ONLINE_MS = 45e3;
const RESERVE_MS = 2 * MIN;
const LOGIN_MS = 230e3;
const SYNC_MS = 90e3;
const MAX_SESSION_MS = 8 * 60 * MIN;
const MAX_ACCOUNTS = 10; // linked accounts per member
const MAX_BODY = 8_000_000;
const RELAY_PATH = "/api/mt5-relay";

export class HostError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

type Server = { key: string; broker: string; server: string; type: "demo" | "real"; verified: boolean; zoneVerified: boolean };
type Slot = { id: string; state: string; lease: string | null; servers: string[]; keyId?: string; publicKey?: string };
/** What the connector reports about the VPS itself (connector 1.3 and later). */
export type Resources = { cpu: number; cores: number; ramUsed: number; ramTotal: number; terminals: { slot: string; cpu: number; ram: number }[] };
type Worker = { boot: string; seq: number; seen: number; started: number; mode: "live" | "simulated"; version: string; slots: Slot[]; servers: Server[]; closed: string[]; resources: Resources | null };
type Lease = {
  id: string;
  user: string;
  server: Server;
  login: string;
  account: string;
  slot: string;
  keyId: string;
  month: string;
  state: "reserved" | "connecting" | "live";
  connection: string | null;
  created: number;
  used: number;
};
type Result = { job: string; lease: string; ok: boolean; error?: string; [k: string]: unknown };
type Pending = { lease: string; done: (r: Result) => void; fail: (e: HostError) => void; timer: ReturnType<typeof setTimeout> };
type State = {
  worker: Worker | null;
  leases: Map<string, Lease>;
  outcomes: Map<string, { user: string; error: string; at: number }>;
  jobs: Record<string, unknown>[];
  pending: Map<string, Pending>;
  nonces: Map<string, number>;
  usedKeys: Map<string, number>;
  attempts: Map<string, number[]>;
  failures: Map<string, number[]>;
  poll: number;
  dirty: boolean;
  wake: () => void;
  hooks: Hooks;
};
/** The sync engine (sync.ts) sets these; this file does not import it. */
type Hooks = { tick: () => void; verified: (connection: string, month: string) => void; ended: (connection: string) => void };

// Route bundles may each get their own module copy; the state must exist once per process.
const G = globalThis as unknown as Record<symbol, State>;
const S: State = (G[Symbol.for("angkor.mt5host")] ??= {
  worker: null,
  leases: new Map(),
  outcomes: new Map(),
  jobs: [],
  pending: new Map(),
  nonces: new Map(),
  usedKeys: new Map(),
  attempts: new Map(),
  failures: new Map(),
  poll: 0,
  dirty: false,
  wake: () => {},
  hooks: { tick() {}, verified() {}, ended() {} },
});
export const setHooks = (h: Hooks) => void (S.hooks = h);

const CODE = /^[a-z][a-z-]{2,40}$/;
const codeOf = (v: unknown) => (typeof v === "string" && CODE.test(v) ? v : "worker-error");

// ---------- configuration ----------

function settings() {
  const origin = (process.env.ATC_MT5_PUBLIC_ORIGIN || "").replace(/\/$/, "");
  return {
    on: process.env.ATC_MT5_SELFHOST === "1",
    secret: process.env.ATC_MT5_WORKER_SECRET || "",
    origin: /^https:\/\/[^/]+$/.test(origin) ? origin : "",
    simulated: process.env.ATC_MT5_ALLOW_SIMULATED === "1",
    // pilot (the default): every MT5 login needs the owner's approval. production: a verified server is enough.
    production: process.env.ATC_MT5_MODE === "production",
    realMember: process.env.ATC_MT5_REAL_MEMBER || "", // the one member who sees real-money servers during the controlled test
    realApproved: process.env.ATC_MT5_REAL_APPROVED === "1" || process.env.ATC_MT5_REAL_APPROVED === "all", // connecting them, read-only
    realAll: process.env.ATC_MT5_MODE === "production" && process.env.ATC_MT5_REAL_APPROVED === "all", // for everyone, after the test
    idle: Math.min(240, Math.max(5, Number(process.env.ATC_MT5_SESSION_MINUTES) || 30)) * MIN,
    // An idle session goes on syncing in the background until this limit, or until another member needs its slot.
    background: Math.min(480, Math.max(0, Number(process.env.ATC_MT5_BACKGROUND_MINUTES || 480) || 0)) * MIN,
    perMember: Math.min(10, Math.max(1, Number(process.env.ATC_MT5_MEMBER_SESSIONS) || 2)),
  };
}

/** Why a member cannot connect right now, or null when a worker has answered and every gate is met. */
export function blocker(): string | null {
  const c = settings();
  if (!c.on) return "disabled";
  if (c.secret.length < 32) return "misconfigured";
  const w = S.worker;
  if (!w || Date.now() - w.seen > ONLINE_MS) return "worker-offline";
  if (w.mode === "simulated") return c.simulated ? null : "simulated-refused";
  // Real accounts: HTTPS on a known address, and real sign-in instead of the password-free local test mode.
  if (!c.origin) return "https-required";
  if (!(pilotAuthEnabled() || accountsEnabled()) || localAuthEnabled()) return "sign-in-not-ready";
  return null;
}

/** pilot or production, and who may connect a real-money account. A website role (admin or user) has no part in it. */
export function operation() {
  const c = settings();
  return { mode: c.production ? ("production" as const) : ("pilot" as const), real: c.realAll ? ("everyone" as const) : c.realMember && c.realApproved ? ("test" as const) : ("locked" as const), realMember: c.realMember };
}

/** Demo servers are for everyone. Real-money servers exist only for the one member the owner named, until the owner opens them. */
const sees = (s: Server, user: string | undefined) => s.type === "demo" || (!!user && (settings().realAll || user === settings().realMember));
/** Seeing a real-money server is not enough to connect: the owner must also have approved real accounts. */
const mayUse = (s: Server, user: string | undefined) => sees(s, user) && (s.type === "demo" || settings().realApproved);
export const realOpen = (user: string | undefined) => !!user && (settings().realAll || (user === settings().realMember && settings().realApproved));

/** Exact server names on which a member has really signed in. */
function confirmed() {
  const provider = S.worker?.mode === "live" ? SELF : SELF_SIM;
  const rows = getDb().prepare("SELECT DISTINCT server, server_type FROM broker_connections WHERE provider = ? AND state = 'verified'").all(provider) as { server: string; server_type: string }[];
  return new Set(rows.map((r) => r.server_type + "|" + r.server));
}

/** One registry record for the page. A server counts as confirmed only after a real sign-in on it. */
function record(s: Server, user: string | undefined, proven: Set<string>): ServerRecord {
  const b = mt5Broker(s.broker);
  return {
    key: s.key,
    brokerId: b.id,
    broker: s.broker,
    logo: b.logo,
    server: s.server,
    type: s.type,
    platform: "MT5",
    support: proven.has(s.type + "|" + s.server) ? "confirmed" : "untested",
    verified: s.verified,
    free: s.verified && mayUse(s, user) && (!!freeSlot(s.key) || !!roomFor(s.key, user)),
  };
}

/** The page that sends a login must be the real site over HTTPS (or this PC, with the simulated worker only). */
function originAllowed(req: Request) {
  const origin = req.headers.get("origin") || "";
  if (origin && origin === settings().origin) return true;
  return S.worker?.mode === "simulated" && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
}

/** Owner-approved (member, server, login) triples: data/mt5-pilots.json, never in source or the database. */
export type Approval = { user: string; server: string; login: string };
const approvalsFile = () => process.env.ATC_MT5_PILOTS_FILE || path.join(/*turbopackIgnore: true*/ process.cwd(), "data", "mt5-pilots.json");
/** Null when the file is there but cannot be read: then nothing counts as approved, and nothing may overwrite it. */
export function approvals(): Approval[] | null {
  let text;
  try {
    text = readFileSync(/*turbopackIgnore: true*/ approvalsFile(), "utf8");
  } catch (e) {
    return (e as NodeJS.ErrnoException).code === "ENOENT" ? [] : null;
  }
  try {
    const list = JSON.parse(text.replace(/^\uFEFF/, ""));
    return Array.isArray(list) ? list.filter((p) => p?.user && p.server && p.login).map((p) => ({ user: String(p.user), server: String(p.server), login: String(p.login) })) : null;
  } catch {
    return null;
  }
}
const same = (a: Approval, b: Approval) => a.user === b.user && a.server === b.server && a.login === b.login;

/** May this login be connected and go on syncing? Production needs no list, except for real accounts still under test. */
function approved(user: string, s: Server, login: string) {
  const c = settings();
  if (c.production && (s.type === "demo" || c.realAll)) return true;
  return !!approvals()?.some((p) => same(p, { user, server: s.key, login }));
}

/** Admin page: add or take back an approval. Only demo servers here; a real account is authorized on the owner's PC. */
export function setApproval(a: Approval, on: boolean): "ok" | "bad" | "file" {
  const list = approvals();
  if (!list) return "file";
  if (on && (!/^\d{4,12}$/.test(a.login) || !memberActive(a.user) || !S.worker?.servers.some((s) => s.key === a.server && s.type === "demo" && s.verified))) return "bad";
  const rest = list.filter((p) => !same(p, a));
  const file = approvalsFile();
  writeFileSync(/*turbopackIgnore: true*/ file + ".tmp", JSON.stringify(on ? [...rest, a] : rest, null, 2) + "\n");
  renameSync(/*turbopackIgnore: true*/ file + ".tmp", /*turbopackIgnore: true*/ file); // never a half-written file
  return "ok";
}

// ---------- leases ----------

/** End a session. The connector sees the lease missing from the next answer and forgets the account. */
function release(l: Lease, error: string | null, reason = error || "disconnected") {
  if (!S.leases.delete(l.id)) return;
  if (l.connection) {
    const db = getDb();
    db.prepare("UPDATE broker_connections SET ended = ? WHERE id = ?").run(reason, l.connection);
    db.prepare("UPDATE worker_leases SET ended = ?, reason = ? WHERE id = ?").run(Date.now(), reason, l.id);
    audit(l.user, "mt5-session-ended", reason);
    S.hooks.ended(l.connection);
  } else if (error) audit(l.user, "mt5-refused", l.server.key + " " + error);
  if (error) S.outcomes.set(l.id, { user: l.user, error, at: Date.now() });
  S.jobs = S.jobs.filter((j) => j.lease !== l.id);
  for (const [id, p] of S.pending)
    if (p.lease === l.id) {
      S.pending.delete(id);
      clearTimeout(p.timer);
      p.fail(new HostError(409, error || "cancelled"));
    }
  S.dirty = true;
  S.wake();
}

/** When an open session ends if nobody looks at it again. */
function endsAt(l: Lease) {
  const { idle, background } = settings();
  return Math.min(l.used + Math.max(idle, background), l.created + MAX_SESSION_MS);
}

function sweep() {
  const t = Date.now();
  for (const l of [...S.leases.values()]) {
    if (l.state === "reserved" && t - l.created > RESERVE_MS) release(l, "reservation-expired");
    else if (l.state === "live" && t > endsAt(l)) release(l, "session-expired");
  }
  for (const [k, at] of S.nonces) if (at < t) S.nonces.delete(k);
  for (const [k, o] of S.outcomes) if (t - o.at > 15 * MIN) S.outcomes.delete(k);
}

/** Count events per key inside a sliding window. */
function over(map: Map<string, number[]>, key: string, max: number, windowMs: number, add: boolean) {
  const list = (map.get(key) || []).filter((x) => Date.now() - x < windowMs);
  const full = list.length >= max;
  if (add && !full) list.push(Date.now());
  if (list.length) map.set(key, list);
  else map.delete(key);
  return full;
}

const pairKey = (server: string, login: string) => createHash("sha256").update(server + "|" + login).digest("hex");

function dispatch(l: Lease, job: Record<string, unknown>, ms: number): Promise<Result> {
  const id = crypto.randomUUID();
  return new Promise((done, fail) => {
    const timer = setTimeout(() => {
      S.pending.delete(id);
      S.jobs = S.jobs.filter((j) => j.id !== id);
      fail(new HostError(504, "timeout"));
    }, ms);
    S.pending.set(id, { lease: l.id, done, fail, timer });
    S.jobs.push({ id, lease: l.id, slot: l.slot, ...job });
    S.wake();
  });
}

// ---------- member API ----------

/** What the Connect dialog needs. Never contains a worker address, path or secret. */
export function hostConfig(user?: string) {
  sweep();
  const reason = blocker();
  const w = S.worker;
  const show = reason === null && w;
  const proven = show ? confirmed() : new Set<string>();
  return {
    enabled: settings().on,
    ready: reason === null,
    reason,
    simulated: !!show && w.mode === "simulated",
    realOpen: realOpen(user),
    pilot: !settings().production, // the page says beforehand that the owner adds accounts first
    address: user && w?.mode === "live" ? settings().origin : "", // the only address that can send a password
    servers: show ? w.servers.filter((s) => s.verified && sees(s, user)).map((s) => record(s, user, proven)) : [],
  };
}

function freeSlot(server: string) {
  const held = new Set([...S.leases.values()].map((l) => l.slot));
  return S.worker?.slots.find((s) => s.state === "free" && s.keyId && s.publicKey && !S.usedKeys.has(s.keyId) && !held.has(s.id) && s.servers.includes(server));
}

/** A session that may make room on this server: the member's own, or one nobody has looked at for the idle time. */
function roomFor(server: string, user: string | undefined) {
  const { idle } = settings();
  const serves = new Set(S.worker?.slots.filter((s) => s.servers.includes(server)).map((s) => s.id));
  return [...S.leases.values()]
    .filter((l) => l.state === "live" && serves.has(l.slot) && (l.user === user || Date.now() - l.used > idle))
    .sort((a, b) => a.used - b.used)[0];
}

/** Step 1: check every gate and hold one worker slot BEFORE the browser is allowed to send a secret. */
export function reserve(req: Request, user: User, server: unknown, login: unknown, month: unknown = "") {
  sweep();
  const reason = blocker();
  if (reason) throw new HostError(503, reason);
  if (!originAllowed(req)) throw new HostError(403, "https-required");
  if (typeof login !== "string" || !/^\d{4,12}$/.test(login)) throw new HostError(400, "bad-login");
  if (S.worker!.closed.includes(String(server))) throw new HostError(403, "broker-unsupported");
  const s = S.worker!.servers.find((x) => x.key === server);
  if (!s || !s.verified || !sees(s, user.id)) throw new HostError(400, "unsupported-server");
  if (!mayUse(s, user.id)) throw new HostError(403, "real-locked");
  if (mailEnabled() && user.id.startsWith("user-") && !account(user.id)?.email_verified) throw new HostError(403, "email-unverified");
  if (over(S.attempts, user.id, 8, 15 * MIN, true)) throw new HostError(429, "too-many-attempts");
  // In production anyone who registered can try, so one address gets a limit too, whatever the number of its accounts.
  const address = "address|" + clientIp(req);
  if (settings().production && over(S.attempts, address, 30, 15 * MIN, true)) throw new HostError(429, "too-many-attempts");
  if (!approved(user.id, s, login)) throw new HostError(403, "not-approved");
  if (over(S.failures, pairKey(s.server, login), 3, 60 * MIN, false)) throw new HostError(429, "too-many-attempts");
  const db = getDb();
  if (db.prepare("SELECT 1 FROM broker_connections WHERE user = ? AND state IN ('creating', 'pending', 'verified') AND provider NOT IN (?, ?)").get(user.id, SELF, SELF_SIM)) throw new HostError(409, "already-connected");
  const id = accountKey(user.id, s.server, login);
  const others = db.prepare("SELECT broker FROM broker_connections WHERE user = ? AND state = 'verified' AND provider_account <> ?").all(user.id, id) as { broker: string }[];
  if (others.filter((c) => brokerOpen(c.broker)).length >= MAX_ACCOUNTS) throw new HostError(409, "too-many-accounts");
  // One worker for each account: an unfinished sign-in and an open session of this same account give way.
  const mine = () => [...S.leases.values()].filter((l) => l.user === user.id);
  for (const l of mine()) if (l.state !== "live" || l.account === id) release(l, null, "replaced");
  const slot = freeSlot(s.key);
  if (!slot) {
    const room = roomFor(s.key, user.id);
    if (room) release(room, null, room.user === user.id ? "replaced" : "reclaimed");
    const held = new Set([...S.leases.values()].map((l) => l.slot));
    // A slot that nobody holds is being emptied. The page asks again in a moment; that is not a new attempt.
    if (S.worker!.slots.some((x) => x.servers.includes(s.key) && !held.has(x.id) && x.state !== "error")) {
      S.attempts.get(user.id)?.pop();
      S.attempts.get(address)?.pop();
      throw new HostError(503, "switching");
    }
    throw new HostError(503, "all-busy");
  }
  const open = mine().sort((x, y) => x.used - y.used);
  if (open.length >= settings().perMember) release(open[0], null, "replaced");
  const t = Date.now();
  const lease: Lease = { id: crypto.randomUUID(), user: user.id, server: s, login, account: id, month: String(month ?? ""), slot: slot.id, keyId: slot.keyId!, state: "reserved", connection: null, created: t, used: t };
  S.leases.set(lease.id, lease);
  return { lease: lease.id, publicKey: slot.publicKey!, expiresIn: RESERVE_MS / 1000 };
}

/** Step 2: relay the sealed password once. One attempt, no retry, nothing stored. */
export function connect(req: Request, user: User, leaseId: unknown, sealed: unknown) {
  sweep();
  if (!originAllowed(req)) throw new HostError(403, "https-required");
  const l = S.leases.get(String(leaseId));
  if (!l || l.user !== user.id || l.state !== "reserved") throw new HostError(409, "reservation-expired");
  if (typeof sealed !== "string" || !/^[A-Za-z0-9+/]{342}==$/.test(sealed)) throw new HostError(400, "bad-request");
  l.state = "connecting";
  dispatch(l, { type: "login", keyId: l.keyId, server: l.server.key, login: l.login, sealed }, LOGIN_MS)
    .then((r) => accept(l, r))
    .catch((e) => release(l, e instanceof HostError ? e.code : "worker-error"));
}

/** The connector says it signed in: check its identity answer again here before anything is shown. */
function accept(l: Lease, r: Result) {
  if (!r.ok) {
    if (r.error === "bad-credentials") over(S.failures, pairKey(l.server.server, l.login), 3, 60 * MIN, true);
    return release(l, codeOf(r.error));
  }
  const currency = String(r.currency || "");
  if (S.leases.get(l.id) !== l) return; // disconnected while signing in
  if (String(r.login) !== l.login || r.server !== l.server.server) return release(l, "identity-mismatch");
  const kind = r.type ?? (r.demo === true ? "demo" : ""); // connector 1.1 sends only "demo"
  if (kind !== l.server.type) return release(l, l.server.type === "demo" ? "not-demo" : "not-real");
  if (r.access !== "investor") return release(l, "readonly-unproven");
  if (!/^[A-Z]{3,4}$/.test(currency)) return release(l, "bad-currency");
  l.connection = saveConnection(l, currency);
  l.state = "live";
  l.used = Date.now();
  getDb().prepare("INSERT INTO worker_leases (id, user, connection_id, slot, server_key, created) VALUES (?, ?, ?, ?, ?, ?)").run(l.id, l.user, l.connection, l.slot, l.server.key, l.created);
  audit(l.user, "mt5-connected", l.server.key);
  S.hooks.verified(l.connection, l.month);
}

/** Key of the account ids. It has its own file beside the database, so a new worker secret does not turn a linked account
 *  into a second one. It is not in the database: with it, a short login could be guessed from its hash. */
let idKey = "";
function accountIdKey() {
  if (idKey) return idKey;
  const db = process.env.ATC_DB_FILE || path.join(process.cwd(), "data", "angkor.db");
  const fresh = randomBytes(32).toString("hex");
  if (db === ":memory:") return (idKey = fresh);
  const file = db + ".account-key";
  try {
    writeFileSync(/*turbopackIgnore: true*/ file, fresh, { mode: 0o600, flag: "wx" });
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "EEXIST") throw e;
  }
  return (idKey = readFileSync(/*turbopackIgnore: true*/ file, "utf8").trim());
}

/** The account id is a keyed hash that includes the member, so two members never share cached deals, and the same
 *  login or ticket number on another server never collides. The full login is not stored. */
function accountKey(user: string, server: string, login: string) {
  const provider = S.worker?.mode === "live" ? SELF : SELF_SIM;
  return createHmac("sha256", accountIdKey()).update([provider, user, server, login].join("|")).digest("hex").slice(0, 40);
}

/** One row per member and account. Signing in again keeps its history; other accounts of the member stay as they are. */
function saveConnection(l: Lease, currency: string) {
  const db = getDb();
  const provider = S.worker?.mode === "live" ? SELF : SELF_SIM;
  const t = Date.now();
  return tx(() => {
    const old = db.prepare("SELECT id, currency FROM broker_connections WHERE user = ? AND state = 'verified' AND provider = ? AND provider_account = ?").get(l.user, provider, l.account) as
      | { id: string; currency: string }
      | undefined;
    if (old && old.currency === currency) {
      db.prepare("UPDATE broker_connections SET error = NULL, ended = NULL, server_key = ?, viewed = ?, updated = ? WHERE id = ?").run(l.server.key, t, t, old.id);
      return old.id;
    }
    if (old) forget(old.id); // the same login in another currency is not the same history
    const id = crypto.randomUUID();
    db.prepare(
      `INSERT INTO broker_connections (id, user, provider, provider_account, transaction_id, broker, server, server_type, state, login_masked, currency, account_type, created, updated, viewed, server_key)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'verified', ?, ?, ?, ?, ?, ?, ?)`,
    ).run(id, l.user, provider, l.account, l.id, l.server.broker, l.server.server, l.server.type, mask(l.login), currency, l.server.type, t, t, t, l.server.key);
    return id;
  });
}

/** Progress of the member's own sign-in attempt. */
export function attempt(user: User, leaseId: string) {
  sweep();
  const l = S.leases.get(leaseId);
  if (l && l.user === user.id) return { state: l.state, error: null };
  const o = S.outcomes.get(leaseId);
  if (o && o.user === user.id) return { state: "failed", error: o.error };
  throw new HostError(404, "reservation-expired");
}

const leaseOf = (connection: string, user: string) => [...S.leases.values()].find((l) => l.connection === connection && l.user === user && l.state === "live");

/** Is a verified MT5 session open for this connection right now? */
export function isLive(connection: string, user: string) {
  sweep();
  return !!leaseOf(connection, user) && blocker() === null;
}

/** The member is looking at their calendar: keep the idle timer running from now. */
export function touch(connection: string, user: string) {
  const l = leaseOf(connection, user);
  if (l) l.used = Date.now();
}

/** Disconnect one account: its session ends now, its history stays. */
export function endSession(user: string, connection: string) {
  for (const l of [...S.leases.values()]) if (l.user === user && l.connection === connection) release(l, null);
  getDb().prepare("UPDATE broker_connections SET ended = 'disconnected' WHERE id = ? AND user = ?").run(connection, user);
}
/** Delete one account: session, waiting jobs and stored history. */
export function removeAccount(user: string, connection: string) {
  endSession(user, connection);
  tx(() => forget(connection));
  audit(user, "mt5-account-deleted");
}
/** Stop a sign-in that has not finished. Open sessions go on. */
export function cancelSignIn(user: string) {
  for (const l of [...S.leases.values()]) if (l.user === user && l.state !== "live") release(l, null);
}
/** End every session of a member, for example when the owner disables the account. */
export function endAllSessions(user: string, reason: string) {
  for (const l of [...S.leases.values()]) if (l.user === user) release(l, null, reason);
}

export const signingIn = (user: string, account: string | null) => [...S.leases.values()].some((l) => l.user === user && l.account === account && l.state !== "live");
export const liveLeases = () =>
  [...S.leases.values()].filter((l) => l.state === "live" && l.connection).map((l) => ({ connection: l.connection!, user: l.user, slot: l.slot, used: l.used, created: l.created, ends: endsAt(l) }));
/** Does the connector still offer this server to this member? Null while it is offline. */
export const offers = (key: string | null, user: string) => (blocker() ? null : !!S.worker?.servers.some((s) => s.key === key && s.verified && mayUse(s, user)));

/** For the owner's admin page. No login, address, path or secret. */
export function workerState() {
  sweep();
  const w = S.worker;
  return {
    enabled: settings().on,
    online: !!w && Date.now() - w.seen <= ONLINE_MS,
    reason: blocker(),
    seen: w?.seen ?? null,
    started: w?.started ?? null,
    mode: w?.mode ?? null,
    version: w?.version ?? null,
    resources: w?.resources ?? null,
    slots: (w?.slots || []).map((s) => ({ id: s.id, state: s.state, servers: s.servers })),
    servers: w?.servers || [],
    closed: w?.closed || [],
    sessions: [...S.leases.values()].map((l) => ({ id: l.id, user: l.user, connection: l.connection, server: l.server.key, slot: l.slot, state: l.state, used: l.used, ends: l.state === "live" ? endsAt(l) : l.created + RESERVE_MS })),
  };
}
/** Admin: end one session by its id. The member can sign in again. */
export function endLease(id: string) {
  const l = S.leases.get(id);
  if (l) release(l, "ended-by-admin");
  return !!l;
}

const NUMBER = /^-?\d{1,12}(\.\d+)?$/;

/** Month history for one connection. Throws HostError with a stable code; never returns another account's data. */
export async function selfDeals(c: { id: string; user: string; currency: string | null }, start: number, end: number) {
  sweep();
  const l = leaseOf(c.id, c.user);
  if (!l) throw new HostError(409, "session-expired");
  const reason = blocker();
  if (reason) throw new HostError(503, reason);
  if (!memberActive(l.user)) {
    release(l, "session-expired"); // the website account was disabled or revoked
    throw new HostError(403, "session-expired");
  }
  if (!approved(l.user, l.server, l.login)) {
    release(l, "not-approved"); // the owner took the approval back while the session was open
    throw new HostError(403, "not-approved");
  }
  if ([...S.pending.values()].filter((p) => p.lease === l.id).length >= 3) throw new HostError(429, "busy");
  const r = await dispatch(l, { type: "sync", start: Math.floor(start / 1000), end: Math.floor(end / 1000) }, SYNC_MS);
  if (S.leases.get(l.id) !== l) throw new HostError(409, "cancelled");
  if (!r.ok) {
    const code = codeOf(r.error);
    if (code !== "history-unavailable") release(l, code); // the connector has already ended this session
    throw new HostError(502, code);
  }
  if (String(r.login) !== l.login || r.server !== l.server.server || r.currency !== c.currency) {
    release(l, "identity-mismatch");
    throw new HostError(502, "identity-mismatch");
  }
  if (!Array.isArray(r.deals)) throw new HostError(502, "worker-error");
  const deals = r.deals.map((d: any): RawDeal & { missing: boolean } => {
    const fields = [d?.profit, d?.commission, d?.swap, d?.fee];
    if (!/^\d{1,20}$/.test(d?.ticket) || !Number.isInteger(d.time) || typeof d.type !== "string" || !NUMBER.test(d.profit)) throw new HostError(502, "worker-error");
    if (fields.some((x) => x !== null && !NUMBER.test(x))) throw new HostError(502, "worker-error");
    if (d.open_cost !== undefined && !NUMBER.test(d.open_cost)) throw new HostError(502, "worker-error");
    return {
      id: d.ticket,
      time: new Date(d.time * 1000).toISOString(),
      type: d.type.slice(0, 40),
      symbol: String(d.symbol || ""),
      volume: Number(d.volume) || 0,
      profit: d.profit,
      commission: d.commission ?? 0,
      swap: d.swap ?? 0,
      fee: d.fee ?? 0,
      entry: Number.isInteger(d.entry) ? d.entry : undefined,
      position: /^\d{1,20}$/.test(d.position) ? d.position : undefined,
      openCost: d.open_cost,
      missing: fields.some((x) => x === null),
    };
  });
  return {
    deals,
    complete: r.complete === true,
    snapshot: snapshot(r.account),
    manifest: r.complete === true ? manifest(r.months) : null,
    // balanced: the whole account history adds up to the balance MT5 shows (checked in the connector).
    notes: { zoneVerified: l.server.zoneVerified && r.clock !== "mismatch", balanced: typeof r.balanced === "boolean" ? r.balanced : null },
  };
}

/** Balance, equity, floating P&L and credit at the moment of the sync (connector 1.3 and later). */
function snapshot(a: any) {
  const values = [a?.balance, a?.equity, a?.profit, a?.credit];
  if (!values.every((x) => typeof x === "string" && NUMBER.test(x))) return null;
  const [balance, equity, floating, credit] = values.map(toMicro);
  return { balance, equity, floating, credit };
}
/** Deals and sum of every month the broker has (connector 1.3 and later), in micro-units like the stored deals. */
function manifest(m: any): Manifest | null {
  if (!m || typeof m !== "object" || Array.isArray(m)) return null;
  const out: Manifest = {};
  for (const [k, v] of Object.entries(m) as [string, any][]) {
    if (!/^20\d{2}-(0[1-9]|1[0-2])$/.test(k) || !Number.isInteger(v?.[0]) || !NUMBER.test(v[1])) return null;
    out[k] = [v[0], String(toMicro(v[1]))];
  }
  return out;
}

// ---------- connector channel ----------

function verified(req: Request, raw: Buffer) {
  const { secret } = settings();
  const [stamp, nonce, sig] = ["x-worker-time", "x-worker-nonce", "x-worker-signature"].map((h) => req.headers.get(h) || "");
  if (!/^\d{10}$/.test(stamp) || Math.abs(Date.now() / 1000 - Number(stamp)) > 60) return false;
  if (!/^[a-f0-9]{32}$/.test(nonce) || !/^[a-f0-9]{64}$/.test(sig)) return false;
  const text = ["POST", RELAY_PATH, stamp, nonce, createHash("sha256").update(raw).digest("hex")].join("\n");
  if (!timingSafeEqual(createHmac("sha256", secret).update(text).digest(), Buffer.from(sig, "hex"))) return false;
  if (S.nonces.has(nonce)) return false; // replay
  S.nonces.set(nonce, Date.now() + 3 * MIN);
  return true;
}

/** Keep only the fields this site uses, with the types it expects. */
function parseWorker(b: any): Worker | null {
  const str = (v: unknown, max = 80) => (typeof v === "string" && v.length > 0 && v.length <= max ? v : null);
  if (!str(b?.boot) || !Number.isInteger(b.seq) || !["live", "simulated"].includes(b.mode) || !Array.isArray(b.slots) || !Array.isArray(b.servers)) return null;
  if (b.slots.length > 50 || b.servers.length > 100) return null;
  const servers: Server[] = [];
  const closed: string[] = []; // servers of brokers this site does not take: known only to refuse them by name
  for (const s of b.servers)
    if (!str(s?.key) || !str(s.broker) || !str(s.server) || (s.type !== "demo" && s.type !== "real")) continue;
    else if (!brokerOpen(s.broker)) closed.push(s.key);
    else servers.push({ key: s.key, broker: s.broker, server: s.server, type: s.type, verified: s.verified === true, zoneVerified: s.zoneVerified === true });
  const slots: Slot[] = [];
  for (const s of b.slots)
    if (str(s?.id) && Array.isArray(s.servers))
      slots.push({ id: s.id, state: String(s.state), lease: str(s.lease), servers: s.servers.map(String), keyId: str(s.keyId) ?? undefined, publicKey: str(s.publicKey, 800) ?? undefined });
  const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : 0);
  const r = b.resources;
  const resources: Resources | null = r && n(r.ramTotal) ? { cpu: n(r.cpu), cores: n(r.cores), ramUsed: n(r.ramUsed), ramTotal: n(r.ramTotal), terminals: (Array.isArray(r.terminals) ? r.terminals.slice(0, 50) : []).map((x: any) => ({ slot: String(x?.slot).slice(0, 20), cpu: n(x?.cpu), ram: n(x?.ram) })) } : null;
  return { boot: b.boot, seq: b.seq, mode: b.mode, seen: Date.now(), started: Date.now(), version: str(b.version, 20) ?? "before 1.3", slots, servers, closed, resources };
}

/** The verified server list, kept so the site can name a server while the connector is away. */
function remember(w: Worker) {
  const put = getDb().prepare(
    `INSERT INTO broker_servers VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (mode, key) DO UPDATE SET broker = excluded.broker, server = excluded.server, type = excluded.type,
       verified = excluded.verified, zone_verified = excluded.zone_verified, seen = excluded.seen`,
  );
  tx(() => w.servers.forEach((s) => put.run(w.mode, s.key, s.broker, s.server, s.type, s.verified ? 1 : 0, s.zoneVerified ? 1 : 0, w.seen)));
}

/** POST /api/mt5-relay: heartbeat, results in, jobs out (long poll up to 20 s). */
export async function relay(req: Request): Promise<Response> {
  const no = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });
  const c = settings();
  if (!c.on || c.secret.length < 32) return no(404);
  if (Number(req.headers.get("content-length") || 0) > MAX_BODY) return no(413);
  const raw = Buffer.from(await req.arrayBuffer());
  if (raw.length > MAX_BODY) return no(413);
  if (!verified(req, raw)) return no(401);
  let body: any;
  try {
    body = JSON.parse(raw.toString("utf8"));
  } catch {
    return no(400);
  }
  const w = parseWorker(body);
  if (!w) return no(400);
  const old = S.worker;
  if (old && old.boot !== w.boot) for (const l of [...S.leases.values()]) release(l, "session-expired"); // connector restarted
  for (const r of Array.isArray(body.results) ? (body.results as Result[]) : []) {
    const p = S.pending.get(String(r?.job));
    if (!p || p.lease !== r.lease) continue; // late, repeated or foreign result
    S.pending.delete(r.job);
    clearTimeout(p.timer);
    p.done(r);
  }
  await Promise.resolve(); // let accept() mark a new session live before the snapshot is compared
  if (!old || old.boot !== w.boot) remember(w);
  else w.started = old.started;
  if (!old || old.boot !== w.boot || w.seq > old.seq) {
    S.worker = w;
    for (const l of [...S.leases.values()]) {
      if (l.state === "live" && w.slots.find((s) => s.id === l.slot)?.lease !== l.id) release(l, "session-expired");
    }
    const offered = new Set(w.slots.map((s) => s.keyId));
    for (const [k, at] of S.usedKeys) if (!offered.has(k) || Date.now() - at > LOGIN_MS) S.usedKeys.delete(k);
  } else old.seen = Date.now();
  sweep();
  S.hooks.tick();
  let jobs: Record<string, unknown>[] = [];
  if (body.wait > 0) {
    const mine = ++S.poll;
    S.wake(); // an older poll is dead or obsolete
    const until = Date.now() + Math.min(20, Number(body.wait)) * 1000;
    req.signal.addEventListener("abort", () => S.wake());
    while (!S.jobs.length && !S.dirty && mine === S.poll && !req.signal.aborted && Date.now() < until) {
      await new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, until - Date.now());
        S.wake = () => {
          clearTimeout(timer);
          resolve();
        };
      });
    }
    if (mine === S.poll && !req.signal.aborted) {
      jobs = S.jobs;
      S.jobs = [];
      for (const j of jobs) if (j.type === "login") S.usedKeys.set(String(j.keyId), Date.now()); // one-time key: do not offer it again
      S.dirty = false;
    }
    sweep(); // "seen" is not refreshed here: the connector may have gone away during the wait
  }
  return Response.json({ jobs, leases: [...S.leases.keys()] }, { headers: { "Cache-Control": "no-store" } });
}
