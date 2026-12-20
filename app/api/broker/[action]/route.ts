// Broker account connection (read-only, MetaApi hosted flow).
// GET  config | connection | servers?q=
// POST connect {broker, server} | verify | disconnect
import { person } from "@/lib/server/accounts";
import { accountsEnabled, sameOrigin, userFrom, workspaceOf } from "@/lib/server/auth";
import { activeConnection, connectionView, directory, disconnect, FlowError, startConnection, verifyConnection } from "@/lib/server/broker";
import { metaApiConfig, ProviderError } from "@/lib/server/metaapi";

export const dynamic = "force-dynamic";
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });

function fail(e: unknown) {
  if (e instanceof FlowError) return json({ error: e.code }, e.status);
  if (e instanceof ProviderError) return json({ error: e.status === 401 || e.status === 403 ? "provider-auth" : "provider-error", code: e.code }, 502);
  return json({ error: "unavailable" }, 502);
}

export async function GET(req: Request, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  const cfg = metaApiConfig();
  if (action === "config") return json({ provider: "MetaApi", available: cfg.enabled, reason: cfg.reason, bridge: true });
  const user = userFrom(req);
  if (action === "connection") return json({ signedIn: !!user, person: user ? person(user) : null, workspace: workspaceOf(user), register: accountsEnabled(), connection: user ? connectionView(activeConnection(user.id)) : null, available: cfg.enabled });
  if (action === "servers") {
    if (!user) return json({ error: "sign-in required" }, 401);
    if (!cfg.enabled) return json({ error: cfg.reason }, 503);
    try {
      return json({ brokers: await directory(new URL(req.url).searchParams.get("q") || "") });
    } catch (e) {
      return fail(e);
    }
  }
  return json({ error: "not found" }, 404);
}

export async function POST(req: Request, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  const user = userFrom(req);
  if (!user) return json({ error: "sign-in required" }, 401);
  if (!sameOrigin(req, "broker-connect")) return json({ error: "forbidden" }, 403);
  try {
    if (action === "connect") {
      const b = await req.json().catch(() => ({}));
      const broker = typeof b.broker === "string" ? b.broker.trim().slice(0, 80) : "";
      const server = typeof b.server === "string" ? b.server.trim().slice(0, 80) : "";
      if (!broker || !server) return json({ error: "broker and server required" }, 400);
      if ("password" in b || "investorPassword" in b || "login" in b) return json({ error: "credentials are entered on the provider page only" }, 400);
      return json(await startConnection(user.id, broker, server));
    }
    if (action === "verify") return json({ connection: await verifyConnection(user.id) });
    if (action === "disconnect") return json({ disconnected: await disconnect(user.id) });
  } catch (e) {
    return fail(e);
  }
  return json({ error: "not found" }, 404);
}
