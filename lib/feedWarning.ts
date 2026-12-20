import type { FeedState } from "./market/protocol.ts";
import type { Feed } from "./marketFeed";

/** From this much time on the way (VPS to website plus website to browser) the prices are called delayed. */
export const DELAYED_MS = 3000;
export type FeedWarning = { kind: "stale" | "disconnected" | "empty" | "delayed"; seconds?: number };

/**
 * The only states the chart itself warns about: old, cut off, missing or late prices. "quiet" and "closed" are not
 * faults; they are shown in Symbol information. What the person has to do something about (sign in, no access) has
 * its own notice on the chart.
 */
export function warningOf(feed: Feed, state: FeedState | "connecting"): FeedWarning | null {
  if (["signin", "denied", "off", "busy"].includes(feed.link)) return null;
  if (state === "stale" || state === "disconnected" || state === "empty") return { kind: state };
  const late = (feed.status?.rtt ?? 0) + (feed.lag ?? 0);
  return state === "live" && late >= DELAYED_MS ? { kind: "delayed", seconds: Math.round(late / 1000) } : null;
}
