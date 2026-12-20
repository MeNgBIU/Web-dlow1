// SIMULATED preview of the self-hosted MT5 flow on this PC: production build + connector with invented accounts.
// No broker, no real MT5 terminal. Uses its own database in data/mt5-sim (never the normal one).
//   npm run build && npm run mt5:sim      then open http://127.0.0.1:3105
// Test accounts (invented): mt5-connector/angkor_mt5/simulator.py. "Local test user" may use SIM-Lirunex-Demo,
// "Local test owner" may use SIM-Lirunex-Demo2, both with login 5550001. Only the owner sees SIM-Lirunex-Real (5550001),
// an invented "real-money" account, and it can be connected only after: npm run mt5:sim -- --real-approved
// The connector also offers SIM-Exness-Demo, a broker this site does not take: the website must never show or accept it.
// Passwords of these invented accounts are in simulator.py ("investor").
// This is MODE A: no domain, no VPS, no credentials. Emails the site would send are written to data/mt5-sim/outbox.
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
// The UI tests give their own folder and port, so they never touch the preview above.
const dir = process.env.ATC_SIM_DIR || path.join(root, "data", "mt5-sim");
const port = process.env.ATC_SIM_PORT || "3105";
const secret = randomBytes(32).toString("hex");
const server = (key, name, broker, zone, sure) => ({ key, broker, server: name, type: "demo", verified: true, server_timezone: zone, timezone_verified: sure });
for (const s of ["slot-1", "slot-2"]) {
  mkdirSync(path.join(dir, "slots", s), { recursive: true });
  writeFileSync(path.join(dir, "slots", s, "ANGKOR_SLOT.txt"), "simulated");
}
writeFileSync(path.join(dir, "worker.secret"), secret);
writeFileSync(
  path.join(dir, "config.json"),
  JSON.stringify({
    mode: "simulated",
    site_url: "http://127.0.0.1:" + port,
    slots_root: "slots",
    evidence_wait_seconds: 2,
    allow_real_accounts: true,
    servers: [
      server("sim-lirunex", "SIM-Lirunex-Demo", "Lirunex (SIMULATED)", "NY+7", true),
      server("sim-lirunex-2", "SIM-Lirunex-Demo2", "Lirunex (SIMULATED)", "UTC", false),
      { ...server("sim-lirunex-off", "SIM-Lirunex-Demo3", "Lirunex (SIMULATED)", "UTC", false), verified: false },
      { ...server("sim-lirunex-live", "SIM-Lirunex-Real", "Lirunex (SIMULATED)", "UTC", false), type: "real" },
      server("sim-exness", "SIM-Exness-Demo", "Exness (SIMULATED)", "UTC", false),
    ],
    slots: [
      { id: "slot-1", servers: ["sim-lirunex"] },
      { id: "slot-2", servers: ["sim-lirunex-2", "sim-lirunex-live", "sim-exness"] },
    ],
  }),
);
writeFileSync(
  path.join(dir, "pilots.json"),
  JSON.stringify([
    { user: "local-user", server: "sim-lirunex", login: "5550001" },
    { user: "local-owner", server: "sim-lirunex-2", login: "5550001" },
    { user: "local-owner", server: "sim-lirunex-2", login: "5550002" },
    { user: "local-owner", server: "sim-exness", login: "5550001" },
    { user: "local-owner", server: "sim-lirunex", login: "5550010" },
    { user: "local-owner", server: "sim-lirunex-live", login: "5550001" },
  ]),
);
const env = {
  ...process.env,
  ATC_LOCAL_AUTH: "1",
  ATC_PILOT_AUTH: "",
  ATC_ACCOUNTS: "1",
  ATC_MAIL_OUTBOX: path.join(dir, "outbox"),
  ATC_DB_FILE: path.join(dir, "site.db"),
  ATC_MT5_SELFHOST: "1",
  ATC_MT5_ALLOW_SIMULATED: "1",
  ATC_MT5_REAL_MEMBER: "local-owner",
  ATC_MT5_REAL_APPROVED: process.argv.includes("--real-approved") ? "1" : "", // locked, like the pilot site
  ATC_MT5_WORKER_SECRET: secret,
  ATC_MT5_PILOTS_FILE: path.join(dir, "pilots.json"),
  ATC_METAAPI_ENABLED: "",
};
const site = spawn(process.execPath, [path.join(root, "node_modules/next/dist/bin/next"), "start", "-p", port, "-H", "127.0.0.1"], { cwd: root, env, stdio: "inherit" });
const connector = spawn(path.join(root, "mt5-connector/.venv/Scripts/python.exe"), ["-m", "angkor_mt5", "--config", path.join(dir, "config.json")], { cwd: path.join(root, "mt5-connector"), stdio: "inherit" });
const stop = () => {
  site.kill();
  connector.kill();
};
for (const p of [site, connector]) p.on("exit", () => (stop(), process.exit()));
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
process.on("disconnect", stop); // started by the UI tests: Windows has no gentle signal, so closing the channel ends it
