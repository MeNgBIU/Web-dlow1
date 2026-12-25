// Sign in with Google on the server: new and returning people, connecting an existing account, refused tokens, admins, sessions.
// `next start` with its own temporary database and a SIMULATED Google (google-fixture.ts): no real Google account is used, and passing is
// no proof of a sign-in with the real Google. All people here are invented. Run: npm run build && npm run test:google
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { generateKeyPairSync } from "node:crypto";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { after, before, test } from "node:test";
import sharp from "sharp";
import { CLIENT, fakeGoogle } from "./google-fixture.ts";

const ROOT = path.resolve(import.meta.dirname, "..");
const PORT = await new Promise((ok) => { const s = createServer().listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => ok(port)); }); });
const BASE = "http://127.0.0.1:" + PORT;
const PASS = "correct-horse-7-staple";
const dir = mkdtempSync(path.join(tmpdir(), "atc-google-"));
const file = path.join(dir, "test.db");
const outbox = path.join(dir, "outbox");
const google = fakeGoogle(dir);
const sent = []; // every token that was made: none of them may be found anywhere afterwards
let server, db, log = "";

async function start(more = {}) {
  server = spawn(process.execPath, [path.join(ROOT, "node_modules/next/dist/bin/next"), "start", "-p", String(PORT), "-H", "127.0.0.1"], {
    cwd: ROOT,
    env: { ...process.env, ...google.env, ATC_DB_FILE: file, ATC_LOCAL_AUTH: "0", ATC_PILOT_AUTH: "", ATC_ACCOUNTS: "1", ATC_MAIL_OUTBOX: outbox, ATC_SESSION_SECRET: "test-secret-".padEnd(40, "x"), ATC_OWNER_ID: "", ATC_MT5_SELFHOST: "1", ATC_MT5_WORKER_SECRET: "y".repeat(64), ATC_MT5_PUBLIC_ORIGIN: "", ATC_MT5_MODE: "", ATC_MT5_PILOTS_FILE: path.join(dir, "pilots.json"), ATC_MARKET_DIR: path.join(dir, "market"), ATC_METAAPI_ENABLED: "", ATC_ECON_OFFLINE: "1", ...more },
  });
  for (const out of [server.stdout, server.stderr]) out.on("data", (d) => (log += d));
  for (const end = Date.now() + 40000; !(await fetch(BASE + "/api/brokers").then((r) => r.ok, () => false)); await new Promise((r) => setTimeout(r, 150))) if (Date.now() > end || server.exitCode !== null) throw Error("server did not start: " + log);
}
const stop = () => new Promise((r) => (server.once("exit", r), server.kill()));
before(async () => {
  await start();
  db = new DatabaseSync(file);
});
after(async () => {
  db?.close();
  if (server) await stop();
  rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
});

