// Self-hosted MT5 sign-in (read-only, demo pilot).
// GET  config | attempt?id=<lease>
// POST reserve {server, login} | connect {lease, sealed} | cancel
// The password itself is never accepted here: only text sealed in the browser for the connector.
import { sameOrigin, userFrom } from "@/lib/server/auth";
import { activeConnection, connectionView } from "@/lib/server/broker";
import { attempt, connect, disconnectSelf, HostError, hostConfig, reserve } from "@/lib/server/mt5host";

export const dynamic = "force-dynamic";
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
const fail = (e: unknown) => (e instanceof HostError ? json({ error: e.code }, e.status) : json({ error: "unavailable" }, 500));

export async function GET(req: Request, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  const user = userFrom(req);
  try {
    if (action === "config") return json({ ...hostConfig(), signedIn: !!user, connection: user ? connectionView(activeConnection(user.id)) : null });
    if (!user) return json({ error: "sign-in required" }, 401);
    if (action === "attempt") {
      const a = attempt(user, new URL(req.url).searchParams.get("id") || "");
      return json({ ...a, connection: a.state === "live" ? connectionView(activeConnection(user.id)) : null });
    }
  } catch (e) {
    return fail(e);
  }
  return json({ error: "not found" }, 404);
}

export async function POST(req: Request, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  const user = userFrom(req);
  if (!user) return json({ error: "sign-in required" }, 401);
  if (!sameOrigin(req, "mt5-connect")) return json({ error: "forbidden" }, 403);
  if (Number(req.headers.get("content-length") || 0) > 4000) return json({ error: "bad-request" }, 413);
  const b = await req.json().catch(() => null);
  if (!b || typeof b !== "object") return json({ error: "bad-request" }, 400);
  if (Object.keys(b).some((k) => /pass/i.test(k))) return json({ error: "plain-password-refused" }, 400);
  try {
    if (action === "reserve") return json(reserve(req, user, b.server, b.login));
    if (action === "connect") {
      connect(req, user, b.lease, b.sealed);
      return json({ state: "connecting" }, 202);
    }
    if (action === "cancel") {
      disconnectSelf(user.id); // ends the sign-in or session; cached history stays until "Disconnect"
      return json({ cancelled: true });
    }
  } catch (e) {
    return fail(e);
  }
  return json({ error: "not found" }, 404);
}
