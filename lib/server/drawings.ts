// The drawings of one signed-in person in the database. Always read and written with that person's own id. Every change gets the next number
// of its source and symbol, so a browser asks only for what is newer than what it has. A deleted drawing leaves a note without its data.
import { received, type Drawing, type Pull, type Push } from "../drawings.ts";
import { getDb, tx } from "./db.ts";

export const MAX_LIVE = 500; // on one symbol
export const MAX_BYTES = 12e6; // of one person
const MAX_ONE = 90_000;
const NOTES = 2000; // of deleted ones on one symbol
type Row = { id: string; rev: number; edited: number; data: string | null };
export type Place = { user: string; source: string; symbol: string };

const item = (r: Row) => ({ id: r.id, rev: r.rev, d: r.data === null ? null : (JSON.parse(r.data) as Drawing) });
const newest = ({ user, source, symbol }: Place) => Number((getDb().prepare("SELECT MAX(rev) AS n FROM chart_drawings WHERE user = ? AND source = ? AND symbol = ?").get(user, source, symbol) as { n: number | null }).n ?? 0);

/** What is newer than `since`. Someone who has nothing yet needs no notes of deleted ones. */
export function readDrawings(at: Place, since = 0): Pull {
  const rows = getDb()
    .prepare(`SELECT id, rev, edited, data FROM chart_drawings WHERE user = ? AND source = ? AND symbol = ? AND rev > ? ${since ? "" : "AND data IS NOT NULL"} ORDER BY rev`)
    .all(at.user, at.source, at.symbol, since) as Row[];
  return { rev: newest(at), taken: {}, items: rows.map(item) };
}

/**
 * Takes the changes of one browser. A change that was made on the newest version is taken. Of two that were made at the same time on two
 * devices the later one stays, but a deleted drawing never comes back through an older copy. null: there is no room left.
 */
export function writeDrawings(at: Place, since: number, changes: Push[]): Pull | null {
  const { user, source, symbol } = at;
  const db = getDb();
  return tx(() => {
    const one = db.prepare("SELECT id, rev, edited, data FROM chart_drawings WHERE user = ? AND source = ? AND symbol = ? AND id = ?");
    const put = db.prepare(
      "INSERT INTO chart_drawings (user, source, symbol, id, rev, edited, data) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (user, source, symbol, id) DO UPDATE SET rev = excluded.rev, edited = excluded.edited, data = excluded.data",
    );
    const taken: Pull["taken"] = {};
    const refused: string[] = [];
    const again: Row[] = []; // what the browser has to take over instead of its own
    let rev = newest(at);
    let live = Number((db.prepare("SELECT COUNT(*) AS n FROM chart_drawings WHERE user = ? AND source = ? AND symbol = ? AND data IS NOT NULL").get(user, source, symbol) as { n: number }).n);
    let bytes = Number((db.prepare("SELECT COALESCE(SUM(LENGTH(data)), 0) AS n FROM chart_drawings WHERE user = ?").get(user) as { n: number }).n);
    const now = Date.now();
    for (const c of changes) {
      const was = one.get(user, source, symbol, c.id) as Row | undefined;
      const d = c.d && received({ ...c.d, id: c.id });
      const data = d && JSON.stringify(d);
      if ((c.d && !d) || (data && data.length > MAX_ONE)) {
        refused.push(c.id);
        continue;
      }
      if (!was && !data) {
        taken[c.id] = rev; // it was never here
        continue;
      }
      if (was && was.data === data) {
        taken[c.id] = was.rev;
        continue;
      }
      const edited = Math.min(now, c.at);
      if (was && c.base < was.rev && (was.data === null || edited <= was.edited)) {
        again.push(was);
        continue;
      }
      if (data && !was?.data && live >= MAX_LIVE) {
        refused.push(c.id);
        continue;
      }
      bytes += (data?.length ?? 0) - (was?.data?.length ?? 0);
      if (data && bytes > MAX_BYTES) return null;
      live += (data ? 1 : 0) - (was?.data ? 1 : 0);
      put.run(user, source, symbol, c.id, ++rev, edited, data);
      taken[c.id] = rev;
    }
    db.prepare(
      "DELETE FROM chart_drawings WHERE user = ?1 AND source = ?2 AND symbol = ?3 AND data IS NULL AND rev < (SELECT rev FROM chart_drawings WHERE user = ?1 AND source = ?2 AND symbol = ?3 AND data IS NULL ORDER BY rev DESC LIMIT 1 OFFSET ?4)",
    ).run(user, source, symbol, NOTES);
    const fresh = (db.prepare("SELECT id, rev, edited, data FROM chart_drawings WHERE user = ? AND source = ? AND symbol = ? AND rev > ? ORDER BY rev").all(user, source, symbol, since) as Row[]).filter((r) => !(r.id in taken));
    const known = new Set(fresh.map((r) => r.id));
    return { rev, taken, items: [...fresh, ...again.filter((r) => !known.has(r.id))].map(item), ...(refused.length && { refused }) };
  });
}
