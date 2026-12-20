// mt5-connector/vps/Use-Lirunex.ps1 in a temporary folder that looks like C:\AngkorMT5, with the real MetaQuotes-signed
// terminal64.exe of this PC as the program to copy (never started). The Windows task and the connector are stand-ins.
// This shows what the script does with the files. It is not evidence about the VPS. Run: npm run test:mt5
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";

const here = path.join(import.meta.dirname, "..", "mt5-connector");
const signed = path.join(process.env.ProgramFiles || "C:\\Program Files", "MetaTrader 5", "terminal64.exe");
const skip = !existsSync(signed) || !existsSync(path.join(here, ".venv")) ? "needs MetaTrader 5 and the connector's Python on this PC" : false;
const root = mkdtempSync(path.join(tmpdir(), "use-lirunex-"));
const source = path.join(root, "Lirunex MT5 Terminal");
if (!skip) {
  mkdirSync(source);
  cpSync(signed, path.join(source, "terminal64.exe"));
}
after(() => rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }));

const server = (key, broker, name, type, verified) => ({ key, broker, server: name, type, verified, server_timezone: "", timezone_verified: false });
/** The settings the VPS reported on 2026-12-20: one unverified Lirunex demo server and 63 Exness servers, real ones too. */
const before = () => ({
  mode: "live",
  site_url: "https://site.example.test",
  secret_file: "worker.secret",
  slots_root: "slots",
  evidence_wait_seconds: 60,
  servers: [
    server("lirunex-demo", "Lirunex", "LirunexLimited-Demo", "demo", false),
    ...Array.from({ length: 16 }, (_, i) => server("exness-mt5trial" + i, "Exness", "Exness-MT5Trial" + i, "demo", true)),
    ...Array.from({ length: 47 }, (_, i) => server("exness-mt5real" + i, "Exness", "Exness-MT5Real" + i, "real", true)),
  ],
  slots: [{ id: "slot-1", servers: ["exness-mt5trial0", "exness-mt5real0"] }],
  allow_real_accounts: true,
});

let count = 0;
/** One installation. `answers`: does the started connector reach the website? `broken`: stopping it fails. */
function install({ config = before(), answers = true, broken = false } = {}) {
  const dir = path.join(root, "install-" + ++count);
  mkdirSync(path.join(dir, "slots", "slot-1"), { recursive: true });
  mkdirSync(path.join(dir, "logs"));
  mkdirSync(path.join(dir, "vps"));
  symlinkSync(path.join(here, ".venv"), path.join(dir, ".venv"), "junction");
  symlinkSync(path.join(here, "angkor_mt5"), path.join(dir, "angkor_mt5"), "junction");
  cpSync(path.join(here, "vps", "New-AngkorSlot.ps1"), path.join(dir, "vps", "New-AngkorSlot.ps1"));
  writeFileSync(path.join(dir, "slots", "slot-1", "terminal64.exe"), "x");
  writeFileSync(path.join(dir, "slots", "slot-1", "ANGKOR_SLOT.txt"), "x");
  writeFileSync(path.join(dir, "worker.secret"), "stand-in, not a secret");
  writeFileSync(path.join(dir, "config.json"), JSON.stringify(config, null, 2));
  writeFileSync(path.join(dir, "logs", "connector.log"), "2026-12-19 10:00:00,000 INFO website reached (after 1 s)\r\n"); // old news must not count
  const started = answers ? `Add-Content "$InstallDir\\logs\\connector.log" ((Get-Date).ToString('yyyy-MM-dd HH:mm:ss') + ',000 INFO website reached (after 1 s)')` : "";
  writeFileSync(
    path.join(dir, "vps", "Control-AngkorMT5.ps1"),
    `param([string]$Do, [string]$InstallDir)\nAdd-Content "$InstallDir\\calls.txt" $Do\n${broken ? "if ($Do -eq 'Stop') { exit 1 }\n" : ""}if ($Do -eq 'Start') { ${started} }\nexit 0\n`,
  );
  return dir;
}
const read = (dir, name = "config.json") => JSON.parse(readFileSync(path.join(dir, name), "utf8"));
const calls = (dir) => (existsSync(path.join(dir, "calls.txt")) ? readFileSync(path.join(dir, "calls.txt"), "utf8").trim().split(/\s+/) : []);
function run(dir, args = "", { running = true } = {}) {
  const ps = `function Get-ScheduledTask { ${running ? "[pscustomobject]@{ State = 'Running' }" : ""} }\n& '${path.join(here, "vps", "Use-Lirunex.ps1")}' -InstallDir '${dir}' -WaitSeconds 3 ${args}\nexit $LASTEXITCODE`;
  const r = spawnSync("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", ps], { encoding: "utf8" });
  return { code: r.status, out: r.stdout + r.stderr };
}

