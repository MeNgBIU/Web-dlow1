// A one-minute ticket for the market data WebSocket (/market/ws). With ATC_MARKET_PUBLIC (lib/server/market/access.ts) a
// guest gets one too. Without it the broker's prices are private: the site owner and admins, and
//   ATC_MARKET_VIEWERS=<id>,<id>   these members too
//   ATC_MARKET_VIEWERS=members     every signed-in member (only with the broker's permission)
import { isAdmin, sameOrigin, userFrom } from "@/lib/server/auth";
import { clientIp, limited } from "@/lib/server/limit";
import { guestsAllowed } from "@/lib/server/market/access";
import { guestId, makeTicket, ticketKey } from "@/lib/server/market/tickets";

export const dynamic = "force-dynamic";
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  if (!sameOrigin(req, "market")) return json({ state: "refused" }, 403);
  // Many people can share one address (a phone network, an office), so this is far above what one chart needs.
  const address = clientIp(req);
  if (limited("market-ticket|" + address, 120, 60e3)) return json({ state: "busy" }, 429);
  const user = userFrom(req);
  if (!guestsAllowed()) {
    if (!user) return json({ state: "signin" }, 401);
    const allowed = (process.env.ATC_MARKET_VIEWERS || "").split(",").map((s) => s.trim());
    if (!isAdmin(user) && !allowed.includes("members") && !allowed.includes(user.id)) return json({ state: "denied" }, 403);
  }
  const key = ticketKey();
  if (!key) return json({ state: "off" }, 503);
  return json({ ticket: makeTicket(key, user?.id ?? guestId(key, address)) });
}
