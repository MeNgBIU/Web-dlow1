// The chart workspace of one person: the charts beside each other, their symbols, timeframes, indicators and colours, and what they do together.
// It follows the person to another device. Drawings are not kept here, and nothing here is a price.
import { cleanDesk } from "@/lib/desk";
import { sameOrigin, userFrom, workspaceOf } from "@/lib/server/auth";
import { readSetting, writeSetting } from "@/lib/server/settings";

export const dynamic = "force-dynamic";
const KEY = "chart-desk";
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** `desk: null`: this person has not changed anything yet. */
export async function GET(req: Request) {
  const user = userFrom(req);
  if (!user) return json({ error: "sign-in required" }, 401);
  const saved = readSetting(user.id, KEY);
  return json({ workspace: workspaceOf(user), desk: saved ? cleanDesk(saved) : null });
}

export async function PUT(req: Request) {
  if (!sameOrigin(req, "desk")) return json({ error: "forbidden" }, 403);
  const user = userFrom(req);
  if (!user) return json({ error: "sign-in required" }, 401);
  const body = await req.json().catch(() => null);
  // A page that is still open after another person signed in must not write into their account.
  if (body?.workspace !== workspaceOf(user)) return json({ error: "workspace" }, 409);
  if (body.desk?.v !== 1) return json({ error: "desk" }, 400);
  const desk = cleanDesk(body.desk);
  writeSetting(user.id, KEY, desk);
  return json({ workspace: body.workspace, desk });
}
