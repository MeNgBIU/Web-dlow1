// Rules of the Academy without a screen: which lessons are shown, what counts as progress, what comes next.
export type Lesson = {
  id: string;
  titleKm: string;
  titleEn: string;
  description: string;
  descriptionKm: string;
  category: string;
  sort: number;
  duration: number | null; // seconds
  size: number | null;
  source: "upload" | "youtube" | "builtin";
  video: string | null; // a file, or for YouTube the address of its player
  thumb: string | null;
  featured: boolean;
  // Only for administrators
  status?: "draft" | "published";
  ready?: boolean;
  uploaded?: boolean;
  codecs?: string | null;
  youtube?: string | null;
};
export type Category = { name: string; nameKm: string };
export type Progress = Record<string, { position: number; completed: boolean }>;
export type Academy = { lessons: Lesson[]; categories: Category[]; canManage: boolean; signedIn: boolean; progress: Progress };

/** The lesson that came with the website; "#lessons/intro" is its earlier address. */
export const INTRO = "00000000-0000-4000-8000-000000000001";

/** Visitors get published lessons only, without a status; administrators get drafts too. */
export const isPublished = (l: Lesson) => !!l.video && (l.status ?? "published") === "published";

/** 90 → "01:30", 3725 → "1:02:05". Nothing for an unknown length. */
export function clock(seconds: number | null) {
  if (!seconds) return "";
  const s = Math.round(seconds);
  const two = (n: number) => String(n).padStart(2, "0");
  return (s >= 3600 ? Math.floor(s / 3600) + ":" : "") + two(Math.floor((s % 3600) / 60)) + ":" + two(s % 60);
}
/** "1:30" or "1:02:05" → seconds. Empty → 0, anything else → null. */
export function parseClock(text: string): number | null {
  const s = text.trim();
  if (!s) return 0;
  if (!/^\d{1,3}(:[0-5]\d){1,2}$/.test(s)) return null;
  const all = s.split(":").reduce((sum, n) => sum * 60 + Number(n), 0);
  return all <= 36000 ? all : null;
}

/** Search and category together. Every word has to be somewhere in the title, description or category, in either language. */
export function findLessons(lessons: Lesson[], categories: Category[], query: string, category: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return lessons.filter((l) => {
    if (category && l.category !== category) return false;
    const text = [l.titleKm, l.titleEn, l.description, l.descriptionKm, l.category, categories.find((c) => c.name === l.category)?.nameKm].join(" ").toLowerCase();
    return words.every((w) => text.includes(w));
  });
}

/** Completed out of the published lessons. A draft, or a lesson that was taken away, counts nowhere. */
export function learned(lessons: Lesson[], progress: Progress) {
  const all = lessons.filter(isPublished);
  const done = all.filter((l) => progress[l.id]?.completed).length;
  return { done, total: all.length, percent: all.length ? Math.floor((done / all.length) * 100) : 0 };
}

/** How far an unfinished lesson was watched, 0 to 1. Less than five seconds is not a start. */
export function watched(l: Lesson, progress: Progress) {
  const p = progress[l.id];
  return p && !p.completed && l.duration && p.position > 5 ? Math.min(1, p.position / l.duration) : 0;
}

/** The published lesson an administrator chose; without one, the first published lesson. */
export const featuredOf = (lessons: Lesson[]) => lessons.find((l) => l.featured && isPublished(l)) ?? lessons.find(isPublished) ?? null;

/** The lessons before and after this one in the order of the list, and others of its category. */
export function around(lessons: Lesson[], id: string, most = 3) {
  const list = lessons.filter((l) => isPublished(l) || l.id === id);
  const at = list.findIndex((l) => l.id === id);
  const now = list[at];
  return {
    previous: list[at - 1] ?? null,
    next: at < 0 ? null : (list[at + 1] ?? null),
    related: now?.category ? list.filter((l) => l.id !== id && l.category === now.category).slice(0, most) : [],
  };
}
