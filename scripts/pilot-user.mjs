// Invited pilot members (used when ATC_PILOT_AUTH=1). The access code is shown once; only its hash is stored.
//   node scripts/pilot-user.mjs add "Name"      node scripts/pilot-user.mjs list      node scripts/pilot-user.mjs revoke <id>
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const file = process.env.ATC_DB_FILE || path.join(import.meta.dirname, "..", "data", "angkor.db");
const [cmd, arg] = process.argv.slice(2);
if (!existsSync(file)) {
  console.error("Database not found. Start the website once, then run this again.");
  process.exit(1);
}
const db = new DatabaseSync(file);
if (db.prepare("PRAGMA user_version").get().user_version < 4) {
  console.error("Open the website once so it can update its database, then run this again.");
  process.exit(1);
}
if (cmd === "add" && arg?.trim()) {
  const id = "pilot-" + randomUUID().slice(0, 8);
  const code = "ATM-" + randomBytes(20).toString("base64url");
  db.prepare("INSERT INTO pilot_users (id, name, code_hash, created) VALUES (?, ?, ?, ?)").run(id, arg.trim().slice(0, 60), createHash("sha256").update(code).digest("hex"), Date.now());
  console.log(`Member id:   ${id}\nAccess code: ${code}\nThe code is shown only now. Give it to this member privately.`);
} else if (cmd === "revoke" && arg) {
  const r = db.prepare("UPDATE pilot_users SET revoked = ? WHERE id = ? AND revoked IS NULL").run(Date.now(), arg);
  console.log(r.changes ? "Revoked." : "No active member with that id.");
} else if (cmd === "list") {
  console.table(db.prepare("SELECT id, name, CASE WHEN revoked IS NULL THEN 'active' ELSE 'revoked' END AS state FROM pilot_users ORDER BY created").all());
} else {
  console.log('Usage: node scripts/pilot-user.mjs add "Name" | list | revoke <id>');
  process.exitCode = 1;
}
