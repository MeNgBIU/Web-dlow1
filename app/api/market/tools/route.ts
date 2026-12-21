// How one person likes the drawing tools: starred ones, templates, the magnet. They follow the person, not the browser.
import { sameOrigin, userFrom, workspaceOf } from "@/lib/server/auth";
import { readSetting, writeSetting } from "@/lib/server/settings";
import { cleanPrefs } from "@/lib/toolPrefs";

export const dynamic = "force-dynamic";
const KEY = "chart-tools";
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** `tools: null`: this person has not changed anything yet. */
export async function GET(req: Request) {
  const user = userFrom(req);
  if (!user) return json({ error: "sign-in required" }, 401);
  const saved = readSetting(user.id, KEY);
  return json({ workspace: workspaceOf(user), tools: saved ? cleanPrefs(saved) : null });
}

export async function PUT(req: Request) {
  if (!sameOrigin(req, "tools")) return json({ error: "forbidden" }, 403);
  const user = userFrom(req);
  if (!user) return json({ error: "sign-in required" }, 401);
  const text = await req.text();
  if (text.length > 4e5) return json({ error: "too large" }, 413);
  let body: any = null;
  try {
    body = JSON.parse(text);
  } catch {}
  // A page that is still open after another person signed in must not write into their account.
  if (body?.workspace !== workspaceOf(user)) return json({ error: "workspace" }, 409);
  if (body.tools?.v !== 1) return json({ error: "tools" }, 400);
  const tools = cleanPrefs(body.tools);
  writeSetting(user.id, KEY, tools);
  return json({ workspace: body.workspace, tools });
}
