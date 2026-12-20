// How the chart looks for one person. It follows the person, not the browser. Drawings are not kept here.
import { cleanLook } from "@/lib/chartLook";
import { sameOrigin, userFrom, workspaceOf } from "@/lib/server/auth";
import { readSetting, writeSetting } from "@/lib/server/settings";

export const dynamic = "force-dynamic";
const KEY = "chart-look";
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** `look: null`: this person has not changed anything yet. */
export async function GET(req: Request) {
  const user = userFrom(req);
  if (!user) return json({ error: "sign-in required" }, 401);
  const saved = readSetting(user.id, KEY);
  return json({ workspace: workspaceOf(user), look: saved ? cleanLook(saved) : null });
}

export async function PUT(req: Request) {
  if (!sameOrigin(req, "look")) return json({ error: "forbidden" }, 403);
  const user = userFrom(req);
  if (!user) return json({ error: "sign-in required" }, 401);
  const body = await req.json().catch(() => null);
  // A page that is still open after another person signed in must not write into their account.
  if (body?.workspace !== workspaceOf(user)) return json({ error: "workspace" }, 409);
  if (body.look?.v !== 1) return json({ error: "look" }, 400);
  const look = cleanLook(body.look);
  writeSetting(user.id, KEY, look);
  return json({ workspace: body.workspace, look });
}
