// What the admin sections show. Everything comes from the website's database, the connector's last report and the market data
// server's status file; a figure that is not known is shown as "—". Never shown: a password, a full MT5 login, a balance,
// P&L or a deal of any member. Email addresses are only on the Users page.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { STATUS_TEXT } from "../status.ts";
import { brokerOpen } from "../mt5Brokers.ts";
import { mailEnabled } from "./accounts.ts";
import { accountsEnabled, localAuthEnabled, pilotAuthEnabled, SESSION_DAYS } from "./auth.ts";
import { accountViews } from "./broker.ts";
import { getDb } from "./db.ts";
import { googleClient } from "./google.ts";
import { sourceStatus } from "./econ.ts";
import { html, page, say, type Raw } from "./html.ts";
import { guestsAllowed } from "./market/access.ts";
import { marketDir } from "./market/tickets.ts";
import { mask } from "./mask.ts";
import { approvals, operation, workerState, type Approval } from "./mt5host.ts";
import { newsState } from "./news.ts";
import { limits } from "./sync.ts";

type Text = [km: string, en: string];
export const SECTIONS = {
  overview: ["ទិដ្ឋភាពរួម", "Overview"],
  users: ["អ្នកប្រើ", "Users"],
  accounts: ["គណនី MT5", "MT5 accounts"],
  workers: ["VPS និង Worker", "VPS and workers"],
  market: ["ទិន្នន័យទីផ្សារ", "Market data"],
  errors: ["កំហុស", "Errors"],
  content: ["មេរៀន និងព័ត៌មាន", "Academy and news"],
  security: ["សុវត្ថិភាព", "Security"],
} satisfies Record<string, Text>;
export type Section = keyof typeof SECTIONS;
const LIVE: Section[] = ["overview", "workers", "market"]; // these refresh themselves; the others have forms
const href = (s: Section) => (s === "overview" ? "/admin" : "/admin/" + s);

const NOTE: Record<string, [ok: boolean, ...Text]> = {
  saved: [true, "បានរក្សាទុក", "Saved."],
  ended: [true, "បានបញ្ចប់វគ្គ MT5", "The MT5 session was ended."],
  gone: [false, "រកមិនឃើញទៀតទេ", "That is no longer there."],
  refused: [false, "មិនអាចធ្វើនៅទីនេះបានទេ។ គណនី Admin ប្ដូរបានតែលើ PC របស់ម្ចាស់។", "Not possible here. Admin accounts are changed only on the owner's PC."],
  "bad-approval": [false, "ត្រូវការ User សកម្ម, Server Demo ដែល Online និងលេខ MT5 4–12 ខ្ទង់", "This needs an active user, a demo server that is online, and an MT5 number of 4 to 12 digits."],
  file: [false, "អានឯកសារការអនុញ្ញាតមិនបាន។ គ្មានអ្វីត្រូវបានប្ដូរទេ។", "The approvals file cannot be read. Nothing was changed."],
};

const n = (sql: string, ...args: (string | number)[]) => Number((getDb().prepare(sql).get(...args) as { n: number }).n);
const all = (sql: string, ...args: (string | number)[]) => getDb().prepare(sql).all(...args) as Record<string, any>[];
const when = (ms: number | null | undefined) => (ms ? new Date(ms).toLocaleString("en-GB", { timeZone: "Asia/Phnom_Penh", dateStyle: "medium", timeStyle: "medium" }) : "—");
const gb = (b: number) => (b / 2 ** 30).toFixed(1) + " GB";
const mb = (b: number) => Math.round(b / 2 ** 20) + " MB";
const card = (title: string | Raw, body: Raw) => html`<section class="card"><h2>${title}</h2>${body}</section>`;
const table = (head: (string | Raw)[], rows: Raw[], empty: Raw = say("គ្មាន", "None")) =>
  rows.length ? html`<div class="scroll"><table><tr>${head.map((h) => html`<th>${h}</th>`)}</tr>${rows}</table></div>` : html`<p>${empty}</p>`;
