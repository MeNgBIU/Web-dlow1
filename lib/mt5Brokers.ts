// The brokers the MT5 pages know by name, with their logo. Server names are never kept here: they come only from the
// owner's connector, which reads them from its own settings. The list matches the broker_registry table.
// Logos: each broker's own app icon or website icon, reduced to 96 px and stored in public/brokers (sources in docs/BROKER_LOGOS.md).
export type Mt5Broker = { id: string; name: string; logo: string | null };
export type AccountType = "demo" | "real";
/** confirmed: an account has signed in on this exact server. untested: offered by the owner, nobody signed in yet.
 *  Servers the owner has not verified are never sent to the page. */
export type Support = "confirmed" | "untested";

/** One MT5 server as GET /api/mt5/config returns it. */
export type ServerRecord = {
  key: string;
  brokerId: string;
  broker: string;
  logo: string | null;
  server: string;
  type: AccountType;
  platform: "MT5";
  support: Support;
  verified: boolean;
  free: boolean;
};

const known = (id: string, name: string): Mt5Broker => ({ id, name, logo: `/brokers/${id}-icon.webp` });
export const MT5_BROKERS: Mt5Broker[] = [
  known("exness", "Exness"),
  known("lirunex", "Lirunex"),
  known("icmarkets", "IC Markets"),
  known("xm", "XM"),
  known("cxm", "CXM"),
  known("pepperstone", "Pepperstone"),
  known("fpmarkets", "FP Markets"),
];

/** The brokers that take new accounts (the owner's decision of 2026-12-20: Lirunex only). The server enforces it when an
 *  account is linked and before every sync. The other brokers stay known above, so an account that was linked earlier
 *  keeps its name, logo and history. To open another broker later, add its id here. */
export const OPEN_BROKERS = ["lirunex"];
/** The company name Lirunex uses in MT5 and in MetaApi's directory. */
const ALIASES: Record<string, string> = { lirunexlimited: "lirunex" };

const slug = (name: string) => {
  const id = name
    .replace(/\s*\(SIMULATED\)$/i, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "");
  return ALIASES[id] ?? id;
};

/** The known broker with exactly this name, or an entry without a logo: the page then shows initials. */
export function mt5Broker(name: string): Mt5Broker {
  const id = slug(name);
  return MT5_BROKERS.find((b) => b.id === id) ?? { id: id || "unknown", name, logo: null };
}

/** May accounts of this broker be linked and synced? */
export const brokerOpen = (name: string) => OPEN_BROKERS.includes(mt5Broker(name).id);

/** The servers to offer: verified ones of the chosen account type, then broker and search text. */
export function pickServers(servers: ServerRecord[], type: AccountType, brokerId = "", query = "") {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return servers.filter((s) => s.verified && s.type === type && (!brokerId || s.brokerId === brokerId) && words.every((w) => (s.broker + " " + s.server).toLowerCase().includes(w)));
}

/** What the page may say about a server. Nothing better than the server's own words: "confirmed" needs a real sign-in on it.
 *  Unavailable: its accounts are not open to this member, or every MT5 place for it is taken at the moment. */
export const serverState = (s: ServerRecord, locked: boolean): Support | "unavailable" => (locked || !s.free ? "unavailable" : s.support);

/** The MT5 number is kept as text, exactly as typed: only spaces around it are dropped. The server checks the same rule again. */
export const loginOf = (typed: string) => typed.trim();
export const loginOk = (login: string) => /^\d{4,12}$/.test(login);
