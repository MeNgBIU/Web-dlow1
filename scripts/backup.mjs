// Backup and restore of the website's own data: the database, uploaded lesson media and the MT5 pilot list.
//   npm run backup                          new backup in backups/ (the website may stay open)
//   npm run backup -- "D:\Some folder"      new backup in another folder, for example on another disk
//   npm run restore -- <backup>             check a backup; changes nothing
//   npm run restore -- <backup> --to <dir>  restore into a new, empty folder
//   npm run restore -- <backup> --live      put the backup in place of the website's data (close the website first);
//                                           the replaced data is kept beside it
// Passwords and keys are not copied: .env.local and data/session-secret stay where they are. A backup holds
// members' private records, so keep it private.
import { createHash } from "node:crypto";
import { createReadStream, existsSync, readFileSync } from "node:fs";
import { copyFile, cp, mkdir, readdir, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const root = path.join(import.meta.dirname, "..");
if (existsSync(path.join(root, ".env.local"))) process.loadEnvFile(path.join(root, ".env.local")); // real env vars win
const fromRoot = (value, ...fallback) => path.resolve(root, value || path.join(...fallback));
const LIVE = {
  db: fromRoot(process.env.ATC_DB_FILE, "data", "angkor.db"),
  media: fromRoot(process.env.ATC_MEDIA_DIR, "data", "media"),
  pilots: fromRoot(process.env.ATC_MT5_PILOTS_FILE, "data", "mt5-pilots.json"),
};
const NAMES = { db: "angkor.db", media: "media", pilots: "mt5-pilots.json" };

class Stop extends Error {}
const pad = (n, w = 2) => String(n).padStart(w, "0");
function stamp(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}-${pad(d.getMilliseconds(), 3)}`;
}
const inside = (child, parent) => {
  const r = path.relative(parent, child);
  return !r || (!r.startsWith("..") && !path.isAbsolute(r));
};

async function sha256(file) {
  const hash = createHash("sha256");
  for await (const part of createReadStream(file)) hash.update(part);
  return hash.digest("hex");
}

/** All files under a folder, as sorted relative paths with "/". */
async function listFiles(dir) {
  const items = await readdir(dir, { recursive: true, withFileTypes: true });
  return items
    .filter((i) => i.isFile())
    .map((i) => path.relative(dir, path.join(i.parentPath, i.name)).replaceAll("\\", "/"))
    .sort();
}

/** Checks a standalone database file and returns its version, row counts and the media files it needs. */
function inspect(file) {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const state = db.prepare("PRAGMA integrity_check").get().integrity_check;
    if (state !== "ok") throw new Stop("The database in this backup is damaged: " + state);
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map((t) => t.name);
    const rows = Object.fromEntries(tables.map((t) => [t, db.prepare(`SELECT COUNT(*) AS n FROM "${t}"`).get().n]));
    const lessons = tables.includes("lessons") ? db.prepare("SELECT media_key, thumb_key FROM lessons").all() : [];
    const media = lessons.flatMap((l) => [l.media_key && `media/videos/${l.media_key}.mp4`, l.thumb_key && `media/thumbs/${l.thumb_key}.img`]).filter(Boolean);
    return { version: db.prepare("PRAGMA user_version").get().user_version, rows, media };
  } finally {
    db.close();
  }
}

async function create(target) {
  if (!existsSync(LIVE.db)) throw new Stop("Database not found: " + LIVE.db);
  const parent = path.resolve(target || path.join(root, "backups"));
  if (inside(parent, LIVE.media)) throw new Stop("Choose a folder outside the website's media folder.");
  const final = path.join(parent, "angkor-backup-" + stamp());
  const work = final + ".incomplete"; // renamed only when everything is written and checked
  await mkdir(work, { recursive: true });
  try {
    // VACUUM INTO writes one consistent file, including changes that are still only in the -wal file.
    const db = new DatabaseSync(LIVE.db, { readOnly: true, timeout: 15000 });
    try {
      db.prepare("VACUUM INTO ?").run(path.join(work, NAMES.db));
    } finally {
      db.close();
    }
    if (existsSync(LIVE.media)) await cp(LIVE.media, path.join(work, NAMES.media), { recursive: true });
    if (existsSync(LIVE.pilots)) await copyFile(LIVE.pilots, path.join(work, NAMES.pilots));

    const info = inspect(path.join(work, NAMES.db));
    const files = {};
    for (const f of await listFiles(work)) files[f] = { size: (await stat(path.join(work, f))).size, sha256: await sha256(path.join(work, f)) };
    const missing = info.media.filter((f) => !files[f]);
    await writeFile(path.join(work, "manifest.json"), JSON.stringify({ format: 1, created: new Date().toISOString(), databaseVersion: info.version, rows: info.rows, missing, files }, null, 2));
    await rename(work, final);
    console.log(`Backup saved: ${final}`);
    console.log(`  Files: ${Object.keys(files).length}. Database version: ${info.version}.`);
    console.log(`  P&L and other records: ${info.rows.entries ?? 0}. Brokers: ${info.rows.brokers ?? 0}. Lessons: ${info.rows.lessons ?? 0}.`);
    if (missing.length) console.log(`  WARNING: ${missing.length} lesson file(s) were already missing from the website: ${missing.join(", ")}`);
    console.log("  It contains private records. Keep it private, and keep a copy on another disk.");
  } catch (e) {
    await rm(work, { recursive: true, force: true });
    throw e;
  }
}

/** Compares every file with the manifest, then checks the database. */
async function check(dir) {
  const file = path.join(dir, "manifest.json");
  if (!existsSync(file)) throw new Stop("Not a complete backup (manifest.json is missing): " + dir);
  let manifest;
  try {
    manifest = JSON.parse(readFileSync(file, "utf8"));
  } catch {
    throw new Stop("manifest.json in this backup is damaged.");
  }
  if (manifest?.format !== 1 || !manifest.files?.[NAMES.db]) throw new Stop("This backup has an unknown format.");
  const found = (await listFiles(dir)).filter((f) => f !== "manifest.json");
  const expected = Object.keys(manifest.files).sort();
  const absent = expected.filter((f) => !found.includes(f));
  const extra = found.filter((f) => !expected.includes(f));
  if (absent.length) throw new Stop("Files are missing from this backup: " + absent.join(", "));
  if (extra.length) throw new Stop("This backup has files that do not belong to it: " + extra.join(", "));
  for (const f of expected) if ((await sha256(path.join(dir, f))) !== manifest.files[f].sha256) throw new Stop("This file in the backup is damaged: " + f);
  inspect(path.join(dir, NAMES.db));
  return manifest;
}

async function copyOut(dir, to) {
  await mkdir(path.dirname(to.db), { recursive: true });
  await copyFile(path.join(dir, NAMES.db), to.db);
  if (existsSync(path.join(dir, NAMES.media))) await cp(path.join(dir, NAMES.media), to.media, { recursive: true });
  else await mkdir(to.media, { recursive: true });
  if (existsSync(path.join(dir, NAMES.pilots))) await copyFile(path.join(dir, NAMES.pilots), to.pilots);
}

async function restoreTo(dir, target) {
  const to = path.resolve(target);
  if (existsSync(to) && (await readdir(to)).length) throw new Stop("That folder is not empty: " + to);
  await copyOut(dir, { db: path.join(to, NAMES.db), media: path.join(to, NAMES.media), pilots: path.join(to, NAMES.pilots) });
  console.log(`Restored into: ${to}\nThe website's own data was not changed.`);
}