let visits = 0;
/** A browser: it keeps its cookies and comes from an address of its own, so the limits of one test do not stop another. */
function browser() {
  const cookies = new Map();
  const address = "10.3." + Math.floor(++visits / 250) + "." + (visits % 250);
  const send = async (url, init = {}) => {
    const r = await fetch(BASE + url, { redirect: "manual", ...init, headers: { "X-Forwarded-For": address, Cookie: [...cookies].map(([k, v]) => k + "=" + v).join("; "), ...init.headers } });
    for (const c of r.headers.getSetCookie()) {
      const [, name, value] = /^([^=]+)=([^;]*)/.exec(c);
      /Max-Age=0\b/.test(c) ? cookies.delete(name) : cookies.set(name, value);
    }
    return r;
  };
  const post = (url, fields = {}, headers = {}) => send(url, { method: "POST", headers: { Origin: BASE, "Content-Type": "application/x-www-form-urlencoded", ...headers }, body: new URLSearchParams(fields) });
  const page = async (url = "/account/login") => (await send(url)).text();
  /** Opens the sign-in page, lets the simulated Google sign for its nonce, and sends the answer like the page does. */
  const withGoogle = async (person, { options, fields, headers, at } = {}) => {
    const nonce = /data-nonce="([\w-]{43})"/.exec(await page(at))?.[1];
    assert.ok(nonce, "the page has Google's button (nobody is signed in)");
    const credential = google.token(person, nonce, options);
    sent.push(credential);
    return post("/account/google", { credential, ...fields }, headers);
  };
  return { cookies, send, post, page, withGoogle, me: async () => (await (await send("/api/account")).json()) };
}
const row = (email) => db.prepare("SELECT * FROM users WHERE email = ?").get(email);
const count = (table) => db.prepare("SELECT COUNT(*) AS n FROM " + table).get().n;
const events = (user, action) => db.prepare("SELECT target FROM audit_events WHERE user IS ? AND action = ? ORDER BY id").all(user, action).map((e) => e.target);
const mails = (to) => (existsSync(outbox) ? readdirSync(outbox).map((f) => readFileSync(path.join(outbox, f), "utf8")).filter((m) => m.includes("To: " + to)) : []);
const owner = (...args) => spawnSync(process.execPath, [path.join(ROOT, "scripts/account.mjs"), ...args], { env: { ...process.env, ATC_DB_FILE: file }, encoding: "utf8" });
const plain = (text) => text.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const register = async (b, email, name) => assert.equal((await b.post("/account/register", { email, name, password: PASS, confirm: PASS })).status, 303);

const ANA = { sub: "900000000000000000001", email: "Ana.Test@gmail.com", name: "Ana Test", picture: "https://lh3.googleusercontent.com/a/ana=s96-c" };
const BEN = { sub: "900000000000000000002", email: "ben.test@gmail.com", name: "Ben Test", picture: "" };
const CARA = { sub: "900000000000000000003", email: "cara@mail.example", name: "Cara", picture: "" };
const ana = browser();

test("a new person: account, name, address and picture from Google; a normal user, signed in, back on the page before", async () => {
  google.set({ pictures: { "https://lh3.googleusercontent.com/a/ana=s256-c": { type: "image/png", data: (await sharp({ create: { width: 256, height: 256, channels: 3, background: "#aa3366" } }).png().toBuffer()).toString("base64") } } });
  // What the browser adds by itself, and a role inside the token, count for nothing.
  const r = await ana.withGoogle(ANA, { at: "/account/register", options: { claims: { role: "admin", is_admin: true } }, fields: { return_to: "/#calendar", role: "admin", email: "someone@else.example", name: "Somebody", sub: "1", user: "x" } });
  assert.deepEqual([r.status, r.headers.get("location")], [303, "/#calendar"]);
  const session = r.headers.getSetCookie().find((c) => c.startsWith("atc_session="));
  assert.match(session, /^atc_session=s\.[\w-]{43}; Path=\/; HttpOnly; SameSite=Lax; Max-Age=604800$/, "the same kind of session as with a password");
  assert.ok(r.headers.getSetCookie().some((c) => /^atc_google=; .*Max-Age=0/.test(c)), "the nonce is used up");
  const u = row("ana.test@gmail.com");
  assert.deepEqual([u.name, u.role, u.status], ["Ana Test", "member", "active"]);
  assert.ok(u.email_verified > 0, "Google speaks for its own mailboxes");
  assert.deepEqual(mails("ana.test@gmail.com"), [], "so no letter is needed");
  const me = await ana.me();
  assert.deepEqual([me.person.name, me.person.email, me.person.role, me.person.avatar.kind, me.account], ["Ana Test", "ana.test@gmail.com", "USER", "photo", { verified: true, mail: true, sessions: 1, google: "only" }]);
  const photo = await ana.send("/api/account/avatar?v=" + me.person.avatar.v);
  const about = await sharp(Buffer.from(await photo.arrayBuffer())).metadata();
  assert.deepEqual([about.format, about.width, about.height], ["webp", 256, 256], "cleaned like an uploaded photo");
  assert.equal((await ana.send("/admin")).status, 403);
  assert.deepEqual(events(u.id, "register"), ["google"]);
  assert.deepEqual({ ...db.prepare("SELECT sub, user FROM user_google").get() }, { sub: ANA.sub, user: u.id });
});

