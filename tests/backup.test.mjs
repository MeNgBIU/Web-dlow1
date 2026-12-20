// Phase 01: backup and restore, on temporary folders only (never on data/). Run: npm test
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { appendFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { after, before, test } from "node:test";

const SCRIPT = path.join(import.meta.dirname, "..", "scripts", "backup.mjs");
const VIDEO = "v-00000000-0000-4000-8000-000000000001";
const dir = mkdtempSync(path.join(tmpdir(), "atc-backup-"));
const site = path.join(dir, "site");
const env = { ...process.env, ATC_DB_FILE: path.join(site, "angkor.db"), ATC_MEDIA_DIR: path.join(site, "media"), ATC_MT5_PILOTS_FILE: path.join(site, "mt5-pilots.json") };
const run = (...args) => {
  const r = spawnSync(process.execPath, [SCRIPT, ...args], { env, encoding: "utf8" });
  return { ok: r.status === 0, out: r.stdout + r.stderr };
};
const titles = (file) => {
  const db = new DatabaseSync(file);
  try {
    return db.prepare("SELECT title FROM entries ORDER BY title").all().map((r) => r.title);
  } finally {
    db.close();
  }
};
const video = path.join(site, "media", "videos", VIDEO + ".mp4");
let open; // plays the part of the running website
let backup;

before(() => {
  mkdirSync(path.dirname(video), { recursive: true });
  writeFileSync(video, "first video");
  writeFileSync(env.ATC_MT5_PILOTS_FILE, "[]");
  writeFileSync(path.join(site, "session-secret"), "not-for-backup");
  open = new DatabaseSync(env.ATC_DB_FILE);
  open.exec(`PRAGMA journal_mode = WAL; PRAGMA wal_autocheckpoint = 0; PRAGMA user_version = 4;
    CREATE TABLE entries (title TEXT); CREATE TABLE lessons (media_key TEXT, thumb_key TEXT);
    INSERT INTO entries VALUES ('one'); INSERT INTO lessons VALUES ('${VIDEO}', NULL);`);
});
after(() => {
  try {
    open.close();
  } catch {}
  rmSync(dir, { recursive: true, force: true });
});

test("backup while the website is open includes rows that are only in the -wal file", () => {
  assert.ok(readFileSync(env.ATC_DB_FILE).length <= 4096, "the main file does not hold the rows yet");
  const r = run("create", path.join(dir, "backups"));
  assert.ok(r.ok, r.out);
  assert.doesNotMatch(r.out, /WARNING/);
  const made = readdirSync(path.join(dir, "backups"));
  assert.equal(made.length, 1, "no unfinished folder left");
  backup = path.join(dir, "backups", made[0]);
  assert.deepEqual(readdirSync(backup).sort(), ["angkor.db", "manifest.json", "media", "mt5-pilots.json"], "no session secret");
  assert.equal(JSON.parse(readFileSync(path.join(backup, "manifest.json"), "utf8")).databaseVersion, 4);
});

test("restore without an option only checks; --to fills an empty folder and refuses a used one", () => {
  const checked = run("restore", backup);
  assert.ok(checked.ok, checked.out);
  assert.match(checked.out, /Nothing was changed/);
  const to = path.join(dir, "copy");
  assert.ok(run("restore", backup, "--to", to).ok);
  assert.deepEqual(titles(path.join(to, "angkor.db")), ["one"]);
  assert.equal(readFileSync(path.join(to, "media", "videos", VIDEO + ".mp4"), "utf8"), "first video");
  assert.equal(run("restore", backup, "--to", to).ok, false);
  assert.equal(run("restore", backup, "--to").ok, false);
});

test("a damaged, incomplete or altered backup is refused", () => {
  const broken = (name, change) => {
    const copy = path.join(dir, name);
    cpSync(backup, copy, { recursive: true });
    change(copy);
    const r = run("restore", copy, "--live");
    assert.equal(r.ok, false, name);
    return r.out;
  };
  assert.match(broken("b1", (c) => appendFileSync(path.join(c, "media", "videos", VIDEO + ".mp4"), "x")), /damaged: media/);
  assert.match(broken("b2", (c) => rmSync(path.join(c, "media", "videos", VIDEO + ".mp4"))), /missing from this backup/);
  assert.match(broken("b3", (c) => rmSync(path.join(c, "manifest.json"))), /Not a complete backup/);
  assert.match(broken("b4", (c) => writeFileSync(path.join(c, "extra.txt"), "x")), /do not belong/);
});

test("a lesson whose video is already missing is reported", () => {
  open.exec("INSERT INTO lessons VALUES ('v-gone', NULL)");
  const r = run("create", path.join(dir, "backups2"));
  open.exec("DELETE FROM lessons WHERE media_key = 'v-gone'");
  assert.ok(r.ok, r.out);
  assert.match(r.out, /WARNING: 1 lesson file/);
});

test("--live is refused while the website is open, and nothing changes", { skip: process.platform !== "win32" && "relies on Windows file locking" }, () => {
  open.exec("INSERT INTO entries VALUES ('two')");
  const before = readdirSync(site).sort();
  const r = run("restore", backup, "--live");
  assert.equal(r.ok, false);
  assert.match(r.out, /Close the website/);
  assert.deepEqual(readdirSync(site).sort(), before);
  assert.equal(open.prepare("SELECT COUNT(*) AS n FROM entries").get().n, 2);
});

test("--live restores the backup and keeps the replaced data", () => {
  open.close();
  writeFileSync(video, "changed video");
  const r = run("restore", backup, "--live");
  assert.ok(r.ok, r.out);
  assert.deepEqual(titles(env.ATC_DB_FILE), ["one"]);
  assert.equal(readFileSync(video, "utf8"), "first video");
  const kept = readdirSync(site).filter((f) => f.includes(".before-restore-"));
  const oldDb = kept.find((f) => f.startsWith("angkor.db.before"));
  const oldMedia = kept.find((f) => f.startsWith("media.before"));
  assert.ok(oldDb && oldMedia);
  assert.equal(readFileSync(path.join(site, oldMedia, "videos", VIDEO + ".mp4"), "utf8"), "changed video");
  assert.ok(existsSync(path.join(site, "session-secret")), "the session secret is left alone");
  assert.equal(readdirSync(site).filter((f) => f.includes(".restore-")).length, 0, "no temporary files left");
});
