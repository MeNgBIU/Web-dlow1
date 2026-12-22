// Shared lesson records. Only the owner (or an authorized editor) changes them; visitors read published ones.
import { isAdmin, type User } from "./auth";
import { getDb } from "./db";
import type { Category } from "../academy";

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
  description_km: string;
  source: "upload" | "youtube" | "builtin";
  source_ref: string | null; // the YouTube id, or a name in BUILTIN
  source_duration: number | null; // seconds; an uploaded file is measured instead (media_duration)
  featured: number;
};

/** Lessons whose files came with the website (public/). */
const BUILTIN: Record<string, { video: string; thumb: string }> = { candles: { video: "/candles.mp4", thumb: "/lesson.svg" } };
/** SQL: there is something to play. The same rule as playable(). */
export const PLAYABLE = "((source = 'upload' AND media_key IS NOT NULL) OR (source <> 'upload' AND source_ref IS NOT NULL))";
export const playable = (r: LessonRow) => !!(r.source === "upload" ? r.media_key : r.source_ref);
export const durationOf = (r: LessonRow) => (r.source === "upload" ? r.media_duration : r.source_duration);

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
  const own = r.source === "builtin" ? BUILTIN[r.source_ref || ""] : undefined;
  const youtube = r.source === "youtube" ? r.source_ref : null;
  return {
    id: r.id,
    titleKm: r.title_km,
    titleEn: r.title_en,
    description: r.description,
    descriptionKm: r.description_km,
    category: r.category,
    sort: r.sort,
    duration: durationOf(r),
    size: r.source === "upload" ? r.media_size : null,
    source: r.source,
    video: youtube ? "https://www.youtube-nocookie.com/embed/" + youtube : own ? own.video : r.source === "upload" && r.media_key ? "/api/media/" + r.media_key : null,
    thumb: r.thumb_key ? "/api/media/" + r.thumb_key : youtube ? `https://i.ytimg.com/vi/${youtube}/hqdefault.jpg` : (own?.thumb ?? null),
    featured: !!r.featured,
    updated: r.updated,
    ...(editor ? { status: r.status, codecs: r.media_codecs, ready: playable(r), uploaded: !!r.media_key, youtube } : {}),
  };
}

export const categories = () => (getDb().prepare("SELECT name, name_km AS nameKm FROM lesson_categories ORDER BY sort, name").all() as Category[]).map((c) => ({ ...c }));

/** Plain text of one person for many readers: no control characters and none that turn the reading direction around. Tags stay text:
 *  the page never reads it as HTML. The joiners that Khmer needs are kept. */
export const cleanText = (v: unknown, max: number, lines = false) =>
  typeof v === "string"
    ? v
        .replace(/\r\n?/g, "\n")
        .replace(lines ? /[\0-\x08\x0b-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/g : /[\0-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/g, "")
        .trim()
        .slice(0, max)
    : "";

/** May this request read the asset with this key? Published lessons: anyone. Drafts: editors only. */
export function assetAllowed(key: string, user: User | null): boolean {
  const r = getDb().prepare("SELECT status, source, media_key FROM lessons WHERE media_key = ? OR thumb_key = ?").get(key, key) as Pick<LessonRow, "status" | "source" | "media_key"> | undefined;
  if (!r) return false;
  // A file that was replaced by a link is kept for the editors, but it is not part of the lesson.
  return (r.status === "published" && (r.source === "upload" || r.media_key !== key)) || canEditLessons(user);
}

/** Field names that would carry an external or embedded source. The lesson API refuses them: the one link it takes is `youtubeUrl`. */
export const FORBIDDEN_SOURCE_FIELDS = ["url", "youtube", "embed", "iframe", "src", "videoUrl", "externalUrl", "html"];
