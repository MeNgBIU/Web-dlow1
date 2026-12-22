// The signed-in person's own profile picture. No request names a person, so there is no way to ask for or change another one's.
// GET ?v=<name of the photo>   the uploaded photo       PUT {preset}   a ready picture
// POST <the file itself>       a new photo              DELETE         back to the first letter of the name
import { isPreset, MAX_BYTES, photoType, TYPES } from "@/lib/avatars";
import { sameOrigin, userFrom, workspaceOf, type User } from "@/lib/server/auth";
import { choosePreset, photoOf, PhotoError, removeAvatar, savePhoto } from "@/lib/server/avatars";
import { limited } from "@/lib/server/limit";

export const dynamic = "force-dynamic";
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });

/** Signed in, from this site's own page, and still the person the page was opened for. */
function allowed(req: Request): User | Response {
  const user = userFrom(req);
  if (!user) return json({ error: "sign-in required" }, 401);
  if (!sameOrigin(req, "account")) return json({ error: "forbidden" }, 403);
  if (req.headers.get("x-workspace") !== workspaceOf(user)) return json({ error: "other-account" }, 409);
  return limited("avatar|" + user.id, 60, 10 * 60e3) ? json({ error: "too-many" }, 429) : user;
}
/** The body, but never more than the limit, whatever the sender says about its length. */
async function read(req: Request) {
  const parts: Uint8Array[] = [];
  const body = req.body?.getReader();
  for (let size = 0, next; body && !(next = await body.read()).done; ) {
    size += next.value.length;
    if (size > MAX_BYTES) {
      body.cancel().catch(() => {});
      return null;
    }
    parts.push(next.value);
  }
  return Buffer.concat(parts);
}

export async function GET(req: Request) {
  const user = userFrom(req);
  if (!user) return json({ error: "sign-in required" }, 401);
  const v = new URL(req.url).searchParams.get("v") || "";
  const photo = photoOf(user.id, v);
  if (!photo) return json({ error: "not found" }, 404);
  const headers = {
    "Content-Type": "image/webp",
    "Cache-Control": "private, no-cache", // kept by the browser, but it asks each time: after signing out it is not shown any more
    ETag: `"${v}"`,
    Vary: "Cookie",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; sandbox",
    "Content-Disposition": "inline",
  };
  if (req.headers.get("if-none-match") === headers.ETag) return new Response(null, { status: 304, headers });
  return new Response(new Uint8Array(photo), { headers });
}

export async function POST(req: Request) {
  const user = allowed(req);
  if (user instanceof Response) return user;
  if (limited("photo|" + user.id, 20, 10 * 60e3)) return json({ error: "too-many" }, 429);
  const type = (req.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  if (!(TYPES as readonly string[]).includes(type)) return json({ error: "bad-type" }, 415);
  if (Number(req.headers.get("content-length") || 0) > MAX_BYTES) return json({ error: "too-large" }, 413);
  try {
    const file = await read(req);
    if (!file) {
      // The rest of the file is still on its way and nobody reads it: the next request on this connection would wait behind it.
      const answer = json({ error: "too-large" }, 413);
      answer.headers.set("Connection", "close");
      return answer;
    }
    if (photoType(file) !== type) return json({ error: "bad-type" }, 415);
    return json({ avatar: await savePhoto(user.id, file) });
  } catch (e) {
    if (!(e instanceof PhotoError)) return json({ error: "unknown" }, 500);
    return json({ error: e.code }, e.code === "bad-type" ? 415 : e.code === "unavailable" ? 503 : 422);
  }
}

export async function PUT(req: Request) {
  const user = allowed(req);
  if (user instanceof Response) return user;
  if (Number(req.headers.get("content-length") || 0) > 1000) return json({ error: "bad-request" }, 413);
  const b = await req.json().catch(() => null);
  return isPreset(b?.preset) ? json({ avatar: choosePreset(user.id, b.preset) }) : json({ error: "unknown-picture" }, 400);
}

export async function DELETE(req: Request) {
  const user = allowed(req);
  return user instanceof Response ? user : json({ avatar: removeAvatar(user.id) });
}
