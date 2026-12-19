// Session handling. The published site uses "Sign in with ChatGPT", which is not available
// to a local copy. This reproduction offers a clearly marked LOCAL TEST MODE instead:
//  - enabled automatically in `next dev`, or with ATC_LOCAL_AUTH=1;
//  - in a production build without ATC_LOCAL_AUTH=1 sign-in is off and every write is refused.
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
export const codeHash = (code: string) => createHash("sha256").update(code.trim()).digest("hex");

/** The member who owns this access code. Codes carry 160 random bits and only their hash is stored. */
export function pilotByCode(code: string): User | null {
  if (!pilotAuthEnabled() || !/^ATM-[A-Za-z0-9_-]{27}$/.test(code.trim())) return null;
  const r = getDb().prepare("SELECT id, name FROM pilot_users WHERE code_hash = ? AND revoked IS NULL").get(codeHash(code)) as User | undefined;
  return r ? { id: r.id, name: r.name } : null;
}
const pilotActive = (id: string) => !!getDb().prepare("SELECT 1 FROM pilot_users WHERE id = ? AND revoked IS NULL").get(id);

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

export function readSession(cookie: string | undefined): User | null {
  if (!cookie || !(localAuthEnabled() || pilotAuthEnabled())) return null;
  const [data, mac] = cookie.split(".");
  if (!data || !mac) return null;
  const expected = Buffer.from(sign(data));
  const given = Buffer.from(mac);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const s = JSON.parse(Buffer.from(data, "base64url").toString());
    if (typeof s.id !== "string" || typeof s.exp !== "number" || s.exp < Date.now()) return null;
    // A pilot session ends as soon as the member is revoked; a local test session only works in local test mode.
    if (s.id.startsWith("pilot-") ? !pilotAuthEnabled() || !pilotActive(s.id) : !localAuthEnabled()) return null;
    return { id: s.id, name: String(s.name || "") };
  } catch {
    return null;
  }
}

export function userFrom(req: Request): User | null {
  const raw = req.headers.get("cookie") || "";
  const m = raw.split(/;\s*/).find((c) => c.startsWith(COOKIE + "="));
  return readSession(m ? decodeURIComponent(m.slice(COOKIE.length + 1)) : undefined);
}

export function isOwner(user: User | null) {
  if (!user) return false;
  const owner = process.env.ATC_OWNER_ID || (localAuthEnabled() ? LOCAL_OWNER : "");
  return !!owner && user.id === owner;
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

/** Only same-site relative return paths such as "/#brokers". */
export function safeReturn(v: string | null) {
  return v && v.startsWith("/") && !v.startsWith("//") && !v.includes("\\") ? v : "/";
}
