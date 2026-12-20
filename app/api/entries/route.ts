// Private records (lessons, news posts, P&L entries, legacy private broker links).
// Every query is scoped to the signed-in user's id on the server.
import { httpsHost } from "@/lib/brokers";
import { youtubeId } from "@/lib/data";
import { sameOrigin, userFrom } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";

export const dynamic = "force-dynamic";
const KINDS = ["lesson", "news", "trade", "broker"];
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

type Row = {
  id: string;
  kind: string;
  title: string;
  body: string;
  url: string;
  date: string | null;
  amount_micro: number | null;
  currency: string | null;
  done: number;
  created: number;
  updated: number;
};
function toEntry(r: Row) {
  return {
    id: r.id,
    kind: r.kind,
    title: r.title,
    body: r.body,
    url: r.url,
    ...(r.kind === "trade" ? { date: r.date, amount: Number(r.amount_micro) / 1e6, currency: r.currency } : {}),
    ...(r.kind === "lesson" ? { done: !!r.done } : {}),
    created: r.created,
    updated: r.updated,
  };
}

export async function GET(req: Request) {
  const user = userFrom(req);
  if (!user) return json({ error: "sign-in required" }, 401);
  const rows = getDb().prepare("SELECT * FROM entries WHERE user = ? ORDER BY created DESC").all(user.id) as unknown as Row[];
  return json(rows.map(toEntry));
}

/** A real calendar date. "2026-13-45" has no time value; "2026-02-30" would roll over to another date. */
const validDate = (d: unknown) => {
  if (typeof d !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
  const t = new Date(d + "T00:00:00Z");
  return !Number.isNaN(t.getTime()) && t.toISOString().startsWith(d);
};
const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(req: Request) {
  const user = userFrom(req);
  if (!user) return json({ error: "sign-in required" }, 401);
  if (!sameOrigin(req, "editor")) return json({ error: "forbidden" }, 403);
  let b: any;
  try {
    b = await req.json();
  } catch {
    return json({ error: "bad json" }, 400);
  }
  const id = text(b?.id, 64);
  if (!id || !/^[\w-]+$/.test(id)) return json({ error: "bad id" }, 400);
  const db = getDb();
  if (b.remove === true) {
    db.prepare("DELETE FROM entries WHERE user = ? AND id = ?").run(user.id, id);
    return json({ id });
  }
  const kind = String(b.kind);
  const title = text(b.title, 160);
  const body = text(b.body, 5000);
  const url = text(b.url, 2048);
  if (!KINDS.includes(kind) || !title) return json({ error: "bad entry" }, 400);
  if (url && !url.startsWith("https://")) return json({ error: "https only" }, 400);
  if (kind === "lesson") {
    // Phase 02: lessons are uploaded by the owner through /api/lessons. Earlier personal YouTube records stay
    // readable and editable, but no new ones are created here.
    const exists = db.prepare("SELECT 1 FROM entries WHERE user = ? AND id = ? AND kind = 'lesson'").get(user.id, id);
    if (!exists) return json({ error: "lessons are uploaded as video files" }, 400);
    if (!youtubeId(url)) return json({ error: "youtube url" }, 400);
  }
  if (kind === "broker" && !httpsHost(url)) return json({ error: "referral url" }, 400);
  if (kind === "news" && !body) return json({ error: "news body" }, 400);
  let date: string | null = null;
  let micro: number | null = null;
  let currency: string | null = null;
  if (kind === "trade") {
    const amount = Number(b.amount);
    if (!validDate(b.date) || !Number.isFinite(amount) || Math.abs(amount) > 1e10 || !["USD", "USC"].includes(b.currency))
      return json({ error: "bad trade" }, 400);
    date = b.date;
    micro = Math.round(amount * 1e6);
    currency = b.currency;
  }
  const now = Date.now();
  const old = db.prepare("SELECT created FROM entries WHERE user = ? AND id = ?").get(user.id, id) as { created: number } | undefined;
  db.prepare(
    `INSERT INTO entries (user, id, kind, title, body, url, date, amount_micro, currency, done, created, updated)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (user, id) DO UPDATE SET kind = excluded.kind, title = excluded.title, body = excluded.body, url = excluded.url,
       date = excluded.date, amount_micro = excluded.amount_micro, currency = excluded.currency, done = excluded.done, updated = excluded.updated`,
  ).run(user.id, id, kind, title, body, url, date, micro, currency, kind === "lesson" && b.done === true ? 1 : 0, old?.created ?? now, now);
  const row = db.prepare("SELECT * FROM entries WHERE user = ? AND id = ?").get(user.id, id) as unknown as Row;
  return json(toEntry(row));
}
