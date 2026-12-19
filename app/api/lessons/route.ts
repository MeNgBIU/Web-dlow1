// Shared video lessons. Visitors list published lessons; the owner (or an authorized editor) saves drafts,
// publishes, unpublishes, reorders and deletes. Lessons come only from uploaded files: URL fields are refused.
import { sameOrigin, userFrom } from "@/lib/server/auth";
import { getDb, tx } from "@/lib/server/db";
import { canEditLessons, FORBIDDEN_SOURCE_FIELDS, getLesson, json, toClient, type LessonRow } from "@/lib/server/lessons";
import { assetPath, removeQuietly, uploadPath } from "@/lib/server/media";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = userFrom(req);
  const editor = canEditLessons(user);
  const db = getDb();
  const rows = db
    .prepare(editor ? "SELECT * FROM lessons ORDER BY sort, created" : "SELECT * FROM lessons WHERE status = 'published' AND media_key IS NOT NULL ORDER BY sort, created")
    .all() as unknown as LessonRow[];
  const progress: Record<string, { position: number; completed: boolean }> = {};
  if (user)
    for (const p of db.prepare("SELECT lesson_id, position, completed FROM lesson_progress WHERE user = ?").all(user.id) as {
      lesson_id: string;
      position: number;
      completed: number;
    }[])
      progress[p.lesson_id] = { position: p.position, completed: !!p.completed };
  return json({ lessons: rows.map((r) => toClient(r, editor)), canManage: editor, signedIn: !!user, progress });
}

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(req: Request) {
  const user = userFrom(req);
  if (!user) return json({ error: "sign-in required" }, 401);
  if (!canEditLessons(user)) return json({ error: "owner only" }, 403);
  if (!sameOrigin(req, "lesson-editor")) return json({ error: "forbidden" }, 403);
  let b: any;
  try {
    b = await req.json();
  } catch {
    return json({ error: "bad json" }, 400);
  }
  const db = getDb();
  const now = Date.now();
  const action = b?.action;

  if (action === "save") {
    const l = b.lesson || {};
    if (FORBIDDEN_SOURCE_FIELDS.some((k) => k in l)) return json({ error: "external video sources are not accepted; upload a file" }, 400);
    const titleKm = text(l.titleKm, 160);
    const titleEn = text(l.titleEn, 160);
    if (!titleKm && !titleEn) return json({ error: "title required" }, 400);
    const fields = [titleKm, titleEn, text(l.description, 5000), text(l.category, 80), Math.max(0, Math.min(9999, Math.round(Number(l.sort) || 0)))];
    const existing = l.id ? getLesson(l.id) : undefined;
    if (l.id && !existing) return json({ error: "lesson not found" }, 404);
    if (existing) {
      db.prepare("UPDATE lessons SET title_km = ?, title_en = ?, description = ?, category = ?, sort = ?, updated = ? WHERE id = ?").run(...fields, now, existing.id);
      return json({ lesson: toClient(getLesson(existing.id)!, true) });
    }
    const id = crypto.randomUUID();
    db.prepare(
      "INSERT INTO lessons (id, title_km, title_en, description, category, sort, status, created, updated) VALUES (?, ?, ?, ?, ?, ?, 'draft', ?, ?)",
    ).run(id, ...fields, now, now);
    return json({ lesson: toClient(getLesson(id)!, true) }, 201);
  }

  if (action === "reorder") {
    const ids: unknown[] = Array.isArray(b.ids) ? b.ids : [];
    tx(() => ids.forEach((id, i) => getLesson(id) && db.prepare("UPDATE lessons SET sort = ?, updated = ? WHERE id = ?").run(i, now, id as string)));
    return json({ ok: true });
  }

  const lesson = getLesson(b?.id);
  if (!lesson) return json({ error: "lesson not found" }, 404);

  if (action === "publish") {
    // Only a stored, validated, playable asset can be published.
    if (!lesson.media_key) return json({ error: "upload a playable video first" }, 409);
    db.prepare("UPDATE lessons SET status = 'published', published_at = ?, updated = ? WHERE id = ?").run(now, now, lesson.id);
  } else if (action === "unpublish") {
    db.prepare("UPDATE lessons SET status = 'draft', updated = ? WHERE id = ?").run(now, lesson.id);
  } else if (action === "delete") {
    const ups = db.prepare("SELECT id FROM uploads WHERE lesson_id = ? AND state = 'uploading'").all(lesson.id) as { id: string }[];
    tx(() => {
      db.prepare("DELETE FROM lessons WHERE id = ?").run(lesson.id);
      db.prepare("DELETE FROM lesson_progress WHERE lesson_id = ?").run(lesson.id);
      db.prepare("UPDATE uploads SET state = 'cancelled', updated = ? WHERE lesson_id = ? AND state = 'uploading'").run(now, lesson.id);
    });
    for (const k of [lesson.media_key, lesson.thumb_key]) if (k) await removeQuietly(await assetPath(k));
    for (const u of ups) await removeQuietly(await uploadPath(u.id));
    return json({ id: lesson.id, deleted: true });
  } else return json({ error: "unknown action" }, 400);
  return json({ lesson: toClient(getLesson(lesson.id)!, true) });
}
