// The status of a linked MT5 account, as the server reports it and as the pages show it.
export type Status =
  | "not-connected"
  | "queued"
  | "connecting"
  | "connected"
  | "synchronizing"
  | "synced"
  | "stale"
  | "reconnect"
  | "vps-offline"
  | "broker-error"
  | "unsupported-server"
  | "unsupported-broker"
  | "disconnected";

export const STATUS_TEXT: Record<Status, { km: string; en: string; tone: "good" | "bad" | "wait" }> = {
  "not-connected": { km: "មិនទាន់ភ្ជាប់", en: "Not Connected", tone: "wait" },
  queued: { km: "កំពុងរង់ចាំវេន", en: "Queued", tone: "wait" },
  connecting: { km: "កំពុងភ្ជាប់", en: "Connecting", tone: "wait" },
  connected: { km: "បានភ្ជាប់", en: "Connected", tone: "good" },
  synchronizing: { km: "កំពុងធ្វើសមកាលកម្ម", en: "Synchronizing", tone: "wait" },
  synced: { km: "ទិន្នន័យថ្មី", en: "Synced", tone: "good" },
  stale: { km: "ទិន្នន័យចាស់", en: "Stale Data", tone: "bad" },
  reconnect: { km: "ត្រូវភ្ជាប់ម្ដងទៀត", en: "Reconnect Required", tone: "bad" },
  "vps-offline": { km: "VPS មិនឆ្លើយតប", en: "VPS Offline", tone: "bad" },
  "broker-error": { km: "បញ្ហាពី Broker", en: "Broker Error", tone: "bad" },
  "unsupported-server": { km: "Server មិនគាំទ្រ", en: "Unsupported Server", tone: "bad" },
  "unsupported-broker": { km: "Broker លែងគាំទ្រ", en: "Unsupported Broker", tone: "wait" },
  disconnected: { km: "បានផ្ដាច់", en: "Disconnected", tone: "wait" },
};

/** One linked account, as GET /api/mt5/accounts returns it. */
export type AccountView = {
  id: string;
  broker: string;
  server: string;
  account: string;
  currency: string;
  real: boolean;
  simulated: boolean;
  provider: string;
  live: boolean;
  status: Status;
  error: string | null;
  lastSync: number | null;
  nextSync: number | null;
  sessionEnds: number | null;
  snapshot: { at: number; balance: string; equity: string; floating: string; credit: string } | null;
};

/** Totals of GET /api/mt5/pnl. Amounts are decimal text in the account's own currency. */
export type PnlTotals = {
  net: string;
  profit: string;
  gain: string;
  loss: string;
  commission: string;
  swap: string;
  fee: string;
  deals: number;
  trades: number;
  wins: number;
  losses: number;
  winRate: number | null;
  profitFactor: number | null;
  best: { date: string; net: string } | null;
  worst: { date: string; net: string } | null;
};
export type Pnl = {
  currency: string;
  from: string;
  to: string;
  days: { date: string; net: string; trades: number }[];
  months: { month: string; net: string; trades: number }[];
  totals: PnlTotals;
  /** Months inside the range that are not completely stored yet. Their P&L is unknown, not zero. */
  missing: string[];
};

/** What the P&L page says about the connection. "ok" (the only one with a check mark) needs the server's own "synced". */
export type SyncLook = { kind: "busy" | "ok" | "linked" | "warn" | "off"; tone: "good" | "bad" | "wait"; km: string; en: string };
export function syncLook(status: Status | null, { offline = false, asked = false } = {}): SyncLook {
  const text = (kind: SyncLook["kind"], tone: SyncLook["tone"], km: string, en: string): SyncLook => ({ kind, tone, km, en });
  if (offline) return text("off", "bad", "ដាច់ការតភ្ជាប់", "Offline");
  if (!status || status === "queued" || status === "connecting") return text("busy", "wait", "កំពុងភ្ជាប់", "Connecting");
  if (status === "synchronizing" || (asked && (status === "synced" || status === "connected" || status === "stale"))) return text("busy", "wait", "កំពុងធ្វើសមកាលកម្ម", "Synchronizing");
  if (status === "synced") return text("ok", "good", "បានធ្វើសមកាលកម្ម", "Synced");
  if (status === "stale") return text("warn", "bad", "ទិន្នន័យចាស់", "Stale data");
  if (status === "vps-offline") return text("off", "bad", "ដាច់ការតភ្ជាប់", "Offline");
  if (status === "broker-error" || status === "unsupported-server") return text("warn", "bad", "ការភ្ជាប់បរាជ័យ", "Connection failed");
  const s = STATUS_TEXT[status];
  return text(status === "connected" ? "linked" : status === "reconnect" ? "warn" : "off", s.tone, s.km, s.en);
}

/** The same for the MT5 accounts page, which also tells a session that ended from one that something else ended. `offline`: this website does not answer. */
export function accountLook(a: Pick<AccountView, "status" | "error" | "live">, offline = false): SyncLook {
  const bad = (km: string, en: string): SyncLook => ({ kind: "warn", tone: "bad", km, en });
  if (offline) return syncLook(a.status, { offline });
  if (a.status === "reconnect") return a.error === "session-expired" ? bad("វគ្គបានផុតកំណត់", "Session expired") : bad("ត្រូវភ្ជាប់ម្ដងទៀត", "Reconnection required");
  if (a.status === "broker-error") return bad("សមកាលកម្មបរាជ័យ", "Sync failed"); // MT5 itself is signed in
  if (a.status === "unsupported-server") return bad(STATUS_TEXT[a.status].km, STATUS_TEXT[a.status].en);
  if (a.status === "queued" && a.live) return syncLook("synchronizing"); // signed in, its turn to be read comes
  return syncLook(a.status);
}

/** The same in one short word for the list on "My account". Its colour: ok green, busy blue, bad red, off grey. */
export function accountTag(a: Pick<AccountView, "status" | "error" | "live">, offline = false): { look: "ok" | "busy" | "bad" | "off"; km: string; en: string } {
  if (!offline && a.status === "reconnect") return { look: "bad", km: STATUS_TEXT.reconnect.km, en: "Reconnect required" };
  const s = accountLook(a, offline);
  return { look: s.kind === "busy" ? "busy" : s.kind === "off" ? "off" : s.tone === "good" ? "ok" : s.tone === "bad" ? "bad" : "off", km: s.km, en: s.en };
}

/** ok: verified now. wait: going on. bad: failed. old: only what was stored earlier. off: not the case, or not known. */
export type StepState = "ok" | "wait" | "bad" | "old" | "off";
/** The three steps of a connection. History that was read earlier never makes the sign-in look alive, and the other way round. */
export function linkSteps(a: Pick<AccountView, "status" | "live" | "lastSync">, offline = false): { signedIn: StepState; readOnly: StepState; history: StepState } {
  const stored: StepState = a.lastSync ? "old" : "off";
  if (offline) return { signedIn: "off", readOnly: "off", history: stored };
  if (a.status === "connecting") return { signedIn: "wait", readOnly: "wait", history: stored };
  if (!a.live) return { signedIn: a.status === "vps-offline" ? "bad" : "off", readOnly: "off", history: stored };
  const history: StepState = a.status === "synced" ? "ok" : a.status === "stale" ? "old" : a.status === "broker-error" ? "bad" : a.status === "unsupported-broker" ? stored : "wait";
  return { signedIn: "ok", readOnly: "ok", history }; // the connector calls an account live only after it has proven read-only access
}
