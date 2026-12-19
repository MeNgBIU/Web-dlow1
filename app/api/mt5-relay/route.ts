// Channel for the owner's Windows MT5 connector only. Every request is signed (see lib/server/mt5host.ts).
import { relay } from "@/lib/server/mt5host";

export const dynamic = "force-dynamic";
export const maxDuration = 30;
export const POST = (req: Request) => relay(req);
