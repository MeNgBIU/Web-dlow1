// Owner tools for website accounts (ATC_ACCOUNTS=1). It never shows or sets a password.
//   node scripts/account.mjs list
//   node scripts/account.mjs admin <email>            may open /admin        member <email>   takes that away
//   node scripts/account.mjs disable <email>          signs the member out and ends their MT5 session        enable <email>
//   node scripts/account.mjs verify <email>           you checked yourself that this address belongs to the member
//   node scripts/account.mjs reset-link <email>       one-time link, 1 hour. Send it to that member only.
// On the pilot website use: node scripts/mt5-pilot.mjs account <command> ...
import { createHash, randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const file = process.env.ATC_DB_FILE || path.join(import.meta.dirname, "..", "data", "angkor.db");
const [cmd, address] = process.argv.slice(2);
const stop = (text) => {
  console.error(text);
  process.exit(1);
};
if (!existsSync(file)) stop("Database not found. Start the website once, then run this again.");
const db = new DatabaseSync(file);
if (db.prepare("PRAGMA user_version").get().user_version < 5) stop("Open the website once so it can update its database, then run this again.");

if (cmd === "list") {
  const day = (ms) => ms && new Date(ms + 7 * 36e5).toISOString().slice(0, 10);
  console.table(db.prepare("SELECT id, email, name, role, status, email_verified, created FROM users ORDER BY created").all().map((u) => ({ ...u, email_verified: day(u.email_verified) || "no", created: day(u.created) })));
  process.exit(0);
}
const changes = {
  admin: "role = 'admin'",
  member: "role = 'member'",
  disable: "status = 'disabled'",
  enable: "status = 'active'",
  verify: "email_verified = " + Date.now(),
};
if (!address || !(Object.hasOwn(changes, cmd ?? "") || cmd === "reset-link")) stop("Usage: node scripts/account.mjs list | admin | member | disable | enable | verify | reset-link <email>");
const u = db.prepare("SELECT id, status FROM users WHERE email = ?").get(address.trim().toLowerCase());
if (!u) stop("No account with that email.");
const log = () => db.prepare("INSERT INTO audit_events (at, user, action, target) VALUES (?, NULL, ?, ?)").run(Date.now(), "owner-" + cmd, u.id);
if (cmd === "reset-link") {
  if (u.status !== "active") stop("This account is disabled.");
  const token = randomBytes(32).toString("base64url");
  db.prepare("DELETE FROM user_tokens WHERE user = ? AND kind = 'reset'").run(u.id);
  db.prepare("INSERT INTO user_tokens (hash, user, kind, expires) VALUES (?, ?, 'reset', ?)").run(createHash("sha256").update(token).digest("hex"), u.id, Date.now() + 36e5);
  log();
  console.log(`Add this to the website address. It works once, for 1 hour:\n/account/reset?token=${token}`);
} else {
  db.prepare(`UPDATE users SET ${changes[cmd]}, updated = ? WHERE id = ?`).run(Date.now(), u.id);
  if (cmd === "disable") db.prepare("DELETE FROM user_sessions WHERE user = ?").run(u.id);
  log();
  console.log("Done.");
}
