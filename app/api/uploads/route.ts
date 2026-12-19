// Start a resumable, server-authorized upload of a lesson video (MP4) or thumbnail (JPEG/PNG/WebP).
import { open, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { sameOrigin, userFrom } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { canEditLessons, getLesson, json } from "@/lib/server/lessons";
import { CHUNK_BYTES, dir, MAX_THUMB_BYTES, MAX_UPLOAD_BYTES, removeQuietly, uploadPath } from "@/lib/server/media";

export const dynamic = "force-dynamic";

/** Remove abandoned partial uploads (no progress for 24 hours). */
async function sweep() {
  const db = getDb();
  const old = Date.now() - 864e5;
  const stale = db.prepare("SELECT id FROM uploads WHERE state = 'uploading' AND updated < ?").all(old) as { id: string }[];
  for (const u of stale) {
    await removeQuietly(await uploadPath(u.id));
    db.prepare("UPDATE uploads SET state = 'failed', error = 'abandoned', updated = ? WHERE id = ?").run(Date.now(), u.id);
  }
  // Orphan .part files without an active upload row.
  const folder = await dir("uploads");
  for (const f of await readdir(folder)) {
    const id = f.replace(/\.part$/, "");
    const row = db.prepare("SELECT state FROM uploads WHERE id = ?").get(id) as { state: string } | undefined;
    if (!row || row.state !== "uploading") {
      const s = await stat(path.join(folder, f)).catch(() => null);
      if (s && s.mtimeMs < old) await removeQuietly(path.join(folder, f));
    }
  }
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
  const lesson = getLesson(b?.lessonId);
  if (!lesson) return json({ error: "lesson not found" }, 404);
  const kind = b?.kind === "thumb" ? "thumb" : b?.kind === "video" ? "video" : "";
  const size = Number(b?.size);
  const filename = typeof b?.filename === "string" ? b.filename.slice(0, 200) : "";
  if (!kind || !filename || !Number.isSafeInteger(size) || size < 1) return json({ error: "bad upload" }, 400);
  if (size > (kind === "video" ? MAX_UPLOAD_BYTES() : MAX_THUMB_BYTES)) return json({ error: "file too large", max: kind === "video" ? MAX_UPLOAD_BYTES() : MAX_THUMB_BYTES }, 413);
  if (kind === "video" && !/\.(mp4|m4v)$/i.test(filename)) return json({ error: "MP4 only" }, 415);
  if (kind === "thumb" && !/\.(jpe?g|png|webp)$/i.test(filename)) return json({ error: "JPEG, PNG or WebP only" }, 415);
  await sweep();
  const db = getDb();
  // One active upload per lesson and kind: a new one replaces an unfinished one (prevents double submission).
  const active = db.prepare("SELECT id FROM uploads WHERE lesson_id = ? AND kind = ? AND state = 'uploading'").all(lesson.id, kind) as { id: string }[];
  for (const u of active) {
    await removeQuietly(await uploadPath(u.id));
    db.prepare("UPDATE uploads SET state = 'cancelled', updated = ? WHERE id = ?").run(Date.now(), u.id);
  }
  const id = crypto.randomUUID();
  const now = Date.now();
  await (await open(await uploadPath(id), "w")).close();
  db.prepare(
    "INSERT INTO uploads (id, owner, lesson_id, kind, filename, size, received, state, created, updated) VALUES (?, ?, ?, ?, ?, ?, 0, 'uploading', ?, ?)",
  ).run(id, user.id, lesson.id, kind, filename, size, now, now);
  return json({ id, received: 0, size, chunk: CHUNK_BYTES }, 201);
}
