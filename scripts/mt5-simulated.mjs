// SIMULATED preview of the self-hosted MT5 flow on this PC: production build + connector with invented accounts.
// No broker, no real MT5 terminal. Uses its own database in data/mt5-sim (never the normal one).
//   npm run build && npm run mt5:sim      then open http://127.0.0.1:3105
// Test accounts (invented): mt5-connector/angkor_mt5/simulator.py. "Local test user" may use SIM-Lirunex-Demo,
// "Local test owner" may use SIM-Exness-Demo, both with login 5550001.
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const dir = path.join(root, "data", "mt5-sim");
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
    site_url: "http://127.0.0.1:3105",
    slots_root: "slots",
    evidence_wait_seconds: 2,
    servers: [
      server("sim-lirunex", "SIM-Lirunex-Demo", "Lirunex (SIMULATED)", "NY+7", true),
      server("sim-exness", "SIM-Exness-Demo", "Exness (SIMULATED)", "UTC", false),
      { ...server("sim-other", "SIM-Other-Demo", "Other (SIMULATED)", "UTC", false), verified: false },
    ],
    slots: [
      { id: "slot-1", servers: ["sim-lirunex"] },
      { id: "slot-2", servers: ["sim-exness"] },
    ],
  }),
);
writeFileSync(
  path.join(dir, "pilots.json"),
  JSON.stringify([
    { user: "local-user", server: "sim-lirunex", login: "5550001" },
    { user: "local-owner", server: "sim-exness", login: "5550001" },
  ]),
);
const env = {
  ...process.env,
  ATC_LOCAL_AUTH: "1",
  ATC_PILOT_AUTH: "",
  ATC_DB_FILE: path.join(dir, "site.db"),
  ATC_MT5_SELFHOST: "1",
  ATC_MT5_ALLOW_SIMULATED: "1",
  ATC_MT5_WORKER_SECRET: secret,
  ATC_MT5_PILOTS_FILE: path.join(dir, "pilots.json"),
  ATC_METAAPI_ENABLED: "",
};
const site = spawn(process.execPath, [path.join(root, "node_modules/next/dist/bin/next"), "start", "-p", "3105", "-H", "127.0.0.1"], { cwd: root, env, stdio: "inherit" });
const connector = spawn(path.join(root, "mt5-connector/.venv/Scripts/python.exe"), ["-m", "angkor_mt5", "--config", path.join(dir, "config.json")], { cwd: path.join(root, "mt5-connector"), stdio: "inherit" });
const stop = () => {
  site.kill();
  connector.kill();
};
for (const p of [site, connector]) p.on("exit", () => (stop(), process.exit()));
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
