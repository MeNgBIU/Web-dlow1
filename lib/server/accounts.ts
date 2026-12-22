// Website accounts: email and password. These are separate from MT5 accounts, and an MT5 password is never asked for here.
// Off unless ATC_ACCOUNTS=1. Passwords are stored as scrypt hashes; sessions and emailed links only as SHA-256 hashes.
import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { BRAND } from "../brand.ts";
import { accountsEnabled, isAdmin, SESSION_DAYS, type User } from "./auth.ts";
import type { Person } from "../data.ts";
import { avatarOf } from "./avatars.ts";
import { audit, getDb, tx } from "./db.ts";
import { clearLimit, limited } from "./limit.ts";

export class AccountError extends Error {
  code: string;
  constructor(code: string) {
    super(code);
    this.code = code;
  }
}

const MIN = 60e3;
const hash = (v: string) => createHash("sha256").update(v).digest("hex");
const N = 2 ** 15;
const derive = (password: string, salt: Buffer, n: number) =>
  new Promise<Buffer>((done, fail) => scrypt(password.normalize("NFKC"), salt, 64, { N: n, r: 8, p: 3, maxmem: 256 * n * 8 }, (e, k) => (e ? fail(e) : done(k))));

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return ["scrypt", N, salt.toString("base64url"), (await derive(password, salt, N)).toString("base64url")].join("$");
}
let decoy: Promise<string> | null = null;
/** Takes the same time whether the account exists or not. */
async function checkPassword(password: string, stored: string | undefined) {
  const [, n, salt, key] = (stored ?? (await (decoy ??= hashPassword(randomBytes(12).toString("hex"))))).split("$");
  return timingSafeEqual(await derive(password, Buffer.from(salt, "base64url"), Number(n)), Buffer.from(key, "base64url")) && !!stored;
}

const cleanEmail = (v: unknown) => {
  const e = String(v ?? "").trim().toLowerCase();
  if (e.length > 200 || !/^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]{2,}$/.test(e)) throw new AccountError("bad-email");
  return e;
};
const cleanName = (v: unknown) => {
  const n = String(v ?? "").replace(/\p{Cc}/gu, " ").trim().slice(0, 60);
  if (!n) throw new AccountError("bad-name");
  return n;
};
function checkNew(password: unknown, email: string) {
  const p = String(password ?? "");
  if (p.length < 10 || p.length > 128) throw new AccountError("bad-password");
  const low = p.toLowerCase();
  const local = email.split("@")[0];
  if ((local.length > 3 && low.includes(local)) || new Set(low).size < 5 || /^(password|qwerty|1234567890|angkor|dlowfinancial)[\d!.]*$/.test(low)) throw new AccountError("weak-password");
  return p;
}

type Row = { id: string; email: string; name: string; password_hash: string; role: "member" | "admin"; status: string; email_verified: number | null; created: number };
const byEmail = (email: string) => getDb().prepare("SELECT * FROM users WHERE email = ?").get(email) as Row | undefined;
export const account = (id: string) => getDb().prepare("SELECT * FROM users WHERE id = ?").get(id) as Row | undefined;

/** What a signed-in person sees about their own account. Never sent to anyone else. */
export const person = (user: User): Person => ({ name: user.name, email: account(user.id)?.email ?? null, role: isAdmin(user) ? "ADMIN" : "USER", avatar: avatarOf(user.id) });

// ---------- sessions ----------

/** A new random session. The browser gets the token; the database keeps only its hash. */
export function openSession(user: string) {
  const token = randomBytes(32).toString("base64url");
  const t = Date.now();
  getDb().prepare("DELETE FROM user_sessions WHERE expires < ?").run(t);
  getDb().prepare("INSERT INTO user_sessions (id, user, created, seen, expires) VALUES (?, ?, ?, ?, ?)").run(hash(token), user, t, t, t + SESSION_DAYS * 864e5);
  return "s." + token;
}
export const closeSession = (cookie: string) => getDb().prepare("DELETE FROM user_sessions WHERE id = ?").run(hash(cookie.slice(2)));
export const closeAllSessions = (user: string) => getDb().prepare("DELETE FROM user_sessions WHERE user = ?").run(user);
export const sessionCount = (user: string) =>
  (getDb().prepare("SELECT COUNT(*) AS n FROM user_sessions WHERE user = ? AND expires > ?").get(user, Date.now()) as { n: number }).n;

// ---------- mail ----------

/** No mail provider is chosen yet. ATC_MAIL_OUTBOX=<folder> writes each message to a private file instead (tests, local use). */
export const mailEnabled = () => !!process.env.ATC_MAIL_OUTBOX;
function deliver(to: string, subject: string, text: string) {
  const dir = path.resolve(/*turbopackIgnore: true*/ process.env.ATC_MAIL_OUTBOX!);
  mkdirSync(/*turbopackIgnore: true*/ dir, { recursive: true });
  writeFileSync(/*turbopackIgnore: true*/ path.join(dir, `${Date.now()}-${randomUUID().slice(0, 8)}.txt`), `To: ${to}\nSubject: ${subject}\n\n${text}\n`, { mode: 0o600 });
}

/** Address used in emailed links. The Host header is trusted only on this PC. */
export function siteOrigin(req: Request) {
  const set = process.env.ATC_MT5_PUBLIC_ORIGIN || "";
  if (/^https:\/\/[^/]+$/.test(set)) return set;
  const host = req.headers.get("host") || "";
  return /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ? "http://" + host : "http://localhost:3000";
}