test("the same person again: the same account by Google's `sub`, with everything they had, even when name, address and picture changed there", async () => {
  const u = row("ana.test@gmail.com");
  const t = Date.now();
  const ws = (await ana.me()).workspace;
  assert.equal((await ana.send("/api/account", { method: "POST", headers: { "Content-Type": "application/json", Origin: BASE, "X-Angkor": "account" }, body: JSON.stringify({ do: "name", name: "Ana at home", workspace: ws }) })).status, 200);
  // What belongs to a person: an MT5 account with history, a drawing, a setting, an entry of the P&L calendar.
  db.prepare("INSERT INTO broker_connections (id, user, provider, provider_account, transaction_id, broker, server, server_type, login_masked, currency, state, created, updated, ended, server_key) VALUES ('conn-ana', ?, 'self-hosted', 'conn-ana', 'x', 'Lirunex', 'FAKE-Demo', 'demo', '•••001', 'USD', 'verified', ?, ?, 'session-expired', 'fake')").run(u.id, t, t);
  db.prepare("INSERT INTO chart_drawings VALUES (?, 'Native:TEST', 'XAUUSD.x', 'd1', 1, 1, '{\"id\":\"d1\"}')").run(u.id);
  db.prepare("INSERT INTO user_settings VALUES (?, 'market:frames', '[\"M5\"]', ?)").run(u.id, t);
  db.prepare("INSERT INTO entries (user, id, kind, title, created, updated) VALUES (?, 'e1', 'pnl', 'mine', ?, ?)").run(u.id, t, t);
  const belongings = () => JSON.stringify(["broker_connections", "chart_drawings", "user_settings", "entries", "user_avatars"].map((x) => db.prepare(`SELECT * FROM ${x} WHERE user = ?`).all(u.id)));
  const had = belongings();
  const other = browser();
  const r = await other.withGoogle({ ...ANA, email: "ana.moved@gmail.com", name: "New Name", picture: "https://lh3.googleusercontent.com/a/new=s96-c" });
  assert.equal(r.status, 303);
  const me = await other.me();
  assert.deepEqual([me.person.name, me.person.email, me.account.sessions], ["Ana at home", "ana.test@gmail.com", 2]);
  assert.equal(me.workspace, ws, "the browser finds the charts and drawings of the same person");
  assert.equal(belongings(), had);
  assert.equal((await (await other.send("/api/mt5/accounts")).json()).accounts[0].id, "conn-ana");
  assert.equal(count("users"), 1);
  assert.deepEqual(events(u.id, "login"), ["google"]);
});

