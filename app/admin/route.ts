// Owner's overview: members, MT5 accounts, sessions, sync queue and the VPS. Admin only, read only except "End session".
// It shows no password, full login, balance, P&L or deal of any member.
import { formFromHere, isAdmin, userFrom } from "@/lib/server/auth";
import { audit, getDb } from "@/lib/server/db";
import { html, page, say } from "@/lib/server/html";
import { endLease, workerState } from "@/lib/server/mt5host";
import { brokerOpen } from "@/lib/mt5Brokers";
import { limits } from "@/lib/server/sync";

export const dynamic = "force-dynamic";
const n = (sql: string, ...args: (string | number)[]) => Number((getDb().prepare(sql).get(...args) as { n: number }).n);
const all = (sql: string, ...args: (string | number)[]) => getDb().prepare(sql).all(...args) as Record<string, any>[];
const when = (ms: number | null) => (ms ? new Date(ms).toLocaleString("en-GB", { timeZone: "Asia/Phnom_Penh", dateStyle: "medium", timeStyle: "medium" }) : "—");
const gb = (b: number) => (b / 2 ** 30).toFixed(1) + " GB";
const mb = (b: number) => Math.round(b / 2 ** 20) + " MB";

const guard = async (req: Request) => {
  const user = userFrom(req);
  if (!user) return new Response(null, { status: 303, headers: { Location: "/signin-with-chatgpt?return_to=%2Fadmin", "Cache-Control": "no-store" } });
  return isAdmin(user) ? null : page("Admin", html`<section class="card"><h1>Admin</h1><p class="msg err">${say("សម្រាប់ម្ចាស់គេហទំព័រប៉ុណ្ណោះ។", "Owner and admins only.")}</p><nav><a href="/">${say("ត្រឡប់ទៅគេហទំព័រ", "Back to the website")}</a></nav></section>`, { status: 403 });
};

