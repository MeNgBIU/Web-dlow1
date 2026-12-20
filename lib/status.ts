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
