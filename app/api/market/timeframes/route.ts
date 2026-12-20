// The timeframes a person starred for the toolbar of the native chart. They follow the person, not the browser.
import { isTf, ordered } from "@/lib/market/candles";
import { sameOrigin, userFrom } from "@/lib/server/auth";
import { readSetting, writeSetting } from "@/lib/server/settings";

export const dynamic = "force-dynamic";
const KEY = "timeframes";
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** `favorites: null`: this person has not chosen yet. */
export async function GET(req: Request) {
  const user = userFrom(req);
  if (!user) return json({ error: "sign-in required" }, 401);
  const saved = readSetting(user.id, KEY);
  return json({ favorites: Array.isArray(saved) ? ordered(saved) : null });
}

export async function PUT(req: Request) {
  if (!sameOrigin(req, "timeframes")) return json({ error: "forbidden" }, 403);
  const user = userFrom(req);
  if (!user) return json({ error: "sign-in required" }, 401);
  const list = (await req.json().catch(() => null))?.favorites;
  if (!Array.isArray(list) || list.length > 21 || !list.every(isTf)) return json({ error: "timeframes" }, 400);
  const favorites = ordered(list);
  writeSetting(user.id, KEY, favorites);
  return json({ favorites });
}