test("-CheckOnly says what would happen and changes no file", { skip }, () => {
  const dir = install();
  const was = readFileSync(path.join(dir, "config.json"));
  const r = run(dir, `-CheckOnly -Source '${source}'`);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /take out: 63/);
  assert.match(r.out, /slot-2 is new/);
  assert.match(r.out, /PASS {2}Check only/);
  assert.deepEqual(readFileSync(path.join(dir, "config.json")), was);
  assert.ok(!existsSync(path.join(dir, "config.json.before-lirunex")) && !existsSync(path.join(dir, "slots", "slot-2")));
  assert.deepEqual(calls(dir), []);
});

test("the change: Lirunex demo only, real money off, the rest kept; the connector comes back; again does nothing; -Undo goes back", { skip }, () => {
  const dir = install();
  const was = before();
  const r = run(dir, `-Source '${source}'`);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /PASS {2}The connector is online again/);
  const now = read(dir);
  assert.deepEqual(now.servers, [{ ...was.servers[0], verified: true }]);
  assert.deepEqual(now.slots, [{ id: "slot-2", servers: ["lirunex-demo"] }]);
  assert.equal(now.allow_real_accounts, false);
  for (const k of ["mode", "site_url", "secret_file", "slots_root", "evidence_wait_seconds"]) assert.equal(now[k], was[k], k);
  assert.equal(readFileSync(path.join(dir, "worker.secret"), "utf8"), "stand-in, not a secret");
  assert.ok(existsSync(path.join(dir, "slots", "slot-1", "terminal64.exe")), "the other broker's folder stays");
  assert.match(readFileSync(path.join(dir, "slots", "slot-2", "config", "common.ini"), "utf16le"), /AllowLiveTrading=0[\s\S]*Enabled=0/);
  assert.deepEqual(read(dir, "config.json.before-lirunex"), was);
  assert.deepEqual(calls(dir), ["Stop", "Start"]);

  const again = run(dir);
  assert.equal(again.code, 0, again.out);
  assert.match(again.out, /nothing to change/);
  assert.deepEqual(calls(dir), ["Stop", "Start"]); // not interrupted for nothing

  const undo = run(dir, "-Undo");
  assert.equal(undo.code, 0, undo.out);
  assert.deepEqual(read(dir), was);
});

test("Add-LiveServers.ps1 adds one named Lirunex real server beside the demo one, takes it out again, and refuses a demo name", { skip }, () => {
  const dir = install();
  assert.equal(run(dir, `-Source '${source}'`).code, 0);
  const demoOnly = read(dir);
  const live = (args) => {
    const ps = `function Get-ScheduledTask { [pscustomobject]@{ State = 'Running' } }\n& '${path.join(here, "vps", "Add-LiveServers.ps1")}' -InstallDir '${dir}' -Broker Lirunex ${args}\nexit $LASTEXITCODE`;
    const r = spawnSync("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", ps], { encoding: "utf8" });
    return { code: r.status, out: r.stdout + r.stderr };
  };
  for (const args of ["", "-Names 'FAKE-Lirunex-Demo'"]) assert.notEqual(live(args).code, 0, args);
  assert.deepEqual(read(dir), demoOnly);
  const r = live("-Names 'FAKE-Lirunex-Live'");
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /FAKE-Lirunex-Live +key: fake-lirunex-live/);
  const now = read(dir);
  assert.deepEqual(now.servers[0], demoOnly.servers[0], "the demo server is untouched");
  assert.deepEqual([now.servers[1].key, now.servers[1].type, now.allow_real_accounts, now.slots[0].servers], ["fake-lirunex-live", "real", true, ["lirunex-demo", "fake-lirunex-live"]]);
  assert.equal(live("-Remove").code, 0);
  assert.deepEqual([read(dir).servers.length, read(dir).allow_real_accounts], [1, false]);
  assert.deepEqual(calls(dir).slice(-4), ["Stop", "Start", "Stop", "Start"]);
});

