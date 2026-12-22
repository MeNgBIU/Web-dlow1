// Shared video lessons. Visitors list published lessons; the owner (or an authorized editor) saves drafts,
// publishes, unpublishes, reorders and deletes, and manages the categories. A video is an uploaded file or a YouTube video
// (`youtubeUrl`, of which only the id is kept); every other kind of link is refused.
import { youtubeId } from "@/lib/data";
import { sameOrigin, userFrom } from "@/lib/server/auth";
import { getDb, tx } from "@/lib/server/db";
import { canEditLessons, categories, cleanText as text, FORBIDDEN_SOURCE_FIELDS, getLesson, json, playable, PLAYABLE, toClient, type LessonRow } from "@/lib/server/lessons";
import { assetPath, removeQuietly, uploadPath } from "@/lib/server/media";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = userFrom(req);
  const editor = canEditLessons(user);
  const db = getDb();
  const rows = db
    .prepare(editor ? "SELECT * FROM lessons ORDER BY sort, created" : `SELECT * FROM lessons WHERE status = 'published' AND ${PLAYABLE} ORDER BY sort, created`)
    .all() as unknown as LessonRow[];
  const progress: Record<string, { position: number; completed: boolean }> = {};
  if (user)
    for (const p of db.prepare("SELECT lesson_id, position, completed FROM lesson_progress WHERE user = ?").all(user.id) as {
      lesson_id: string;
      position: number;
      completed: number;
    }[])
      progress[p.lesson_id] = { position: p.position, completed: !!p.completed };
  return json({ lessons: rows.map((r) => toClient(r, editor)), categories: categories(), canManage: editor, signedIn: !!user, progress });
}

const MAX_SECONDS = 36000;

/** The stored spelling of a category, whatever the capitals of the one that was given. */
const categoryNamed = (name: unknown) =>
  typeof name === "string" ? (getDb().prepare("SELECT name FROM lesson_categories WHERE name = ?").get(name) as { name: string } | undefined)?.name : undefined;
const addCategory = (name: string, nameKm = "") =>
  getDb().prepare("INSERT INTO lesson_categories (name, name_km, sort) SELECT ?, ?, COALESCE(MAX(sort) + 1, 0) FROM lesson_categories").run(name, nameKm);
/** A lesson is stored under a category of the list; a new name joins the list. */
function categoryFor(name: string) {
  if (!name) return "";
  const known = categoryNamed(name);
  if (!known) addCategory(name);
  return known ?? name;
}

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
    const existing = l.id ? getLesson(l.id) : undefined;
    if (l.id && !existing) return json({ error: "lesson not found" }, 404);
    const youtube = l.source === "youtube" ? youtubeId(text(l.youtubeUrl, 2048)) : "";
    if (l.source === "youtube" && !youtube) return json({ error: "not a YouTube video link" }, 400);
    const seconds = Math.round(Number(l.duration)) || 0;
    if (youtube && (seconds < 0 || seconds > MAX_SECONDS)) return json({ error: "bad duration" }, 400);
    const id = existing?.id ?? crypto.randomUUID();
    tx(() => {
      if (!existing) db.prepare("INSERT INTO lessons (id, status, created, updated) VALUES (?, 'draft', ?, ?)").run(id, now, now);
      db.prepare("UPDATE lessons SET title_km = ?, title_en = ?, description = ?, category = ?, sort = ?, updated = ? WHERE id = ?").run(
        titleKm,
        titleEn,
        text(l.description, 5000, true),
        categoryFor(text(l.category, 80)),
        Math.max(0, Math.min(9999, Math.round(Number(l.sort) || 0))),
        now,
        id,
      );
      if ("descriptionKm" in l) db.prepare("UPDATE lessons SET description_km = ? WHERE id = ?").run(text(l.descriptionKm, 5000, true), id);
      if (youtube) db.prepare("UPDATE lessons SET source = 'youtube', source_ref = ?, source_duration = ? WHERE id = ?").run(youtube, seconds || null, id);
      // Back to the uploaded file, if there is one. Otherwise the change comes with the upload, so a published lesson always plays.
      else if (l.source === "upload") db.prepare("UPDATE lessons SET source = 'upload' WHERE id = ? AND media_key IS NOT NULL").run(id);
      if (typeof l.featured === "boolean") {
        if (l.featured) db.prepare("UPDATE lessons SET featured = 0 WHERE id <> ?").run(id); // there is only one
        db.prepare("UPDATE lessons SET featured = ? WHERE id = ?").run(Number(l.featured), id);
      }
    });
    return json({ lesson: toClient(getLesson(id)!, true) }, existing ? 200 : 201);
  }

  if (action === "category-save") {
    const name = text(b.name, 80);
    const nameKm = text(b.nameKm, 80);
    if (!name) return json({ error: "name required" }, 400);
    const was = b.was ? categoryNamed(b.was) : undefined;
    if (b.was && !was) return json({ error: "category not found" }, 404);
    const same = categoryNamed(name);
    if (same && same !== was) return json({ error: "category exists" }, 409);
    tx(() => {
      if (was) {
        db.prepare("UPDATE lesson_categories SET name = ?, name_km = ? WHERE name = ?").run(name, nameKm, was);
        db.prepare("UPDATE lessons SET category = ? WHERE category = ? COLLATE NOCASE").run(name, was);
      } else addCategory(name, nameKm);
    });
    return json({ categories: categories() });
  }
  if (action === "category-delete") {
    const name = categoryNamed(b.name);
    if (!name) return json({ error: "category not found" }, 404);
    const { n } = db.prepare("SELECT COUNT(*) AS n FROM lessons WHERE category = ? COLLATE NOCASE").get(name) as { n: number };
    if (n) return json({ error: "category in use", lessons: n }, 409);
    db.prepare("DELETE FROM lesson_categories WHERE name = ?").run(name);
    return json({ categories: categories() });
  }
  if (action === "category-order") {
    const names: unknown[] = Array.isArray(b.names) ? b.names.slice(0, 200) : [];
    tx(() => names.forEach((n, i) => typeof n === "string" && db.prepare("UPDATE lesson_categories SET sort = ? WHERE name = ?").run(i, n)));
    return json({ categories: categories() });
  }

  if (action === "reorder") {
    const ids: unknown[] = Array.isArray(b.ids) ? b.ids : [];
    tx(() => ids.forEach((id, i) => getLesson(id) && db.prepare("UPDATE lessons SET sort = ?, updated = ? WHERE id = ?").run(i, now, id as string)));
    return json({ ok: true });
  }

  const lesson = getLesson(b?.id);
  if (!lesson) return json({ error: "lesson not found" }, 404);

  if (action === "publish") {
    // Only a lesson with a stored, checked video can be published.
    if (!playable(lesson)) return json({ error: "upload a playable video first" }, 409);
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
