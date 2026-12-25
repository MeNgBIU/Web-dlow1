// Private demo pilot of the self-hosted MT5 connection on this PC: its own database, members and settings in
// data/mt5-pilot/, port 3010, reached only through Tailscale Serve. The normal website and its data are not used.
//   npm run build && npm run mt5:pilot                       start the pilot website
//   node scripts/mt5-pilot.mjs member add "Owner"            the same commands as scripts/pilot-user.mjs
//   node scripts/mt5-pilot.mjs account list                  website accounts: the same commands as scripts/account.mjs
//   node scripts/mt5-pilot.mjs reconcile "Report.html" --zone UTC+3
//   node scripts/mt5-pilot.mjs timings [--hours 24]          how long sign-ins, waiting and syncs took
//   node scripts/mt5-pilot.mjs mode                          pilot or production, and what is still missing
//   node scripts/mt5-pilot.mjs mode pilot | production       pilot: every MT5 login needs your approval (Admin, MT5 accounts).
//                                                            production: members connect Lirunex demo accounts without it.
//   node scripts/mt5-pilot.mjs real test <account-id> <server-key> <login>
//                                                            allow exactly one real-money account of one person, read-only
//   node scripts/mt5-pilot.mjs real everyone | off           for all members (production only, after the test matched), or nobody
//   node scripts/mt5-pilot.mjs google [on | off]             the button "Continue with Google" on the sign-in pages
//   node scripts/mt5-pilot.mjs market <member-id> | off      the one member who sees the native chart (the broker's prices)
// Copy C:\AngkorMT5\worker.secret from the VPS into data/mt5-pilot/ yourself, then start the pilot again.
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const PORT = "3010";
const root = path.resolve(import.meta.dirname, "..");
const dir = process.env.ATC_PILOT_DIR || path.join(root, "data", "mt5-pilot"); // the tests use a folder of their own
const files = { ATC_DB_FILE: path.join(dir, "site.db"), ATC_MT5_PILOTS_FILE: path.join(dir, "pilots.json") };
const [cmd, ...args] = process.argv.slice(2);

