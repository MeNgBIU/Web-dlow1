// Website accounts, sessions, isolation between members and the admin page: `next start` with its own temporary database.
// All people, addresses and passwords here are invented. Run: npm run build && npm run test:api
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { after, before, test } from "node:test";

const ROOT = path.resolve(import.meta.dirname, "..");
const PORT = 3106;
const BASE = "http://127.0.0.1:" + PORT;
const PASS = "correct-horse-7-staple";
const dir = mkdtempSync(path.join(tmpdir(), "atc-accounts-"));
const file = path.join(dir, "test.db");
const outbox = path.join(dir, "outbox");
let server;
let db;

before(async () => {
  server = spawn(process.execPath, [path.join(ROOT, "node_modules/next/dist/bin/next"), "start", "-p", String(PORT), "-H", "127.0.0.1"], {
    cwd: ROOT,
    env: { ...process.env, ATC_DB_FILE: file, ATC_LOCAL_AUTH: "0", ATC_PILOT_AUTH: "", ATC_ACCOUNTS: "1", ATC_MAIL_OUTBOX: outbox, ATC_SESSION_SECRET: "test-secret-".padEnd(40, "x"), ATC_MT5_SELFHOST: "1", ATC_MT5_WORKER_SECRET: "y".repeat(64), ATC_MT5_PUBLIC_ORIGIN: "", ATC_MT5_MODE: "", ATC_MT5_PILOTS_FILE: path.join(dir, "pilots.json"), ATC_MARKET_DIR: path.join(dir, "market"), ATC_METAAPI_ENABLED: "", ATC_ECON_OFFLINE: "1" },
    stdio: "ignore",
  });
  for (let i = 0; i < 60; i++) {
    if (await fetch(BASE + "/api/brokers").then((r) => r.ok, () => false)) {
      db = new DatabaseSync(file);
      return;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw Error("server did not start");
});
after(async () => {
  db?.close();
  server?.kill();
  await new Promise((r) => setTimeout(r, 400));
  rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
});

const form = (url, fields, cookie = "", headers = {}) =>
  fetch(BASE + url, { method: "POST", redirect: "manual", headers: { Cookie: cookie, Origin: BASE, "Content-Type": "application/x-www-form-urlencoded", ...headers }, body: new URLSearchParams(fields) });
const get = (url, cookie = "") => fetch(BASE + url, { redirect: "manual", headers: { Cookie: cookie } });
const jar = (r) => r.headers.get("set-cookie").split(";")[0];
const who = async (cookie) => (await (await get("/api/mt5/accounts", cookie)).json()).name;
const mails = () => readdirSync(outbox).sort().map((f) => readFileSync(path.join(outbox, f), "utf8"));
const linkIn = (mail) => /https?:\/\/\S+token=\S+/.exec(mail)[0].replace(/^https?:\/\/[^/]+/, "");
const register = async (email, name) => {
  const r = await form("/account/register", { email, name, password: PASS, confirm: PASS, role: "admin" });
  assert.equal(r.status, 303);
  return jar(r);
};
const owner = (...args) => spawnSync(process.execPath, [path.join(ROOT, "scripts/account.mjs"), ...args], { env: { ...process.env, ATC_DB_FILE: file }, encoding: "utf8" });

let ana;
let ben;

test("registration: input is checked, the password is stored only as a hash, the cookie is protected", async () => {
  for (const bad of [
    { email: "not-an-address", name: "Ana", password: PASS, confirm: PASS },
    { email: "ana@example.test", name: " ", password: PASS, confirm: PASS },
    { email: "ana@example.test", name: "Ana", password: "short", confirm: "short" },
    { email: "ana@example.test", name: "Ana", password: "Password123!", confirm: "Password123!" },
    { email: "ana@example.test", name: "Ana", password: PASS, confirm: PASS + "x" },
    { email: "ana@example.test", name: "Ana", password: PASS, confirm: "" },
    { email: "ana@example.test", name: "Ana", password: PASS },
  ])
    assert.equal((await form("/account/register", bad)).status, 400);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM users").get().n, 0, "a refused form makes no account");
  const r = await form("/account/register", { email: " Ana@Example.test ", name: "<b>Ana</b>", password: PASS, confirm: PASS });
  assert.equal(r.status, 303);
  assert.match(r.headers.get("set-cookie"), /HttpOnly; SameSite=Lax/);
  ana = jar(r);
  const row = db.prepare("SELECT * FROM users").get();
  assert.equal(row.email, "ana@example.test");
  assert.match(row.password_hash, /^scrypt\$32768\$/);
  assert.ok(!JSON.stringify(row).includes(PASS));
  const session = db.prepare("SELECT id FROM user_sessions").get().id;
  assert.ok(!ana.includes(session), "the database keeps only a hash of the session");
  const profile = await (await get("/account", ana)).text();
  assert.ok(profile.includes("<main") && !profile.includes("<b>Ana"), "a name is never HTML");
  assert.equal((await (await get("/api/account", ana)).json()).person.name, "<b>Ana</b>");
  assert.equal((await form("/account/register", { email: "ANA@example.test", name: "Other", password: PASS, confirm: PASS })).status, 400);
  ben = await register("ben@example.test", "Ben");
});

test("forms from another site are refused and return_to cannot leave this site", async () => {
  assert.equal((await form("/account/login", { email: "ana@example.test", password: PASS }, "", { Origin: "https://evil.example" })).status, 403);
  assert.equal((await form("/account/logout", {}, ana, { Origin: "https://evil.example" })).status, 403);
  for (const to of ["https://evil.example", "//evil.example", "/\\evil.example", "/\t/evil.example", "/\n/evil.example"])
    assert.equal((await form("/account/login", { email: "ana@example.test", password: PASS, return_to: to })).headers.get("location"), "/");
  assert.equal((await form("/signin-with-chatgpt", { as: "owner" })).status, 403, "the password-free test sign-in is off");
});

test("email verification: opening the link changes nothing, the button works once", async () => {
  const link = linkIn(mails().find((m) => m.includes("To: ana@")));
  const verified = () => db.prepare("SELECT email_verified AS v FROM users WHERE email = 'ana@example.test'").get().v;
  assert.equal((await get(link)).status, 200);
  assert.equal(verified(), null);
  const token = new URL(BASE + link).searchParams.get("token");
  assert.equal((await form("/account/verify", { token })).status, 200);
  assert.ok(verified() > 0);
  assert.equal((await form("/account/verify", { token })).status, 400);
});

test("sign-in, sign-out and expiry: an old cookie is worthless afterwards", async () => {
  assert.equal((await form("/account/login", { email: "ben@example.test", password: "wrong-password-1" })).status, 401);
  const second = jar(await form("/account/login", { email: "ben@example.test", password: PASS }));
  assert.equal(await who(second), "Ben");
  await form("/account/logout", {}, second);
  assert.equal(await who(second), null);
  assert.equal(await who(ben), "Ben", "the other browser stays signed in");
  const third = jar(await form("/account/login", { email: "ben@example.test", password: PASS }));
  db.prepare("UPDATE user_sessions SET expires = ? WHERE id = (SELECT id FROM user_sessions ORDER BY created DESC LIMIT 1)").run(Date.now() - 60e3); // not 1 ms: the clocks of two processes can differ by a few
  assert.equal(await who(third), null, "expired");
  assert.equal(await who("atc_session=s." + "A".repeat(43)), null);
  assert.equal((await get("/account", third)).headers.get("location"), "/account/login");
});

test("forgot password: the same answer for everyone; the link works once and ends every session", async () => {
  const sent = mails().length;
  const pages = await Promise.all(["ben@example.test", "nobody@example.test"].map(async (email) => (await form("/account/forgot", { email })).text()));
  assert.equal(pages[0], pages[1]);
  assert.equal(mails().length, sent + 1);
  const token = new URL(BASE + linkIn(mails().find((m) => m.includes("/account/reset")))).searchParams.get("token");
  assert.equal((await form("/account/reset", { token, password: "short" })).status, 400, "a refused password does not use up the link");
  const next = "another-long-phrase-9";
  const r = await form("/account/reset", { token, password: next });
  assert.equal(r.status, 303);
  assert.equal(await who(ben), null);
  ben = jar(r);
  assert.equal(await who(ben), "Ben");
  assert.equal((await form("/account/reset", { token, password: next })).status, 400);
  assert.equal((await form("/account/login", { email: "ben@example.test", password: PASS })).status, 401);
});

test("one member can never reach another member's entries or MT5 accounts", async () => {
  const id = (email) => db.prepare("SELECT id FROM users WHERE email = ?").get(email).id;
  const json = (url, body, cookie, header) => fetch(BASE + url, { method: "POST", headers: { "Content-Type": "application/json", Cookie: cookie, Origin: BASE, "X-Angkor": header }, body: JSON.stringify(body) });
  db.prepare("INSERT INTO broker_connections (id, user, provider, provider_account, transaction_id, broker, server, login_masked, currency, state, created, updated, ended, server_key) VALUES ('conn-ana', ?, 'self-hosted', 'conn-ana', 'x', 'Lirunex', 'FAKE-Demo', '•••001', 'USD', 'verified', ?, ?, 'session-expired', 'fake')").run(id("ana@example.test"), Date.now(), Date.now());
  assert.equal((await (await get("/api/mt5/accounts", ana)).json()).accounts.length, 1);
  assert.equal((await (await get("/api/mt5/accounts", ben)).json()).accounts.length, 0);
  const range = "&from=2026-12-01&to=2026-12-31";
  assert.equal((await get("/api/mt5/pnl?account=conn-ana" + range, ana)).status, 200);
  assert.equal((await get("/api/mt5/pnl?account=conn-ana" + range, ben)).status, 404);
  assert.equal((await get("/api/broker/mt5/deals?month=2026-12&account=conn-ana", ben)).status, 404);
  for (const action of ["refresh", "choose", "disconnect", "delete"]) {
    assert.equal((await json("/api/mt5/" + action, { account: "conn-ana", month: "2026-12" }, ben, "mt5-connect")).status, 404, action);
    assert.equal((await json("/api/mt5/" + action, { account: "conn-ana" }, "", "mt5-connect")).status, 401, action);
    assert.equal((await json("/api/mt5/" + action, { account: "conn-ana" }, ana, "other")).status, 403, action);
  }
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM broker_connections").get().n, 1);
  for (const q of ["&from=2026-02-30&to=2026-03-01", "&from=2026-12-31&to=2026-12-01", "&from=2001-01-01&to=2026-12-01", "&from=x'%20OR%201=1&to=2026-12-01"])
    assert.equal((await get("/api/mt5/pnl?account=conn-ana" + q, ana)).status, 400, q);
  assert.equal((await json("/api/mt5/delete", { account: "conn-ana" }, ana, "mt5-connect")).status, 200);
  assert.deepEqual({ ...db.prepare("SELECT state, login_masked FROM broker_connections").get() }, { state: "disconnected", login_masked: null });
  assert.equal((await get("/api/mt5/pnl?account=conn-ana" + range, ana)).status, 404);
});

test("drawings and tool choices: only for the person signed in, never another's, and words stay words", async () => {
  const [cara, dan] = [ana, ben]; // two members, signed in by the tests above
  const PATH = "/api/market/drawings";
  const where = "source=Native%3ATEST&symbol=XAUUSD.x";
  const read = async (cookie, since = 0) => (await get(`${PATH}?${where}&since=${since}`, cookie)).json();
  const put = (cookie, body, headers = { "X-Angkor": "drawings" }) =>
    fetch(BASE + PATH, { method: "PUT", headers: { Cookie: cookie, Origin: BASE, "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) });
  assert.equal((await get(`${PATH}?${where}`)).status, 401, "a guest keeps drawings in the browser only");
  const mine = await read(cara);
  assert.deepEqual([mine.rev, mine.items], [0, []]);
  const script = "<img src=x onerror=alert(1)>";
  const d = { id: "c1", type: "text", color: "#2166ee", points: [{ t: 1765800000, p: 1001.5 }], text: script };
  const body = { workspace: mine.workspace, source: "Native:TEST", symbol: "XAUUSD.x", since: 0, changes: [{ id: "c1", base: 0, at: 1, d }] };
  assert.equal((await put(cara, body, {})).status, 403, "without the header of this site");
  assert.equal((await put(dan, body)).status, 409, "Dan cannot write with Cara's workspace");
  const saved = await put(cara, body);
  assert.equal(saved.status, 200);
  assert.equal(saved.headers.get("cache-control"), "no-store");
  const back = await read(cara);
  assert.equal(back.items.length, 1);
  assert.equal(back.items[0].d.text, script, "kept as text; the chart paints it on a canvas and never as HTML");
  assert.deepEqual((await read(dan)).items, [], "Dan sees nothing of Cara's");
  // A wrong record, a wrong symbol name and too many changes are refused.
  assert.equal((await put(cara, { ...body, symbol: "<b>x</b>" })).status, 400);
  assert.equal((await put(cara, { ...body, changes: [{ id: "a b'", base: 0, at: 1, d }] })).status, 400);
  assert.equal((await put(cara, { ...body, changes: Array.from({ length: 201 }, (_, i) => ({ id: "m" + i, base: 0, at: 1, d: { ...d, id: "m" + i } })) })).status, 400);
  // Deleted: a tombstone for the other devices, and the drawing is gone.
  const gone = await put(cara, { ...body, since: back.rev, changes: [{ id: "c1", base: back.taken?.c1 ?? back.rev, at: 2, d: null }] });
  assert.equal(gone.status, 200);
  assert.deepEqual((await read(cara)).items.filter((x) => x.d), [], "deleted");
  // The tools of a person (favorites, templates) follow the same rules.
  const tools = (cookie, b, headers = { "X-Angkor": "tools" }) => fetch(BASE + "/api/market/tools", { method: "PUT", headers: { Cookie: cookie, Origin: BASE, "Content-Type": "application/json", ...headers }, body: JSON.stringify(b) });
  const t0 = await (await get("/api/market/tools", cara)).json();
  assert.equal(t0.tools, null);
  assert.equal((await tools(dan, { workspace: t0.workspace, tools: { v: 1, stars: ["trend"] } })).status, 409);
  assert.equal((await tools(cara, { workspace: t0.workspace, tools: { v: 1, stars: ["trend"] } }, {})).status, 403);
  assert.equal((await tools(cara, { workspace: t0.workspace, tools: { v: 1, stars: ["trend"] } })).status, 200);
  assert.deepEqual((await (await get("/api/market/tools", cara)).json()).tools.stars, ["trend"]);
  assert.equal((await (await get("/api/market/tools", dan)).json()).tools, null);
  assert.equal((await get("/api/market/tools")).status, 401);
  // So does the chart workspace: the layout, its charts and what they do together. What is not known in it is put right, never kept as sent.
  const desk = (cookie, b, headers = { "X-Angkor": "desk" }) => fetch(BASE + "/api/market/desk", { method: "PUT", headers: { Cookie: cookie, Origin: BASE, "Content-Type": "application/json", ...headers }, body: JSON.stringify(b) });
  const d0 = await (await get("/api/market/desk", cara)).json();
  assert.equal(d0.desk, null);
  const four = { v: 1, layout: "4", active: 9, charts: [{ sym: "XAUUSD", tf: "M1", opts: { rsi: true }, evil: script }, { sym: "<b>", tf: "M7" }], sync: { tf: true, trade: true }, replay: { speed: 7 } };
  assert.equal((await desk(dan, { workspace: d0.workspace, desk: four })).status, 409);
  assert.equal((await desk(cara, { workspace: d0.workspace, desk: four }, {})).status, 403);
  assert.equal((await desk(cara, { workspace: d0.workspace, desk: { v: 2 } })).status, 400);
  assert.equal((await desk(cara, { workspace: d0.workspace, desk: four })).status, 200);
  const d1 = await get("/api/market/desk", cara);
  assert.equal(d1.headers.get("cache-control"), "no-store");
  const { desk: kept } = await d1.json();
  assert.deepEqual([kept.layout, kept.charts[0].sym, kept.charts[0].tf, kept.charts[0].opts.rsi, kept.sync.tf], ["4", "XAUUSD", "M1", true, true]);
  assert.ok(kept.active < 4 && !JSON.stringify(kept).includes("evil") && !JSON.stringify(kept).includes("<b>") && !("trade" in kept.sync) && kept.replay.speed !== 7);
  assert.equal((await (await get("/api/market/desk", dan)).json()).desk, null, "Dan's workspace is his own");
  assert.equal((await get("/api/market/desk")).status, 401);
});

test("admin sign-in: the right password of a normal user opens nothing, and nobody can make themselves admin", async () => {
  const id = db.prepare("SELECT id FROM users WHERE email = 'ana@example.test'").get().id;
  const login = (password) => form("/admin/login", { email: "ana@example.test", password }, ana);
  for (const url of ["/admin", "/admin/users", "/admin/security"]) {
    const guest = await get(url);
    assert.deepEqual([guest.status, guest.headers.get("location")], [303, "/admin/login"]);
    assert.equal((await get(url, ana)).status, 403, url);
  }
  assert.equal((await get("/admin/login")).status, 200);
  assert.equal((await login("wrong-password-1")).status, 401);
  const refused = await login(PASS);
  assert.deepEqual([refused.status, refused.headers.get("set-cookie")], [403, null]);
  assert.equal((await form("/admin/login", { email: "ana@example.test", password: PASS }, "", { Origin: "https://evil.example" })).status, 403);
  // A role sent along with a form is ignored (registration above sent one too), and every admin button is closed to a user.
  const { workspace } = await (await get("/api/account", ana)).json();
  assert.equal((await fetch(BASE + "/api/account", { method: "POST", headers: { "Content-Type": "application/json", Cookie: ana, Origin: BASE, "X-Angkor": "account" }, body: JSON.stringify({ do: "name", name: "Ana", role: "admin", workspace }) })).status, 200);
  for (const what of ["approve", "disable", "enable", "sign-out", "end-session", "refresh-news"]) assert.equal((await form("/admin/users", { do: what, user: id, role: "admin" }, ana)).status, 403, what);
  assert.deepEqual(db.prepare("SELECT DISTINCT role FROM users").all().map((r) => r.role), ["member"]);
  assert.deepEqual((await (await get("/api/broker/connection", ana)).json()).person, { name: "Ana", email: "ana@example.test", role: "USER", avatar: { kind: "initials" } });

  assert.equal(owner("admin", id).status, 0); // the id works like the address
  const r = await login(PASS);
  assert.deepEqual([r.status, r.headers.get("location")], [303, "/admin"]);
  assert.equal(await who(ana), null, "the earlier session of this browser is closed");
  ana = jar(r);
  assert.equal((await (await get("/api/broker/connection", ana)).json()).person.role, "ADMIN");
  assert.equal((await (await get("/api/mt5/config", ana)).json()).realOpen, false, "an admin gets no real-money account from the role");
});

test("admin sections: real figures, the mode, no password; email addresses only on Users", async () => {
  for (const s of ["", "/users", "/accounts", "/workers", "/market", "/errors", "/content", "/security"]) {
    const r = await get("/admin" + s, ana);
    assert.equal(r.status, 200, s);
    const text = await r.text();
    assert.match(text, /PILOT MODE/);
    assert.doesNotMatch(text, /scrypt|SIMULATED/);
    assert.equal(/example\.test/.test(text), s === "/users", s);
    if (!s) assert.match(text, /VPS<\/small><b class="err">Offline/);
  }
  assert.equal((await get("/admin/nothing", ana)).headers.get("location"), "/admin");
  assert.equal((await form("/admin", { do: "end-session", lease: "x" }, ana, { Origin: "https://evil.example" })).status, 403);
});

test("admin manages users, but no admin account and no real-money approval", async () => {
  const id = (email) => db.prepare("SELECT id FROM users WHERE email = ?").get(email).id;
  const press = async (view, fields) => (await form("/admin/" + view, fields, ana)).headers.get("location");
  const benId = id("ben@example.test");
  assert.equal(await who(ben), "Ben");
  assert.equal(await press("users", { do: "disable", user: benId }), "/admin/users?done=saved");
  assert.equal(await who(ben), null);
  assert.equal((await form("/account/login", { email: "ben@example.test", password: "another-long-phrase-9" })).status, 401);
  await press("users", { do: "enable", user: benId });
  ben = jar(await form("/account/login", { email: "ben@example.test", password: "another-long-phrase-9" }));
  assert.equal(await who(ben), "Ben");
  assert.equal(await press("users", { do: "disable", user: id("ana@example.test") }), "/admin/users?done=refused");
  assert.equal(await press("accounts", { do: "approve", user: benId, server: "fake-live", login: "7770001" }), "/admin/accounts?done=bad-approval");
  assert.equal(await who(ana), "Ana");
  assert.ok(db.prepare("SELECT COUNT(*) AS n FROM audit_events WHERE action = 'admin-user-disable' AND target = ?").get(benId).n === 1);
  // The same role manages the broker page and the lessons.
  for (const url of ["/api/brokers", "/api/lessons"]) assert.deepEqual([(await (await get(url, ana)).json()).canManage, (await (await get(url, ben)).json()).canManage], [true, false], url);
});

test("the owner can disable a member, and the reset link from the owner's tool works", async () => {
  const link = /\/account\/reset\?token=\S+/.exec(owner("reset-link", "ben@example.test").stdout)[0];
  assert.equal((await get(link)).status, 200);
  assert.equal(owner("disable", "ben@example.test").status, 0);
  assert.equal(await who(ben), null);
  assert.equal((await form("/account/login", { email: "ben@example.test", password: "another-long-phrase-9" })).status, 401);
  assert.equal((await form("/account/reset", { token: link.split("token=")[1], password: PASS })).status, 400);
});

test("guessing is limited: five wrong passwords lock that address for a while", async () => {
  await register("cat@example.test", "Cat");
  for (let i = 0; i < 5; i++) assert.equal((await form("/account/login", { email: "cat@example.test", password: "wrong-" + i })).status, 401);
  assert.equal((await form("/account/login", { email: "cat@example.test", password: PASS })).status, 429);
});

