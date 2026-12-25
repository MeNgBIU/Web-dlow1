// The owner's command line: admin role, pilot and production mode, and the one-account test of a real-money account.
// A folder of its own with an invented database; never data/. Nothing connects to MT5 here.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";

const dir = mkdtempSync(path.join(tmpdir(), "atc-pilot-tool-"));
process.env.ATC_DB_FILE = path.join(dir, "site.db");
const { getDb } = await import("../lib/server/db.ts");
const db = getDb();
const add = (id, email) => db.prepare("INSERT INTO users (id, email, name, password_hash, created, updated) VALUES (?, ?, ?, 'x', 1, 1)").run(id, email, "Test");
add("user-aaaaaaaa-1", "one@example.test");
add("user-bbbbbbbb-2", "two@example.test");
const server = db.prepare("INSERT INTO broker_servers VALUES ('live', ?, 'Lirunex', ?, ?, ?, 0, 1)");
server.run("fake-demo", "FAKE-Demo", "demo", 1);
server.run("fake-live", "FAKE-Live", "real", 1);
server.run("fake-live-off", "FAKE-Live-Off", "real", 0);

const run = (...args) => {
  const r = spawnSync(process.execPath, [path.join(import.meta.dirname, "../scripts/mt5-pilot.mjs"), ...args], { env: { ...process.env, ATC_PILOT_DIR: dir }, encoding: "utf8" });
  return { status: r.status, text: r.stdout + r.stderr };
};
const file = (name) => path.join(dir, name);
const approvals = () => JSON.parse(readFileSync(file("pilots.json"), "utf8"));
after(() => {
  db.close();
  rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
});

test("a real-money account: one person, one server, one login; a second test replaces the first", () => {
  writeFileSync(file("pilots.json"), JSON.stringify([{ user: "user-bbbbbbbb-2", server: "fake-demo", login: "1110001" }]));
  for (const bad of [
    ["user-nobody", "fake-live", "7770001"],
    ["user-aaaaaaaa-1", "fake-demo", "7770001"],
    ["user-aaaaaaaa-1", "fake-live-off", "7770001"],
    ["user-aaaaaaaa-1", "LirunexLimited-Live-MT5", "7770001"], // a name that the connector does not have is never accepted
    ["user-aaaaaaaa-1", "fake-live", "secret-word"],
  ])
    assert.equal(run("real", "test", ...bad).status, 1, bad.join(" "));
  assert.ok(!existsSync(file("real-approved")) && approvals().length === 1, "a refused command changes nothing");

  const first = run("real", "test", "user-aaaaaaaa-1", "fake-live", "7770001");
  assert.equal(first.status, 0);
  assert.doesNotMatch(first.text, /7770001/);
  assert.equal(readFileSync(file("real-member"), "utf8"), "user-aaaaaaaa-1");
  assert.equal(run("real", "test", "user-bbbbbbbb-2", "fake-live", "7770002").status, 0);
  assert.deepEqual(approvals(), [
    { user: "user-bbbbbbbb-2", server: "fake-demo", login: "1110001" },
    { user: "user-bbbbbbbb-2", server: "fake-live", login: "7770002" },
  ]);
  assert.equal(readFileSync(file("real-approved"), "utf8"), "1");

  assert.equal(run("real", "off").status, 0);
  assert.ok(!existsSync(file("real-approved")) && !existsSync(file("real-member")));
  assert.deepEqual(approvals().map((a) => a.server), ["fake-demo"]);
});

test("production mode needs a matched demo report, an admin and the owner's explicit approval", () => {
  assert.equal(run("mode").status, 0);
  assert.equal(run("mode", "production", "--approved").status, 1, "nothing is proven yet");
  writeFileSync(file("demo-report-matched"), "x");
  assert.equal(run("mode", "production", "--approved").status, 1, "there is no admin yet");
  assert.equal(run("account", "admin", "user-aaaaaaaa-1").status, 0);
  assert.deepEqual(db.prepare("SELECT id FROM users WHERE role = 'admin'").all().map((u) => u.id), ["user-aaaaaaaa-1"]);
  assert.equal(run("mode", "production").status, 1, "the owner has to say it");
  assert.ok(!existsSync(file("production-mode")));
  assert.equal(run("mode", "production", "--approved").status, 0);
  assert.match(run("mode").text, /Mode now: PRODUCTION/);
});

test("real accounts for everyone: production mode, a matched real report and an explicit approval", () => {
  assert.equal(run("real", "everyone", "--approved").status, 1);
  writeFileSync(file("real-report-matched"), "x");
  assert.equal(run("real", "everyone").status, 1);
  assert.equal(run("real", "everyone", "--approved").status, 0);
  assert.equal(readFileSync(file("real-approved"), "utf8"), "all");
  assert.equal(run("mode", "pilot").status, 0);
  assert.equal(run("real", "everyone", "--approved").status, 1, "not in pilot mode");
  assert.equal(run("real", "off").status, 0);
});

test("the role can be taken back, and the list says ADMIN and USER", () => {
  assert.match(run("account", "list").text, /ADMIN/);
  assert.equal(run("account", "user", "one@example.test").status, 0);
  assert.doesNotMatch(run("account", "list").text, /ADMIN/);
});

test("Google sign-in: on at first, off and on again with one command; a wrong word changes nothing", () => {
  assert.match(run("google").text, /Google sign-in: ON/);
  assert.equal(run("google", "off").status, 0);
  assert.ok(existsSync(file("google-off")));
  assert.equal(run("google", "maybe").status, 1);
  assert.match(run("google").text, /Google sign-in: OFF/);
  assert.match(run("google", "on").text, /ON\. .*estart/);
  assert.ok(!existsSync(file("google-off")));
});
