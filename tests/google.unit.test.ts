// Google's ID token and the rules behind it, without a server. SIMULATED: the tokens are signed with a key made here, never by Google.
import assert from "node:assert/strict";
import { createHmac, generateKeyPairSync } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { CLIENT, fakeGoogle, nonceOf } from "./google-fixture.ts";

const dir = mkdtempSync(path.join(tmpdir(), "atc-google-unit-"));
process.env.ATC_DB_FILE = path.join(dir, "test.db");
process.env.ATC_ACCOUNTS = "1";
process.env.ATC_GOOGLE_CLIENT_ID = CLIENT;
const google = fakeGoogle(dir);
const state = () => JSON.parse(readFileSync(path.join(dir, "google.json"), "utf8"));

let calls: string[] = [];
let answer: (url: string) => Response | Promise<Response> = () => Response.json({ keys: state().keys }, { headers: { "Cache-Control": "max-age=3600" } });
globalThis.fetch = (async (input: unknown) => (calls.push(String(input)), answer(String(input)))) as typeof fetch;

const { getDb } = await import("../lib/server/db.ts");
const { googleClient, GoogleError, importPicture, nonceFor, readIdToken } = await import("../lib/server/google.ts");
const { avatarOf } = await import("../lib/server/avatars.ts");
after(() => {
  getDb().close();
  rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
});

const ANA = { sub: "100000000000000000001", email: "Ana@Gmail.com", name: "Ana", picture: "https://lh3.googleusercontent.com/a/x=s96-c" };
const fresh = () => nonceFor().own;
const reason = async (token: unknown, own?: string) => {
  try {
    await readIdToken(token, own);
    return "accepted";
  } catch (e) {
    assert.ok(e instanceof GoogleError);
    if (typeof token === "string" && token.length > 40) assert.ok(!String(e.stack).includes(token.slice(0, 40)), "a token is never in an error");
    return e.reason;
  }
};

test("a good token: the person comes out of it, and it works once", async () => {
  const own = fresh();
  const token = google.token(ANA, nonceOf(own));
  assert.deepEqual(await readIdToken(token, own), { sub: ANA.sub, email: "ana@gmail.com", name: "Ana", picture: ANA.picture, owns: true });
  assert.equal(await reason(token, own), "used");
  assert.deepEqual(calls, ["https://www.googleapis.com/oauth2/v3/certs"], "the keys are read once and kept");
});

test("signature, method, audience, issuer, time and nonce: every wrong one is refused", async () => {
  const other = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const now = Math.floor(Date.now() / 1000);
  const bad = async (options: object, nonce?: string) => {
    const own = fresh();
    return reason(google.token(ANA, nonce ?? nonceOf(own), options), own);
  };
  assert.equal(await bad({ key: other.privateKey }), "signature", "signed by somebody else");
  assert.equal(await bad({ claims: { aud: "111111111111-other.apps.googleusercontent.com" } }), "audience");
  assert.equal(await bad({ claims: { aud: [CLIENT] } }), "audience");
  assert.equal(await bad({ claims: { azp: "111111111111-other.apps.googleusercontent.com" } }), "audience");
  assert.equal(await bad({ claims: { iss: "https://accounts.google.com.evil.example" } }), "issuer");
  assert.equal(await bad({ claims: { iss: undefined } }), "issuer");
  assert.equal(await bad({ claims: { exp: now - 1 } }), "expired");
  assert.equal(await bad({ claims: { exp: now } }), "expired", "worthless from that second on");
  assert.equal(await bad({ claims: { exp: String(now + 3600) } }), "expired");
  assert.equal(await bad({ claims: { iat: now + 900, nbf: now + 900 } }), "too-early");
  assert.equal(await bad({ claims: { iat: undefined } }), "too-early");
  assert.equal(await bad({}, nonceOf(fresh())), "nonce", "made for another browser");
  assert.equal(await bad({ claims: { nonce: undefined } }), "nonce");
  assert.equal(await bad({ claims: { sub: 5 } }), "claims");
  assert.equal(await bad({ claims: { sub: "" } }), "claims");
  assert.equal(await bad({ claims: { email: undefined } }), "claims");
  for (const v of [false, undefined, "false", 1]) assert.equal(await bad({ claims: { email_verified: v } }), "unverified");
  assert.equal(await bad({ claims: { iss: "accounts.google.com" } }), "accepted", "Google's other spelling");
  const own = fresh();
  assert.equal(await reason(google.token(ANA, nonceOf(own)), undefined), "nonce", "a browser without the cookie");
  assert.equal(await reason(google.token(ANA, own), own), "nonce", "the value of the cookie itself is not the nonce");
});

test("a token cannot choose how it is checked, and a changed one is refused", async () => {
  const own = fresh();
  const token = google.token(ANA, nonceOf(own));
  const [head, body, mark] = token.split(".");
  const b64 = (v: unknown) => Buffer.from(JSON.stringify(v)).toString("base64url");
  const kid = state().keys[0].kid;
  assert.equal(await reason(`${b64({ alg: "none", kid })}.${body}.`, own), "format");
  assert.equal(await reason(`${b64({ alg: "none", kid })}.${body}.${mark}`, own), "algorithm");
  // The classic trick: the public key, which everybody has, used as the password of a symmetric signature.
  const text = `${b64({ alg: "HS256", kid })}.${body}`;
  const pem = google.key().publicKey.export({ type: "spki", format: "pem" });
  assert.equal(await reason(`${text}.${createHmac("sha256", pem).update(text).digest("base64url")}`, own), "algorithm");
  assert.equal(await reason(google.token(ANA, nonceOf(own), { head: { crit: ["exp"] } }), own), "algorithm");
  const changed = { ...JSON.parse(Buffer.from(body, "base64url").toString()), email: "victim@gmail.com" };
  assert.equal(await reason(`${head}.${b64(changed)}.${mark}`, own), "signature");
  for (const t of [undefined, null, 5, "", "a.b", "a.b.c", "a.b.c.d", "é.é.é", `${b64([])}.${b64([])}.x`, "x".repeat(7000), token + "\n"]) assert.equal(await reason(t, own), "format", String(t).slice(0, 20));
  assert.equal(await reason(token, own), "accepted", "all these tries did not use up the real one");
});

