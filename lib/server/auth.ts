// Session handling. The published site uses "Sign in with ChatGPT", which is not available
// to a local copy. This reproduction offers a clearly marked LOCAL TEST MODE instead:
//  - enabled automatically in `next dev`, or with ATC_LOCAL_AUTH=1;
//  - in a production build without ATC_LOCAL_AUTH=1 sign-in is off and every write is refused.
// With ATC_ACCOUNTS=1 members register with an email and password (accounts.ts); their cookie is a random token.
// The broker publisher is ATC_OWNER_ID, or the local test owner in local test mode.
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { getDb } from "./db.ts";

export const COOKIE = "atc_session";
export const LOCAL_OWNER = "local-owner";
export type User = { id: string; name: string };

export function localAuthEnabled() {
  return process.env.ATC_LOCAL_AUTH === "1" || (process.env.NODE_ENV !== "production" && process.env.ATC_LOCAL_AUTH !== "0");
}

/** Invited pilot members with a private access code (scripts/pilot-user.mjs). Off unless ATC_PILOT_AUTH=1. */
export function pilotAuthEnabled() {
  return process.env.ATC_PILOT_AUTH === "1";
}
/** Website accounts with email and password (accounts.ts). Off unless ATC_ACCOUNTS=1. */
export function accountsEnabled() {
  return process.env.ATC_ACCOUNTS === "1";
}
/** The name under which a browser keeps one person's own things apart from another's. It does not show who the person is. */
export const workspaceOf = (user: User | null) => (user ? createHash("sha256").update("workspace:" + user.id).digest("hex").slice(0, 20) : "guest");
export const SESSION_DAYS = 7;
export const codeHash = (code: string) => createHash("sha256").update(code.trim()).digest("hex");

/** The member who owns this access code. Codes carry 160 random bits and only their hash is stored. */
export function pilotByCode(code: string): User | null {
  if (!pilotAuthEnabled() || !/^ATM-[A-Za-z0-9_-]{27}$/.test(code.trim())) return null;
  const r = getDb().prepare("SELECT id, name FROM pilot_users WHERE code_hash = ? AND revoked IS NULL").get(codeHash(code)) as User | undefined;
  return r ? { id: r.id, name: r.name } : null;
}
const pilotActive = (id: string) => !!getDb().prepare("SELECT 1 FROM pilot_users WHERE id = ? AND revoked IS NULL").get(id);

/** May this member's MT5 session go on? Checked between requests, when there is no cookie to look at. */
export function memberActive(id: string) {
  if (id.startsWith("pilot-")) return pilotAuthEnabled() && pilotActive(id);
  if (id.startsWith("user-")) return accountsEnabled() && !!getDb().prepare("SELECT 1 FROM users WHERE id = ? AND status = 'active'").get(id);
  return localAuthEnabled();
}

let secret: Buffer | null = null;
function key(): Buffer {
  if (secret) return secret;
  if (process.env.ATC_SESSION_SECRET && process.env.ATC_SESSION_SECRET.length >= 32) return (secret = Buffer.from(process.env.ATC_SESSION_SECRET));
  // A random per-install secret, kept outside Git in data/.
  const file = path.join(process.cwd(), "data", "session-secret");
  if (!existsSync(file)) {
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, randomBytes(32).toString("hex"), { mode: 0o600 });
  }
  return (secret = Buffer.from(readFileSync(file, "utf8").trim()));
}

const sign = (data: string) => createHmac("sha256", key()).update(data).digest("base64url");

export function makeSession(user: User, days = 7) {
  const data = Buffer.from(JSON.stringify({ ...user, exp: Date.now() + days * 864e5 })).toString("base64url");
  return data + "." + sign(data);
}

