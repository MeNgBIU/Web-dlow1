// Central bank releases (Federal Reserve, ECB) for everyone. Source and cache: lib/server/news.ts.
import { marketNews } from "@/lib/server/news";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(await marketNews(), { headers: { "Cache-Control": "no-store" } });
}
