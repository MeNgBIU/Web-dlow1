// Private demo pilot of the self-hosted MT5 connection on this PC: its own database, members and settings in
// data/mt5-pilot/, port 3010, reached only through Tailscale Serve. The normal website and its data are not used.
//   npm run build && npm run mt5:pilot                       start the pilot website
//   node scripts/mt5-pilot.mjs member add "Owner"            the same commands as scripts/pilot-user.mjs
//   node scripts/mt5-pilot.mjs account list                  website accounts: the same commands as scripts/account.mjs
//   node scripts/mt5-pilot.mjs reconcile "Report.html" --zone UTC+3
//   node scripts/mt5-pilot.mjs timings [--hours 24]          how long sign-ins, waiting and syncs took
//   node scripts/mt5-pilot.mjs real <member-id> | off        the one member who sees real-money servers (nobody at first)
//   node scripts/mt5-pilot.mjs real approve | lock           the owner's approval to connect them, read-only (locked at first).
//                                                            It needs a demo account that matched its MT5 report first.
//   node scripts/mt5-pilot.mjs market <member-id> | off      the one member who sees the native chart (the broker's prices)
// Copy C:\AngkorMT5\worker.secret from the VPS into data/mt5-pilot/ yourself, then start the pilot again.
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const PORT = "3010";
const root = path.resolve(import.meta.dirname, "..");
const dir = path.join(root, "data", "mt5-pilot");
const files = { ATC_DB_FILE: path.join(dir, "site.db"), ATC_MT5_PILOTS_FILE: path.join(dir, "pilots.json") };
const [cmd, ...args] = process.argv.slice(2);

const tools = { member: "pilot-user.mjs", account: "account.mjs", reconcile: "mt5-reconcile.mjs", timings: "mt5-timings.mjs" };
const realFile = path.join(dir, "real-member");
const approvedFile = path.join(dir, "real-approved");
const demoFile = path.join(dir, "demo-report-matched"); // written when a report matched every deal of a demo account
if (Object.hasOwn(tools, cmd ?? "")) {
  const status = spawnSync(process.execPath, [path.join(import.meta.dirname, tools[cmd]), ...args], { env: { ...process.env, ...files }, stdio: "inherit" }).status ?? 1;
  if (cmd === "reconcile" && status === 0) writeFileSync(demoFile, new Date().toISOString());
  process.exit(status);
}
if (cmd === "real") {
  const id = args[0] || "";
  if (id === "approve") {
    if (!existsSync(realFile)) stop("Name the member first: node scripts/mt5-pilot.mjs real <member-id>");
    if (!existsSync(demoFile)) stop("Real accounts stay locked: no demo account has matched its MT5 report yet. Run the reconcile command first.");
    writeFileSync(approvedFile, new Date().toISOString());
    console.log("Real-money accounts: APPROVED, read-only. Restart the pilot website to apply.");
    process.exit(0);
  }
  rmSync(approvedFile, { force: true }); // lock, off or another member: the approval must be given again
  if (id === "lock") {
    console.log("Real-money accounts: LOCKED. Restart the pilot website to apply.");
    process.exit(0);
  }
  if (id === "off") rmSync(realFile, { force: true });
  else {
    if (!/^pilot-[a-f0-9]{8}$/.test(id)) stop("Usage: node scripts/mt5-pilot.mjs real <member-id> | approve | lock | off");
    const active = existsSync(files.ATC_DB_FILE) && new DatabaseSync(files.ATC_DB_FILE, { readOnly: true }).prepare("SELECT 1 FROM pilot_users WHERE id = ? AND revoked IS NULL").get(id);
    if (!active) stop("No active member with that id. Use: node scripts/mt5-pilot.mjs member list");
    writeFileSync(realFile, id);
  }
  console.log(`Real-money accounts: ${id === "off" ? "OFF" : "shown only to " + id + ", locked until you approve"}. Restart the pilot website to apply.`);
  process.exit(0);
}
const marketFile = path.join(dir, "market-viewer");
const publicFile = path.join(dir, "market-public");
if (cmd === "market") {
  const id = args[0] || "";
  if (id === "public" || id === "private") {
    if (id === "public") writeFileSync(publicFile, "");
    else rmSync(publicFile, { force: true });
    console.log(id === "public" ? "Native chart: guests may watch, on this PC and in your private Tailscale network only." : "Native chart: guests may NOT watch.");
    console.log("Restart the pilot website to apply. Showing the broker's prices on a public address needs its written permission first.");
    process.exit(0);
  }
  if (id === "off") rmSync(marketFile, { force: true });
  else {
    const active =
      /^(pilot|user)-[\w-]+$/.test(id) &&
      existsSync(files.ATC_DB_FILE) &&
      new DatabaseSync(files.ATC_DB_FILE, { readOnly: true }).prepare("SELECT 1 FROM pilot_users WHERE id = ? AND revoked IS NULL UNION SELECT 1 FROM users WHERE id = ? AND status = 'active'").get(id, id);
    if (!active) stop("No active member with that id. Use: node scripts/mt5-pilot.mjs member list");
    writeFileSync(marketFile, id);
  }
  console.log(`Native chart: ${id === "off" ? "OFF for members" : "shown only to " + id}. Restart the pilot website to apply.`);
  process.exit(0);
}
if (cmd) stop("Usage: node scripts/mt5-pilot.mjs [member ... | account ... | reconcile ... | timings ... | real ... | market ...]");

