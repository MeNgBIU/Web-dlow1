// Who may watch the broker's prices in the native chart. Everything else on the site that is private stays private: this
// only decides about a ticket for the market data stream, which holds prices and nothing about any person's account.
//   ATC_MARKET_PUBLIC=          admins and ATC_MARKET_VIEWERS only
//   ATC_MARKET_PUBLIC=test      everyone, but only while the site is reachable from this PC or the owner's private Tailscale network
//   ATC_MARKET_PUBLIC=confirmed everyone, on any address. Only with the broker's written permission to show its prices to others.

export function guestsAllowed(env: Record<string, string | undefined> = process.env): boolean {
  if (env.ATC_MARKET_PUBLIC === "confirmed") return true;
  if (env.ATC_MARKET_PUBLIC !== "test") return false;
  const origin = env.ATC_MT5_PUBLIC_ORIGIN || ""; // a setting, not a header that a visitor could choose
  return !origin || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin) || /^https:\/\/[a-z0-9.-]+\.ts\.net$/.test(origin);
}