const facts = (rows: [string | Raw, string | number | Raw][]) => html`<div class="scroll"><table>${rows.map(([k, v]) => html`<tr><th>${k}</th><td>${v}</td></tr>`)}</table></div>`;
const good = (v: string | Raw) => html`<span class="ok">${v}</span>`;
const bad = (v: string | Raw) => html`<span class="err">${v}</span>`;
const button = (what: string, field: string, value: string, label: Raw, cls = "o") =>
  html`<form class="row" method="post"><input type="hidden" name="${field}" value="${value}"><button class="${cls}" name="do" value="${what}">${label}</button></form>`;

/** The person's name and the start of the id: enough to find the row on the Users page. */
function people() {
  const names = new Map(all("SELECT id, name FROM users UNION ALL SELECT id, name FROM pilot_users").map((u) => [u.id as string, u.name as string]));
  return (id: string | null) => (id ? html`${names.get(id) ?? "—"} <small>${id.slice(0, 13)}</small>` : html`—`);
}
export const approvalId = (a: Approval) => createHash("sha256").update(JSON.stringify([a.user, a.server, a.login])).digest("hex").slice(0, 24);

// ---------- sections ----------

function overview() {
  const w = workerState();
  const L = limits();
  const m = marketStatus();
  const result = Object.fromEntries(all("SELECT result, COUNT(*) AS n FROM sync_history WHERE finished > ? GROUP BY result", Date.now() - 864e5).map((r) => [r.result, r.n]));
  const failed = (result.failed || 0) + (result.partial || 0);
  const tile = (label: string | Raw, value: string | number, cls = "") => html`<div><small>${label}</small><b class="${cls}">${value}</b></div>`;
  return html`<div class="tiles">
${tile("VPS", w.online ? "Online" : "Offline", w.online ? "ok" : "err")}
${tile(say("ទិន្នន័យទីផ្សារ", "Market data"), m.running ? (m.link === "ok" ? "Online" : "No bridge") : "Offline", m.running && m.link === "ok" ? "ok" : "err")}
${tile(say("អ្នកប្រើ", "Users"), n("SELECT COUNT(*) AS n FROM users"))}
${tile(say("គណនី MT5", "MT5 accounts"), n("SELECT COUNT(*) AS n FROM broker_connections WHERE state = 'verified'"))}
${tile(say("វគ្គបើក", "Open sessions"), w.sessions.filter((s) => s.state === "live").length)}
${tile(say("Worker ទំនេរ", "Free workers"), w.online ? `${w.slots.filter((s) => s.state === "free").length} / ${w.slots.length}` : "—")}
${tile(say("Job កំពុងរត់", "Running"), `${n("SELECT COUNT(*) AS n FROM sync_jobs WHERE state = 'running'")} / ${L.concurrency}`)}
${tile(say("Job រង់ចាំ", "Queued"), `${n("SELECT COUNT(*) AS n FROM sync_jobs WHERE state = 'queued'")} / ${L.queue}`)}
${tile(say("បរាជ័យ 24 ម៉ោង", "Failed in 24 h"), failed, failed ? "err" : "")}
${tile(say("ជោគជ័យ 24 ម៉ោង", "Synced in 24 h"), result.ok || 0)}
</div>
${modeCard()}`;
}

/** The operational mode in plain words. It is changed on the owner's PC, so a stolen admin session cannot open the site. */
function modeCard() {
  const o = operation();
  const real = {
    locked: say("បិទសម្រាប់ទាំងអស់គ្នា", "Closed for everyone"),
    test: say("សាកល្បង៖ គណនីតែមួយដែលម្ចាស់បានអនុញ្ញាត", "Test: one account that the owner authorized"),
    everyone: say("បើកសម្រាប់ User ទាំងអស់ (អានតែប៉ុណ្ណោះ)", "Open to all users (read-only)"),
  }[o.real];
  return card(
    say("របៀបដំណើរការ", "Operational mode"),
    facts([
      [say("របៀប", "Mode"), o.mode === "pilot" ? html`<span class="badge">PILOT MODE</span>` : html`<span class="badge ok">PRODUCTION MODE</span>`],
      [
        say("គណនី Demo", "Demo accounts"),
        o.mode === "pilot" ? say("Admin ត្រូវបន្ថែមលេខ MT5 ជាមុន", "The admin adds each MT5 number first") : say("User ភ្ជាប់ដោយខ្លួនឯង", "Users connect by themselves, no manual approval"),
      ],
      [say("គណនី Real", "Real accounts"), real],
    ]),
  );
}

