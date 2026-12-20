// Shared lesson records. Only the owner (or an authorized editor) changes them; visitors read published ones.
import { isAdmin, type User } from "./auth";
import { getDb } from "./db";

export type LessonRow = {
  id: string;
  title_km: string;
  title_en: string;
  description: string;
  category: string;
  sort: number;
  status: "draft" | "published";
  media_key: string | null;
  media_size: number | null;
  media_duration: number | null;
  media_codecs: string | null;
  thumb_key: string | null;
  created: number;
  updated: number;
  published_at: number | null;
};

/** Admins, or a user listed in ATC_LESSON_EDITORS (comma separated ids). */
export function canEditLessons(user: User | null) {
  if (!user) return false;
  if (isAdmin(user)) return true;
  return (process.env.ATC_LESSON_EDITORS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .includes(user.id);
}

export const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export function getLesson(id: unknown): LessonRow | undefined {
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/.test(id)) return undefined;
  return getDb().prepare("SELECT * FROM lessons WHERE id = ?").get(id) as unknown as LessonRow | undefined;
}

/** The fields a client sees. Visitors never see drafts or storage keys of unpublished lessons. */
export function toClient(r: LessonRow, editor: boolean) {
  return {
    id: r.id,
    titleKm: r.title_km,
    titleEn: r.title_en,
    description: r.description,
    category: r.category,
    sort: r.sort,
    duration: r.media_duration,
    size: r.media_size,
    video: r.media_key ? "/api/media/" + r.media_key : null,
    thumb: r.thumb_key ? "/api/media/" + r.thumb_key : null,
    updated: r.updated,
    ...(editor ? { status: r.status, codecs: r.media_codecs, ready: !!r.media_key } : {}),
  };
}

/** May this request read the asset with this key? Published lessons: anyone. Drafts: editors only. */
export function assetAllowed(key: string, user: User | null): boolean {
  const r = getDb().prepare("SELECT status FROM lessons WHERE media_key = ? OR thumb_key = ?").get(key, key) as { status: string } | undefined;
  if (!r) return false;
  return r.status === "published" || canEditLessons(user);
}

/** Field names that would carry an external or embedded source. The new lesson API refuses them. */
export const FORBIDDEN_SOURCE_FIELDS = ["url", "youtube", "embed", "iframe", "src", "videoUrl", "externalUrl", "html"];
