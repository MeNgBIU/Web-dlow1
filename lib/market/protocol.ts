// What the market data server and the browser say to each other over the WebSocket.
import type { Row, Tf } from "./candles.ts";

/**
 * live          prices are moving
 * closed        the broker answers, and its own history shows that the market is shut at this hour
 * quiet         the broker answers, but no new price has come (not the same as closed)
 * stale         the last contact was a moment ago, or MT5 lost its broker: the candles are the last verified ones
 * disconnected  no contact with the market data bridge
 * empty         nothing has ever been received
 */
export type FeedState = "live" | "closed" | "quiet" | "stale" | "disconnected" | "empty";
/** Last price: server time in milliseconds, bid, ask. */
export type Tick = [time: number, bid: number, ask: number];
export type MarketSymbol = { symbol: string; broker: string; digits: number; point: number; description: string; basis: "bid" | "last" };
export type MarketSource = { broker: string; server: string; type: "demo"; fixture: boolean };
export type MarketStatus = {
  states: Record<string, FeedState>; // for each symbol: gold can be shut while bitcoin trades
  link: "ok" | "stale" | "disconnected" | "empty";
  problem: string; // a short code from the bridge, or ""
  source: MarketSource | null;
  symbols: MarketSymbol[];
  timeframes?: Tf[]; // what the bridge reads; a market data server before this version does not say it
  channels?: number; // so many charts can share one connection; a server that does not say it has room for one
  quotes: Record<string, Tick>;
  offset: number | null; // seconds the trade server's clock is ahead of UTC; null until it was measured
  seen: number; // when the bridge was last heard, UTC milliseconds
  priced: Record<string, number>; // when the last new price of a symbol arrived, UTC milliseconds
  rtt: number | null; // bridge to website and back, milliseconds
  now: number;
};
export type FromServer =
  | { op: "status"; status: MarketStatus }
  | { op: "history"; symbol: string; tf: Tf; rows: Row[]; more: boolean; older: boolean; synced: boolean }
  | { op: "bar"; symbol: string; tf: Tf; rows: Row[]; tick: Tick | null; at: number }
  | { op: "renew" }
  | { op: "pong"; t: number; now: number };
export type FromBrowser =
  | { op: "auth"; ticket: string }
  | { op: "sub"; symbol: string; tf: Tf; add?: true } // `add`: beside the charts this connection already has, not instead of them
  | { op: "unsub"; symbol: string; tf: Tf }
  | { op: "older"; before: number; symbol?: string; tf?: Tf } // without a name: the chart that was asked for last
  | { op: "ping"; t: number };

export const PAGE = 1500; // bars in one answer
export const CHANNELS = 8; // charts on one connection: six on screen, and two that are just being changed
/** Reasons the server closes a connection. `tooMany`: no room, or this viewer asks too fast. */
export const CLOSE = { unauthorized: 4001, tooMany: 4002, slow: 4003 } as const;
