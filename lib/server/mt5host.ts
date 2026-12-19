// Self-hosted MT5 provider: the owner's Windows connector calls this site (outbound HTTPS, signed requests),
// and members' requests become jobs for it. Off unless ATC_MT5_SELFHOST=1. Independent of MetaApi.
//
// The investor password is sealed in the browser to a one-time key that lives in the connector's slot process.
// This server relays the sealed text once, in memory, and can never read it. Sessions ("leases") are memory
// only, so a restart ends them and members sign in to MT5 again. Run ONE server process.
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { localAuthEnabled, pilotAuthEnabled, type User } from "./auth.ts";
import { getDb, tx } from "./db.ts";
import { mask } from "./mask.ts";
import type { RawDeal } from "./pnl.ts";

export const SELF = "self-hosted";
export const SELF_SIM = "self-hosted-sim"; // simulated connector: kept apart from real data for good
export const isSelf = (provider: string) => provider === SELF || provider === SELF_SIM;

const MIN = 60e3;
const ONLINE_MS = 45e3;
const RESERVE_MS = 2 * MIN;
const LOGIN_MS = 230e3;
const SYNC_MS = 90e3;
const MAX_SESSION_MS = 8 * 60 * MIN;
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

type Server = { key: string; broker: string; server: string; type: string; verified: boolean; zoneVerified: boolean };
type Slot = { id: string; state: string; lease: string | null; servers: string[]; keyId?: string; publicKey?: string };
type Worker = { boot: string; seq: number; seen: number; mode: "live" | "simulated"; slots: Slot[]; servers: Server[] };
type Lease = {
  id: string;
  user: string;
  server: Server;
  login: string;
  slot: string;
  keyId: string;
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
};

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
});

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
    idle: Math.min(240, Math.max(5, Number(process.env.ATC_MT5_SESSION_MINUTES) || 30)) * MIN,
  };
}

/** Why a member cannot connect right now, or null when a worker has answered and every gate is met. */
function blocker(): string | null {
  const c = settings();
  if (!c.on) return "disabled";
  if (c.secret.length < 32) return "misconfigured";
  const w = S.worker;
  if (!w || Date.now() - w.seen > ONLINE_MS) return "worker-offline";
  if (w.mode === "simulated") return c.simulated ? null : "simulated-refused";
  // Real accounts: HTTPS on a known address, and real sign-in instead of the password-free local test mode.
  if (!c.origin) return "https-required";
  if (!pilotAuthEnabled() || localAuthEnabled()) return "sign-in-not-ready";
  return null;
}

/** The page that sends a login must be the real site over HTTPS (or this PC, with the simulated worker only). */
function originAllowed(req: Request) {
  const origin = req.headers.get("origin") || "";
  if (origin && origin === settings().origin) return true;
  return S.worker?.mode === "simulated" && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
}

/** Owner-approved (member, server, login) triples: data/mt5-pilots.json, never in source or the database. */
function approved(user: string, server: string, login: string) {
  const file = process.env.ATC_MT5_PILOTS_FILE || path.join(/*turbopackIgnore: true*/ process.cwd(), "data", "mt5-pilots.json");
  try {
    const list = JSON.parse(readFileSync(/*turbopackIgnore: true*/ file, "utf8").replace(/^\uFEFF/, ""));
    return Array.isArray(list) && list.some((p) => p?.user === user && p.server === server && String(p.login) === login);
  } catch {
    return false;
  }
}

// ---------- leases ----------

