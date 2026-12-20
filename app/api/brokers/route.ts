// Public broker listings. Anyone can read published cards; only the configured publisher can change them.
// Only open brokers (lib/mt5Brokers.ts) are listed or saved. Stored cards of other brokers are kept in the database, unseen.
import { ACCENTS, httpsHost, PLATFORMS, type Broker } from "@/lib/brokers";
import { brokerOpen } from "@/lib/mt5Brokers";
import { isAdmin, sameOrigin, userFrom } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";

export const dynamic = "force-dynamic";
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
type Row = Omit<Broker, "published"> & { published: number };
const toBroker = (r: Row): Broker => ({ ...r, published: !!r.published });

export async function GET(req: Request) {
  const user = userFrom(req);
  const owner = isAdmin(user);
  const db = getDb();
  const rows = (db.prepare("SELECT * FROM brokers ORDER BY created DESC").all() as unknown as Row[]).filter((r) => brokerOpen(r.name)).map(toBroker);
  const personal = user ? db.prepare("SELECT 1 FROM entries WHERE user = ? AND kind = 'broker' LIMIT 1").get(user.id) : null;
  return json({
    brokers: owner ? rows : rows.filter((b) => b.published && httpsHost(b.url)),
    canManage: owner,
    hasPersonalLinks: !!personal,
    ...(user ? {} : { signIn: "/signin-with-chatgpt?return_to=" + encodeURIComponent("/#brokers") }),
  });
}

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(req: Request) {
  const user = userFrom(req);
  if (!user) return json({ error: "sign-in required" }, 401);
  if (!isAdmin(user)) return json({ error: "owner only" }, 403);
  if (!sameOrigin(req, "broker-editor")) return json({ error: "forbidden" }, 403);
  let b: any;
  try {
    b = await req.json();
  } catch {
    return json({ error: "bad json" }, 400);
  }
  const db = getDb();
  const find = (id: unknown) =>
    typeof id === "string" ? (db.prepare("SELECT * FROM brokers WHERE id = ?").get(id) as unknown as Row | undefined) : undefined;
  const next = (prev = 0) => Math.max(Date.now(), prev + 1);

  if (b?.op === "hide" || b?.op === "remove") {
    const row = find(b.id);
    if (!row || row.updated !== b.updated) return json({ error: "stale" }, 409); // reject conflicting stale edits
    if (b.op === "remove") {
      db.prepare("DELETE FROM brokers WHERE id = ?").run(row.id);
      return json({ id: row.id });
    }
    db.prepare("UPDATE brokers SET published = 0, updated = ? WHERE id = ?").run(next(row.updated), row.id);
    return json(toBroker(find(row.id)!));
  }
  if (b?.op !== "save") return json({ error: "bad op" }, 400);
  const name = text(b.name, 80);
  const url = text(b.url, 4096);
  const description = text(b.description, 380);
  const platform = PLATFORMS.includes(b.platform) ? b.platform : "";
  const accent = ACCENTS.includes(b.accent) ? b.accent : "blue";
  const published = b.published === true;
  if (!name) return json({ error: "name" }, 400);
  if (!brokerOpen(name)) return json({ error: "broker-unsupported" }, 400);
  if ((url || published) && !httpsHost(url)) return json({ error: "url" }, 400);
  if (b.prior) {
    const row = find(b.prior.id);
    if (!row || row.updated !== b.prior.updated) return json({ error: "stale" }, 409);
    db.prepare("UPDATE brokers SET name = ?, url = ?, description = ?, platform = ?, accent = ?, published = ?, updated = ? WHERE id = ?").run(
      name,
      url,
      description,
      platform,
      accent,
      published ? 1 : 0,
      next(row.updated),
      row.id,
    );
    return json(toBroker(find(row.id)!));
  }
  const id = crypto.randomUUID();
  const now = Date.now();
  db.prepare("INSERT INTO brokers (id, name, url, description, platform, accent, published, created, updated) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)").run(
    id,
    name,
    url,
    description,
    platform,
    accent,
    published ? 1 : 0,
    now,
    now,
  );
  return json(toBroker(find(id)!));
}
