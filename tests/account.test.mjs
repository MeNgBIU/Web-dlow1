// "My account" on the server: the profile, the website password, the profile picture. `next start` with its own temporary database.
// All people, addresses, passwords and pictures here are invented. Run: npm run build && npm run test:api
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { request } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { after, before, test } from "node:test";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "..");
const PORT = 3136;
const BASE = "http://127.0.0.1:" + PORT;
const PASS = "correct-horse-7-staple";
const dir = mkdtempSync(path.join(tmpdir(), "atc-account-"));
const file = path.join(dir, "test.db");
const media = path.join(dir, "media");
let server, db, log = "";

async function start() {
  server = spawn(process.execPath, [path.join(ROOT, "node_modules/next/dist/bin/next"), "start", "-p", String(PORT), "-H", "127.0.0.1"], {
    cwd: ROOT,
    env: { ...process.env, ATC_DB_FILE: file, ATC_MEDIA_DIR: media, ATC_LOCAL_AUTH: "0", ATC_PILOT_AUTH: "", ATC_ACCOUNTS: "1", ATC_MAIL_OUTBOX: path.join(dir, "outbox"), ATC_SESSION_SECRET: "test-secret-".padEnd(40, "x"), ATC_MT5_SELFHOST: "1", ATC_MT5_WORKER_SECRET: "y".repeat(64), ATC_MT5_PUBLIC_ORIGIN: "", ATC_MT5_MODE: "", ATC_MT5_PILOTS_FILE: path.join(dir, "pilots.json"), ATC_MARKET_DIR: path.join(dir, "market"), ATC_METAAPI_ENABLED: "", ATC_ECON_OFFLINE: "1" },
  });
  for (const out of [server.stdout, server.stderr]) out.on("data", (d) => (log += d));
  for (const end = Date.now() + 40000; !(await fetch(BASE + "/api/brokers").then((r) => r.ok, () => false)); await new Promise((r) => setTimeout(r, 150))) if (Date.now() > end) throw Error("server did not start: " + log);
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

const form = (url, fields, cookie = "") => fetch(BASE + url, { method: "POST", redirect: "manual", headers: { Cookie: cookie, Origin: BASE, "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(fields) });
const jar = (r) => r.headers.get("set-cookie").split(";")[0];
const signIn = async (email, password = PASS) => jar(await form("/account/login", { email, password }));
const mine = async (cookie) => (await fetch(BASE + "/api/account", { headers: { Cookie: cookie } })).json();
const register = async (name) => {
  const cookie = jar(await form("/account/register", { email: name.toLowerCase() + "@example.test", name, password: PASS, confirm: PASS }));
  return { cookie, id: db.prepare("SELECT id FROM users WHERE name = ?").get(name).id, ws: (await mine(cookie)).workspace };
};
const post = (who, body, headers = {}) => fetch(BASE + "/api/account", { method: "POST", headers: { "Content-Type": "application/json", Cookie: who.cookie, Origin: BASE, "X-Angkor": "account", ...headers }, body: JSON.stringify({ workspace: who.ws, ...body }) });
const picture = (who, method, body, headers = {}) => fetch(BASE + "/api/account/avatar", { method, headers: { Cookie: who.cookie, Origin: BASE, "X-Angkor": "account", "X-Workspace": who.ws, ...headers }, body, ...(body instanceof ReadableStream ? { duplex: "half" } : {}) });
const upload = (who, bytes, type = "image/jpeg", headers = {}) => picture(who, "POST", bytes, { "Content-Type": type, ...headers });
const said = async (r) => [r.status, (await r.json()).error];
const look = (who, v) => fetch(BASE + "/api/account/avatar?v=" + v, { headers: { Cookie: who.cookie } });
const plain = (width, height, color = "#336699") => sharp({ create: { width, height, channels: 3, background: color } });
let ana, ben;

test("the profile: only for the signed-in person, without a password or anything secret", async () => {
  ana = await register("Ana");
  ben = await register("Ben");
  assert.equal((await fetch(BASE + "/api/account")).status, 401);
  const r = await fetch(BASE + "/api/account", { headers: { Cookie: ana.cookie } });
  assert.equal(r.headers.get("cache-control"), "no-store");
  const text = await r.text();
  assert.doesNotMatch(text, /password|scrypt|hash|session"|u_/i);
  assert.deepEqual(JSON.parse(text), { workspace: ana.ws, person: { name: "Ana", email: "ana@example.test", role: "USER", avatar: { kind: "initials" } }, account: { verified: false, mail: true, sessions: 1 } });
  assert.notEqual(ana.ws, ben.ws);
  const page = await fetch(BASE + "/account", { redirect: "manual" });
  assert.deepEqual([page.status, page.headers.get("location")], [307, "/account/login"]);
});

test("a new name is checked, stored for this person only, and never changes a role", async () => {
  assert.deepEqual(await said(await post(ana, { do: "name", name: "   " })), [400, "bad-name"]);
  const r = await post(ana, { do: "name", name: "  Ana Sok ", role: "admin", id: ben.id, user: ben.id });
  assert.equal(r.status, 200);
  assert.equal((await r.json()).person.name, "Ana Sok");
  assert.deepEqual(db.prepare("SELECT name, role FROM users ORDER BY created").all().map((x) => ({ ...x })), [{ name: "Ana Sok", role: "member" }, { name: "Ben", role: "member" }]);
});

test("changes from outside, without a sign-in, or meant for another person are refused", async () => {
  const jpg = await plain(200, 200).jpeg().toBuffer();
  const none = { cookie: "", ws: ana.ws };
  assert.equal((await post(none, { do: "name", name: "X" })).status, 401);
  assert.equal((await post(ana, { do: "name", name: "X" }, { Origin: "https://evil.example" })).status, 403);
  assert.equal((await post(ana, { do: "name", name: "X" }, { "X-Angkor": "" })).status, 403);
  assert.deepEqual(await said(await post(ana, { do: "name", name: "X", workspace: ben.ws })), [409, "other-account"]);
  assert.deepEqual(await said(await post(ana, { do: "role" })), [400, "bad-request"]);
  for (const [method, body, headers] of [["POST", jpg, { "Content-Type": "image/jpeg" }], ["PUT", '{"preset":"icon-teal"}', {}], ["DELETE", undefined, {}]]) {
    assert.equal((await picture(none, method, body, headers)).status, 401, method);
    assert.equal((await picture(ana, method, body, { ...headers, Origin: "https://evil.example" })).status, 403, method);
    assert.equal((await picture(ana, method, body, { ...headers, "X-Angkor": "" })).status, 403, method);
    assert.deepEqual(await said(await picture(ana, method, body, { ...headers, "X-Workspace": ben.ws })), [409, "other-account"], method);
  }
  assert.equal(db.prepare("SELECT count(*) AS n FROM user_avatars").get().n, 0);
});

test("a ready picture: only one from the list", async () => {
  for (const preset of ["../../data/angkor", "nobody", "", null, { id: "icon-teal" }]) assert.deepEqual(await said(await picture(ana, "PUT", JSON.stringify({ preset }))), [400, "unknown-picture"]);
  const r = await picture(ana, "PUT", JSON.stringify({ preset: "icon-teal", user: ben.id }));
  assert.deepEqual(await r.json(), { avatar: { kind: "preset", id: "icon-teal" } });
  assert.deepEqual((await mine(ana.cookie)).person.avatar, { kind: "preset", id: "icon-teal" });
  assert.deepEqual((await mine(ben.cookie)).person.avatar, { kind: "initials" });
  const connection = await (await fetch(BASE + "/api/broker/connection", { headers: { Cookie: ana.cookie } })).json();
  assert.deepEqual(connection.person.avatar, { kind: "preset", id: "icon-teal" }, "the header reads it from here");
  const drawing = await fetch(BASE + "/avatars/icon-teal.svg");
  assert.deepEqual([drawing.status, drawing.headers.get("content-type")], [200, "image/svg+xml"]);
});

let photo;
test("JPG, PNG and WebP are stored as a clean 256 x 256 WebP that only its owner can open", async () => {
  for (const type of ["jpeg", "png", "webp"]) {
    const sent = await plain(700, 500).withExif({ IFD0: { Make: "PRIVATE-CAMERA-7" } })[type]().toBuffer();
    const r = await upload(ana, sent, "image/" + type);
    assert.equal(r.status, 200, type);
    photo = (await r.json()).avatar;
    assert.equal(photo.kind, "photo");
    const shown = await look(ana, photo.v);
    const bytes = Buffer.from(await shown.arrayBuffer());
    assert.deepEqual(["content-type", "x-content-type-options", "cache-control", "content-security-policy"].map((h) => shown.headers.get(h)), ["image/webp", "nosniff", "private, no-cache", "default-src 'none'; sandbox"]);
    const about = await sharp(bytes).metadata();
    assert.deepEqual([about.format, about.width, about.height, about.exif], ["webp", 256, 256, undefined], type);
    assert.ok(!bytes.includes("PRIVATE"));
  }
  assert.equal((await look(ben, photo.v)).status, 404);
  assert.equal((await fetch(BASE + "/api/account/avatar?v=" + photo.v)).status, 401);
  for (const v of ["", "%", "../../test.db", "' OR 1=1 --"]) assert.equal((await look(ana, encodeURIComponent(v))).status, 404);
  assert.equal((await fetch(BASE + "/api/account/avatar?v=" + photo.v, { headers: { Cookie: ana.cookie, "If-None-Match": `"${photo.v}"` } })).status, 304);
  assert.equal(db.prepare("SELECT count(*) AS n FROM user_avatars").get().n, 1, "one row for a person, however many pictures were sent");
  let files = [];
  try {
    files = readdirSync(media, { recursive: true });
  } catch {} // the folder does not even exist
  assert.ok(!files.some((f) => /avatar|photo|webp/i.test(f)), "no file is left in the media folder");
});

test("a refused upload leaves the picture as it was", async () => {
  const jpg = await plain(300, 300).jpeg().toBuffer();
  const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><script>1</script></svg>');
  const cases = [
    ["SVG", svg, "image/svg+xml", 415, "bad-type"],
    ["SVG called PNG", svg, "image/png", 415, "bad-type"],
    ["program called JPG", Buffer.concat([Buffer.from("MZ"), Buffer.alloc(2000)]), "image/jpeg", 415, "bad-type"],
    ["JPG called PNG", jpg, "image/png", 415, "bad-type"],
    ["JPG called a form", jpg, "multipart/form-data", 415, "bad-type"],
    ["damaged", jpg.subarray(0, 300), "image/jpeg", 422, "unreadable"],
    ["too small", await plain(20, 20).png().toBuffer(), "image/png", 422, "too-small"],
    ["54 megapixels in a small file", await plain(9000, 6000).png().toBuffer(), "image/png", 422, "too-many-pixels"],
  ];
  for (const [name, bytes, type, status, code] of cases) assert.deepEqual(await said(await upload(ben, bytes, type)), [status, code], name);
  // More than 5 MB: refused as soon as the length is known. Only the beginning is sent, because the server does not wait for the rest.
  const large = await new Promise((ok, no) => {
    const q = request(BASE + "/api/account/avatar", { method: "POST", headers: { Cookie: ben.cookie, Origin: BASE, "X-Angkor": "account", "X-Workspace": ben.ws, "Content-Type": "image/jpeg", "Content-Length": 5 * 1024 * 1024 + 1 } }, async (a) => {
      let body = "";
      for await (const part of a) body += part;
      ok([a.statusCode, JSON.parse(body).error]);
      q.destroy();
    });
    q.on("error", no);
    q.write(jpg);
  });
  assert.deepEqual(large, [413, "too-large"]);
  // Without telling its length beforehand: the server counts for itself.
  let left = 90;
  const endless = new ReadableStream({ pull: (c) => (left-- ? c.enqueue(left === 89 ? jpg : new Uint8Array(65536)) : c.close()) });
  const r = await upload(ben, endless).then(said, () => "cut off");
  assert.ok(r === "cut off" || r[0] === 413, String(r));
  // That answer ends the connection. Otherwise the next request on it would wait behind the unread rest of the file, and then break.
  const at = Date.now();
  await mine(ben.cookie);
  assert.ok(Date.now() - at < 3000, "the next request is answered at once");
  assert.deepEqual((await mine(ben.cookie)).person.avatar, { kind: "initials" });
  assert.deepEqual((await mine(ana.cookie)).person.avatar, photo);
});

test("the picture is there on another device, after signing out and in, and after the website was restarted", async () => {
  const phone = await signIn("ana@example.test");
  assert.deepEqual((await mine(phone)).person.avatar, photo);
  assert.equal((await mine(phone)).account.sessions, 2);
  await form("/account/logout", {}, ana.cookie);
  assert.equal((await fetch(BASE + "/api/account", { headers: { Cookie: ana.cookie } })).status, 401);
  assert.equal((await look(ana, photo.v)).status, 401, "after signing out the photo does not open any more");
  ana.cookie = await signIn("ana@example.test");
  await stop();
  await start();
  assert.deepEqual((await mine(ana.cookie)).person.avatar, photo);
  assert.equal((await look(ana, photo.v)).status, 200);
});

test("the website password: the current one is needed, the rules hold, other browsers are signed out, MT5 is not touched", async () => {
  db.prepare("INSERT INTO broker_connections (id, user, provider, provider_account, transaction_id, broker, server, login_masked, currency, state, created, updated, ended, server_key) VALUES ('conn-ana', ?, 'self-hosted', 'conn-ana', 'x', 'Lirunex', 'FAKE-Demo', '•••001', 'USD', 'verified', 1, 1, 'session-expired', 'fake')").run(ana.id);
  const mt5 = () => JSON.stringify(db.prepare("SELECT * FROM broker_connections").all());
  const before = mt5();
  const next = "another-long-phrase-9";
  assert.deepEqual(await said(await post(ana, { do: "password", current: "not-the-password", next })), [400, "wrong-password"]);
  assert.deepEqual(await said(await post(ana, { do: "password", current: PASS, next: "short" })), [400, "bad-password"]);
  assert.deepEqual(await said(await post(ana, { do: "password", current: PASS, next: "password123" })), [400, "weak-password"]);
  const old = ana.cookie;
  const r = await post(ana, { do: "password", current: PASS, next });
  assert.equal(r.status, 200);
  const text = await r.text();
  assert.ok(!text.includes(next) && !text.includes(PASS));
  assert.match(r.headers.get("set-cookie"), /HttpOnly; SameSite=Lax/);
  ana.cookie = jar(r);
  assert.equal((await fetch(BASE + "/api/account", { headers: { Cookie: old } })).status, 401);
  const now = await mine(ana.cookie);
  assert.deepEqual([now.workspace, now.account.sessions, now.person.avatar], [ana.ws, 1, photo]);
  assert.equal((await form("/account/login", { email: "ana@example.test", password: PASS })).status, 401);
  await signIn("ana@example.test", next);
  assert.equal(mt5(), before);
  assert.ok(!log.includes(next) && !log.includes(PASS) && !JSON.stringify(db.prepare("SELECT * FROM audit_events").all()).includes(next), "in no log");
  // Four tries were counted above; after the fifth it is closed for 15 minutes.
  assert.deepEqual(await said(await post(ana, { do: "password", current: "wrong-again", next })), [400, "wrong-password"]);
  assert.deepEqual(await said(await post(ana, { do: "password", current: next, next: PASS })), [429, "too-many"]);
});

test("removing the picture gives the letter back, and the photo is gone from the database", async () => {
  assert.deepEqual(await (await picture(ana, "DELETE")).json(), { avatar: { kind: "initials" } });
  assert.deepEqual((await mine(ana.cookie)).person.avatar, { kind: "initials" });
  assert.equal((await look(ana, photo.v)).status, 404);
  assert.equal(db.prepare("SELECT count(*) AS n FROM user_avatars").get().n, 0);
});

test("the old form addresses for the profile and the password are closed", async () => {
  for (const view of ["profile", "password", "resend"]) assert.ok((await form("/account/" + view, { name: "X" }, ana.cookie)).status >= 400, view);
  assert.equal((await mine(ana.cookie)).person.name, "Ana Sok");
});

test("only a limited number of photos in ten minutes; another person is not affected", async () => {
  const tiny = await plain(64, 64).png().toBuffer();
  const states = [];
  for (let i = 0; i < 24; i++) states.push((await upload(ana, tiny, "image/png")).status);
  assert.equal(states[0], 200);
  assert.equal(states.at(-1), 429);
  assert.ok(states.filter((s) => s === 200).length <= 20);
  assert.equal((await upload(ben, tiny, "image/png")).status, 200);
});