test("an account with a password: Google alone opens nothing; its password connects the two, and all data stays", async () => {
  const b = browser();
  await register(b, "ben.test@gmail.com", "Ben");
  await b.post("/account/logout");
  const before = row("ben.test@gmail.com");
  db.prepare("INSERT INTO entries (user, id, kind, title, created, updated) VALUES (?, 'e2', 'pnl', 'of Ben', 1, 1)").run(before.id);
  const r = await b.withGoogle(BEN, { fields: { return_to: "/#brokers" } });
  assert.deepEqual([r.status, r.headers.get("location")], [303, "/account/google?return_to=%2F%23brokers"]);
  assert.ok(!b.cookies.has("atc_session"), "nobody is signed in yet");
  assert.match(r.headers.getSetCookie().find((c) => c.startsWith("atc_google_ask=")), /Path=\/account\/google; HttpOnly; SameSite=Lax; Max-Age=600$/);
  const page = await b.page("/account/google?return_to=%2F%23brokers");
  assert.match(plain(page), /ben\.test@gmail\.com already has an account here/);
  assert.doesNotMatch(page, /accounts\.google\.com|name="email"/);
  assert.equal(count("user_google"), 1);
  for (const [password, status] of [["", 401], ["wrong-password-1", 401]]) {
    const no = await b.post("/account/google/connect", { password, return_to: "/#brokers", email: "ana.test@gmail.com", user: row("ana.test@gmail.com").id });
    assert.equal(no.status, status);
    assert.match(plain(await no.text()), /The password is not correct\./);
  }
  assert.ok(!b.cookies.has("atc_session"));
  // Another browser cannot finish it: the request is only in this one.
  assert.match(plain(await (await browser().post("/account/google/connect", { password: PASS })).text()), /That took too long/);
  assert.equal(count("user_google"), 1);
  const yes = await b.post("/account/google/connect", { password: PASS, return_to: "/#brokers" });
  assert.deepEqual([yes.status, yes.headers.get("location")], [303, "/#brokers"]);
  assert.ok(!b.cookies.has("atc_google_ask"));
  assert.deepEqual([(await b.me()).person.name, (await b.me()).account.google], ["Ben", "also"]);
  const u = row("ben.test@gmail.com");
  assert.ok(u.email_verified > 0, "Google confirmed exactly this address, and the password showed whose account it is");
  assert.deepEqual([u.id, u.role, u.password_hash], [before.id, "member", before.password_hash]);
  assert.equal(db.prepare("SELECT title FROM entries WHERE user = ?").get(u.id).title, "of Ben");
  assert.deepEqual(events(u.id, "google-linked"), [""]);
  assert.ok(mails("ben.test@gmail.com").some((m) => m.includes("Google sign-in connected")), "the owner of the mailbox hears about it");
  assert.equal(count("google_requests"), 0);
  // From now on both ways lead to the same account.
  const c = browser();
  assert.equal((await c.withGoogle(BEN)).headers.get("location"), "/");
  const d = browser();
  await d.post("/account/login", { email: "ben.test@gmail.com", password: PASS });
  assert.deepEqual([(await c.me()).workspace, (await d.me()).workspace], [(await b.me()).workspace, (await b.me()).workspace]);
  assert.equal(count("users"), 2);
});

test("no takeover: someone who registered another person's address first, a second Google account with the same address, a request that is too old", async () => {
  // The address was taken by a stranger with a password. Its real owner comes with Google: they do not land in the stranger's account.
  const stranger = browser();
  await register(stranger, "dara.test@gmail.com", "Stranger");
  const DARA = { sub: "900000000000000000004", email: "dara.test@gmail.com", name: "Dara" };
  const dara = browser();
  await dara.withGoogle(DARA);
  assert.ok(!dara.cookies.has("atc_session"));
  assert.equal(row("dara.test@gmail.com").email_verified, null);
  // With the letter for a new password the account becomes theirs, and the stranger is out.
  await dara.post("/account/forgot", { email: "dara.test@gmail.com" });
  const token = /reset\?token=(\S+)/.exec(mails("dara.test@gmail.com").find((m) => m.includes("/account/reset")))[1];
  await dara.post("/account/reset", { token, password: "my-own-phrase-55" });
  assert.equal((await stranger.send("/api/account")).status, 401);
  assert.equal((await dara.post("/account/google/connect", { password: "my-own-phrase-55" })).status, 303);
  // The same address with another `sub`, for example a company address that was given to a new person.
  const next = browser();
  const r = await next.withGoogle({ sub: "900000000000000000099", email: "dara.test@gmail.com", name: "New owner" });
  assert.equal(r.status, 403);
  assert.match(plain(await r.text()), /connected to another Google account/);
  assert.ok(!next.cookies.has("atc_session") && !next.cookies.has("atc_google_ask"));
  // Ten minutes, not longer; and a request ends when the account is disabled.
  const e = browser();
  await register(e, "eva.test@gmail.com", "Eva");
  await e.post("/account/logout");
  await e.withGoogle({ sub: "900000000000000000005", email: "eva.test@gmail.com", name: "Eva" });
  assert.equal((await e.send("/account/google")).status, 200);
  db.prepare("UPDATE google_requests SET expires = ?").run(Date.now() - 60e3);
  assert.equal((await e.send("/account/google")).headers.get("location"), "/account/login");
  const late = await e.post("/account/google/connect", { password: PASS });
  assert.equal(late.status, 400);
  assert.match(plain(await late.text()), /That took too long/);
  assert.ok(!e.cookies.has("atc_session"));
});