function users() {
  const rows = all(`SELECT u.*, (SELECT COUNT(*) FROM broker_connections c WHERE c.user = u.id AND c.state = 'verified') AS mt5,
      (SELECT MAX(seen) FROM user_sessions s WHERE s.user = u.id) AS seen, EXISTS (SELECT 1 FROM user_google g WHERE g.user = u.id) AS google FROM users u ORDER BY u.role, u.created DESC LIMIT 300`);
  const codes = all("SELECT id, name, revoked, created FROM pilot_users ORDER BY revoked IS NOT NULL, created DESC LIMIT 100");
  return html`${card(
    say("គណនីគេហទំព័រ", "Website accounts"),
    table(
      [say("ឈ្មោះ", "Name"), say("អ៊ីមែល", "Email"), "Role", say("ស្ថានភាព", "Status"), "MT5", say("ចូលចុងក្រោយ", "Last seen"), say("ចុះឈ្មោះ", "Registered"), ""],
      rows.map(
        (u) => html`<tr><td>${u.name}<br><small>${u.id.slice(0, 13)}</small></td><td>${u.email}<br><small>${u.email_verified ? say("បានផ្ទៀងផ្ទាត់", "verified") : say("មិនទាន់ផ្ទៀងផ្ទាត់", "not verified")}${u.google ? " · Google" : ""}</small></td>
<td><span class="badge ${u.role === "admin" ? "ok" : ""}">${u.role === "admin" ? "ADMIN" : "USER"}</span></td><td>${u.status === "active" ? good(say("សកម្ម", "active")) : bad(say("បានបិទ", "disabled"))}</td><td>${u.mt5}</td><td>${when(u.seen)}</td><td>${when(u.created)}</td>
<td>${
          u.role === "admin"
            ? html`<small>${say("ប្ដូរបានតែលើ PC", "on the PC only")}</small>`
            : u.status === "active"
              ? html`${button("sign-out", "user", u.id, say("ឱ្យចាកចេញ", "Sign out"))} ${button("disable", "user", u.id, say("បិទ", "Disable"), "d")}`
              : button("enable", "user", u.id, say("បើកវិញ", "Enable"))
        }</td></tr>`,
      ),
    ),
  )}
<p>${say("«បិទ» បញ្ចប់ការចូល និងវគ្គ MT5 របស់គេភ្លាម តែរក្សាទិន្នន័យ។ តួនាទី Admin អាចផ្ដល់បានតែលើ PC របស់ម្ចាស់។", "Disable ends the person's sign-ins and MT5 sessions at once and keeps their data. The admin role can be given only on the owner's PC.")}</p>
${
  codes.length > 0 &&
  card(
    say("Access code ចាស់", "Earlier access codes"),
    table(
      [say("ឈ្មោះ", "Name"), "Id", say("ស្ថានភាព", "Status"), say("បង្កើត", "Created")],
      codes.map((u) => html`<tr><td>${u.name}</td><td>${u.id}</td><td>${u.revoked ? say("បានដក", "revoked") : good(say("សកម្ម", "active"))}</td><td>${when(u.created)}</td></tr>`),
    ),
  )
}`;
}