export async function GET(req: Request) {
  const refused = await guard(req);
  if (refused) return refused;
  const w = workerState();
  const L = limits();
  const day = Date.now() - 864e5;
  const tile = (label: string | ReturnType<typeof say>, value: string | number, cls = "") => html`<div><small>${label}</small><b class="${cls}">${value}</b></div>`;
  const history = Object.fromEntries(all("SELECT result, COUNT(*) AS n FROM sync_history WHERE finished > ? GROUP BY result", day).map((r) => [r.result, r.n]));
  const jobs = all("SELECT * FROM sync_jobs ORDER BY state DESC, priority, created LIMIT 50");
  const failed = all("SELECT * FROM sync_history WHERE result IN ('failed', 'partial') ORDER BY finished DESC LIMIT 15");
  const registry = all("SELECT name FROM broker_registry ORDER BY name");
  const r = w.resources;
  const body = html`<div><h1>${say("ផ្ទាំងគ្រប់គ្រង", "Admin dashboard")}</h1><p>${say("ធ្វើបច្ចុប្បន្នភាពរៀងរាល់ 15 វិនាទី", "Updates every 15 seconds")} · UTC+7</p></div>
<div class="tiles">
${tile("VPS", w.online ? "Online" : "Offline", w.online ? "ok" : "err")}
${tile(say("អ្នកប្រើ", "Users"), n("SELECT (SELECT COUNT(*) FROM users) + (SELECT COUNT(*) FROM pilot_users WHERE revoked IS NULL) AS n"))}
${tile(say("គណនី MT5", "MT5 accounts"), n("SELECT COUNT(*) AS n FROM broker_connections WHERE state = 'verified'"))}
${tile(say("វគ្គបើក", "Open sessions"), w.sessions.filter((s) => s.state === "live").length)}
${tile(say("Worker ទំនេរ", "Free workers"), w.online ? `${w.slots.filter((s) => s.state === "free").length} / ${w.slots.length}` : "—")}
${tile(say("Job កំពុងរត់", "Running"), `${n("SELECT COUNT(*) AS n FROM sync_jobs WHERE state = 'running'")} / ${L.concurrency}`)}
${tile(say("Job រង់ចាំ", "Queued"), `${n("SELECT COUNT(*) AS n FROM sync_jobs WHERE state = 'queued'")} / ${L.queue}`)}
${tile(say("បរាជ័យ 24 ម៉ោង", "Failed in 24 h"), (history.failed || 0) + (history.partial || 0), history.failed || history.partial ? "err" : "")}
${tile(say("ជោគជ័យ 24 ម៉ោង", "Synced in 24 h"), history.ok || 0)}
</div>
<section class="card"><h2>VPS</h2>
<div class="scroll"><table>
<tr><th>Heartbeat</th><td>${when(w.seen)}</td></tr>
<tr><th>Connector</th><td>${w.version ? `${w.version} · ${w.mode}${w.mode === "simulated" ? " (SIMULATED)" : ""}` : "—"}</td></tr>
<tr><th>${say("ទទួលគណនី", "Accepts sign-ins")}</th><td>${w.reason ? html`<span class="err">${w.reason}</span>` : html`<span class="ok">yes</span>`}</td></tr>
<tr><th>CPU</th><td>${r ? `${r.cpu.toFixed(0)}% · ${r.cores} CPU` : say("មិនទាន់រាយការណ៍ (ត្រូវការ Connector 1.3)", "not reported (needs connector 1.3)")}</td></tr>
<tr><th>RAM</th><td>${r ? `${gb(r.ramUsed)} / ${gb(r.ramTotal)}` : "—"}</td></tr>
</table></div></section>
<section class="card"><h2>Workers</h2>
<div class="scroll"><table><tr><th>Slot</th><th>State</th><th>Servers</th><th>Member</th><th>Last used</th><th>Ends</th><th>CPU</th><th>RAM</th><th></th></tr>
${w.slots.map((s) => {
  const l = w.sessions.find((x) => x.slot === s.id);
  const t = r?.terminals.find((x) => x.slot === s.id);
  return html`<tr><td>${s.id}</td><td>${w.online ? (l?.state ?? s.state) : "offline"}</td><td>${s.servers.filter((k) => !w.closed.includes(k)).join(", ") || "—"}</td><td>${l?.user.slice(0, 14) ?? "—"}</td><td>${l ? when(l.used) : "—"}</td><td>${l ? when(l.ends) : "—"}</td><td>${t ? t.cpu + "%" : "—"}</td><td>${t ? mb(t.ram) : "—"}</td>
<td>${l?.state === "live" && html`<form class="row" method="post"><input type="hidden" name="lease" value="${l.id}"><button class="d">${say("បញ្ចប់", "End")}</button></form>`}</td></tr>`;
})}
</table></div></section>
<section class="card"><h2>${say("ជួររង់ចាំ", "Queue")}</h2>
${
  jobs.length
    ? html`<div class="scroll"><table><tr><th>State</th><th>Reason</th><th>Months</th><th>Member</th><th>Try</th><th>Since</th></tr>${jobs.map((j) => html`<tr><td>${j.state}</td><td>${j.kind}</td><td>${j.from_month} – ${j.to_month}</td><td>${j.user.slice(0, 14)}</td><td>${j.attempts}</td><td>${when(j.started ?? j.created)}</td></tr>`)}</table></div>`
    : html`<p>${say("គ្មាន", "Empty")}</p>`
}
</section>
<section class="card"><h2>${say("សមកាលកម្មបរាជ័យថ្មីៗ", "Recent failures")}</h2>
${
  failed.length
    ? html`<div class="scroll"><table><tr><th>Time</th><th>Reason</th><th>Months</th><th>Member</th><th>Error</th></tr>${failed.map((j) => html`<tr><td>${when(j.finished)}</td><td>${j.kind}</td><td>${j.from_month} – ${j.to_month}</td><td>${j.user.slice(0, 14)}</td><td class="err">${j.error}</td></tr>`)}</table></div>`
    : html`<p>${say("គ្មាន", "None")}</p>`
}
</section>
<section class="card"><h2>Broker</h2>
<div class="scroll"><table><tr><th>Broker</th><th>Server</th><th>Type</th><th>Server name checked</th><th>Server clock checked</th><th>Members</th></tr>
${(w.servers.length ? w.servers.map((s) => ({ ...s, mode: w.mode })) : all("SELECT key, broker, server, type, verified, zone_verified AS zoneVerified FROM broker_servers ORDER BY broker").filter((s) => brokerOpen(s.broker))).map(
  (s) => html`<tr><td>${s.broker}</td><td>${s.server}</td><td>${s.type}</td><td>${s.verified ? "yes" : "no"}</td><td>${s.zoneVerified ? "yes" : "no"}</td><td>${n("SELECT COUNT(DISTINCT user) AS n FROM broker_connections WHERE state = 'verified' AND server_key = ?", s.key)}</td></tr>`,
)}
</table></div></section>
<p>${say("ទទួលគណនីថ្មី", "Accepts new accounts")}: ${registry.filter((b) => brokerOpen(b.name)).map((b) => b.name).join(", ")}. ${say("មិនទទួល", "Closed")}: ${registry.filter((b) => !brokerOpen(b.name)).map((b) => b.name).join(", ")}.${w.closed.length > 0 && html` ${say(`Connector នៅមាន Server ${w.closed.length} របស់ Broker ផ្សេង ដែលគេហទំព័របដិសេធ។`, `The connector still lists ${w.closed.length} servers of other brokers; the website refuses them.`)}`}</p>
<nav><a href="/">${say("គេហទំព័រ", "Website")}</a><a href="/account">${say("គណនីរបស់ខ្ញុំ", "My account")}</a></nav>`;
  return page("Admin", body, { size: "wide", refresh: 15 });
}

export async function POST(req: Request) {
  if (!formFromHere(req)) return new Response("Forbidden", { status: 403 });
  const refused = await guard(req);
  if (refused) return refused;
  const id = String((await req.formData().catch(() => null))?.get("lease") || "");
  if (endLease(id)) audit(userFrom(req)!.id, "admin-ended-session", id);
  return new Response(null, { status: 303, headers: { Location: "/admin", "Cache-Control": "no-store" } });
}