function stop(message) {
  console.error(message);
  process.exit(1);
}

/** This PC's private HTTPS name. Only devices in the owner's own tailnet can open it. */
function origin() {
  const installed = path.join(process.env.ProgramFiles || "C:\\Program Files", "Tailscale", "tailscale.exe");
  let why = "";
  try {
    const s = JSON.parse(execFileSync(existsSync(installed) ? installed : "tailscale", ["status", "--json"], { encoding: "utf8", maxBuffer: 1e7, stdio: ["ignore", "pipe", "pipe"] }));
    const name = String(s.Self?.DNSName || "").replace(/\.$/, "");
    if (s.BackendState === "Running" && name.endsWith(".ts.net")) return "https://" + name;
    why = `state ${s.BackendState}, private name ${name ? "found" : "missing"}`;
  } catch (e) {
    why = String(e.stderr || e.code || e.name).trim().slice(0, 200);
  }
  stop(`Tailscale is not connected on this PC (${why}). Open Tailscale, sign in, then start again.`);
}

if (!existsSync(path.join(root, ".next", "BUILD_ID"))) stop("Run first: npm run build");
mkdirSync(dir, { recursive: true });
const session = path.join(dir, "session-secret");
if (!existsSync(session)) writeFileSync(session, randomBytes(32).toString("hex"), { mode: 0o600 });
const worker = path.join(dir, "worker.secret");
const secret = existsSync(worker) ? readFileSync(worker, "utf8").replace(/^\uFEFF/, "").trim() : "";
if (secret && !/^[a-f0-9]{64}$/.test(secret)) stop("data/mt5-pilot/worker.secret is not the file from the VPS (64 characters expected).");

const env = {
  ...process.env,
  ...files,
  ATC_MEDIA_DIR: path.join(dir, "media"),
  ATC_SESSION_SECRET: readFileSync(session, "utf8").trim(),
  ATC_MT5_SELFHOST: "1",
  ATC_MT5_WORKER_SECRET: secret,
  ATC_MT5_PUBLIC_ORIGIN: origin(),
  ATC_PILOT_AUTH: "1", // invited members use an access code
  ATC_ACCOUNTS: "1", // or an email account; its MT5 accounts still need the owner's approval
  ATC_LOCAL_AUTH: "0", // the password-free test sign-in stays off
  ATC_MT5_ALLOW_SIMULATED: "",
  ATC_MT5_REAL_MEMBER: existsSync(realFile) ? readFileSync(realFile, "utf8").trim() : "",
  ATC_MT5_REAL_APPROVED: existsSync(approvedFile) ? "1" : "",
  ATC_MARKET_VIEWERS: existsSync(marketFile) ? readFileSync(marketFile, "utf8").trim() : "", // admins may always watch
  ATC_MARKET_PUBLIC: existsSync(publicFile) ? "test" : "", // refused by the website on any address that is not private
  ATC_METAAPI_ENABLED: "",
  ATC_METAAPI_TOKEN: "",
  ATC_TEST_MODE: "",
};
const site = spawn(process.execPath, [path.join(root, "node_modules/next/dist/bin/next"), "start", "-p", PORT, "-H", "127.0.0.1"], { cwd: root, env, stdio: "inherit" });
site.on("exit", (code) => process.exit(code ?? 0));
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => site.kill());

// The first request creates the pilot database, so members can be added right away.
for (let i = 0; i < 60; i++) {
  if (await fetch(`http://127.0.0.1:${PORT}/api/brokers`).then((r) => r.ok, () => false)) break;
  await new Promise((r) => setTimeout(r, 500));
}
console.log(`Real-money accounts: ${env.ATC_MT5_REAL_MEMBER ? env.ATC_MT5_REAL_MEMBER + (env.ATC_MT5_REAL_APPROVED ? " (approved)" : " (LOCKED)") : "OFF"}`);
console.log(secret ? "Connector secret: found." : "Connector secret: MISSING. Copy worker.secret from the VPS into data/mt5-pilot/, then start again.");