function accountSession(token: string): User | null {
  if (!accountsEnabled() || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const id = createHash("sha256").update(token).digest("hex");
  const t = Date.now();
  const r = getDb()
    .prepare("SELECT u.id, u.name, s.seen FROM user_sessions s JOIN users u ON u.id = s.user WHERE s.id = ? AND s.expires > ? AND u.status = 'active'")
    .get(id, t) as { id: string; name: string; seen: number } | undefined;
  if (!r) return null;
  if (t - r.seen > 600e3) getDb().prepare("UPDATE user_sessions SET seen = ? WHERE id = ?").run(t, id);
  return { id: r.id, name: r.name };
}

export function readSession(cookie: string | undefined): User | null {
  if (cookie?.startsWith("s.")) return accountSession(cookie.slice(2));
  if (!cookie || !(localAuthEnabled() || pilotAuthEnabled())) return null;
  const [data, mac] = cookie.split(".");
  if (!data || !mac) return null;
  const expected = Buffer.from(sign(data));
  const given = Buffer.from(mac);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const s = JSON.parse(Buffer.from(data, "base64url").toString());
    if (typeof s.id !== "string" || s.id.startsWith("user-") || typeof s.exp !== "number" || s.exp < Date.now()) return null;
    // A pilot session ends as soon as the member is revoked; a local test session only works in local test mode.
    if (s.id.startsWith("pilot-") ? !pilotAuthEnabled() || !pilotActive(s.id) : !localAuthEnabled()) return null;
    return { id: s.id, name: String(s.name || "") };
  } catch {
    return null;
  }
}

export function cookieFrom(req: Request, name = COOKIE): string | undefined {
  const m = (req.headers.get("cookie") || "").split(/;\s*/).find((c) => c.startsWith(name + "="));
  try {
    return m && decodeURIComponent(m.slice(name.length + 1));
  } catch {
    return undefined; // a damaged cookie is the same as no session
  }
}
export const userFrom = (req: Request): User | null => readSession(cookieFrom(req));

/** Is this website reached over HTTPS? The proxy in front of it ends the HTTPS, so the address of the request alone does not say it. */
export const overHttps = (req: Request) => new URL(req.url).protocol === "https:" || (!localAuthEnabled() && /^https:/.test(process.env.ATC_MT5_PUBLIC_ORIGIN || ""));
/** A Set-Cookie value that no script can read. An empty value removes the cookie. */
export const privateCookie = (req: Request, name: string, value: string, seconds: number, path = "/") =>
  `${name}=${encodeURIComponent(value)}; Path=${path}; HttpOnly; SameSite=Lax; Max-Age=${value ? seconds : 0}${overHttps(req) ? "; Secure" : ""}`;
/** Set-Cookie value for a new session, or for signing out when the value is empty. */
export const sessionCookie = (req: Request, value: string) => privateCookie(req, COOKIE, value, SESSION_DAYS * 86400);

function isOwner(user: User | null) {
  if (!user) return false;
  const owner = process.env.ATC_OWNER_ID || (localAuthEnabled() ? LOCAL_OWNER : "");
  return !!owner && user.id === owner;
}

/** The two website roles are ADMIN and USER (stored as 'admin' and 'member'); a guest has no account and no role.
 *  Admin: the configured site owner, and accounts the owner made admin on this PC with scripts/account.mjs. No page of the
 *  website can give the role. It says nothing about MT5: an admin gets no real-money account from it. */
export function isAdmin(user: User | null) {
  if (!user) return false;
  return isOwner(user) || (user.id.startsWith("user-") && accountsEnabled() && !!getDb().prepare("SELECT 1 FROM users WHERE id = ? AND role = 'admin' AND status = 'active'").get(user.id));
}

/** A plain HTML form. Browsers say where a form came from; when nothing says so, it is refused. */
export function formFromHere(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return req.headers.get("sec-fetch-site") === "same-origin";
  return URL.canParse(origin) && new URL(origin).host === (req.headers.get("x-forwarded-host") || req.headers.get("host"));
}

/** Writes need the custom header (forces a CORS preflight) and, when sent, a same-origin Origin. */
export function sameOrigin(req: Request, header: string) {
  if (req.headers.get("x-angkor") !== header) return false;
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === (req.headers.get("x-forwarded-host") || req.headers.get("host"));
  } catch {
    return false;
  }
}

/** Only same-site relative return paths such as "/#brokers". Browsers drop tabs and line ends from an address, so "/<tab>/other.site" would be "//other.site". */
export function safeReturn(v: string | null) {
  return v && v.startsWith("/") && !v.startsWith("//") && !/[\\\p{Cc}]/u.test(v) ? v : "/";
}