test("guessing a password is no easier here than on the sign-in page", async () => {
  const b = browser();
  await register(b, "finn.test@gmail.com", "Finn");
  await b.post("/account/logout");
  const FINN = { sub: "900000000000000000006", email: "finn.test@gmail.com", name: "Finn" };
  await b.withGoogle(FINN);
  for (let i = 0; i < 3; i++) assert.equal((await b.post("/account/google/connect", { password: "wrong-" + i })).status, 401);
  await b.withGoogle(FINN); // a new request does not bring new tries
  for (let i = 3; i < 5; i++) assert.equal((await b.post("/account/google/connect", { password: "wrong-" + i })).status, 401);
  assert.equal((await b.post("/account/google/connect", { password: PASS })).status, 429);
  assert.equal((await browser().post("/account/login", { email: "finn.test@gmail.com", password: PASS })).status, 429, "both pages count together");
});

test("tokens that are wrong, expired, from another page or used before: no session, no account, the form still works", async () => {
  const now = Math.floor(Date.now() / 1000);
  const NEW = { sub: "900000000000000000007", email: "gita.test@gmail.com", name: "Gita" };
  const users = count("users");
  const stranger = generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey;
  for (const [what, options, reason] of [
    ["signed by somebody else", { key: stranger }, "google-signature"],
    ["expired", { claims: { iat: now - 7200, nbf: now - 7200, exp: now - 3600 } }, "google-expired"],
    ["for another website", { claims: { aud: "111-other.apps.googleusercontent.com" } }, "google-audience"],
    ["not from Google", { claims: { iss: "https://evil.example" } }, "google-issuer"],
    ["for another page", { claims: { nonce: "x".repeat(43) } }, "google-nonce"],
    ["without a signature method", { head: { alg: "none" } }, "google-algorithm"],
  ]) {
    const b = browser();
    const r = await b.withGoogle(NEW, { options });
    assert.equal(r.status, 401, what);
    assert.ok(!b.cookies.has("atc_session"), what);
    const text = await r.text();
    assert.match(plain(text), /Google sign-in did not work\. Please try again\./, what);
    assert.match(text, /<form class="sign" method="post" action="\/account\/login">/);
    assert.equal(events(null, "login-failed").at(-1), reason, "the owner sees the kind of refusal, nothing of the token");
  }
  const no = await browser().withGoogle(NEW, { options: { claims: { email_verified: false } } });
  assert.equal(no.status, 403);
  assert.match(plain(await no.text()), /Google has not confirmed this email address yet/);
  // Another website sends a real token of its own (somebody would be signed in to an account that is not theirs).
  const b = browser();
  for (const headers of [{ Origin: "https://evil.example" }, { Origin: "null" }]) assert.equal((await b.withGoogle(NEW, { headers })).status, 403);
  // Without this browser's cookie, and twice.
  const nonce = /data-nonce="([\w-]{43})"/.exec(await b.page())[1];
  const credential = google.token(NEW, nonce);
  sent.push(credential);
  assert.equal((await browser().post("/account/google", { credential })).status, 401, "copied into another browser");
  assert.equal(count("users"), users, "nothing so far made an account");
  const kept = b.cookies.get("atc_google");
  assert.equal((await b.post("/account/google", { credential })).status, 303);
  await b.post("/account/logout");
  b.cookies.set("atc_google", kept);
  assert.equal((await b.post("/account/google", { credential })).status, 401, "it works once, even with its cookie");
  for (const fields of [{}, { credential: "" }, { credential: "a.b.c" }]) assert.equal((await browser().post("/account/google", fields)).status, 401);
  assert.equal((await b.post("/account/google", { credential: "x".repeat(9000) })).status, 413);
  assert.equal(count("users"), users + 1);
});

