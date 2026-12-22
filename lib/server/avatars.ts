// The profile pictures of website accounts. Always read and written with the id of the signed-in person, never with one from a request.
// An uploaded photo is never stored as it came: it is decoded, turned upright, cut to 256 x 256 and written again as WebP. What else was
// in the file (place, camera, other data after the picture) is not copied.
import { randomUUID } from "node:crypto";
import { INITIALS, isPreset, MAX_PIXELS, photoType, sizeProblem, type Avatar, type PhotoProblem } from "../avatars.ts";
import { getDb } from "./db.ts";

export const SIDE = 256;
export class PhotoError extends Error {
  code: PhotoProblem | "unreadable" | "unavailable";
  constructor(code: PhotoError["code"]) {
    super(code);
    this.code = code;
  }
}

type Row = { kind: "preset" | "photo"; preset: string | null; photo_id: string | null };
export function avatarOf(user: string): Avatar {
  const r = getDb().prepare("SELECT kind, preset, photo_id FROM user_avatars WHERE user = ?").get(user) as Row | undefined;
  if (r?.kind === "photo") return { kind: "photo", v: r.photo_id! };
  return r && isPreset(r.preset) ? { kind: "preset", id: r.preset } : INITIALS; // a ready picture that no longer exists
}
/** The stored photo of this person, when it is still the one called `v`. */
export const photoOf = (user: string, v: string) =>
  (getDb().prepare("SELECT photo FROM user_avatars WHERE user = ? AND photo_id = ?").get(user, v) as { photo: Uint8Array } | undefined)?.photo;

/** One row for each person: a new choice replaces the one before in a single step, or nothing changes. */
function put(user: string, preset: string | null, id: string | null, photo: Uint8Array | null) {
  getDb()
    .prepare(
      `INSERT INTO user_avatars (user, kind, preset, photo_id, photo, updated) VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT (user) DO UPDATE SET kind = excluded.kind, preset = excluded.preset, photo_id = excluded.photo_id, photo = excluded.photo, updated = excluded.updated`,
    )
    .run(user, photo ? "photo" : "preset", preset, id, photo, Date.now());
  return avatarOf(user);
}
export const choosePreset = (user: string, id: string) => put(user, id, null, null);
export function removeAvatar(user: string): Avatar {
  getDb().prepare("DELETE FROM user_avatars WHERE user = ?").run(user);
  return INITIALS;
}

/** A clean 256 x 256 WebP out of an uploaded file, or a PhotoError. */
export async function cleanPhoto(file: Uint8Array): Promise<Uint8Array> {
  const type = photoType(file);
  if (!type) throw new PhotoError("bad-type"); // also SVG: only the three formats ever reach the decoder
  // sharp comes with Next.js (its own optional package). Should an installation be without it, uploading is off and the ready pictures stay.
  const sharp = await import("sharp").then((m) => m.default, () => null);
  if (!sharp) throw new PhotoError("unavailable");
  const open = () => sharp(file, { limitInputPixels: MAX_PIXELS, failOn: "warning" });
  let size;
  try {
    size = await open().metadata(); // reads the head of the file only, before anything is decoded
  } catch (e) {
    throw new PhotoError(/pixel limit/i.test(String(e)) ? "too-many-pixels" : "unreadable");
  }
  if ("image/" + size.format !== type) throw new PhotoError("bad-type");
  const problem = sizeProblem(size.width ?? 0, size.height ?? 0);
  if (problem) throw new PhotoError(problem);
  try {
    const { data, info } = await open().rotate().resize(SIDE, SIDE, { fit: "cover" }).webp({ quality: 86 }).timeout({ seconds: 10 }).toBuffer({ resolveWithObject: true });
    if (info.format !== "webp" || info.width !== SIDE || info.height !== SIDE) throw Error("unexpected picture");
    return data;
  } catch {
    throw new PhotoError("unreadable");
  }
}
/** The photo the person has now stays until the new one is ready and stored. */
export const savePhoto = async (user: string, file: Uint8Array) => {
  const clean = await cleanPhoto(file);
  return put(user, null, randomUUID(), clean);
};
