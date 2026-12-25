// Sign in with Google (Google Identity Services, popup mode): is this ID token real, for this website, and for this browser?
// Nothing here opens a session or touches an account; that is in accounts.ts. Rules and sources: docs/GOOGLE_SIGN_IN.md.
//  - Only the public client ID is used. There is no client secret, no access to Google data, no package and no Firebase.
//  - What the browser says about a person is never used. Name, address and picture come out of the token after its signature was checked.
//  - A token is never logged, stored or put into an error. An error carries a short reason, never a part of the token.
import { createHash, createPublicKey, randomBytes, verify, type JsonWebKeyInput, type KeyObject } from "node:crypto";
import { accountsEnabled } from "./auth.ts";
import { savePhoto } from "./avatars.ts";
import { limited } from "./limit.ts";

/** The website's public client ID, or "" when Google sign-in is off. Off unless ATC_GOOGLE_CLIENT_ID is set. */
export function googleClient() {
  const id = (process.env.ATC_GOOGLE_CLIENT_ID || "").trim();
  return accountsEnabled() && /^[\w-]+\.apps\.googleusercontent\.com$/.test(id) ? id : "";
}

/** What Google says about a person. `sub` is the person; the address can change and is never used to recognise someone. */
export type GooglePerson = { sub: string; email: string; name: string; picture: string; owns: boolean };

/** `reason` is for the owner's list of refused sign-ins. `away`: Google's keys could not be read, so nothing could be checked. */
export class GoogleError extends Error {
  reason: string;
  away: boolean;
  constructor(reason: string, away = false) {
    super("google: " + reason);
    this.reason = reason;
    this.away = away;
  }
}

// ---------- the browser that asked ----------

// The page has the hash of a random value that only this browser has (an HttpOnly cookie). Google signs that hash into the token. A token
// made for another browser or another page is therefore worthless here, and each one works once.
export const NONCE_COOKIE = "atc_google";
export const NONCE_MINUTES = 60;
const digest = (v: string) => createHash("sha256").update(v).digest("base64url");
/** The value kept by the browser and the one shown in the page. An earlier one is used again, so two open tabs both work. */
export function nonceFor(kept?: string) {
  const own = kept && /^[\w-]{43}$/.test(kept) ? kept : randomBytes(32).toString("base64url");
  return { own, shown: digest(own) };
}

// ---------- Google's public keys ----------

const CERTS = "https://www.googleapis.com/oauth2/v3/certs";
let keys = new Map<string, KeyObject>();
let until = 0; // Google says how long they may be kept
let read = 0;
let reading: Promise<void> | null = null;
async function readKeys() {
  const r = await fetch(CERTS, { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(5000) });
  if (!r.ok) throw Error("status " + r.status);
  const next = new Map<string, KeyObject>();
  for (const k of ((await r.json()) as { keys: (JsonWebKeyInput["key"] & { kid?: string; alg?: string; use?: string })[] }).keys) {
    if (k.kty !== "RSA" || !k.kid || (k.alg ?? "RS256") !== "RS256" || (k.use ?? "sig") !== "sig") continue;
    const key = createPublicKey({ key: k, format: "jwk" });
    if ((key.asymmetricKeyDetails?.modulusLength ?? 0) >= 2048) next.set(k.kid, key);
  }
  if (!next.size) throw Error("no keys");
  const age = Number(/max-age=(\d+)/.exec(r.headers.get("cache-control") || "")?.[1] ?? 3600);
  keys = next;
  read = Date.now();
  until = read + Math.min(Math.max(age, 60), 86400) * 1000;
}
/** The key a token names. A name that is not known yet makes the list be read again, at most once a minute. */
async function keyOf(kid: string) {
  if (Date.now() >= until || (!keys.has(kid) && Date.now() - read > 60e3))
    await (reading ??= readKeys().finally(() => (reading = null))).catch(() => {
      if (Date.now() >= until) throw new GoogleError("keys", true); // old keys are not used longer than Google allows
    });
  return keys.get(kid);
}

// ---------- the token ----------