test("one person, one account: the address cannot be registered again, and two answers at the same moment make one account", async () => {
  const r = await browser().post("/account/register", { email: "ANA.test@gmail.com", name: "Again", password: PASS, confirm: PASS });
  assert.equal(r.status, 400);
  assert.match(plain(await r.text()), /This email already has an account/);
  const HUGO = { sub: "900000000000000000008", email: "hugo.test@gmail.com", name: "Hugo" };
  const both = await Promise.all([browser().withGoogle(HUGO), browser().withGoogle(HUGO), browser().withGoogle(HUGO)]);
  assert.ok(both.some((x) => x.status === 303) && both.every((x) => [303, 401].includes(x.status)));
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM users WHERE email = 'hugo.test@gmail.com'").get().n, 1);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM user_google WHERE sub = ?").get(HUGO.sub).n, 1);
});

test("an address Google does not speak for: the account is made, but its address is confirmed by letter like any other", async () => {
  const b = browser();
  assert.equal((await b.withGoogle(CARA)).status, 303);
  assert.equal(row("cara@mail.example").email_verified, null);
  assert.ok(mails("cara@mail.example").some((m) => m.includes("/account/verify")));
  // And connecting an existing account does not confirm such an address either.
  const c = browser();
  await register(c, "ines@mail.example", "Ines");
  await c.post("/account/logout");
  await c.withGoogle({ sub: "900000000000000000009", email: "ines@mail.example", name: "Ines" });
  assert.equal((await c.post("/account/google/connect", { password: PASS })).status, 303);
  assert.equal(row("ines@mail.example").email_verified, null);
});

test("whoever reads the mailbox now has the last word: a new password also ends the Google connection of somebody who had the address before", async () => {
  const before = browser(); // still has its Google account, and an open session here
  assert.equal((await before.withGoogle(CARA)).headers.get("location"), "/");
  await browser().post("/account/forgot", { email: CARA.email });
  const token = /reset\?token=(\S+)/.exec(mails(CARA.email).find((m) => m.includes("/account/reset")))[1];
  const now = browser();
  assert.equal((await now.post("/account/reset", { token, password: PASS + "-now" })).status, 303);
  assert.equal((await now.me()).account.google, undefined);
  assert.equal((await before.me()).account ?? null, null, "signed out");
  const again = await before.withGoogle(CARA);
  assert.equal(again.headers.get("location"), "/account/google", "Google alone opens nothing any more");
  assert.equal((await before.me()).account ?? null, null);
  assert.equal((await before.post("/account/google/connect", { password: PASS })).status, 401);
  // The person themself connects it again with the new password.
  const own = browser();
  await own.withGoogle(CARA);
  assert.equal((await own.post("/account/google/connect", { password: PASS + "-now" })).status, 303);
  assert.equal((await own.me()).account.google, "also");
});

