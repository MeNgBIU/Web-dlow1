// Economic calendar API. GET: events in a UTC range plus source status and latest BLS values.
// POST (owner only): import the BLS schedule (.ics) downloaded from bls.gov in the owner's browser.
import { isAdmin, sameOrigin, userFrom } from "@/lib/server/auth";
import { importBlsIcs, latestResults, readEvents, sourceStatus, syncDue } from "@/lib/server/econ";

export const dynamic = "force-dynamic";
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(req: Request) {
  const u = new URL(req.url);
  const now = Date.now();
  const from = Number(u.searchParams.get("from")) || now - 864e5;
  const to = Number(u.searchParams.get("to")) || now + 7 * 864e5;
  if (to <= from || to - from > 62 * 864e5) return json({ error: "bad range" }, 400);
  // Refresh in the request only when nothing is cached yet; otherwise refresh in the background.
  const status = sourceStatus(now);
  const empty = status.every((s) => !s.lastOk);
  const run = syncDue();
  if (empty) await Promise.race([run, new Promise((r) => setTimeout(r, 20e3))]);
  return json({
    now,
    events: readEvents(from, to, now),
    latest: latestResults(),
    sources: sourceStatus(now),
    canImport: isAdmin(userFrom(req)),
  });
}

export async function POST(req: Request) {
  const user = userFrom(req);
  if (!user) return json({ error: "sign-in required" }, 401);
  if (!isAdmin(user)) return json({ error: "owner only" }, 403);
  if (!sameOrigin(req, "econ-import")) return json({ error: "forbidden" }, 403);
  const text = await req.text();
  if (text.length > 4e6) return json({ error: "file too large" }, 413);
  try {
    return json({ imported: importBlsIcs(text) });
  } catch (e) {
    return json({ error: String((e as Error).message || e) }, 422);
  }
}