test("Google speaks for its own mailboxes and company accounts only", async () => {
  const owns = async (email: string, more = {}) => {
    const own = fresh();
    return (await readIdToken(google.token({ ...ANA, email }, nonceOf(own), { claims: more }), own)).owns;
  };
  assert.equal(await owns("ana@gmail.com"), true);
  assert.equal(await owns("ana@company.example", { hd: "company.example" }), true);
  assert.equal(await owns("ana@yahoo.example"), false);
  assert.equal(await owns("ana@notgmail.com"), false);
  assert.equal(await owns("ana@gmail.com.evil.example"), false);
});

test("Google's keys: a new one is found, and without the keys nobody gets in", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.now() });
  const old = google.key().privateKey;
  google.rotate();
  calls = [];
  const own = fresh();
  assert.equal(await reason(google.token(ANA, nonceOf(own)), own), "signature", "read less than a minute ago: strange names do not make the server ask again and again");
  assert.equal(calls.length, 0);
  t.mock.timers.tick(61e3);
  assert.equal(await reason(google.token(ANA, nonceOf(own)), own), "accepted");
  assert.equal(calls.length, 1);
  assert.equal(await reason(google.token(ANA, nonceOf(own), { key: old }), own), "signature");
  // Kept for as long as Google says; after that they are not trusted any more, whatever happens.
  const before = answer;
  answer = () => Promise.reject(Error("offline"));
  const second = fresh();
  assert.equal(await reason(google.token(ANA, nonceOf(second)), second), "accepted", "still inside the hour");
  t.mock.timers.tick(3600e3);
  const third = fresh();
  const error = await readIdToken(google.token(ANA, nonceOf(third)), third).catch((e) => e);
  assert.deepEqual([error.reason, error.away], ["keys", true]);
  for (const wrong of [() => new Response("", { status: 500 }), () => Response.json({ keys: [] }), () => new Response("<html>")]) {
    answer = wrong;
    assert.equal(await reason(google.token(ANA, nonceOf(third)), third), "keys");
  }
  answer = before;
  assert.equal(await reason(google.token(ANA, nonceOf(third)), third), "accepted", "back again");
});

test("off unless it is set up: no client ID, a wrong one, or no website accounts", async () => {
  assert.equal(googleClient(), CLIENT);
  for (const [name, value] of [["ATC_GOOGLE_CLIENT_ID", ""], ["ATC_GOOGLE_CLIENT_ID", '"><script>'], ["ATC_ACCOUNTS", "0"]]) {
    const before = process.env[name];
    process.env[name] = value;
    assert.equal(googleClient(), "");
    const own = fresh();
    assert.equal(await reason(google.token(ANA, nonceOf(own)), own), "off");
    process.env[name] = before;
  }
});

test("the nonce: a new one is random, a good one is kept for the second tab, anything else is replaced", () => {
  const a = nonceFor();
  assert.match(a.own, /^[\w-]{43}$/);
  assert.notEqual(a.own, nonceFor().own);
  assert.deepEqual(nonceFor(a.own), a);
  assert.equal(a.shown, nonceOf(a.own));
  for (const wrong of ["", "short", a.own + "x", '"><script>']) assert.notEqual(nonceFor(wrong).own, wrong);
});

test("the picture: only from Google's picture servers, only a real picture, and never too large", async () => {
  const { default: sharp } = await import("sharp");
  const before = answer;
  const png = await sharp({ create: { width: 256, height: 256, channels: 3, background: "#336699" } }).png().toBuffer();
  const says = (data: BodyInit, type = "image/png", status = 200) => (answer = () => new Response(data, { status, headers: { "Content-Type": type } }));
  says(new Uint8Array(png));
  calls = [];
  for (const url of ["", "http://lh3.googleusercontent.com/a/x", "https://lh3.googleusercontent.com.evil.example/a", "https://lh3.googleusercontent.com:8443/a", "https://evil@lh3.googleusercontent.com/a", "https://127.0.0.1/a", "https://lh3.googleusercontent.com/a?u=https://evil.example", "https://drive.google.com/a", "file:///c:/windows/win.ini"])
    assert.equal(await importPicture("user-pic", url), false, url);
  assert.deepEqual(calls, [], "none of them was even asked for");
  assert.equal(await importPicture("user-pic", ANA.picture), true);
  assert.deepEqual(calls, ["https://lh3.googleusercontent.com/a/x=s256-c"]);
  assert.equal(avatarOf("user-pic").kind, "photo");
  for (const [data, type, status] of [["<svg/>", "image/svg+xml", 200], ["<html>", "text/html", 200], ["no picture at all", "image/png", 200], [new Uint8Array(png), "image/png", 404], [new Uint8Array(1024 * 1024 + 1), "image/png", 200]] as const) {
    says(data as BodyInit, type, status);
    assert.equal(await importPicture("user-none", ANA.picture), false, type);
  }
  answer = () => Promise.reject(Error("offline"));
  assert.equal(await importPicture("user-none", ANA.picture), false);
  assert.equal(avatarOf("user-none").kind, "initials");
  answer = before;
});
