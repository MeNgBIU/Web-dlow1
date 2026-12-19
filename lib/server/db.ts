// Persistent storage (SQLite through Node's built-in node:sqlite; no native add-on needed).
// The original V4 uses Cloudflare D1 + Drizzle; this local reproduction keeps the same record shapes.
import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { LIRUNEX_URL } from "../brokers.ts";

let db: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (db) return db;
  const file = process.env.ATC_DB_FILE || path.join(process.cwd(), "data", "angkor.db");
  if (file !== ":memory:") mkdirSync(path.dirname(file), { recursive: true });
  db = new DatabaseSync(file);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS entries (
      user TEXT NOT NULL,
      id TEXT NOT NULL,
      kind TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL DEFAULT '',
      url TEXT NOT NULL DEFAULT '',
      date TEXT,
      amount_micro INTEGER,
      currency TEXT,
      done INTEGER NOT NULL DEFAULT 0,
      created INTEGER NOT NULL,
      updated INTEGER NOT NULL,
      PRIMARY KEY (user, id)
    );
    CREATE TABLE IF NOT EXISTS brokers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      url TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      platform TEXT NOT NULL DEFAULT '',
      accent TEXT NOT NULL DEFAULT 'blue',
      published INTEGER NOT NULL DEFAULT 0,
      created INTEGER NOT NULL,
      updated INTEGER NOT NULL
    );
  `);
  seedBrokers(db);
  migrate(db);
  return db;
}

// Phase 02 migrations. Each step is additive (new tables only) and runs once, tracked by user_version.
const MIGRATIONS: string[] = [
  // 1: uploaded video lessons, resumable uploads, per-user progress
  `CREATE TABLE IF NOT EXISTS lessons (
     id TEXT PRIMARY KEY,
     title_km TEXT NOT NULL DEFAULT '',
     title_en TEXT NOT NULL DEFAULT '',
     description TEXT NOT NULL DEFAULT '',
     category TEXT NOT NULL DEFAULT '',
     sort INTEGER NOT NULL DEFAULT 0,
     status TEXT NOT NULL DEFAULT 'draft',
     media_key TEXT,
     media_size INTEGER,
     media_duration REAL,
     media_codecs TEXT,
     thumb_key TEXT,
     created INTEGER NOT NULL,
     updated INTEGER NOT NULL,
     published_at INTEGER
   );
   CREATE TABLE IF NOT EXISTS uploads (
     id TEXT PRIMARY KEY,
     owner TEXT NOT NULL,
     lesson_id TEXT NOT NULL,
     kind TEXT NOT NULL,
     filename TEXT NOT NULL,
     size INTEGER NOT NULL,
     received INTEGER NOT NULL DEFAULT 0,
     state TEXT NOT NULL,
     error TEXT,
     created INTEGER NOT NULL,
     updated INTEGER NOT NULL
   );
   CREATE TABLE IF NOT EXISTS lesson_progress (
     user TEXT NOT NULL,
     lesson_id TEXT NOT NULL,
     position REAL NOT NULL DEFAULT 0,
     completed INTEGER NOT NULL DEFAULT 0,
     updated INTEGER NOT NULL,
     PRIMARY KEY (user, lesson_id)
   );`,
  // 2: economic calendar
  `CREATE TABLE IF NOT EXISTS econ_events (
     id TEXT PRIMARY KEY,
     source TEXT NOT NULL,
     kind TEXT NOT NULL,
     title TEXT NOT NULL,
     currency TEXT NOT NULL,
     impact TEXT NOT NULL,
     starts INTEGER NOT NULL,
     tentative INTEGER NOT NULL DEFAULT 0,
     source_tz TEXT NOT NULL,
     source_local TEXT NOT NULL,
     ref_period TEXT,
     metric TEXT,
     url TEXT NOT NULL,
     seen INTEGER NOT NULL
   );
   CREATE INDEX IF NOT EXISTS econ_events_starts ON econ_events (starts);
   CREATE TABLE IF NOT EXISTS econ_sync (
     source TEXT PRIMARY KEY,
     last_ok INTEGER,
     last_try INTEGER,
     error TEXT,
     count INTEGER NOT NULL DEFAULT 0,
     origin TEXT NOT NULL DEFAULT 'fetch'
   );
   CREATE TABLE IF NOT EXISTS econ_obs (
     series TEXT NOT NULL,
     period TEXT NOT NULL,
     value TEXT NOT NULL,
     footnote TEXT NOT NULL DEFAULT '',
     first_seen INTEGER NOT NULL,
     last_seen INTEGER NOT NULL,
     PRIMARY KEY (series, period, value)
   );`,
  // 3: read-only broker connections and synced deal history
  `CREATE TABLE IF NOT EXISTS broker_connections (
     id TEXT PRIMARY KEY,
     user TEXT NOT NULL,
     provider TEXT NOT NULL,
     provider_account TEXT,
     transaction_id TEXT NOT NULL,
     broker TEXT NOT NULL,
     server TEXT NOT NULL,
     server_type TEXT NOT NULL DEFAULT 'unknown',
     state TEXT NOT NULL,
     region TEXT,
     login_masked TEXT,
     currency TEXT,
     account_type TEXT,
     error TEXT,
     created INTEGER NOT NULL,
     updated INTEGER NOT NULL,
     expires INTEGER
   );
   CREATE INDEX IF NOT EXISTS broker_connections_user ON broker_connections (user, state);
   CREATE TABLE IF NOT EXISTS broker_deals (
     provider TEXT NOT NULL,
     account TEXT NOT NULL,
     ticket TEXT NOT NULL,
     connection_id TEXT NOT NULL,
     user TEXT NOT NULL,
     time_utc INTEGER NOT NULL,
     kh_date TEXT NOT NULL,
     type TEXT NOT NULL,
     included INTEGER NOT NULL,
     symbol TEXT NOT NULL DEFAULT '',
     volume REAL,
     profit_micro INTEGER NOT NULL,
     commission_micro INTEGER NOT NULL,
     swap_micro INTEGER NOT NULL,
     fee_micro INTEGER NOT NULL,
     net_micro INTEGER NOT NULL,
     title TEXT NOT NULL,
     PRIMARY KEY (provider, account, ticket)
   );
   CREATE INDEX IF NOT EXISTS broker_deals_conn ON broker_deals (connection_id, kh_date);
   CREATE TABLE IF NOT EXISTS broker_sync (
     connection_id TEXT NOT NULL,
     month TEXT NOT NULL,
     state TEXT NOT NULL,
     last_try INTEGER NOT NULL,
     last_ok INTEGER,
     deals INTEGER NOT NULL DEFAULT 0,
     error TEXT,
     PRIMARY KEY (connection_id, month)
   );`,
  // 4: self-hosted MT5 provider: sync notes, invited pilot members (only a hash of the access code)
  `ALTER TABLE broker_sync ADD COLUMN notes TEXT;
   CREATE TABLE IF NOT EXISTS pilot_users (
     id TEXT PRIMARY KEY,
     name TEXT NOT NULL,
     code_hash TEXT NOT NULL UNIQUE,
     created INTEGER NOT NULL,
     revoked INTEGER
   );`,
];

function migrate(d: DatabaseSync) {
  const current = Number((d.prepare("PRAGMA user_version").get() as { user_version: number }).user_version);
  for (let v = current; v < MIGRATIONS.length; v++) {
    d.exec("BEGIN");
    try {
      d.exec(MIGRATIONS[v]);
      d.exec(`PRAGMA user_version = ${v + 1}`);
      d.exec("COMMIT");
    } catch (e) {
      d.exec("ROLLBACK");
      throw e;
    }
  }
}

/** Run a function inside one SQLite transaction. */
export function tx<T>(fn: () => T): T {
  const d = getDb();
  d.exec("BEGIN");
  try {
    const out = fn();
    d.exec("COMMIT");
    return out;
  } catch (e) {
    d.exec("ROLLBACK");
    throw e;
  }
}

/** Create the supplied Lirunex listing once. Later edits, unpublishing and deletion are respected. */
function seedBrokers(d: DatabaseSync) {
  const done = d.prepare("SELECT value FROM meta WHERE key = 'brokers_seeded'").get();
  if (done) return;
  const now = Date.now();
  d.exec("BEGIN");
  try {
    d.prepare(
      "INSERT INTO brokers (id, name, url, description, platform, accent, published, created, updated) VALUES (?, ?, ?, '', '', 'blue', 1, ?, ?)",
    ).run(crypto.randomUUID(), "Lirunex", LIRUNEX_URL, now, now);
    d.prepare("INSERT INTO meta (key, value) VALUES ('brokers_seeded', ?)").run(String(now));
    d.exec("COMMIT");
  } catch (e) {
    d.exec("ROLLBACK");
    throw e;
  }
}
