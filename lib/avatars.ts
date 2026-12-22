// Profile pictures: what a picture can be, which ready ones exist, what may be uploaded, and the arithmetic of the crop.
// The browser and the server use the same rules; the server never relies on the browser having checked them (lib/server/avatars.ts).

/** The picture of one website account. Without a choice it is the first letter of the name.
 *  `v` is a random name for one uploaded photo. It changes with every upload and says nothing about the person. */
export type Avatar = { kind: "initials" } | { kind: "preset"; id: string } | { kind: "photo"; v: string };
export const INITIALS: Avatar = { kind: "initials" };

/** The ready pictures, in the order they are shown. `letter`: the person's own letter on that colour. The others are our own drawings in public/avatars. */
export const PRESETS: readonly { id: string; km: string; en: string; letter?: boolean }[] = [
  { id: "letter-purple", km: "អក្សរ ពណ៌ស្វាយ", en: "Letter, purple", letter: true },
  { id: "letter-orange", km: "អក្សរ ពណ៌ទឹកក្រូច", en: "Letter, orange", letter: true },
  { id: "letter-navy", km: "អក្សរ ពណ៌ខៀវចាស់", en: "Letter, navy", letter: true },
  { id: "icon-purple", km: "រូបតំណាង ពណ៌ស្វាយ", en: "User icon, purple" },
  { id: "woman-long", km: "ស្ត្រីសក់វែង", en: "Woman with long hair" },
  { id: "man-short", km: "បុរសសក់ខ្លី", en: "Man with short hair" },
  { id: "woman-bun", km: "ស្ត្រីចងសក់", en: "Woman with a bun" },
  { id: "man-glasses", km: "បុរសពាក់វ៉ែនតា", en: "Man with glasses" },
  { id: "woman-scarf", km: "ស្ត្រីពាក់កន្សែងក្បាល", en: "Woman with a headscarf" },
  { id: "man-beard", km: "បុរសមានពុកចង្កា", en: "Man with a beard" },
  { id: "icon-teal", km: "រូបតំណាង ពណ៌បៃតងខៀវ", en: "User icon, teal" },
  { id: "icon-gray", km: "រូបតំណាង ពណ៌ប្រផេះ", en: "User icon, gray" },
  { id: "shape-circles", km: "រង្វង់", en: "Circles" },
  { id: "shape-peaks", km: "ត្រីកោណ", en: "Triangles" },
  { id: "shape-waves", km: "រលក", en: "Waves" },
];
export const isPreset = (id: unknown): id is string => PRESETS.some((p) => p.id === id);
export const sameAvatar = (a: Avatar, b: Avatar) =>
  a.kind === b.kind && (a.kind === "preset" ? a.id === (b as typeof a).id : a.kind === "photo" ? a.v === (b as typeof a).v : true);
/** The letter that stands for a person without a picture. */
export const letterOf = (name: string) => [...name.trim()][0]?.toUpperCase() || "?";
/** "m•••@example.com": enough to know one's own address, too little for someone looking over the shoulder. */
export const maskEmail = (email: string) => {
  const at = email.lastIndexOf("@");
  return at < 1 ? "•••" : [...email][0] + "•••" + email.slice(at);
};

// ---------- what may be uploaded ----------

export const MAX_BYTES = 5 * 1024 * 1024;
export const MIN_SIDE = 64;
export const MAX_SIDE = 10000;
export const MAX_PIXELS = 50e6; // a 48 megapixel phone photo fits
export const TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type PhotoType = (typeof TYPES)[number];

/** The real type of a picture, from its first bytes. Neither its name nor what the sender calls it counts. */
export function photoType(b: Uint8Array): PhotoType | null {
  const is = (at: number, bytes: number[]) => bytes.every((x, i) => b[at + i] === x);
  if (is(0, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (is(0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (is(0, [0x52, 0x49, 0x46, 0x46]) && is(8, [0x57, 0x45, 0x42, 0x50])) return "image/webp";
  return null;
}
export type PhotoProblem = "bad-type" | "too-large" | "too-small" | "too-many-pixels";
export const sizeProblem = (width: number, height: number): PhotoProblem | null =>
  !(Math.min(width, height) >= MIN_SIDE) ? "too-small" : Math.max(width, height) > MAX_SIDE || width * height > MAX_PIXELS ? "too-many-pixels" : null;

// ---------- the crop ----------

/** The square that is cut out: its middle in pixels of the photo, and how far it is zoomed in. Zoom 1 is the largest square that fits. */
export type Crop = { x: number; y: number; zoom: number };
export const MAX_ZOOM = 4;
export type Size = { width: number; height: number };
export const cropSide = (photo: Size, zoom: number) => Math.min(photo.width, photo.height) / zoom;
const between = (v: number, low: number, high: number) => Math.min(Math.max(v, low), high);
/** The nearest crop that lies completely on the photo, so there is never an empty edge. */
export function fitCrop(photo: Size, c: Crop): Crop {
  const zoom = between(Number.isFinite(c.zoom) ? c.zoom : 1, 1, MAX_ZOOM);
  const half = cropSide(photo, zoom) / 2;
  return { zoom, x: between(c.x, half, photo.width - half), y: between(c.y, half, photo.height - half) };
}
export const firstCrop = (photo: Size): Crop => ({ zoom: 1, x: photo.width / 2, y: photo.height / 2 });
