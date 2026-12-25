// Persistent storage (SQLite through Node's built-in node:sqlite; no native add-on needed).
// The original V4 uses Cloudflare D1 + Drizzle; this local reproduction keeps the same record shapes.
import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { LIRUNEX_URL, OLD_LIRUNEX_URLS } from "../brokers.ts";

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
  renewReferral(db);
  migrate(db);
  return db;
}

/**
 * SQL that adds up daily P&L from the stored deals. Integer sums, so nothing is rounded.
 *  - profit, gain and loss come from buy and sell deals; a separate commission posting counts as commission;
 *    net = profit + commission + swap + fee.
 *  - a trade is a deal that closes volume, so each partial close is one trade, as in the MT5 report. Its result also
 *    carries its share of the opening costs. Those costs are not added to the day again: they were booked when opened.
 */
export const dailySql = (where: string) => `INSERT INTO daily_pnl
   SELECT connection_id, kh_date, SUM(CASE WHEN trade THEN profit_micro ELSE 0 END), SUM(commission_micro + CASE WHEN trade THEN 0 ELSE profit_micro END),
     SUM(swap_micro), SUM(fee_micro), SUM(net_micro), SUM(CASE WHEN trade THEN MAX(profit_micro, 0) ELSE 0 END), SUM(CASE WHEN trade THEN MIN(profit_micro, 0) ELSE 0 END),
     COUNT(*), SUM(closes), SUM(closes AND result > 0), SUM(closes AND result < 0)
   FROM (SELECT *, type IN ('DEAL_TYPE_BUY', 'DEAL_TYPE_SELL') AS trade, net_micro + open_cost_micro AS result,
       type IN ('DEAL_TYPE_BUY', 'DEAL_TYPE_SELL') AND (COALESCE(entry, 0) IN (1, 2, 3) OR (entry IS NULL AND profit_micro <> 0)) AS closes
     FROM broker_deals WHERE included = 1 AND connection_id IN (SELECT id FROM broker_connections) ${where})
   GROUP BY connection_id, kh_date;`;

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
  // 5: website accounts, hybrid sync, daily P&L. Additions only, so older code still runs on this database.
  // No table has a column for an MT5 password or a full MT5 login.
  `CREATE TABLE users (
     id TEXT PRIMARY KEY,
     email TEXT NOT NULL UNIQUE,
     name TEXT NOT NULL,
     password_hash TEXT NOT NULL,
     role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'admin')),
     status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled')),
     email_verified INTEGER,
     created INTEGER NOT NULL,
     updated INTEGER NOT NULL
   );
   CREATE TABLE user_sessions (
     id TEXT PRIMARY KEY,
     user TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
     created INTEGER NOT NULL,
     seen INTEGER NOT NULL,
     expires INTEGER NOT NULL
   );
   CREATE INDEX user_sessions_user ON user_sessions (user);
   CREATE TABLE user_tokens (
     hash TEXT PRIMARY KEY,
     user TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
     kind TEXT NOT NULL CHECK (kind IN ('verify', 'reset')),
     expires INTEGER NOT NULL
   );
   CREATE TABLE broker_registry (
     slug TEXT PRIMARY KEY,
     name TEXT NOT NULL,
     status TEXT NOT NULL CHECK (status IN ('pilot', 'planned'))
   );
   INSERT INTO broker_registry VALUES ('lirunex', 'Lirunex', 'pilot'), ('exness', 'Exness', 'pilot'), ('icmarkets', 'IC Markets', 'planned'),
     ('xm', 'XM', 'planned'), ('cxm', 'CXM', 'planned'), ('pepperstone', 'Pepperstone', 'planned'), ('fpmarkets', 'FP Markets', 'planned');
   CREATE TABLE broker_servers (
     mode TEXT NOT NULL,
     key TEXT NOT NULL,
     broker TEXT NOT NULL,
     server TEXT NOT NULL,
     type TEXT NOT NULL CHECK (type IN ('demo', 'real')),
     verified INTEGER NOT NULL,
     zone_verified INTEGER NOT NULL,
     seen INTEGER NOT NULL,
     PRIMARY KEY (mode, key)
   );
   ALTER TABLE broker_connections ADD COLUMN server_key TEXT;
   ALTER TABLE broker_connections ADD COLUMN ended TEXT;
   ALTER TABLE broker_connections ADD COLUMN viewed INTEGER;
   ALTER TABLE broker_connections ADD COLUMN synced INTEGER;
   ALTER TABLE broker_connections ADD COLUMN manifest TEXT;
   ALTER TABLE broker_connections ADD COLUMN manifest_at INTEGER;
   ALTER TABLE broker_deals ADD COLUMN entry INTEGER;
   ALTER TABLE broker_deals ADD COLUMN position_id TEXT;
   ALTER TABLE broker_deals ADD COLUMN open_cost_micro INTEGER NOT NULL DEFAULT 0;
   CREATE TABLE daily_pnl (
     connection_id TEXT NOT NULL REFERENCES broker_connections (id) ON DELETE CASCADE,
     kh_date TEXT NOT NULL,
     profit_micro INTEGER NOT NULL,
     commission_micro INTEGER NOT NULL,
     swap_micro INTEGER NOT NULL,
     fee_micro INTEGER NOT NULL,
     net_micro INTEGER NOT NULL,
     gain_micro INTEGER NOT NULL,
     loss_micro INTEGER NOT NULL,
     deals INTEGER NOT NULL,
     trades INTEGER NOT NULL,
     wins INTEGER NOT NULL,
     losses INTEGER NOT NULL,
     PRIMARY KEY (connection_id, kh_date)
   ) WITHOUT ROWID;
   CREATE TABLE account_snapshots (
     connection_id TEXT NOT NULL REFERENCES broker_connections (id) ON DELETE CASCADE,
     kh_date TEXT NOT NULL,
     at INTEGER NOT NULL,
     balance_micro INTEGER NOT NULL,
     equity_micro INTEGER NOT NULL,
     floating_micro INTEGER NOT NULL,
     credit_micro INTEGER NOT NULL,
     PRIMARY KEY (connection_id, kh_date)
   ) WITHOUT ROWID;
   CREATE TABLE sync_jobs (
     id TEXT PRIMARY KEY,
     connection_id TEXT NOT NULL REFERENCES broker_connections (id) ON DELETE CASCADE,
     user TEXT NOT NULL,
     kind TEXT NOT NULL,
     priority INTEGER NOT NULL,
     from_month TEXT NOT NULL,
     to_month TEXT NOT NULL,
     state TEXT NOT NULL CHECK (state IN ('queued', 'running')),
     attempts INTEGER NOT NULL DEFAULT 0,
     not_before INTEGER NOT NULL DEFAULT 0,
     created INTEGER NOT NULL,
     started INTEGER
   );
   CREATE UNIQUE INDEX sync_jobs_once ON sync_jobs (connection_id, from_month, to_month) WHERE state = 'queued';
   CREATE TABLE sync_history (
     id TEXT PRIMARY KEY,
     connection_id TEXT NOT NULL REFERENCES broker_connections (id) ON DELETE CASCADE,
     user TEXT NOT NULL,
     kind TEXT NOT NULL,
     from_month TEXT NOT NULL,
     to_month TEXT NOT NULL,
     result TEXT NOT NULL CHECK (result IN ('ok', 'partial', 'failed', 'cancelled')),
     error TEXT,
     deals INTEGER NOT NULL DEFAULT 0,
     created INTEGER NOT NULL,
     started INTEGER,
     finished INTEGER NOT NULL
   );
   CREATE INDEX sync_history_conn ON sync_history (connection_id, finished);
   CREATE INDEX sync_history_time ON sync_history (finished);
   CREATE TABLE worker_leases (
     id TEXT PRIMARY KEY,
     user TEXT NOT NULL,
     connection_id TEXT REFERENCES broker_connections (id) ON DELETE SET NULL,
     slot TEXT NOT NULL,
     server_key TEXT NOT NULL,
     created INTEGER NOT NULL,
     ended INTEGER,
     reason TEXT
   );
   CREATE INDEX worker_leases_time ON worker_leases (created);
   CREATE TABLE audit_events (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     at INTEGER NOT NULL,
     user TEXT,
     action TEXT NOT NULL,
     target TEXT NOT NULL DEFAULT ''
   );
   CREATE INDEX audit_events_time ON audit_events (at);
   ${dailySql("")}`,
  // 6: small choices of a signed-in person that follow them to another device, such as the starred timeframes
  `CREATE TABLE IF NOT EXISTS user_settings (
     user TEXT NOT NULL,
     key TEXT NOT NULL,
     value TEXT NOT NULL,
     updated INTEGER NOT NULL,
     PRIMARY KEY (user, key)
   ) WITHOUT ROWID;`,
  // 7: the drawings of a signed-in person, for each source and symbol. `rev` counts the changes there; `data` is NULL for a deleted one
  `CREATE TABLE IF NOT EXISTS chart_drawings (
     user TEXT NOT NULL,
     source TEXT NOT NULL,
     symbol TEXT NOT NULL,
     id TEXT NOT NULL,
     rev INTEGER NOT NULL,
     edited INTEGER NOT NULL,
     data TEXT,
     PRIMARY KEY (user, source, symbol, id)
   ) WITHOUT ROWID;
   CREATE INDEX IF NOT EXISTS chart_drawings_rev ON chart_drawings (user, source, symbol, rev);`,
  // 8: Academy: where a lesson's video comes from, a Khmer description, the featured lesson, categories the admins manage.
  // Additions only: older code still runs on this database. "How to read a candlestick" was written into the page itself; now it is a
  // lesson like the others (its video and picture stay in public/), so it can be edited, and its completion belongs to an account.
  `ALTER TABLE lessons ADD COLUMN description_km TEXT NOT NULL DEFAULT '';
   ALTER TABLE lessons ADD COLUMN source TEXT NOT NULL DEFAULT 'upload' CHECK (source IN ('upload', 'youtube', 'builtin'));
   ALTER TABLE lessons ADD COLUMN source_ref TEXT;
   ALTER TABLE lessons ADD COLUMN source_duration REAL;
   ALTER TABLE lessons ADD COLUMN featured INTEGER NOT NULL DEFAULT 0;
   CREATE TABLE lesson_categories (
     name TEXT PRIMARY KEY COLLATE NOCASE,
     name_km TEXT NOT NULL DEFAULT '',
     sort INTEGER NOT NULL
   );
   INSERT INTO lesson_categories VALUES ('Forex basics', 'មូលដ្ឋាន Forex', 0), ('Technical analysis', 'ការវិភាគបច្ចេកទេស', 1), ('ICT / SMC', '', 2),
     ('Risk management', 'ការគ្រប់គ្រងហានិភ័យ', 3), ('Trading psychology', 'ចិត្តសាស្ត្រជួញដូរ', 4), ('Trading strategies', 'យុទ្ធសាស្ត្រជួញដូរ', 5);
   INSERT OR IGNORE INTO lesson_categories SELECT DISTINCT category, '', 6 FROM lessons WHERE category <> '';
   UPDATE lessons SET category = (SELECT c.name FROM lesson_categories c WHERE c.name = lessons.category) WHERE category <> '';
   INSERT INTO lessons (id, title_km, title_en, description, description_km, category, sort, status, source, source_ref, source_duration, featured, created, updated, published_at)
     SELECT '00000000-0000-4000-8000-000000000001', 'របៀបអានទៀនតម្លៃ', 'How to read a candlestick', 'Read the open, high, low and close of two example candles.',
       'ស្វែងយល់ពី Open, High, Low និង Close តាមឧទាហរណ៍ទៀនពីរ។', 'Forex basics', 0, 'published', 'builtin', 'candles', 30, 1, at, at, at
     FROM (SELECT CAST(strftime('%s', 'now') AS INTEGER) * 1000 AS at);`,
  // 9: the profile picture of a website account. Nobody has a row until they choose one: without a row it is the first letter of the name.
  // The photo itself (256 x 256, some kilobytes) is in the row, so a new one replaces the old one in one step, no file is ever left
  // behind, and every backup of the database has it.
  `CREATE TABLE user_avatars (
     user TEXT PRIMARY KEY,
     kind TEXT NOT NULL CHECK (kind IN ('preset', 'photo')),
     preset TEXT,
     photo_id TEXT,
     photo BLOB,
     updated INTEGER NOT NULL,
     CHECK (CASE kind WHEN 'preset' THEN preset IS NOT NULL AND photo_id IS NULL AND photo IS NULL ELSE preset IS NULL AND photo_id IS NOT NULL AND length(photo) BETWEEN 1 AND 300000 END)
   );`,
  // 10: Sign in with Google. `sub` is Google's lasting name for one Google account: one for each website account, and one website account
  // for each. No token, address or name from Google is kept here. A request is the ten minutes between Google's answer and the password
  // of an account that already has the same address. Additions only: older code still runs on this database.
  `CREATE TABLE user_google (
     sub TEXT PRIMARY KEY,
     user TEXT NOT NULL UNIQUE REFERENCES users (id) ON DELETE CASCADE,
     linked INTEGER NOT NULL,
     used INTEGER NOT NULL
   );
   CREATE TABLE google_requests (
     hash TEXT PRIMARY KEY,
     user TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
     sub TEXT NOT NULL,
     owns INTEGER NOT NULL,
     expires INTEGER NOT NULL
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

/** Sign-ins, connections, admin actions. Never a password, code, address or full MT5 login. */
export function audit(user: string | null, action: string, target = "") {
  getDb().prepare("INSERT INTO audit_events (at, user, action, target) VALUES (?, ?, ?, ?)").run(Date.now(), user, action, target.slice(0, 120));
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

/** Replace an earlier Lirunex referral link in the stored listings. Every other link stays as the owner saved it. */
function renewReferral(d: DatabaseSync) {
  const renew = d.prepare("UPDATE brokers SET url = ?, updated = ? WHERE url = ?");
  for (const old of OLD_LIRUNEX_URLS) renew.run(LIRUNEX_URL, Date.now(), old);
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