function accounts() {
  const who = people();
  const w = workerState();
  const pilot = operation().mode === "pilot";
  const owners = all("SELECT DISTINCT user FROM broker_connections WHERE state = 'verified' LIMIT 300").map((r) => r.user as string);
  const list = approvals();
  const active = all("SELECT id, name FROM users WHERE status = 'active' UNION ALL SELECT id, name FROM pilot_users WHERE revoked IS NULL ORDER BY name");
  const demo = w.servers.filter((s) => s.type === "demo" && s.verified);
  const serverName = (key: string) => w.servers.find((s) => s.key === key)?.server ?? key;
  return html`${card(
    say("គណនី MT5 ដែលបានភ្ជាប់", "Connected MT5 accounts"),
    table(
      ["User", "Server", say("គណនី", "Account"), say("ស្ថានភាព", "Status"), say("សមកាលកម្មចុងក្រោយ", "Last sync"), say("បន្ទាប់", "Next sync"), ""],
      owners.flatMap((id) =>
        accountViews(id).map((a) => {
          const st = STATUS_TEXT[a.status];
          const lease = w.sessions.find((s) => s.connection === a.id && s.state === "live");
          return html`<tr><td>${who(id)}</td><td>${a.server}<br><span class="badge ${a.real ? "err" : ""}">${a.real ? "REAL" : "DEMO"}</span>${a.simulated && html` <span class="badge err">SIMULATED</span>`}</td><td>${a.account} · ${a.currency}</td>
<td><span class="badge ${st.tone === "good" ? "ok" : st.tone === "bad" ? "err" : ""}">${say(st.km, st.en)}</span>${a.error && html`<br><small>${a.error}</small>`}</td><td>${when(a.lastSync)}</td><td>${when(a.nextSync)}</td><td>${lease && button("end-session", "lease", lease.id, say("បញ្ចប់វគ្គ", "End session"), "d")}</td></tr>`;
        }),
      ),
    ),
  )}
${card(
  say("ការអនុញ្ញាតក្នុង Pilot", "Pilot approvals"),
  html`<p>${
    pilot
      ? say("ក្នុង PILOT MODE មានតែលេខ MT5 ក្នុងបញ្ជីនេះទេដែលអាចភ្ជាប់បាន។", "In pilot mode only the MT5 numbers in this list can connect.")
      : say("PRODUCTION MODE មិនប្រើបញ្ជីនេះសម្រាប់ Demo ទេ។", "Production mode does not use this list for demo accounts.")
  }</p>
${!list && html`<p class="msg err">${say(NOTE.file[1], NOTE.file[2])}</p>`}
${table(
  ["User", "Server", "Login", ""],
  (list || []).map((a) => html`<tr><td>${who(a.user)}</td><td>${serverName(a.server)}</td><td>${mask(a.login)}</td><td>${button("unapprove", "approval", approvalId(a), say("ដកចេញ", "Remove"), "d")}</td></tr>`),
)}`,
)}
${
  pilot &&
  card(
    say("អនុញ្ញាតគណនី Demo", "Approve a demo account"),
    demo.length
      ? html`<form method="post"><label>User<select name="user" required>${active.map((u) => html`<option value="${u.id}">${u.name} (${u.id.slice(0, 13)})</option>`)}</select></label>
<label>Server<select name="server" required>${demo.map((s) => html`<option value="${s.key}">${s.server}</option>`)}</select></label>
<label>${say("លេខគណនី MT5 (មិនមែនលេខសម្ងាត់)", "MT5 account number (not a password)")}<input name="login" inputmode="numeric" pattern="[0-9]{4,12}" maxlength="12" autocomplete="off" required></label>
<button name="do" value="approve">${say("អនុញ្ញាត", "Approve")}</button></form>
<p>${say("គណនី Real អនុញ្ញាតបានតែលើ PC របស់ម្ចាស់៖", "A real account is authorized only on the owner's PC:")} <code>node scripts/mt5-pilot.mjs real test …</code></p>`
      : html`<p>${say("មិនមាន Server Demo ណា Online ទេពេលនេះ។", "No demo server is online right now.")}</p>`,
  )
}`;
}

