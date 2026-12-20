// The brokers the MT5 pages know by name, with their logo. Server names are never kept here: they come only from the
// owner's connector, which reads them from its own settings. The list matches the broker_registry table.
// Logos: each broker's own app icon or website icon, reduced to 96 px and stored in public/brokers (sources in docs/BROKER_LOGOS.md).
export type Mt5Broker = { id: string; name: string; logo: string | null };
export type AccountType = "demo" | "real";
/** confirmed: an account has signed in on this exact server. untested: offered by the owner, nobody signed in yet.
 *  unverified: not offered; the page does not show it. */
export type Support = "confirmed" | "untested" | "unverified";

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

const slug = (name: string) =>
  name
    .replace(/\s*\(SIMULATED\)$/i, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "");

/** The known broker with exactly this name, or an entry without a logo: the page then shows initials. */
export function mt5Broker(name: string): Mt5Broker {
  const id = slug(name);
  return MT5_BROKERS.find((b) => b.id === id) ?? { id: id || "unknown", name, logo: null };
}

/** The servers to offer: verified ones of the chosen account type, then broker and search text. */
export function pickServers(servers: ServerRecord[], type: AccountType, brokerId = "", query = "") {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return servers.filter((s) => s.verified && s.type === type && (!brokerId || s.brokerId === brokerId) && words.every((w) => (s.broker + " " + s.server).toLowerCase().includes(w)));
}
