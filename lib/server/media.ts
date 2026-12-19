// Lesson media storage: a persistent directory outside the web root (ATC_MEDIA_DIR, default data/media).
// Files get opaque random keys; only metadata and keys are stored in the database.
import { createReadStream } from "node:fs";
import { mkdir, open, rename, rm, stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";

export const MEDIA_DIR = () => process.env.ATC_MEDIA_DIR || path.join(process.cwd(), "data", "media");
export const MAX_UPLOAD_BYTES = () => Math.max(1, Number(process.env.ATC_MAX_UPLOAD_MB || 2048)) * 1024 * 1024;
export const MAX_VIDEO_SECONDS = () => Math.max(1, Number(process.env.ATC_MAX_VIDEO_MINUTES || 180)) * 60;
export const MAX_THUMB_BYTES = 5 * 1024 * 1024;
export const CHUNK_BYTES = 8 * 1024 * 1024;
export const MAX_CHUNK_BYTES = 16 * 1024 * 1024;

const dirs = { uploads: "uploads", video: "videos", thumb: "thumbs" } as const;
export async function dir(kind: keyof typeof dirs) {
  const d = path.join(/*turbopackIgnore: true*/ MEDIA_DIR(), dirs[kind]); // runtime folder, not part of the bundle
  await mkdir(d, { recursive: true });
  return d;
}
const safeId = (id: string) => {
  if (!/^[a-z]-[0-9a-f-]{36}$|^[0-9a-f-]{36}$/.test(id)) throw new Error("bad key");
  return id;
};
export const uploadPath = async (id: string) => path.join(/*turbopackIgnore: true*/ await dir("uploads"), safeId(id) + ".part");
export const assetPath = async (key: string) =>
  path.join(/*turbopackIgnore: true*/ await dir(key.startsWith("v-") ? "video" : "thumb"), safeId(key) + (key.startsWith("v-") ? ".mp4" : ".img"));

export async function removeQuietly(file: string) {
  await rm(file, { force: true }).catch(() => {});
}

/** Move a finished upload into permanent storage under a new opaque key. */
export async function promote(uploadId: string, kind: "video" | "thumb"): Promise<string> {
  const key = (kind === "video" ? "v-" : "t-") + crypto.randomUUID();
  await rename(await uploadPath(uploadId), await assetPath(key));
  return key;
}

// ---------- MP4 inspection (ISO BMFF) ----------

export type Probe = { ok: true; duration: number; video: string; audio: string | null; width: number; height: number } | { ok: false; error: string };

type Box = { type: string; start: number; size: number; header: number };

/** Read top-level or child boxes from a buffer slice. */
function boxes(buf: Buffer, from = 0, to = buf.length): Box[] {
  const out: Box[] = [];
  let p = from;
  while (p + 8 <= to) {
    let size = buf.readUInt32BE(p);
    const type = buf.toString("latin1", p + 4, p + 8);
    let header = 8;
    if (size === 1) {
      if (p + 16 > to) break;
      size = Number(buf.readBigUInt64BE(p + 8));
      header = 16;
    } else if (size === 0) size = to - p;
    if (size < header || p + size > to) break;
    out.push({ type, start: p, size, header });
    p += size;
  }
  return out;
}
const child = (buf: Buffer, b: Box, type: string) => boxes(buf, b.start + b.header, b.start + b.size).find((x) => x.type === type);

/** Inspect an MP4 file on disk: signature, H.264 video, optional AAC audio, duration and size. */
export async function probeMp4(file: string): Promise<Probe> {
  const fh = await open(file, "r");
  try {
    const { size } = await fh.stat();
    if (size < 32) return { ok: false, error: "file too small" };
    const read = async (pos: number, len: number) => {
      const b = Buffer.alloc(len);
      await fh.read(b, 0, len, pos);
      return b;
    };
    // Walk top-level boxes by reading only their headers.
    const top: Box[] = [];
    for (let p = 0; p + 8 <= size && top.length < 1000; ) {
      const h = await read(p, 16);
      let s = h.readUInt32BE(0);
      const type = h.toString("latin1", 4, 8);
      let header = 8;
      if (s === 1) {
        s = Number(h.readBigUInt64BE(8));
        header = 16;
      } else if (s === 0) s = size - p;
      if (s < header || p + s > size || !/^[\x20-\x7e]{4}$/.test(type)) return { ok: false, error: "not a valid MP4 file" };
      top.push({ type, start: p, size: s, header });
      p += s;
    }
    if (top[0]?.type !== "ftyp") return { ok: false, error: "not an MP4 file (missing ftyp signature)" };
    if (!top.some((b) => b.type === "mdat")) return { ok: false, error: "MP4 has no media data" };
    const moovBox = top.find((b) => b.type === "moov");
    if (!moovBox) return { ok: false, error: "MP4 has no movie header" };
    if (moovBox.size > 64 * 1024 * 1024) return { ok: false, error: "MP4 header too large" };
    const moov = await read(moovBox.start, moovBox.size);
    const root: Box = { type: "moov", start: 0, size: moov.length, header: moovBox.header };
    const mvhd = child(moov, root, "mvhd");
    if (!mvhd) return { ok: false, error: "MP4 has no duration" };
    const m = mvhd.start + mvhd.header;
    const v1 = moov[m] === 1;
    const timescale = moov.readUInt32BE(m + (v1 ? 20 : 12));
    const units = v1 ? Number(moov.readBigUInt64BE(m + 24)) : moov.readUInt32BE(m + 16);
    const duration = timescale ? units / timescale : 0;
    let video = "";
    let audio: string | null = null;
    let width = 0;
    let height = 0;
    for (const trak of boxes(moov, root.start + root.header, root.size).filter((b) => b.type === "trak")) {
      const mdia = child(moov, trak, "mdia");
      const hdlr = mdia && child(moov, mdia, "hdlr");
      const minf = mdia && child(moov, mdia, "minf");
      const stbl = minf && child(moov, minf, "stbl");
      const stsd = stbl && child(moov, stbl, "stsd");
      if (!hdlr || !stsd) continue;
      const handler = moov.toString("latin1", hdlr.start + hdlr.header + 8, hdlr.start + hdlr.header + 12);
      const entry = stsd.start + stsd.header + 8;
      const codec = moov.toString("latin1", entry + 4, entry + 8);
      if (handler === "vide" && !video) {
        video = codec;
        const tkhd = child(moov, trak, "tkhd");
        if (tkhd) {
          const end = tkhd.start + tkhd.size;
          width = moov.readUInt32BE(end - 8) / 65536;
          height = moov.readUInt32BE(end - 4) / 65536;
        }
      } else if (handler === "soun" && !audio) audio = codec;
    }
    if (!video) return { ok: false, error: "MP4 has no video track" };
    if (video === "encv" || audio === "enca") return { ok: false, error: "encrypted MP4 is not supported" };
    if (!["avc1", "avc3"].includes(video))
      return { ok: false, error: `video codec ${video} is not supported; export as MP4 with H.264 video` };
    if (audio && audio !== "mp4a") return { ok: false, error: `audio codec ${audio} is not supported; use AAC audio` };
    if (!(duration > 0)) return { ok: false, error: "MP4 duration is missing" };
    if (duration > MAX_VIDEO_SECONDS()) return { ok: false, error: "video is longer than the configured limit" };
    return { ok: true, duration, video, audio, width, height };
  } finally {
    await fh.close();
  }
}

/** JPEG, PNG or WebP by file signature. */
export async function sniffImage(file: string): Promise<string | null> {
  const fh = await open(file, "r");
  try {
    const b = Buffer.alloc(12);
    await fh.read(b, 0, 12, 0);
    if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
    if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
    if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return "image/webp";
    return null;
  } finally {
    await fh.close();
  }
}

/** Stream a stored asset with HTTP range support. Every response is private and never cached. */
export async function serveFile(req: Request, file: string, type: string): Promise<Response> {
  let size: number;
  try {
    size = (await stat(file)).size;
  } catch {
    return new Response("Not found", { status: 404 });
  }
  const headers: Record<string, string> = {
    "Content-Type": type,
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "Content-Disposition": "inline",
  };
  const range = req.headers.get("range");
  let start = 0;
  let end = size - 1;
  let status = 200;
  if (range) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    if (!m || (m[1] === "" && m[2] === "")) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    if (m[1] === "") start = Math.max(0, size - Number(m[2]));
    else {
      start = Number(m[1]);
      if (m[2] !== "") end = Math.min(Number(m[2]), size - 1);
    }
    if (start > end || start >= size) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    status = 206;
    headers["Content-Range"] = `bytes ${start}-${end}/${size}`;
  }
  headers["Content-Length"] = String(end - start + 1);
  if (req.method === "HEAD") return new Response(null, { status, headers });
  const stream = Readable.toWeb(createReadStream(file, { start, end })) as ReadableStream;
  return new Response(stream, { status, headers });
}
