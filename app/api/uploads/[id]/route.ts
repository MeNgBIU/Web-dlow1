// Resumable upload: GET progress, PUT a chunk at an offset, POST to finish (validate and store), DELETE to cancel.
import { appendFile, stat } from "node:fs/promises";
import { sameOrigin, userFrom } from "@/lib/server/auth";
import { getDb, tx } from "@/lib/server/db";
import { canEditLessons, getLesson, json } from "@/lib/server/lessons";
import { assetPath, MAX_CHUNK_BYTES, probeMp4, promote, removeQuietly, sniffImage, uploadPath } from "@/lib/server/media";

export const dynamic = "force-dynamic";

type Upload = { id: string; owner: string; lesson_id: string; kind: "video" | "thumb"; filename: string; size: number; received: number; state: string; error: string | null };

async function load(req: Request, params: Promise<{ id: string }>, write: boolean) {
  const user = userFrom(req);
  if (!user) return { error: json({ error: "sign-in required" }, 401) };
  if (!canEditLessons(user)) return { error: json({ error: "owner only" }, 403) };
  if (write && !sameOrigin(req, "lesson-editor")) return { error: json({ error: "forbidden" }, 403) };
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return { error: json({ error: "not found" }, 404) };
  const up = getDb().prepare("SELECT * FROM uploads WHERE id = ?").get(id) as unknown as Upload | undefined;
  if (!up) return { error: json({ error: "not found" }, 404) };
  return { up };
}

// One chunk or finish step at a time per upload, so concurrent requests cannot interleave writes.
const busy = new Set<string>();
async function exclusive(id: string, fn: () => Promise<Response>) {
  if (busy.has(id)) return json({ error: "another request for this upload is in progress" }, 409);
  busy.add(id);
  try {
    return await fn();
  } finally {
    busy.delete(id);
  }
}

const fresh = (id: string) => getDb().prepare("SELECT * FROM uploads WHERE id = ?").get(id) as unknown as Upload;
const view = (u: Upload) => ({ id: u.id, received: u.received, size: u.size, state: u.state, error: u.error });
const setState = (id: string, state: string, error: string | null = null) =>
  getDb().prepare("UPDATE uploads SET state = ?, error = ?, updated = ? WHERE id = ?").run(state, error, Date.now(), id);

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const r = await load(req, params, false);
  return r.error ?? json(view(r.up!));
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const r = await load(req, params, true);
  if (r.error) return r.error;
  return exclusive(r.up!.id, () => putChunk(req, fresh(r.up!.id)));
}

async function putChunk(req: Request, up: Upload) {
  if (up.state !== "uploading") return json({ error: "upload is " + up.state }, 409);
  const offset = Number(new URL(req.url).searchParams.get("offset"));
  if (offset !== up.received) return json({ error: "offset mismatch", received: up.received }, 409);
  const declared = Number(req.headers.get("content-length") || 0);
  if (declared > MAX_CHUNK_BYTES) return json({ error: "chunk too large" }, 413);
  const body = Buffer.from(await req.arrayBuffer());
  if (!body.length || body.length > MAX_CHUNK_BYTES) return json({ error: "bad chunk" }, 400);
  if (up.received + body.length > up.size) return json({ error: "more data than declared" }, 400);
  const file = await uploadPath(up.id);
  // The file length on disk is authoritative, so a retried chunk after a lost response is not duplicated.
  const onDisk = (await stat(file).catch(() => ({ size: -1 }))).size;
  if (onDisk !== up.received) {
    setState(up.id, "failed", "storage mismatch");
    await removeQuietly(file);
    return json({ error: "storage mismatch; start again" }, 409);
  }
  await appendFile(file, body);
  const received = up.received + body.length;
  getDb().prepare("UPDATE uploads SET received = ?, updated = ? WHERE id = ?").run(received, Date.now(), up.id);
  return json({ id: up.id, received, size: up.size, state: "uploading" });
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const r = await load(req, params, true);
  if (r.error) return r.error;
  return exclusive(r.up!.id, () => finish(fresh(r.up!.id)));
}

async function finish(up: Upload) {
  if (up.state !== "uploading") return json({ error: "upload is " + up.state }, 409);
  if (up.received !== up.size) return json({ error: "upload incomplete", received: up.received }, 409);
  const lesson = getLesson(up.lesson_id);
  const file = await uploadPath(up.id);
  if (!lesson) {
    setState(up.id, "failed", "lesson deleted");
    await removeQuietly(file);
    return json({ error: "lesson not found" }, 404);
  }
  setState(up.id, "processing");
  if (up.kind === "video") {
    const probe = await probeMp4(file).catch(() => ({ ok: false as const, error: "could not read the file" }));
    if (!probe.ok) {
      setState(up.id, "failed", probe.error);
      await removeQuietly(file);
      return json({ error: probe.error }, 422);
    }
    const key = await promote(up.id, "video");
    const old = lesson.media_key;
    const codecs = probe.video + (probe.audio ? "+" + probe.audio : "") + ` ${probe.width}x${probe.height}`;
    // Swap only now that the replacement is stored and playable; the old file stays served until this point.
    tx(() => {
      getDb()
        .prepare("UPDATE lessons SET source = 'upload', media_key = ?, media_size = ?, media_duration = ?, media_codecs = ?, updated = ? WHERE id = ?")
        .run(key, up.size, Math.round(probe.duration * 10) / 10, codecs, Date.now(), lesson.id);
      getDb().prepare("UPDATE uploads SET state = 'ready', error = NULL, updated = ? WHERE id = ?").run(Date.now(), up.id);
    });
    if (old) await removeQuietly(await assetPath(old));
    return json({ id: up.id, state: "ready", duration: probe.duration, codecs, video: "/api/media/" + key });
  }
  const type = await sniffImage(file);
  if (!type) {
    setState(up.id, "failed", "not a JPEG, PNG or WebP image");
    await removeQuietly(file);
    return json({ error: "not a JPEG, PNG or WebP image" }, 422);
  }
  const key = await promote(up.id, "thumb");
  const old = lesson.thumb_key;
  tx(() => {
    getDb().prepare("UPDATE lessons SET thumb_key = ?, updated = ? WHERE id = ?").run(key, Date.now(), lesson.id);
    getDb().prepare("UPDATE uploads SET state = 'ready', error = NULL, updated = ? WHERE id = ?").run(Date.now(), up.id);
  });
  if (old) await removeQuietly(await assetPath(old));
  return json({ id: up.id, state: "ready", thumb: "/api/media/" + key });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const r = await load(req, params, true);
  if (r.error) return r.error;
  const up = r.up!;
  if (up.state === "uploading" || up.state === "failed") {
    await removeQuietly(await uploadPath(up.id));
    setState(up.id, "cancelled");
  }
  return json({ id: up.id, state: up.state === "uploading" ? "cancelled" : up.state });
}
