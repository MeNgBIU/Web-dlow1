// Lesson media with HTTP range support. Published lessons are public; drafts and unpublished lessons are
// private to editors, including direct requests for the asset URL.
import { userFrom } from "@/lib/server/auth";
import { assetAllowed } from "@/lib/server/lessons";
import { assetPath, serveFile, sniffImage } from "@/lib/server/media";

export const dynamic = "force-dynamic";

async function handle(req: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  if (!/^[vt]-[0-9a-f-]{36}$/.test(key)) return new Response("Not found", { status: 404 });
  if (!assetAllowed(key, userFrom(req))) return new Response("Not found", { status: 404 });
  const file = await assetPath(key);
  const type = key.startsWith("v-") ? "video/mp4" : (await sniffImage(file).catch(() => null)) || "application/octet-stream";
  return serveFile(req, file, type);
}

export const GET = handle;
export const HEAD = handle;