const tools = { member: "pilot-user.mjs", account: "account.mjs", reconcile: "mt5-reconcile.mjs", timings: "mt5-timings.mjs" };
const realFile = path.join(dir, "real-member");
const approvedFile = path.join(dir, "real-approved"); // "all": for everyone, in production mode only
const productionFile = path.join(dir, "production-mode");
const matched = (type) => existsSync(path.join(dir, type + "-report-matched")); // written when a report matched every deal of such an account
const RESTART = "Restart the pilot website to apply.";
const read = (sql, ...a) => (existsSync(files.ATC_DB_FILE) ? new DatabaseSync(files.ATC_DB_FILE, { readOnly: true }).prepare(sql).all(...a) : []);
if (Object.hasOwn(tools, cmd ?? "")) {
  const status = spawnSync(process.execPath, [path.join(import.meta.dirname, tools[cmd]), ...args], { env: { ...process.env, ...files, ATC_MATCHED_DIR: dir }, stdio: "inherit" }).status ?? 1;
  process.exit(status);
}
if (cmd === "mode") {
  const [to, yes] = args;
  if (to === "pilot") {
    rmSync(productionFile, { force: true });
    console.log("Mode: PILOT. Every MT5 login needs your approval. " + RESTART);
    process.exit(0);
  }
  if (to && to !== "production") stop("Usage: node scripts/mt5-pilot.mjs mode [pilot | production]");
  const needed = [
    [matched("demo"), "a demo account matched its MT5 report (reconcile command)"],
    [read("SELECT 1 FROM users WHERE role = 'admin' AND status = 'active'").length > 0, "there is an admin account (account admin command)"],
  ];
  console.log("Mode now: " + (existsSync(productionFile) ? "PRODUCTION" : "PILOT"));
  console.log("Needed for production:");
  for (const [ok, what] of needed) console.log(`  ${ok ? "yes    " : "MISSING"}  ${what}`);
  console.log("Look at these yourself, the command cannot check them:");
  console.log("  - capacity: Measure-AngkorMT5.ps1 on the VPS and the timings command here. One slot serves one open account at a time.");
  console.log("  - security: the open points at the end of docs/SECURITY_REPORT.md (no mail provider, no two-step sign-in).");
  if (!to) process.exit(0);
  if (needed.some(([ok]) => !ok)) stop("Nothing was changed: something needed is missing.");
  if (yes !== "--approved") stop("Nothing was changed. When you approve these results: node scripts/mt5-pilot.mjs mode production --approved");
  writeFileSync(productionFile, new Date().toISOString());
  console.log("Mode: PRODUCTION. Members connect Lirunex demo accounts without your approval. Real accounts stay as they were. " + RESTART);
  process.exit(0);
}
if (cmd === "real") {
  const [what, id, server, login] = args;
  if (!["test", "everyone", "off"].includes(what)) stop("Usage: node scripts/mt5-pilot.mjs real test <account-id> <server-key> <login> | everyone | off");
  if (what === "everyone") {
    if (!existsSync(productionFile) || !matched("real")) stop("Real accounts stay closed for members: this needs production mode, and a real account that matched its MT5 report.");
    if (id !== "--approved") stop("Nothing was changed. When you approve real accounts for all members: node scripts/mt5-pilot.mjs real everyone --approved");
    writeFileSync(approvedFile, "all");
    console.log("Real-money accounts: OPEN to all members, read-only. " + RESTART);
    process.exit(0);
  }
  const servers = read("SELECT key, server, type, verified FROM broker_servers WHERE mode = 'live'");
  if (what === "test") {
    if (!read("SELECT 1 FROM pilot_users WHERE id = ? AND revoked IS NULL UNION SELECT 1 FROM users WHERE id = ? AND status = 'active'", id || "", id || "").length) stop("No active account with that id. Use: node scripts/mt5-pilot.mjs account list");
    const s = servers.find((x) => x.key === server);
    const real = servers.filter((x) => x.type === "real").map((x) => `${x.key} (${x.server})`);
    if (s?.type !== "real" || !s.verified) stop(`Not a verified real server of the connector: ${server || "(none given)"}. It has: ${real.join(", ") || "no real server yet. Add it on the VPS first (RUNBOOK-KH.md, part G)"}.`);
    if (!/^\d{4,12}$/.test(login || "")) stop("The login is the MT5 account number, 4 to 12 digits. Never type a password here.");
  }
  // Only one real account at a time: earlier approvals of real servers are taken back first.
  rmSync(approvedFile, { force: true });
  rmSync(realFile, { force: true });
  let list = [];
  try {
    if (existsSync(files.ATC_MT5_PILOTS_FILE)) list = JSON.parse(readFileSync(files.ATC_MT5_PILOTS_FILE, "utf8").replace(/^\uFEFF/, ""));
  } catch {
    stop("pilots.json is not valid. Fix it first. Real accounts are OFF.");
  }
  list = list.filter((p) => servers.find((s) => s.key === p.server)?.type !== "real");
  if (what === "test") list.push({ user: id, server, login });
  writeFileSync(files.ATC_MT5_PILOTS_FILE + ".tmp", JSON.stringify(list, null, 2) + "\n");
  renameSync(files.ATC_MT5_PILOTS_FILE + ".tmp", files.ATC_MT5_PILOTS_FILE);
  if (what === "test") {
    writeFileSync(realFile, id);
    writeFileSync(approvedFile, "1");
  }
  console.log(what === "off" ? "Real-money accounts: OFF. " + RESTART : `Real-money accounts: ONE account may connect, read-only: ${server}, login •••${login.slice(-3)}. Use the INVESTOR password. ${RESTART}`);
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
// The website's own client ID in Google Cloud. It is public: every visitor's browser gets it. The client secret is not used anywhere.
const GOOGLE_CLIENT_ID = "515492160849-34cfakkh4rbd2i8smpe79jh2k6tjqk1h.apps.googleusercontent.com";
const googleOff = path.join(dir, "google-off");
if (cmd === "google") {
  const [to] = args;
  if (to && to !== "on" && to !== "off") stop("Usage: node scripts/mt5-pilot.mjs google [on | off]");
  if (to === "off") writeFileSync(googleOff, "");
  if (to === "on") rmSync(googleOff, { force: true });
  console.log(`Google sign-in: ${existsSync(googleOff) ? "OFF. Email and password work as before; accounts made with Google need a reset-link to get a password" : "ON"}.${to ? " " + RESTART : ""}`);
  process.exit(0);
}
if (cmd) stop("Usage: node scripts/mt5-pilot.mjs [member ... | account ... | reconcile ... | timings ... | mode ... | real ... | google ... | market ...]");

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
  ATC_ACCOUNTS: "1", // website accounts with email and password
  ATC_LOCAL_AUTH: "0", // the password-free test sign-in stays off
  ATC_GOOGLE_CLIENT_ID: existsSync(googleOff) ? "" : GOOGLE_CLIENT_ID,
  ATC_MT5_ALLOW_SIMULATED: "",
  ATC_MT5_REAL_MEMBER: existsSync(realFile) ? readFileSync(realFile, "utf8").trim() : "",
  ATC_MT5_REAL_APPROVED: existsSync(approvedFile) ? (readFileSync(approvedFile, "utf8").trim() === "all" ? "all" : "1") : "",
  ATC_MT5_MODE: existsSync(productionFile) ? "production" : "pilot",
  ATC_MT5_PROVEN: ["demo", "real"].filter(matched).join(","), // shown on the admin page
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
console.log(`Mode: ${env.ATC_MT5_MODE.toUpperCase()}. Real-money accounts: ${env.ATC_MT5_MODE === "production" && env.ATC_MT5_REAL_APPROVED === "all" ? "all members" : env.ATC_MT5_REAL_MEMBER && env.ATC_MT5_REAL_APPROVED ? "one test account" : "OFF"}`);
console.log(secret ? "Connector secret: found." : "Connector secret: MISSING. Copy worker.secret from the VPS into data/mt5-pilot/, then start again.");