function workers() {
  const who = people();
  const w = workerState();
  const r = w.resources;
  const jobs = all("SELECT * FROM sync_jobs ORDER BY state DESC, priority, created LIMIT 50");
  const servers = w.servers.length ? w.servers : all("SELECT key, broker, server, type, verified, zone_verified AS zoneVerified FROM broker_servers ORDER BY broker").filter((s) => brokerOpen(s.broker));
  return html`${card(
    "VPS connector",
    facts([
      [say("ស្ថានភាព", "Status"), w.online ? good("Online") : bad("Offline")],
      ["Heartbeat", when(w.seen)],
      ["Connector", w.version ? `${w.version} · ${w.mode}${w.mode === "simulated" ? " (SIMULATED)" : ""}` : "—"],
      [say("ទទួលគណនី", "Accepts sign-ins"), w.reason ? bad(w.reason) : good("yes")],
      ["CPU", r ? `${r.cpu.toFixed(0)}% · ${r.cores} CPU` : "—"],
      ["RAM", r ? `${gb(r.ramUsed)} / ${gb(r.ramTotal)}` : "—"],
    ]),
  )}
${card(
  "Workers",
  html`<p>${say("Worker មួយបម្រើគណនី MT5 មួយក្នុងពេលតែមួយ។", "One worker serves one MT5 account at a time.")}</p>${table(
    ["Slot", "State", "Servers", "User", "Last used", "Ends", "CPU", "RAM", ""],
    w.slots.map((s) => {
      const l = w.sessions.find((x) => x.slot === s.id);
      const t = r?.terminals.find((x) => x.slot === s.id);
      return html`<tr><td>${s.id}</td><td>${w.online ? (l?.state ?? s.state) : "offline"}</td><td>${s.servers.filter((k) => !w.closed.includes(k)).join(", ") || "—"}</td><td>${who(l?.user ?? null)}</td><td>${when(l?.used)}</td><td>${when(l?.ends)}</td><td>${t ? t.cpu + "%" : "—"}</td><td>${t ? mb(t.ram) : "—"}</td>
<td>${l?.state === "live" && button("end-session", "lease", l.id, say("បញ្ចប់", "End"), "d")}</td></tr>`;
    }),
  )}`,
)}
${card(
  say("ជួររង់ចាំសមកាលកម្ម", "Synchronization queue"),
  table(
    ["State", "Reason", "Months", "User", "Try", "Since"],
    jobs.map((j) => html`<tr><td>${j.state}</td><td>${j.kind}</td><td>${j.from_month} – ${j.to_month}</td><td>${who(j.user)}</td><td>${j.attempts}</td><td>${when(j.started ?? j.created)}</td></tr>`),
    say("ទទេ", "Empty"),
  ),
)}
${card(
  "MT5 Servers",
  html`${table(
    ["Broker", "Server", "Type", say("បើកដោយម្ចាស់", "Opened by the owner"), say("ធ្លាប់ចូលបាន", "A sign-in worked"), say("ម៉ោង Server ពិនិត្យរួច", "Server clock checked"), "Users"],
    servers.map((s) => {
      const used = n("SELECT COUNT(DISTINCT user) AS n FROM broker_connections WHERE state = 'verified' AND server_key = ? AND server = ?", s.key, s.server);
      return html`<tr><td>${s.broker}</td><td>${s.server}</td><td>${String(s.type).toUpperCase()}</td><td>${s.verified ? "yes" : "no"}</td><td>${used ? good("yes") : "not yet"}</td><td>${s.zoneVerified ? "yes" : "no"}</td><td>${used}</td></tr>`;
    }),
  )}<p>${say("ប្រភេទ Demo ឬ Real ត្រូវបានពិនិត្យជាមួយ MT5 រាល់ពេលភ្ជាប់។", "Demo or Real is checked with MT5 itself at every sign-in.")}${w.closed.length > 0 && html` ${say(`Connector នៅមាន Server ${w.closed.length} របស់ Broker ផ្សេង ដែលគេហទំព័របដិសេធ។`, `The connector still lists ${w.closed.length} servers of other brokers; the website refuses them.`)}`}</p>`,
)}`;
}