async function restoreLive(dir) {
  const mark = stamp();
  const fresh = { db: `${LIVE.db}.restore-${mark}`, media: `${LIVE.media}.restore-${mark}`, pilots: `${LIVE.pilots}.restore-${mark}` };
  const kept = (f) => `${f}.before-restore-${mark}`;
  const moved = [];
  const move = async (a, b) => {
    if (!existsSync(a)) return;
    await rename(a, b);
    moved.push([a, b]);
  };
  try {
    await copyOut(dir, fresh); // copy first, so the swap itself is only renames
    // Windows refuses to move the database while the website has it open, so nothing is replaced under it.
    for (const f of [LIVE.db, LIVE.db + "-wal", LIVE.db + "-shm", LIVE.media]) await move(f, kept(f));
    if (existsSync(fresh.pilots)) await move(LIVE.pilots, kept(LIVE.pilots));
    for (const k of ["db", "media", "pilots"]) await move(fresh[k], LIVE[k]);
  } catch (e) {
    for (const [a, b] of moved.reverse()) await rename(b, a);
    for (const f of Object.values(fresh)) await rm(f, { recursive: true, force: true });
    if (["EBUSY", "EPERM", "EACCES"].includes(e.code)) throw new Stop("The website's data is in use. Close the website, then run this again. Nothing was changed.");
    throw e;
  }
  console.log(`Restored. The data that was replaced is kept beside it, with names ending in .before-restore-${mark}`);
}

async function restore(args) {
  const toAt = args.indexOf("--to");
  const target = toAt >= 0 ? args[toAt + 1] : null;
  const live = args.includes("--live");
  const rest = args.filter((a, i) => a !== "--live" && a !== "--to" && !(toAt >= 0 && i === toAt + 1));
  if (rest.length !== 1 || rest[0].startsWith("--") || (toAt >= 0 && (!target || live))) throw new Stop("Usage: npm run restore -- <backup folder> [--to <empty folder> | --live]");
  const dir = path.resolve(rest[0]);
  const m = await check(dir);
  console.log(`Backup is complete and undamaged (made ${m.created}, ${Object.keys(m.files).length} files).`);
  if (m.missing?.length) console.log(`  Note: ${m.missing.length} lesson file(s) were already missing when it was made.`);
  if (live) await restoreLive(dir);
  else if (target) await restoreTo(dir, target);
  else console.log("Nothing was changed. Add --live to put it in place, or --to <empty folder> to restore a copy.");
}

const [cmd, ...args] = process.argv.slice(2);
try {
  if (cmd === "create" && args.length < 2) await create(args[0]);
  else if (cmd === "restore") await restore(args);
  else throw new Stop("Usage: npm run backup [-- <folder>]   or   npm run restore -- <backup folder> [--to <empty folder> | --live]");
} catch (e) {
  console.error(e instanceof Stop ? e.message : e);
  process.exitCode = 1;
}