/** End a session. The connector sees the lease missing from the next answer and forgets the account. */
function release(l: Lease, error: string | null) {
  if (!S.leases.delete(l.id)) return;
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

function sweep() {
  const t = Date.now();
  const { idle } = settings();
  for (const l of [...S.leases.values()]) {
    if (l.state === "reserved" && t - l.created > RESERVE_MS) release(l, "reservation-expired");
    else if (l.state === "live" && (t - l.used > idle || t - l.created > MAX_SESSION_MS)) release(l, "session-expired");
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
export function hostConfig() {
  sweep();
  const reason = blocker();
  const w = S.worker;
  const show = reason === null && w;
  return {
    enabled: settings().on,
    ready: reason === null,
    reason,
    simulated: !!show && w.mode === "simulated",
    servers: show
      ? w.servers.map((s) => ({ key: s.key, broker: s.broker, server: s.server, type: s.type, verified: s.verified, free: s.verified && !!freeSlot(s.key) }))
      : [],
  };
}

function freeSlot(server: string) {
  const held = new Set([...S.leases.values()].map((l) => l.slot));
  return S.worker?.slots.find((s) => s.state === "free" && s.keyId && s.publicKey && !S.usedKeys.has(s.keyId) && !held.has(s.id) && s.servers.includes(server));
}

/** Step 1: check every gate and hold one worker slot BEFORE the browser is allowed to send a secret. */
export function reserve(req: Request, user: User, server: unknown, login: unknown) {
  sweep();
  const reason = blocker();
  if (reason) throw new HostError(503, reason);
  if (!originAllowed(req)) throw new HostError(403, "https-required");
  if (typeof login !== "string" || !/^\d{4,12}$/.test(login)) throw new HostError(400, "bad-login");
  const s = S.worker!.servers.find((x) => x.key === server);
  if (!s || s.type !== "demo" || !s.verified) throw new HostError(400, "unsupported-server");
  if (over(S.attempts, user.id, 8, 15 * MIN, true)) throw new HostError(429, "too-many-attempts");
  if (!approved(user.id, s.key, login)) throw new HostError(403, "not-approved");
  if (over(S.failures, pairKey(s.server, login), 3, 60 * MIN, false)) throw new HostError(429, "too-many-attempts");
  const other = getDb()
    .prepare("SELECT provider FROM broker_connections WHERE user = ? AND state IN ('creating', 'pending', 'verified') ORDER BY created DESC LIMIT 1")
    .get(user.id) as { provider: string } | undefined;
  if (other && !isSelf(other.provider)) throw new HostError(409, "already-connected");
  for (const l of [...S.leases.values()]) {
    if (l.user === user.id) release(l, null); // one session per member; a new sign-in replaces the old one
  }
  const slot = freeSlot(s.key);
  if (!slot) throw new HostError(503, "all-busy");
  const t = Date.now();
  const lease: Lease = { id: crypto.randomUUID(), user: user.id, server: s, login, slot: slot.id, keyId: slot.keyId!, state: "reserved", connection: null, created: t, used: t };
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
  if (r.demo !== true) return release(l, "not-demo");
  if (r.access !== "investor") return release(l, "readonly-unproven");
  if (!/^[A-Z]{3,4}$/.test(currency)) return release(l, "bad-currency");
  l.connection = saveConnection(l, currency);
  l.state = "live";
  l.used = Date.now();
}

/** One row per member and account. The account id is a keyed hash that includes the member, so two members
 *  never share cached deals, and the same login or ticket number on another server never collides. */
function saveConnection(l: Lease, currency: string) {
  const db = getDb();
  const provider = S.worker?.mode === "live" ? SELF : SELF_SIM;
  const account = createHmac("sha256", settings().secret).update([provider, l.user, l.server.server, l.login].join("|")).digest("hex").slice(0, 40);
  const t = Date.now();
  return tx(() => {
    const rows = db
      .prepare("SELECT id, provider_account, currency FROM broker_connections WHERE user = ? AND state = 'verified' AND provider IN (?, ?)")
      .all(l.user, SELF, SELF_SIM) as { id: string; provider_account: string; currency: string }[];
    let keep = "";
    for (const c of rows) {
      if (!keep && c.provider_account === account && c.currency === currency) {
        keep = c.id;
        db.prepare("UPDATE broker_connections SET error = NULL, updated = ? WHERE id = ?").run(t, c.id);
        db.prepare("UPDATE broker_sync SET last_try = 0 WHERE connection_id = ?").run(c.id);
      } else forget(c.id);
    }
    if (keep) return keep;
    const id = crypto.randomUUID();
    db.prepare(
      `INSERT INTO broker_connections (id, user, provider, provider_account, transaction_id, broker, server, server_type, state, login_masked, currency, account_type, created, updated)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'demo', 'verified', ?, ?, 'demo', ?, ?)`,
    ).run(id, l.user, provider, account, l.id, l.server.broker, l.server.server, mask(l.login), currency, t, t);
    return id;
  });
}

function forget(connection: string) {
  const db = getDb();
  db.prepare("DELETE FROM broker_deals WHERE connection_id = ?").run(connection);
  db.prepare("DELETE FROM broker_sync WHERE connection_id = ?").run(connection);
  db.prepare("UPDATE broker_connections SET state = 'disconnected', error = NULL, updated = ? WHERE id = ?").run(Date.now(), connection);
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

/** Disconnect: end every session of this member, cancel queued work and delete cached history. */
export function disconnectSelf(user: string, connection?: string) {
  for (const l of [...S.leases.values()]) if (l.user === user) release(l, null);
  if (connection) tx(() => forget(connection));
}

const NUMBER = /^-?\d{1,12}(\.\d+)?$/;

/** Month history for one connection. Throws HostError with a stable code; never returns another account's data. */
export async function selfDeals(c: { id: string; user: string; currency: string | null }, start: number, end: number) {
  sweep();
  const l = leaseOf(c.id, c.user);
  if (!l) throw new HostError(409, "session-expired");
  const reason = blocker();
  if (reason) throw new HostError(503, reason);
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
  let missing = 0;
  const deals = r.deals.map((d: any): RawDeal => {
    const fields = [d?.profit, d?.commission, d?.swap, d?.fee];
    if (!/^\d{1,20}$/.test(d?.ticket) || !Number.isInteger(d.time) || typeof d.type !== "string" || !NUMBER.test(d.profit)) throw new HostError(502, "worker-error");
    if (fields.some((x) => x !== null && !NUMBER.test(x))) throw new HostError(502, "worker-error");
    if (fields.some((x) => x === null)) missing++;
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
    };
  });
  return { deals, complete: r.complete === true, notes: { missingCosts: missing, zoneVerified: l.server.zoneVerified } };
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
  for (const s of b.servers)
    if (str(s?.key) && str(s.broker) && str(s.server)) servers.push({ key: s.key, broker: s.broker, server: s.server, type: String(s.type), verified: s.verified === true, zoneVerified: s.zoneVerified === true });
  const slots: Slot[] = [];
  for (const s of b.slots)
    if (str(s?.id) && Array.isArray(s.servers))
      slots.push({ id: s.id, state: String(s.state), lease: str(s.lease), servers: s.servers.map(String), keyId: str(s.keyId) ?? undefined, publicKey: str(s.publicKey, 800) ?? undefined });
  return { boot: b.boot, seq: b.seq, mode: b.mode, seen: Date.now(), slots, servers };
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
  if (!old || old.boot !== w.boot || w.seq > old.seq) {
    S.worker = w;
    for (const l of [...S.leases.values()]) {
      if (l.state === "live" && w.slots.find((s) => s.id === l.slot)?.lease !== l.id) release(l, "session-expired");
    }
    const offered = new Set(w.slots.map((s) => s.keyId));
    for (const [k, at] of S.usedKeys) if (!offered.has(k) || Date.now() - at > LOGIN_MS) S.usedKeys.delete(k);
  } else old.seen = Date.now();
  sweep();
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
