// SIMULATED Google for the tests: a key pair made for one run, tokens signed with it, and a server that gets "Google's" public keys and
// pictures from this file instead of the internet. A test that passes with it is no proof of a sign-in with the real Google.
// The website itself has no switch for this: the server of a test loads this file first (NODE_OPTIONS --import), which answers two addresses.
import { createHash, generateKeyPairSync, randomUUID, sign, type KeyObject } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

export const CLIENT = "000000000000-simulated.apps.googleusercontent.com";
const b64 = (v: unknown) => Buffer.from(typeof v === "string" ? v : JSON.stringify(v)).toString("base64url");
/** What the page shows for the value in the browser's cookie. */
type Someone = { sub: string; email: string; name: string; picture?: string };
type Changes = { claims?: object; head?: object; key?: KeyObject };
export const nonceOf = (own: string) => createHash("sha256").update(own).digest("base64url");

/** A pretended Google with its files in `dir`. `rotate` changes the key, `away` makes it unreachable. */
export function fakeGoogle(dir: string) {
  const file = path.join(dir, "google.json");
  let kid = "";
  let pair = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const state = { keys: [] as object[], pictures: {} as Record<string, { type: string; data: string; status?: number }>, away: false, maxAge: 3600 };
  const save = () => writeFileSync(file, JSON.stringify(state));
  const rotate = () => {
    kid = "simulated-" + randomUUID().slice(0, 8);
    pair = generateKeyPairSync("rsa", { modulusLength: 2048 });
    state.keys = [{ ...pair.publicKey.export({ format: "jwk" }), kid, alg: "RS256", use: "sig" }];
    save();
  };
  rotate();
  const claims = (person: Someone, nonce: string, more = {}) => {
    const t = Math.floor(Date.now() / 1000);
    return { iss: "https://accounts.google.com", azp: CLIENT, aud: CLIENT, sub: person.sub, email: person.email, email_verified: true, nonce, nbf: t - 300, name: person.name, picture: person.picture, iat: t, exp: t + 3600, jti: randomUUID(), ...more };
  };
  const token = (person: Someone, nonce: string, { claims: more, head, key = pair.privateKey }: Changes = {}) => {
    const text = b64({ alg: "RS256", kid, typ: "JWT", ...head }) + "." + b64(claims(person, nonce, more));
    return text + "." + sign("RSA-SHA256", Buffer.from(text), key).toString("base64url");
  };
  return {
    token,
    rotate,
    key: () => pair,
    set: (more: Partial<typeof state>) => (Object.assign(state, more), save()),
    env: { ATC_GOOGLE_CLIENT_ID: CLIENT, ATC_TEST_GOOGLE: file, NODE_OPTIONS: "--import " + new URL(import.meta.url).href },
  };
}

// ---------- in the server of a test ----------

if (process.env.ATC_TEST_GOOGLE && existsSync(process.env.ATC_TEST_GOOGLE)) {
  const real = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const url = input instanceof Request ? input.url : String(input);
    if (!/^https:\/\/(www\.googleapis\.com\/oauth2|lh\d\.googleusercontent\.com)\//.test(url)) return real(input, init);
    const s = JSON.parse(readFileSync(process.env.ATC_TEST_GOOGLE!, "utf8"));
    if (s.away) throw Error("SIMULATED: Google cannot be reached");
    if (url === "https://www.googleapis.com/oauth2/v3/certs") return Response.json({ keys: s.keys }, { headers: { "Cache-Control": `public, max-age=${s.maxAge}, must-revalidate` } });
    const p = s.pictures[url];
    return p ? new Response(Buffer.from(p.data, "base64"), { status: p.status ?? 200, headers: { "Content-Type": p.type } }) : new Response("", { status: 404 });
  };
}
