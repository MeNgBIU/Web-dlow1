// A fake clock and a fake MT5 connector for unit tests. No MT5, no network, no website process.
import { createHash, createHmac, generateKeyPairSync, randomBytes, randomUUID } from "node:crypto";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, mock } from "node:test";

export const MIN = 60e3;
export type Deal = { ticket: string; at: string; profit: string; commission?: string; swap?: string; fee?: string; type?: string; entry?: number; volume?: number; open_cost?: string };

export async function start(now: string, env: Record<string, string> = {}, keys = ["one", "two"]) {
  const dir = mkdtempSync(path.join(tmpdir(), "atc-mt5-unit-"));
  const pilots = path.join(dir, "pilots.json");
  let secret = "unit-test-only-".padEnd(40, "z");
  Object.assign(process.env, {
    ATC_DB_FILE: ":memory:",
    ATC_LOCAL_AUTH: "1",
    ATC_MT5_SELFHOST: "1",
    ATC_MT5_ALLOW_SIMULATED: "1",
    ATC_MT5_WORKER_SECRET: secret,
    ATC_MT5_PILOTS_FILE: pilots,
    ATC_MT5_SESSION_MINUTES: "30",
    ...env,
  });
  const host = await import("../lib/server/mt5host.ts");
  const broker = await import("../lib/server/broker.ts"); // also starts the sync engine
  const { getDb } = await import("../lib/server/db.ts");
  mock.timers.enable({ apis: ["Date"], now: Date.parse(now) });

  const servers = [...new Set(keys)].map((key) => ({ key, broker: key.startsWith("other") ? "Exness" : "Lirunex", server: "FAKE-" + key, type: key.startsWith("real") ? "real" : "demo", verified: !key.endsWith("-off"), zoneVerified: true }));
  const publicKey = generateKeyPairSync("rsa", { modulusLength: 2048 }).publicKey.export({ type: "spki", format: "der" }).toString("base64");
  const slots = keys.map((key, i) => ({ id: "slot-" + (i + 1), servers: [key], state: "free", lease: null as string | null, keyId: randomUUID() as string | undefined, publicKey: publicKey as string | undefined }));
  const boot = randomUUID();
  let seq = 0;

  /** What "the broker" has for a login, and how it answers a read. */
  const history = new Map<string, Deal[]>();
  const answers = { fail: "", silent: false, currency: "USD", reads: [] as { login: string; from: string; to: string }[] };
  const held: any[] = [];
  const logins = new Map<string, string>(); // lease -> login
  const khMonth = (ms: number) => new Date(ms + 7 * 36e5).toISOString().slice(0, 7);

  /** One signed request. Like the real connector, it forgets a session the website no longer lists. */
  async function beat(results: object[] = [], wait = 0) {
    const raw = JSON.stringify({ boot, seq: ++seq, mode: "simulated", version: "1.3.0", wait, results, servers, slots });
    const [stamp, nonce] = [String(Math.floor(Date.now() / 1000)), randomBytes(16).toString("hex")];
    const text = ["POST", "/api/mt5-relay", stamp, nonce, createHash("sha256").update(raw).digest("hex")].join("\n");
    const headers = { "X-Worker-Time": stamp, "X-Worker-Nonce": nonce, "X-Worker-Signature": createHmac("sha256", secret).update(text).digest("hex") };
    const r = await (await host.relay(new Request("http://x/api/mt5-relay", { method: "POST", body: raw, headers }))).json();
    for (const s of slots) if (s.lease && !r.leases.includes(s.lease)) Object.assign(s, { state: "free", lease: null, keyId: randomUUID(), publicKey });
    return r as { jobs: any[]; leases: string[] };
  }
  const reply = (job: any) => {
    const login = logins.get(job.lease)!;
    const server = servers.find((s) => s.key === slots.find((x) => x.id === job.slot)!.servers[0])!.server;
    const base = { job: job.id, lease: job.lease, login, server, currency: answers.currency };
    answers.reads.push({ login, from: khMonth(job.start * 1000), to: khMonth(job.end * 1000 - 1) });
    if (answers.fail) return { ...base, ok: false, error: answers.fail };
    const all = history.get(login) || [];
    const months: Record<string, [number, string]> = {};
    for (const d of all) {
      const m = (months[khMonth(Date.parse(d.at))] ??= [0, "0"]);
      m[0]++;
      m[1] = (Number(m[1]) + [d.profit, d.commission, d.swap, d.fee].reduce((s, x) => s + Number(x || 0), 0)).toFixed(6);
    }
    const deals = all
      .filter((d) => Date.parse(d.at) >= job.start * 1000 && Date.parse(d.at) < job.end * 1000)
      .map((d) => ({ ticket: d.ticket, time: Date.parse(d.at) / 1000, type: d.type || "DEAL_TYPE_SELL", entry: d.entry ?? 1, position: "7", open_cost: d.open_cost || "0", symbol: "X", volume: d.volume ?? 1, profit: d.profit, commission: d.commission || "0", swap: d.swap || "0", fee: d.fee || "0" }));
    return { ...base, ok: true, complete: true, balanced: true, deals, months, account: { balance: "1000.5", equity: "990.25", profit: "-10.25", credit: "0" } };
  };
  /** Answer sync jobs until the website has no more of them. */
  async function settle() {
    for (let quiet = 0; quiet < 2; ) {
      await new Promise((r) => setImmediate(r));
      const poll = beat([], 0.01);
      let open = true;
      void poll.finally(() => (open = false));
      // The long poll ends by the fake clock, which does not move by itself.
      while (open) {
        await new Promise((r) => setTimeout(r, 1));
        if (open) mock.timers.tick(5);
      }
      const { jobs } = await poll;
      const reads = [...held.splice(0), ...jobs.filter((j) => j.type === "sync")];
      if (!reads.length || answers.silent) quiet++;
      else {
        quiet = 0;
        await beat(reads.map(reply));
      }
    }
  }
  /** Time passes while the connector keeps answering. */
  async function pass(minutes: number, answer = false) {
    for (let i = 0; i < minutes * 2; i++) {
      mock.timers.tick(MIN / 2);
      await beat();
      if (answer && getDb().prepare("SELECT 1 FROM sync_jobs").get()) await settle();
    }
  }
  /** The owner puts a new worker secret on both sides. */
  const rotate = () => (process.env.ATC_MT5_WORKER_SECRET = secret = randomBytes(32).toString("hex"));
  const approve = (list: [string, string, string][]) => writeFileSync(pilots, JSON.stringify(list.map(([user, server, login]) => ({ user, server, login }))));
  const page = new Request("http://localhost:3000/api/mt5/reserve", { headers: { Origin: "http://localhost:3000" } });
  async function signIn(id: string, server: string, login: string, answer: object = {}, month = "") {
    const user = { id, name: id };
    await beat();
    const { lease } = host.reserve(page, user, server, login, month);
    host.connect(page, user, lease, "A".repeat(342) + "==");
    const { jobs } = await beat([], 1);
    held.push(...jobs.filter((j) => j.type === "sync")); // another member's read, answered in settle()
    const job = jobs.find((j) => j.type === "login");
    const slot = slots.find((s) => s.id === job.slot)!;
    const r = { ok: true, login, server: "FAKE-" + server, currency: answers.currency, demo: true, access: "investor", ...answer };
    logins.set(lease, login);
    // After a refusal the connector empties the slot and offers it again with a new one-time key.
    Object.assign(slot, r.ok ? { state: "live", lease, keyId: undefined, publicKey: undefined } : { keyId: randomUUID() });
    await beat([{ job: job.id, lease, ...r }]);
    await beat();
    return host.attempt(user, lease);
  }
  after(() => {
    for (const id of new Set(host.liveLeases().map((l) => l.user))) host.endAllSessions(id, "test-over");
    mock.timers.reset();
    rmSync(dir, { recursive: true, force: true });
  });
  return { host, broker, beat, settle, pass, rotate, approve, signIn, page, history, answers, slots };
}
export const code = (c: string) => (e: any) => e.code === c;
