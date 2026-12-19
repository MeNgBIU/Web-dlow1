// Per-user resume position and completion, kept separate from the shared lesson record.
import { sameOrigin, userFrom } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { canEditLessons, getLesson, json } from "@/lib/server/lessons";

export const dynamic = "force-dynamic";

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
  const lesson = getLesson(b?.id);
  if (!lesson || (lesson.status !== "published" && !canEditLessons(user))) return json({ error: "lesson not found" }, 404);
  const position = Math.max(0, Math.min(Number(b.position) || 0, lesson.media_duration || 0));
  const completed = b.completed === true ? 1 : 0;
  getDb()
    .prepare(
      `INSERT INTO lesson_progress (user, lesson_id, position, completed, updated) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (user, lesson_id) DO UPDATE SET position = excluded.position, completed = excluded.completed, updated = excluded.updated`,
    )
    .run(user.id, lesson.id, position, completed, Date.now());
  return json({ id: lesson.id, position, completed: !!completed });
}
