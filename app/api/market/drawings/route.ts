// The drawings of the signed-in person on one symbol of one source. They follow the person to another device, and nobody else can ask for
// them: the person comes from the session, never from the request. A guest's drawings stay in the browser.
import { sameOrigin, userFrom, workspaceOf } from "@/lib/server/auth";
import { readDrawings, writeDrawings } from "@/lib/server/drawings";
import { limited } from "@/lib/server/limit";

export const dynamic = "force-dynamic";
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const named = (v: unknown): v is string => typeof v === "string" && /^[\w .:#+@&/-]{1,80}$/.test(v);
const count = (v: unknown) => (Number.isSafeInteger(Number(v)) && Number(v) >= 0 ? Number(v) : 0);

export async function GET(req: Request) {
  const user = userFrom(req);
  if (!user) return json({ error: "sign-in required" }, 401);
  if (limited("drawings:" + user.id, 240, 6e4)) return json({ error: "slow down" }, 429);
  const q = new URL(req.url).searchParams;
  const [source, symbol] = [q.get("source"), q.get("symbol")];
  if (!named(source) || !named(symbol)) return json({ error: "symbol" }, 400);
  return json({ workspace: workspaceOf(user), ...readDrawings({ user: user.id, source, symbol }, count(q.get("since"))) });
}

export async function PUT(req: Request) {
  if (!sameOrigin(req, "drawings")) return json({ error: "forbidden" }, 403);
  const user = userFrom(req);
  if (!user) return json({ error: "sign-in required" }, 401);
  if (limited("drawings:" + user.id, 240, 6e4)) return json({ error: "slow down" }, 429);
  if (count(req.headers.get("content-length")) > 3e6) return json({ error: "too large" }, 413);
  const text = await req.text();
  if (text.length > 3e6) return json({ error: "too large" }, 413);
  let body: any = null;
  try {
    body = JSON.parse(text);
  } catch {}
  // A page that is still open after another person signed in must not write into their account.
  if (body?.workspace !== workspaceOf(user)) return json({ error: "workspace" }, 409);
  const { source, symbol, changes } = body;
  if (!named(source) || !named(symbol)) return json({ error: "symbol" }, 400);
  if (!Array.isArray(changes) || changes.length > 200 || !changes.every((c) => typeof c?.id === "string" && /^[\w:.-]{1,80}$/.test(c.id))) return json({ error: "changes" }, 400);
  const answer = writeDrawings({ user: user.id, source, symbol }, count(body.since), changes.map((c) => ({ id: c.id, base: count(c.base), at: count(c.at), d: c.d && typeof c.d === "object" ? c.d : null })));
  return answer ? json({ workspace: body.workspace, ...answer }) : json({ error: "full" }, 413);
}