type Market = {
  running: boolean;
  now?: number;
  link?: string;
  problem?: string;
  seen?: number;
  offset?: number | null;
  source?: { broker: string; server: string; type: string; fixture?: boolean } | null;
  symbols?: { symbol: string; broker: string }[];
  states?: Record<string, string>;
  quotes?: Record<string, number[]>;
  stats?: Record<string, number>;
};
/** The file the market data server writes every five seconds. It has prices and counts, nothing about a person. */
function marketStatus(): Market {
  try {
    const s = JSON.parse(readFileSync(/*turbopackIgnore: true*/ path.join(marketDir(), "status.json"), "utf8")) as Market;
    return { ...s, running: Date.now() - (s.now || 0) < 15e3 };
  } catch {
    return { running: false };
  }
}
function market() {
  const m = marketStatus();
  return html`${card(
    say("ម៉ាស៊ីនបម្រើទិន្នន័យទីផ្សារ", "Market data server"),
    facts([
      [say("ស្ថានភាព", "Status"), m.running ? good("Online") : bad("Offline")],
      [say("ស្ពានពី VPS", "Bridge from the VPS"), m.running && m.link === "ok" ? good("ok") : bad(m.problem || (m.running && m.link) || "—")],
      [say("ឮចុងក្រោយ", "Last heard"), when(m.seen)],
      [say("ប្រភព", "Source"), m.source ? `${m.source.broker} · ${m.source.server} (${m.source.type})${m.source.fixture ? " FIXTURE: test data" : ""}` : "—"],
      [say("ម៉ោង Server", "Server clock"), typeof m.offset === "number" ? `UTC${m.offset < 0 ? "" : "+"}${m.offset / 3600}` : say("មិនទាន់វាស់បាន", "not measured yet")],
      [say("អ្នកមើលឥឡូវ", "Watching now"), m.running ? `${m.stats?.viewers ?? "—"} (${m.stats?.guests ?? "—"} guests)` : "—"],
      [
        say("ភ្ញៀវមើលក្រាហ្វបាន", "Guests may watch"),
        !guestsAllowed() ? say("ទេ", "no") : process.env.ATC_MARKET_PUBLIC === "confirmed" ? good(say("បាន គ្រប់អាសយដ្ឋាន", "yes, on any address")) : good(say("បាន តែលើ PC នេះ និងបណ្ដាញឯកជន", "yes, on this PC and the private network only")),
      ],
    ]),
  )}
${card(
  say("និមិត្តសញ្ញា", "Symbols"),
  table(
    ["Symbol", say("ឈ្មោះនៅ Broker", "Broker's name"), "State", "Bid", "Ask"],
    (m.symbols || []).map((s) => html`<tr><td>${s.symbol}</td><td>${s.broker}</td><td>${m.running ? (m.states?.[s.symbol] ?? "—") : "offline"}</td><td>${m.quotes?.[s.symbol]?.[1] ?? "—"}</td><td>${m.quotes?.[s.symbol]?.[2] ?? "—"}</td></tr>`),
  ),
)}
<p>${say("Terminal នេះដាច់ដោយឡែកពីគណនី MT5 របស់ User។ មុនបង្ហាញតម្លៃលើអាសយដ្ឋានសាធារណៈ ត្រូវមានការអនុញ្ញាតជាលាយលក្ខណ៍អក្សរពី Lirunex។", "This terminal is separate from the users' MT5 accounts. Showing the prices on a public address needs Lirunex's written permission first.")}</p>`;
}

function errors() {
  const who = people();
  const failed = all("SELECT * FROM sync_history WHERE result IN ('failed', 'partial') ORDER BY finished DESC LIMIT 50");
  const events = all("SELECT at, user, action, target FROM audit_events WHERE action IN ('mt5-refused', 'login-failed', 'admin-login-refused') ORDER BY at DESC LIMIT 100");
  return html`<p>${say("កំណត់ត្រានេះមានតែលេខកូដ។ គ្មានលេខសម្ងាត់ អ៊ីមែល លេខ MT5 ពេញ ឬសមតុល្យទេ។", "These records hold codes only: no password, email address, full MT5 number or balance.")}</p>
${card(
  say("សមកាលកម្មបរាជ័យ", "Failed synchronizations"),
  table(
    [say("ម៉ោង", "Time"), "Reason", "Months", "User", "Error"],
    failed.map((j) => html`<tr><td>${when(j.finished)}</td><td>${j.kind}</td><td>${j.from_month} – ${j.to_month}</td><td>${who(j.user)}</td><td class="err">${j.error}</td></tr>`),
  ),
)}
${card(
  say("ការចូលដែលត្រូវបានបដិសេធ", "Refused sign-ins"),
  table(
    [say("ម៉ោង", "Time"), say("ប្រភេទ", "Kind"), "User", say("លម្អិត", "Detail")],
    events.map((e) => html`<tr><td>${when(e.at)}</td><td>${e.action === "mt5-refused" ? "MT5" : e.action === "login-failed" ? say("គេហទំព័រ", "Website") : "Admin"}</td><td>${who(e.user)}</td><td>${e.target || "—"}</td></tr>`),
  ),
)}`;
}