/** One link of each kind per member; a new one replaces the old. Only the hash is stored. */
export function makeToken(user: string, kind: "verify" | "reset") {
  const token = randomBytes(32).toString("base64url");
  tx(() => {
    getDb().prepare("DELETE FROM user_tokens WHERE (user = ? AND kind = ?) OR expires < ?").run(user, kind, Date.now());
    getDb()
      .prepare("INSERT INTO user_tokens (hash, user, kind, expires) VALUES (?, ?, ?, ?)")
      .run(hash(token), user, kind, Date.now() + (kind === "reset" ? 60 : 24 * 60) * MIN);
  });
  return token;
}
const tokenOwner = (token: unknown, kind: string) =>
  getDb()
    .prepare("SELECT u.* FROM user_tokens t JOIN users u ON u.id = t.user WHERE t.hash = ? AND t.kind = ? AND t.expires > ? AND u.status = 'active'")
    .get(hash(String(token ?? "")), kind, Date.now()) as Row | undefined;
export const tokenValid = (token: string, kind: string) => !!tokenOwner(token, kind);
/** True for exactly one caller, even when the same link is opened twice at once. */
const useToken = (token: unknown) => getDb().prepare("DELETE FROM user_tokens WHERE hash = ?").run(hash(String(token ?? ""))).changes === 1;

export function sendVerification(id: string, origin: string) {
  const u = account(id);
  if (!mailEnabled() || !u || u.email_verified || limited("verify|" + id, 3, 60 * MIN)) return false;
  deliver(u.email, BRAND + ": confirm your email", `${origin}/account/verify?token=${makeToken(id, "verify")}\n\nThis link works once, for 24 hours.`);
  return true;
}

// ---------- actions ----------

function on() {
  if (!accountsEnabled()) throw new AccountError("disabled");
}

export async function register(input: { email: unknown; name: unknown; password: unknown }, ip: string, origin: string): Promise<User> {
  on();
  const email = cleanEmail(input.email);
  const name = cleanName(input.name);
  const password = checkNew(input.password, email);
  if (limited("register|" + ip, 5, 60 * MIN) || limited("register", 60, 60 * MIN)) throw new AccountError("too-many");
  if (byEmail(email)) throw new AccountError("email-in-use");
  const id = "user-" + randomUUID();
  const t = Date.now();
  const password_hash = await hashPassword(password);
  try {
    getDb().prepare("INSERT INTO users (id, email, name, password_hash, created, updated) VALUES (?, ?, ?, ?, ?, ?)").run(id, email, name, password_hash, t, t);
  } catch {
    throw new AccountError("email-in-use"); // two requests at the same moment
  }
  audit(id, "register");
  sendVerification(id, origin);
  return { id, name };
}

export async function signIn(input: { email: unknown; password: unknown }, ip: string): Promise<User> {
  on();
  const email = cleanEmail(input.email);
  const key = "login|" + hash(email);
  if (limited("login-ip|" + ip, 30, 15 * MIN) || limited(key, 5, 15 * MIN)) throw new AccountError("too-many");
  const u = byEmail(email);
  const ok = await checkPassword(String(input.password ?? "").slice(0, 200), u?.password_hash);
  if (!u || !ok || u.status !== "active") {
    audit(u?.id ?? null, "login-failed");
    throw new AccountError("bad-login");
  }
  clearLimit(key);
  audit(u.id, "login");
  return { id: u.id, name: u.name };
}

/** Always the same answer, so the page does not reveal which addresses have an account. */
export function forgot(emailInput: unknown, ip: string, origin: string) {
  on();
  if (!mailEnabled()) throw new AccountError("no-mail");
  const email = cleanEmail(emailInput);
  if (limited("forgot|" + hash(email), 3, 60 * MIN) || limited("forgot-ip|" + ip, 10, 60 * MIN)) return;
  const u = byEmail(email);
  if (!u || u.status !== "active") return;
  deliver(
    u.email,
    BRAND + ": new password",
    `${origin}/account/reset?token=${makeToken(u.id, "reset")}\n\nThis link works once, for 1 hour. If you did not ask for it, ignore this message.`,
  );
  audit(u.id, "reset-requested");
}

async function setPassword(id: string, password: string) {
  const value = await hashPassword(password);
  getDb().prepare("UPDATE users SET password_hash = ?, updated = ? WHERE id = ?").run(value, Date.now(), id);
  closeAllSessions(id); // every other browser has to sign in again
}

export async function reset(token: unknown, password: unknown): Promise<User> {
  on();
  const owner = tokenOwner(token, "reset");
  if (!owner) throw new AccountError("bad-link");
  const next = checkNew(password, owner.email); // a weak password must not use up the link
  if (!useToken(token)) throw new AccountError("bad-link");
  await setPassword(owner.id, next);
  clearLimit("login|" + hash(owner.email));
  audit(owner.id, "password-reset");
  return { id: owner.id, name: owner.name };
}

export function verifyEmail(token: unknown) {
  on();
  const owner = tokenOwner(token, "verify");
  if (!owner || !useToken(token)) throw new AccountError("bad-link");
  getDb().prepare("UPDATE users SET email_verified = ?, updated = ? WHERE id = ?").run(Date.now(), Date.now(), owner.id);
  audit(owner.id, "email-verified");
}

export function rename(id: string, name: unknown) {
  getDb().prepare("UPDATE users SET name = ?, updated = ? WHERE id = ?").run(cleanName(name), Date.now(), id);
}

export async function changePassword(id: string, current: unknown, next: unknown) {
  const u = account(id);
  if (!u) throw new AccountError("bad-login");
  if (limited("change|" + id, 5, 15 * MIN)) throw new AccountError("too-many");
  if (!(await checkPassword(String(current ?? "").slice(0, 200), u.password_hash))) throw new AccountError("bad-login");
  await setPassword(id, checkNew(next, u.email));
  audit(id, "password-changed");
}
