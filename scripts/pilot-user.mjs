// Invited pilot members (used when ATC_PILOT_AUTH=1). The access code is shown once; only its hash is stored.
//   node scripts/pilot-user.mjs add "Name"      node scripts/pilot-user.mjs list      node scripts/pilot-user.mjs revoke <id>
// Which demo accounts a member may connect (data/mt5-pilots.json). <server> is the key in the connector's config.json;
// <login> is the account number, never a password. <id> is a pilot member or a website account (scripts/account.mjs list).
//   node scripts/pilot-user.mjs approve <id> <server> <login>      node scripts/pilot-user.mjs unapprove <id> <server> <login>
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const file = process.env.ATC_DB_FILE || path.join(import.meta.dirname, "..", "data", "angkor.db");
const approvals = process.env.ATC_MT5_PILOTS_FILE || path.join(import.meta.dirname, "..", "data", "mt5-pilots.json");
const [cmd, arg, server, login] = process.argv.slice(2);

function readApprovals() {
  if (!existsSync(approvals)) return [];
  let list;
  try {
    list = JSON.parse(readFileSync(approvals, "utf8").replace(/^\uFEFF/, ""));
  } catch {}
  if (!Array.isArray(list)) {
    console.error(`${approvals} is not valid. Fix or rename it first; nothing was changed.`);
    process.exit(1);
  }
  return list;
}
function writeApprovals(list) {
  mkdirSync(path.dirname(approvals), { recursive: true });
  writeFileSync(approvals + ".tmp", JSON.stringify(list, null, 2) + "\n");
  renameSync(approvals + ".tmp", approvals); // the website never sees a half-written file
}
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
  if (r.changes) writeApprovals(readApprovals().filter((p) => p.user !== arg));
  console.log(r.changes ? "Revoked, with every account approval." : "No active member with that id.");
} else if ((cmd === "approve" || cmd === "unapprove") && arg && /^[a-z0-9-]{2,40}$/.test(server || "") && /^\d{4,12}$/.test(login || "")) {
  const list = readApprovals();
  const rest = list.filter((p) => !(p.user === arg && p.server === server && String(p.login) === login));
  const accounts = db.prepare("PRAGMA user_version").get().user_version >= 5;
  const active = db.prepare("SELECT 1 FROM pilot_users WHERE id = ? AND revoked IS NULL").get(arg) || (accounts && db.prepare("SELECT 1 FROM users WHERE id = ? AND status = 'active'").get(arg));
  if (cmd === "approve" && !active) {
    console.error("No active member with that id. Use: node scripts/pilot-user.mjs list, or node scripts/account.mjs list");
    process.exit(1);
  }
  writeApprovals(cmd === "approve" ? [...rest, { user: arg, server, login }] : rest);
  console.log(cmd === "approve" ? "Approved." : rest.length < list.length ? "Approval removed. An open session ends at its next update." : "There was no such approval.");
} else if (cmd === "list") {
  console.table(db.prepare("SELECT id, name, CASE WHEN revoked IS NULL THEN 'active' ELSE 'revoked' END AS state FROM pilot_users ORDER BY created").all());
  console.table(readApprovals().map((p) => ({ member: p.user, server: p.server, login: "•••" + String(p.login).slice(-3) })));
} else {
  console.log('Usage: node scripts/pilot-user.mjs add "Name" | list | revoke <id> | approve <id> <server> <login> | unapprove <id> <server> <login>');
  process.exitCode = 1;
}