test("an admin never comes in through Google, and a Google session never becomes an admin", async () => {
  const boss = browser();
  await register(boss, "boss.test@gmail.com", "Boss");
  assert.equal(owner("admin", "boss.test@gmail.com").status, 0);
  const BOSS = { sub: "900000000000000000010", email: "boss.test@gmail.com", name: "Boss" };
  const b = browser();
  const r = await b.withGoogle(BOSS);
  assert.equal(r.status, 403);
  const text = plain(await r.text());
  assert.match(text, /This account can only sign in with its email and password\./);
  assert.doesNotMatch(text, /admin/i, "it does not say why");
  assert.ok(!b.cookies.has("atc_session") && !b.cookies.has("atc_google_ask"));
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM user_google WHERE sub = ?").get(BOSS.sub).n, 0);
  assert.equal((await boss.send("/admin")).status, 200, "the admin's own session goes on");
  // An account that is already connected becomes admin on the owner's PC: Google sign-ins end at once and do not work again.
  const ben = browser();
  assert.equal((await ben.withGoogle(BEN)).status, 303);
  const said = owner("admin", "ben.test@gmail.com");
  assert.match(said.stdout, /Google sign-in does not open an admin account/);
  assert.equal((await ben.send("/api/account")).status, 401);
  assert.equal((await ben.withGoogle(BEN)).status, 403);
  const login = await ben.post("/admin/login", { email: "ben.test@gmail.com", password: PASS });
  assert.deepEqual([login.status, login.headers.get("location")], [303, "/admin"], "the password still does");
  assert.match(plain(await ben.page("/admin/security")), /Google sign-in \(users only\) (បើក )?on/);
  // Promoted while the password page is open: the right password connects nothing.
  const c = browser();
  await register(c, "jana.test@gmail.com", "Jana");
  await c.post("/account/logout");
  await c.withGoogle({ sub: "900000000000000000011", email: "jana.test@gmail.com", name: "Jana" });
  owner("admin", "jana.test@gmail.com");
  assert.equal((await c.post("/account/google/connect", { password: PASS })).status, 403);
  assert.ok(!c.cookies.has("atc_session"));
  // Back to a normal user: Google works again.
  owner("user", "ben.test@gmail.com");
  assert.equal((await browser().withGoogle(BEN)).status, 303);
  assert.deepEqual(db.prepare("SELECT email FROM users WHERE role = 'admin' ORDER BY email").all().map((u) => u.email), ["boss.test@gmail.com", "jana.test@gmail.com"], "no page of the website made one");
});

test("a disabled account stays closed, and the owner can take the connection away", async () => {
  const b = browser();
  const KAI = { sub: "900000000000000000012", email: "kai.test@gmail.com", name: "Kai" };
  assert.equal((await b.withGoogle(KAI)).status, 303);
  owner("disable", "kai.test@gmail.com");
  assert.equal((await b.send("/api/account")).status, 401);
  const r = await b.withGoogle(KAI);
  assert.equal(r.status, 403);
  assert.match(plain(await r.text()), /This account cannot sign in/);
  owner("enable", "kai.test@gmail.com");
  assert.equal((await b.withGoogle(KAI)).status, 303);
  assert.equal(owner("google-off", "kai.test@gmail.com").status, 0);
  assert.equal((await b.send("/api/account")).status, 401);
  assert.equal((await b.withGoogle(KAI)).headers.get("location"), "/account/google", "the password of the account is asked for first, as for anyone");
  assert.equal(owner("google-off", "kai.test@gmail.com").status, 1);
});

test("an account without a password: nothing opens it with one, it cannot be changed, and the letter gives it a first one", async () => {
  const cookie = [...ana.cookies].map(([k, v]) => k + "=" + v).join("; ");
  for (const password of ["", "\0".repeat(64), "scrypt", "undefined", PASS]) assert.equal((await browser().post("/account/login", { email: "ana.test@gmail.com", password })).status, 401);
  const { workspace } = await ana.me();
  const r = await fetch(BASE + "/api/account", { method: "POST", headers: { "Content-Type": "application/json", Cookie: cookie, Origin: BASE, "X-Angkor": "account" }, body: JSON.stringify({ do: "password", current: "", next: PASS + "-new", workspace }) });
  assert.deepEqual([r.status, await r.json()], [400, { error: "no-password" }]);
  await browser().post("/account/forgot", { email: "ana.test@gmail.com" });
  const token = /reset\?token=(\S+)/.exec(mails("ana.test@gmail.com").find((m) => m.includes("/account/reset")))[1];
  const b = browser();
  assert.equal((await b.post("/account/reset", { token, password: "a-first-password-1" })).status, 303);
  assert.equal((await b.me()).account.google, "also");
  assert.equal((await browser().withGoogle(ANA)).status, 303, "Google still works too");
});