const part = (text: string) => {
  const v = JSON.parse(Buffer.from(text, "base64url").toString("utf8"));
  if (!v || typeof v !== "object" || Array.isArray(v)) throw Error();
  return v as Record<string, unknown>;
};
const ISSUERS: unknown[] = ["https://accounts.google.com", "accounts.google.com"];
const SKEW = 300; // seconds this PC's clock may be behind Google's; an expired token gets nothing extra

/** The person in an ID token, or a GoogleError. `own` is the value of the browser's cookie. */
export async function readIdToken(token: unknown, own: string | undefined): Promise<GooglePerson> {
  const client = googleClient();
  if (!client) throw new GoogleError("off", true);
  const m = typeof token === "string" && token.length <= 6000 ? /^([\w-]+)\.([\w-]+)\.([\w-]+)$/.exec(token) : null;
  if (!m) throw new GoogleError("format");
  let head, claims;
  try {
    head = part(m[1]);
    claims = part(m[2]);
  } catch {
    throw new GoogleError("format");
  }
  // The method is fixed here and never taken from the token: "none", or a public key used as a password, gets nowhere.
  if (head.alg !== "RS256" || typeof head.kid !== "string" || "crit" in head) throw new GoogleError("algorithm");
  const key = await keyOf(head.kid);
  if (!key || !verify("RSA-SHA256", Buffer.from(m[1] + "." + m[2]), key, Buffer.from(m[3], "base64url"))) throw new GoogleError("signature");

  const now = Date.now() / 1000;
  const { iss, aud, azp, exp, iat, nbf, nonce, sub, email, name, picture, hd } = claims;
  if (!ISSUERS.includes(iss)) throw new GoogleError("issuer");
  if (aud !== client || (azp !== undefined && azp !== client)) throw new GoogleError("audience");
  if (typeof exp !== "number" || exp <= now) throw new GoogleError("expired");
  if (typeof iat !== "number" || iat > now + SKEW || (nbf !== undefined && !(typeof nbf === "number" && nbf <= now + SKEW))) throw new GoogleError("too-early");
  const shown = own && /^[\w-]{43}$/.test(own) ? digest(own) : null;
  if (!shown || nonce !== shown) throw new GoogleError("nonce");
  if (typeof sub !== "string" || !/^[\x21-\x7e]{1,255}$/.test(sub) || typeof email !== "string") throw new GoogleError("claims");
  if (limited("google-token|" + shown, 1, 2 * 3600e3)) throw new GoogleError("used");
  if (claims.email_verified !== true) throw new GoogleError("unverified");
  const address = email.trim().toLowerCase();
  return {
    sub,
    email: address,
    name: typeof name === "string" ? name : "",
    picture: typeof picture === "string" ? picture : "",
    // Google speaks for its own mailboxes. Any other address was checked once, and may belong to someone else by now.
    owns: address.endsWith("@gmail.com") || (typeof hd === "string" && hd !== ""),
  };
}

// ---------- the picture ----------

const PICTURE = /^https:\/\/lh[3-6]\.googleusercontent\.com\/[\w\-./=]{1,1000}$/;
const PICTURE_MAX = 1024 * 1024;
/** Copies the person's Google picture into their profile, through the same cleaning as an uploaded photo. Without one it stays the first letter. */
export async function importPicture(user: string, address: string) {
  if (!PICTURE.test(address)) return false;
  try {
    const r = await fetch(address.replace(/=s\d+(-c)?$/, "=s256-c"), { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(4000), headers: { Accept: "image/webp,image/png,image/jpeg" } });
    if (!r.ok || !r.body || !/^image\/(jpeg|png|webp)\b/.test(r.headers.get("content-type") || "")) throw Error();
    const parts: Uint8Array[] = [];
    let size = 0;
    for await (const p of r.body as unknown as AsyncIterable<Uint8Array>) {
      if ((size += p.length) > PICTURE_MAX) throw Error(); // leaving the loop also ends the download
      parts.push(p);
    }
    await savePhoto(user, Buffer.concat(parts));
    return true;
  } catch {
    return false; // a picture is never a reason to refuse somebody
  }
}
