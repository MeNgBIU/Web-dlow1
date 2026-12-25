// Owner tools for website accounts (ATC_ACCOUNTS=1). It never shows or sets a password.
// <who> is the email address or the id (user-...) from the list.
//   node scripts/account.mjs list
//   node scripts/account.mjs admin <who>              ADMIN: may open /admin        user <who>   back to a normal USER
//   node scripts/account.mjs disable <who>            signs the member out and ends their MT5 session        enable <who>
//   node scripts/account.mjs verify <who>             you checked yourself that this address belongs to the member
//   node scripts/account.mjs reset-link <who>         one-time link, 1 hour. Send it to that member only.
//   node scripts/account.mjs google-off <who>         forgets which Google account belongs to it. The website account stays.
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
  console.table(db.prepare("SELECT id, email, name, role, status, email_verified, created FROM users ORDER BY created").all().map((u) => ({ ...u, role: u.role === "admin" ? "ADMIN" : "USER", email_verified: day(u.email_verified) || "no", created: day(u.created) })));
  process.exit(0);
}
const changes = {
  admin: "role = 'admin'",
  user: "role = 'member'",
  member: "role = 'member'", // the earlier name of the same command
  disable: "status = 'disabled'",
  enable: "status = 'active'",
  verify: "email_verified = " + Date.now(),
};
if (!address || !(Object.hasOwn(changes, cmd ?? "") || cmd === "reset-link" || cmd === "google-off")) stop("Usage: node scripts/account.mjs list | admin | user | disable | enable | verify | reset-link | google-off <email or id>");
const u = db.prepare("SELECT id, status FROM users WHERE email = ? OR id = ?").get(address.trim().toLowerCase(), address.trim());
if (!u) stop("No account with that email or id. See: list");
const google = db.prepare("PRAGMA user_version").get().user_version >= 10 && !!db.prepare("SELECT 1 FROM user_google WHERE user = ?").get(u.id);
const log = () => db.prepare("INSERT INTO audit_events (at, user, action, target) VALUES (?, NULL, ?, ?)").run(Date.now(), "owner-" + cmd, u.id);
if (cmd === "reset-link") {
  if (u.status !== "active") stop("This account is disabled.");
  const token = randomBytes(32).toString("base64url");
  db.prepare("DELETE FROM user_tokens WHERE user = ? AND kind = 'reset'").run(u.id);
  db.prepare("INSERT INTO user_tokens (hash, user, kind, expires) VALUES (?, ?, 'reset', ?)").run(createHash("sha256").update(token).digest("hex"), u.id, Date.now() + 36e5);
  log();
  console.log(`Add this to the website address. It works once, for 1 hour:\n/account/reset?token=${token}`);
} else if (cmd === "google-off") {
  if (!google) stop("This account is not connected to Google.");
  db.prepare("DELETE FROM user_google WHERE user = ?").run(u.id);
  db.prepare("DELETE FROM user_sessions WHERE user = ?").run(u.id);
  log();
  console.log("Done. Google no longer opens this account, and it is signed out everywhere. If it has no password yet, make one with: reset-link");
} else {
  db.prepare(`UPDATE users SET ${changes[cmd]}, updated = ? WHERE id = ?`).run(Date.now(), u.id);
  // Google never opens an admin account, so a browser that came in through Google must not become an admin either.
  if (cmd === "disable" || (cmd === "admin" && google)) db.prepare("DELETE FROM user_sessions WHERE user = ?").run(u.id);
  log();
  console.log(cmd === "admin" ? "Done. This account is ADMIN now. Sign in at /admin/login with its own email and password." + (google ? " Google sign-in does not open an admin account, and it was signed out everywhere. If it has no password yet, make one with: reset-link" : "") : "Done.");
}