function content() {
  const news = newsState();
  return html`${card(
    say("មេរៀន", "Academy"),
    facts([
      [say("បានផ្សាយ", "Published"), n("SELECT COUNT(*) AS n FROM lessons WHERE status = 'published'")],
      [say("សេចក្ដីព្រាង", "Drafts"), n("SELECT COUNT(*) AS n FROM lessons WHERE status <> 'published'")],
    ]),
  )}
<nav><a href="/#lessons">${say("បន្ថែម កែ ឬផ្សាយមេរៀន", "Add, edit or publish lessons")}</a><a href="/#brokers">${say("កែទំព័រ Broker", "Edit the broker page")}</a></nav>
${card(
  say("ព័ត៌មានទីផ្សារ", "Market news"),
  html`<p>${say("មកដោយស្វ័យប្រវត្តិពីប្រភពផ្លូវការ។ មិនអាចសរសេរដោយដៃទេ។", "Comes automatically from the official sources. It is not written by hand.")}</p>${table(
    [say("ប្រភព", "Source"), say("ចំនួនកំពុងបង្ហាញ", "Shown now"), say("ទាញចុងក្រោយ", "Last fetched")],
    news.feeds.map((f) => html`<tr><td>${f.source}</td><td>${news.at ? f.items : "—"}</td><td>${when(news.at)}</td></tr>`),
  )}`,
)}
${card(
  say("ប្រតិទិនសេដ្ឋកិច្ច", "Economic calendar"),
  table(
    [say("ប្រភព", "Source"), say("ស្ថានភាព", "Status"), say("ព្រឹត្តិការណ៍", "Events"), say("ជោគជ័យចុងក្រោយ", "Last success"), say("បញ្ហា", "Problem")],
    sourceStatus().map((s) => html`<tr><td>${s.name}</td><td>${!s.enabled ? say("បិទ", "off") : s.stale || s.error ? bad(say("ចាស់", "stale")) : s.lastOk ? good("ok") : "—"}</td><td>${s.count}</td><td>${when(s.lastOk)}</td><td style="white-space:normal">${s.error || s.reason || "—"}</td></tr>`),
  ),
)}
<form method="post"><button class="o" style="margin:0" name="do" value="refresh-news">${say("ទាញព័ត៌មានឥឡូវ", "Fetch the news now")}</button></form>`;
}