test("a connector that does not come back is a FAIL, not a PASS", { skip }, () => {
  const dir = install({ answers: false });
  const r = run(dir, `-Source '${source}'`);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /FAIL {2}The connector has not reached the website/);
  assert.equal(read(dir).servers.length, 1); // the settings are right; -Undo is the owner's choice
});

test("settings the connector refuses, and a stop that fails: the earlier file is back and the connector is started", { skip }, () => {
  const bad = install({ config: { ...before(), servers: [...before().servers, server("Not A Key", "Lirunex", "LirunexLimited-Other", "demo", false)] } });
  const was = readFileSync(path.join(bad, "config.json"), "utf8");
  const r = run(bad, `-Source '${source}'`);
  assert.notEqual(r.code, 0);
  assert.equal(readFileSync(path.join(bad, "config.json"), "utf8"), was);
  assert.deepEqual(calls(bad), ["Stop", "Start"]);

  const stuck = install({ broken: true });
  const s = run(stuck, `-Source '${source}'`);
  assert.notEqual(s.code, 0);
  assert.deepEqual(read(stuck), before());
  assert.deepEqual(calls(stuck), ["Stop", "Start"]);
});

test("refused before anything is stopped: a program MetaQuotes did not sign, a real-money server, no earlier file", { skip }, () => {
  const dir = install();
  const fake = path.join(root, "fake");
  mkdirSync(fake, { recursive: true });
  writeFileSync(path.join(fake, "terminal64.exe"), "x");
  for (const args of [`-Source '${fake}'`, `-Source '${source}' -Server 'LirunexLimited-Live-MT5'`, "-Undo"]) assert.notEqual(run(dir, args).code, 0, args);
  assert.deepEqual(read(dir), before());
  assert.deepEqual(calls(dir), []);
});

test("Measure-AngkorMT5.ps1 counts only the programs of its own folders and writes no private data", { skip }, async () => {
  const dir = install();
  const exe = path.join(dir, "slots", "slot-1", "terminal64.exe");
  cpSync(path.join(process.env.SystemRoot, "System32", "PING.EXE"), exe); // stands in for a running terminal
  const stand = spawn(exe, ["-n", "60", "127.0.0.1"], { stdio: "ignore" });
  try {
    const r = spawnSync("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", path.join(here, "vps", "Measure-AngkorMT5.ps1"), "-Minutes", "0.05", "-Every", "1", "-InstallDir", dir, "-MarketDir", path.join(root, "none")], { encoding: "utf8" });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    const name = readdirSync(path.join(dir, "logs")).find((f) => /^measure-.*\.csv$/.test(f));
    const [head, ...rows] = readFileSync(path.join(dir, "logs", name), "utf8").replace(/^\uFEFF/, "").trim().split(/\r?\n/).map((l) => l.replaceAll('"', "").split(","));
    assert.ok(rows.length >= 1);
    for (const row of rows) {
      const o = Object.fromEntries(head.map((h, i) => [h, row[i]]));
      assert.equal(o.pnl_terminals, "1");
      assert.equal(o.market_terminals, "0");
      assert.ok(Number(o.ram_free_mb) > 0 && Number(o.cpu_percent) >= 0 && Number(o.disk_free_gb) > 0, JSON.stringify(o));
    }
  } finally {
    stand.kill();
    await new Promise((done) => (stand.exitCode === null && stand.signalCode === null ? stand.once("exit", done) : done()));
  }
});