test("signing out ends the session, others go on, and a session survives a restart of the website", async () => {
  const [a, b] = [browser(), browser()];
  for (const x of [a, b]) assert.equal((await x.withGoogle(ANA)).status, 303);
  const old = a.cookies.get("atc_session");
  assert.equal((await a.post("/account/logout")).status, 303);
  assert.ok(!a.cookies.has("atc_session"));
  a.cookies.set("atc_session", old);
  assert.equal((await a.send("/api/account")).status, 401, "the old cookie is worthless");
  assert.equal((await b.me()).person.email, "ana.test@gmail.com");
  await stop();
  await start();
  assert.equal((await b.me()).person.email, "ana.test@gmail.com", "still signed in");
  assert.equal((await b.send("/account/login")).headers.get("location"), "/", "and the sign-in page knows it");
  await b.post("/account/logout-all");
  assert.equal((await b.send("/api/account")).status, 401);
});

test("Google cannot be reached: a clear message, and the password works as always", async () => {
  await stop();
  google.set({ away: true });
  await start(); // the keys are read again after a start
  const b = browser();
  const r = await b.withGoogle(ANA);
  assert.equal(r.status, 503);
  assert.match(plain(await r.text()), /Google sign-in is not available right now\. Please use your email and password\./);
  assert.equal((await b.post("/account/login", { email: "ana.test@gmail.com", password: "a-first-password-1" })).status, 303);
  google.set({ away: false });
  assert.equal((await browser().withGoogle(ANA)).status, 303, "back without a restart");
});

test("switched off: no button, no address of Google in the page or its rules, everything else as before", async () => {
  const rules = async () => {
    const r = await browser().send("/account/login");
    return [await r.text(), r.headers.get("content-security-policy"), r.headers.get("referrer-policy"), r.headers.get("cross-origin-opener-policy")];
  };
  const on = await rules();
  assert.match(on[0], new RegExp(`data-client="${CLIENT}"`));
  assert.match(on[1], /^default-src 'none'; script-src 'sha256-[A-Za-z0-9+/]{43}=' https:\/\/accounts\.google\.com\/gsi\/client; frame-src https:\/\/accounts\.google\.com\/gsi\/; connect-src https:\/\/accounts\.google\.com\/gsi\/; img-src 'self' data:; style-src 'unsafe-inline' https:\/\/accounts\.google\.com\/gsi\/style; font-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'$/);
  assert.deepEqual(on.slice(2), ["strict-origin-when-cross-origin", "same-origin-allow-popups"]);
  for (const url of ["/account/forgot", "/admin/login"]) assert.doesNotMatch((await browser().send(url)).headers.get("content-security-policy"), /google/);
  await stop();
  await start({ ATC_GOOGLE_CLIENT_ID: "" });
  const off = await rules();
  assert.doesNotMatch(off[0], /class="google"|data-nonce|accounts\.google\.com/);
  assert.doesNotMatch(off[1], /google/);
  assert.equal(off[3], null);
  const b = browser();
  assert.equal((await b.post("/account/google", { credential: google.token(ANA, "x") })).status, 503);
  assert.equal((await b.post("/account/login", { email: "ana.test@gmail.com", password: "a-first-password-1" })).status, 303);
});

test("no token, name of a key or person of Google's is left in the log, the letters or the database", () => {
  assert.ok(sent.length > 30);
  const stored = JSON.stringify(db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map((t) => db.prepare(`SELECT * FROM "${t.name}"`).all()));
  for (const text of [stored, log, ...readdirSync(outbox).map((f) => readFileSync(path.join(outbox, f), "utf8"))])
    for (const token of sent) for (const piece of token.split(".").slice(1)) assert.ok(!text.includes(piece));
  assert.doesNotMatch(log, /9000000000000000000|@gmail\.com/);
  assert.doesNotMatch(JSON.stringify(db.prepare("SELECT * FROM audit_events").all()), /9000000000000000000|@/);
});