function security() {
  const who = people();
  const proven = (process.env.ATC_MT5_PROVEN || "").split(",");
  const yes = (v: boolean) => (v ? good(say("រួច", "done")) : bad(say("មិនទាន់", "not yet")));
  const admins = all("SELECT id, name, status FROM users WHERE role = 'admin' ORDER BY created");
  const events = all("SELECT at, user, action, target FROM audit_events WHERE action LIKE 'admin-%' OR action LIKE 'owner-%' OR action LIKE 'password-%' OR action = 'google-linked' ORDER BY at DESC LIMIT 50");
  return html`${modeCard()}
${card(
  say("មុនបើក Production", "Before production"),
  html`${facts([
    [say("របាយការណ៍ MT5 Demo ត្រូវគ្នា", "A demo account matched its MT5 report"), yes(proven.includes("demo"))],
    [say("របាយការណ៍ MT5 Real ត្រូវគ្នា", "A real account matched its MT5 report"), yes(proven.includes("real"))],
    [say("មានគណនី Admin", "There is an admin account"), yes(admins.some((a) => a.status === "active"))],
    [say("ផ្ញើអ៊ីមែលបាន", "The site can send email"), yes(mailEnabled())],
    [say("សមត្ថភាព VPS", "VPS capacity"), say("ម្ចាស់ត្រូវវាស់ និងអនុម័ត", "the owner measures and approves it")],
  ])}<p>${say("ប្ដូររបៀបលើ PC របស់ម្ចាស់៖", "The mode is changed on the owner's PC:")} <code>node scripts/mt5-pilot.mjs mode</code></p>`,
)}
${card(
  say("ការចូលគណនី", "Sign-in"),
  facts([
    [say("ចុះឈ្មោះដោយអ៊ីមែល", "Email registration"), accountsEnabled() ? good(say("បើក", "on")) : say("បិទ", "off")],
    [say("ចូលដោយ Google (User ប៉ុណ្ណោះ)", "Google sign-in (users only)"), googleClient() ? good(say("បើក", "on")) : say("បិទ", "off")],
    [say("Access code ចាស់", "Earlier access codes"), pilotAuthEnabled() ? say("បើក", "on") : say("បិទ", "off")],
    [say("ការចូលសាកល្បងគ្មានលេខសម្ងាត់", "Password-free test sign-in"), localAuthEnabled() ? bad(say("បើក៖ សម្រាប់ PC នេះប៉ុណ្ណោះ", "on: for this PC only")) : good(say("បិទ", "off"))],
    [say("រយៈពេលចូល", "A sign-in lasts"), say(`${SESSION_DAYS} ថ្ងៃ`, `${SESSION_DAYS} days`)],
    [say("ដែនកំណត់ការទាយ", "Limit on guessing"), say("5 ដង/អ៊ីមែល, 30 ដង/អាសយដ្ឋាន ក្នុង 15 នាទី", "5 tries per email, 30 per address in 15 minutes")],
    [say("ដែនកំណត់ការភ្ជាប់ MT5", "Limit on MT5 sign-ins"), say("8 ដង/User ក្នុង 15 នាទី", "8 tries per user in 15 minutes")],
  ]),
)}
${card(
  "Admin",
  table(
    [say("ឈ្មោះ", "Name"), "Id", say("ស្ថានភាព", "Status")],
    admins.map((a) => html`<tr><td>${a.name}</td><td>${a.id.slice(0, 13)}</td><td>${a.status}</td></tr>`),
  ),
)}
<nav><a href="/account">${say("ប្ដូរលេខសម្ងាត់របស់ខ្ញុំ ឬចាកចេញគ្រប់កន្លែង", "Change my password or sign out everywhere")}</a></nav>
${card(
  say("សកម្មភាពថ្មីៗ", "Recent actions"),
  table(
    [say("ម៉ោង", "Time"), say("ដោយ", "By"), say("សកម្មភាព", "Action"), say("លើ", "On")],
    events.map((e) => html`<tr><td>${when(e.at)}</td><td>${e.user ? who(e.user) : "PC"}</td><td>${e.action}</td><td>${String(e.target).slice(0, 32) || "—"}</td></tr>`),
  ),
)}`;
}

const VIEWS: Record<Section, () => Raw> = { overview, users, accounts, workers, market, errors, content, security };

export function section(s: Section, done: string | null) {
  const o = operation();
  const note = done && Object.hasOwn(NOTE, done) ? NOTE[done] : null;
  return page(
    "Admin · " + SECTIONS[s][1],
    html`<div><h1>${say("ផ្ទាំងគ្រប់គ្រង Admin", "Admin dashboard")}</h1><p><span class="badge ${o.mode === "pilot" ? "" : "ok"}">${o.mode === "pilot" ? "PILOT MODE" : "PRODUCTION MODE"}</span> ${say("ម៉ោងទាំងអស់ UTC+7", "All times UTC+7")}${LIVE.includes(s) && html` · ${say("ធ្វើបច្ចុប្បន្នភាពរៀងរាល់ 15 វិនាទី", "updates every 15 seconds")}`}</p></div>
<nav class="tabs" aria-label="Admin">${(Object.keys(SECTIONS) as Section[]).map((k) => html`<a href="${href(k)}" ${k === s && html`aria-current="page"`}>${say(SECTIONS[k][0], SECTIONS[k][1])}</a>`)}</nav>
${note && html`<p class="msg ${note[0] ? "ok" : "err"}" style="margin:0" role="status">${say(note[1], note[2])}</p>`}
${VIEWS[s]()}
<div class="links"><nav><a href="/">${say("គេហទំព័រ", "Website")}</a><a href="/account">${say("គណនីរបស់ខ្ញុំ", "My account")}</a></nav><form method="post" action="/account/logout"><button class="o" style="margin:0">${say("ចាកចេញ", "Sign out")}</button></form></div>`,
    { size: "wide", refresh: LIVE.includes(s) ? 15 : undefined },
  );
}
