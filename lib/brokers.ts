// Broker validation shared by the client and /api/brokers.
export type Broker = {
  id: string;
  name: string;
  url: string;
  description: string;
  platform: string;
  accent: string;
  published: boolean;
  created: number;
  updated: number;
};
export const ACCENTS = ["blue", "teal", "violet", "navy", "amber"];
export const PLATFORMS = ["", "MT5", "MT4", "MT4 & MT5", "cTrader", "TradingView"];
/** The owner's Lirunex referral link: the only place to change it. Keep both query parameters exactly. */
export const LIRUNEX_URL = "https://client.lirunextrd.com/auth/signup?partnerId=376601&affiliateId=82020";
/** Earlier referral links. A stored listing that still has one gets LIRUNEX_URL when the website starts. */
export const OLD_LIRUNEX_URLS = ["https://client.lirunextrd.com/auth/signup?partnerId=365519&affiliateId=68247"];

export function blankBroker(): Broker {
  return { id: "", name: "", url: "", description: "", platform: "", accent: "blue", published: false, created: 0, updated: 0 };
}

/** Hostname of a safe public HTTPS link, or "" when the link is not acceptable. */
export function httpsHost(raw: string): string {
  const s = raw.trim();
  if (!/^https:\/\//i.test(s) || /[\s\\\u0000-\u001f\u007f]/u.test(s) || s.length > 4096) return "";
  try {
    const u = new URL(s);
    const host = u.hostname.toLowerCase();
    return u.protocol !== "https:" ||
      u.username ||
      u.password ||
      u.port ||
      host.length > 253 ||
      !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})$/.test(host) ||
      /\.(local|localhost|internal|invalid|onion|home|lan)$/.test(host)
      ? ""
      : host;
  } catch {
    return "";
  }
}

/** The website a saved link belongs to, without its path and its referral code. "" when the link is not acceptable. */
export function brokerSite(url: string) {
  const host = httpsHost(url);
  return host && "https://" + host + "/";
}

/** The original Lirunex wordmark only for the real Lirunex name and domain. */
export function brokerLogo(name: string, host: string) {
  return name.trim().toLowerCase() === "lirunex" && host === "client.lirunextrd.com" ? "/brokers/lirunex.webp" : null;
}

export function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "";
  const first = (w: string) => Array.from(w)[0] || "";
  return (first(words[0]) + (words.length > 1 ? first(words[1]) : "")).toUpperCase();
}
