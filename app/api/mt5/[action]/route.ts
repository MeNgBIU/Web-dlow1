// Self-hosted MT5 accounts (read-only).
// GET  config | attempt?id=<lease> | accounts | pnl?account&from&to[&open=1]
// POST reserve {server, login, month} | connect {lease, sealed} | cancel
//      refresh {account, month} | choose {account} | disconnect {account} (history stays) | delete {account}
// The password itself is never accepted here: only text sealed in the browser for the connector.
import { sameOrigin, userFrom } from "@/lib/server/auth";
import { accountView, accountViews, activeConnection, chooseAccount, connectionView, deleteAccount, disconnectAccount, ownAccount, pnl } from "@/lib/server/broker";
import { attempt, cancelSignIn, connect, HostError, hostConfig, isSelf, reserve } from "@/lib/server/mt5host";
import { connection } from "@/lib/server/store";
import { look, refresh } from "@/lib/server/sync";

export const dynamic = "force-dynamic";
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
const isDate = (v: string | null): v is string => {
  if (!v || !/^20\d{2}-\d{2}-\d{2}$/.test(v)) return false;
  const t = Date.parse(v + "T00:00:00Z"); // "2026-02-30" would roll over to another day
  return Number.isFinite(t) && new Date(t).toISOString().startsWith(v);
};
const fail = (e: unknown) => (e instanceof HostError ? json({ error: e.code }, e.status) : json({ error: "unavailable" }, 500));

export async function GET(req: Request, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  const user = userFrom(req);
  try {
    if (action === "config") return json({ ...hostConfig(user?.id), signedIn: !!user, connection: user ? connectionView(activeConnection(user.id)) : null });
    if (action === "accounts") return json({ signedIn: !!user, name: user?.name ?? null, accounts: user ? accountViews(user.id) : [], chosen: user ? (ownAccount(user.id, null)?.id ?? null) : null });
    if (!user) return json({ error: "sign-in required" }, 401);
    if (action === "pnl") {
      const q = new URL(req.url).searchParams;
      const [from, to] = [q.get("from"), q.get("to")];
      if (!isDate(from) || !isDate(to) || from > to || Date.parse(to) - Date.parse(from) > 3700 * 864e5) return json({ error: "bad range" }, 400);
      const c = ownAccount(user.id, q.get("account"));
      if (!c) return json({ error: "not connected" }, 404);
      if (isSelf(c.provider)) look(c, from.slice(0, 7), to.slice(0, 7), q.get("open") === "1");
      const fresh = connection(c.id)!;
      return json({ pnl: pnl(fresh, from, to), account: accountView(fresh) });
    }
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
    if (action === "reserve") return json(reserve(req, user, b.server, b.login, b.month));
    if (action === "connect") {
      connect(req, user, b.lease, b.sealed);
      return json({ state: "connecting" }, 202);
    }
    if (action === "cancel") {
      cancelSignIn(user.id);
      return json({ cancelled: true });
    }
    const c = typeof b.account === "string" ? ownAccount(user.id, b.account) : undefined;
    if (["refresh", "choose", "disconnect", "delete"].includes(action) && !c) return json({ error: "not connected" }, 404);
    if (action === "refresh" && isSelf(c!.provider)) return json({ ...refresh(c!, String(b.month ?? "")), account: accountView(connection(c!.id)!) });
    if (action === "choose") return json({ chosen: !!chooseAccount(c!) });
    if (action === "disconnect") return json({ disconnected: disconnectAccount(c!) });
    if (action === "delete") {
      await deleteAccount(c!);
      return json({ deleted: true });
    }
  } catch (e) {
    return fail(e);
  }
  return json({ error: "not found" }, 404);
}
