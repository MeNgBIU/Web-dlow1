// Read-only data for the signed-in user's verified cloud connection, in the same shape as the Windows bridge:
// status | bars?symbol&period&count[&resolved] | quotes?symbols | deals?month[&account][&refresh=1][&open=1]
import { userFrom } from "@/lib/server/auth";
import { monthDeals, ownAccount, resolveSymbol, syncMonth } from "@/lib/server/broker";
import * as mp from "@/lib/server/metaapi";
import { isSelf } from "@/lib/server/mt5host";
import { connection, isMonth } from "@/lib/server/store";
import { look, refresh } from "@/lib/server/sync";
import { SYMBOLS } from "@/lib/data";
import { brokerOpen } from "@/lib/mt5Brokers";

export const dynamic = "force-dynamic";
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const TF: Record<string, string> = { "1m": "1m", "5m": "5m", "15m": "15m", "30m": "30m", "1h": "1h", "4h": "4h", "1D": "1d", "1W": "1w" };

// Per-connection caches (server memory only): symbol list 10 min, quotes 15 s.
const symbolCache = new Map<string, { at: number; list: string[] }>();
const quoteCache = new Map<string, { at: number; body: unknown }>();

async function brokerSymbols(c: { id: string; provider_account: string | null; region: string | null }) {
  const hit = symbolCache.get(c.id);
  if (hit && Date.now() - hit.at < 600e3) return hit.list;
  const list = await mp.symbols(c.provider_account!, c.region);
  symbolCache.set(c.id, { at: Date.now(), list });
  return list;
}

export async function GET(req: Request, { params }: { params: Promise<{ route: string }> }) {
  const user = userFrom(req);
  if (!user) return json({ error: "sign-in required" }, 401);
  const { route } = await params;
  const q = new URL(req.url).searchParams;
  const c = ownAccount(user.id, q.get("account"));
  if (!c?.provider_account) return json({ error: "not connected" }, 404);
  try {
    if (route === "status") return json({ account: c.login_masked, currency: c.currency, broker: c.broker, server: c.server });

    if (route === "deals") {
      const month = q.get("month") || "";
      if (!isMonth(month)) return json({ error: "bad month" }, 400);
      if (isSelf(c.provider)) {
        // Never waits for MT5: the stored copy is the answer, and "syncing" tells the page to ask again.
        if (q.get("refresh") === "1") refresh(c, month);
        look(c, month, month, q.get("open") === "1");
        return json(monthDeals(connection(c.id)!, month));
      }
      await syncMonth(c, month, q.get("refresh") === "1");
      return json(monthDeals(c, month));
    }

    // The self-hosted connector reads account history only. Never fall back to the paid provider for prices.
    if (isSelf(c.provider)) return json({ error: "history only" }, 404);
    if (!brokerOpen(c.broker)) return json({ error: "broker-unsupported" }, 403);

    if (route === "bars") {
      const sym = q.get("symbol") || "";
      const tf = TF[q.get("period") || ""];
      const count = Math.max(1, Math.min(1600, Number(q.get("count")) || 0));
      if (!Object.hasOwn(SYMBOLS, sym) || !tf) return json({ error: "unsupported request" }, 400);
      const r = resolveSymbol(sym, await brokerSymbols(c), q.get("resolved"));
      if (!r) return json({ error: "symbol not offered by this broker" }, 404);
      if ("choices" in r) return json({ error: "choose instrument", choices: r.choices }, 409);
      const out: mp.Candle[] = [];
      let start: string | undefined;
      while (out.length < count) {
        const page = await mp.candles(c.provider_account, r.name, tf, Math.min(1000, count - out.length), c.region, start);
        if (!page.length) break;
        out.push(...page);
        if (page.length < 1000) break;
        start = new Date(Date.parse(page[page.length - 1].time) - 1000).toISOString();
      }
      const byTime = new Map<number, { time: number; open: number; high: number; low: number; close: number; volume: number }>();
      for (const k of out) {
        const time = Math.floor(Date.parse(k.time) / 1000);
        if (Number.isFinite(time)) byTime.set(time, { time, open: k.open, high: k.high, low: k.low, close: k.close, volume: Number((k as any).tickVolume) || 0 });
      }
      const bars = [...byTime.values()].sort((a, b) => a.time - b.time).slice(-count);
      const digits = Math.min(8, Math.max(0, ...bars.slice(-20).map((b) => (String(b.close).split(".")[1] || "").length)));
      return json({ bars, digits, symbol: r.name });
    }

    if (route === "quotes") {
      const want = (q.get("symbols") || "").split(",").filter((s) => Object.hasOwn(SYMBOLS, s)).slice(0, 20);
      const key = c.id + "|" + want.join(",");
      const hit = quoteCache.get(key);
      if (hit && Date.now() - hit.at < 15e3) return json(hit.body);
      const list = await brokerSymbols(c);
      const body: Record<string, unknown> = {};
      for (const s of want) {
        const r = resolveSymbol(s, list, null);
        if (!r || "choices" in r) continue; // ambiguous instruments are chosen on the chart, never guessed here
        try {
          const [price, day] = await Promise.all([mp.currentPrice(c.provider_account, r.name, c.region), mp.candles(c.provider_account, r.name, "1d", 2, c.region)]);
          const sorted = [...day].sort((a, b) => Date.parse(a.time) - Date.parse(b.time));
          const today = sorted[sorted.length - 1];
          const prev = sorted.length > 1 ? sorted[sorted.length - 2].close : undefined;
          const digits = Math.min(8, (String(price.bid).split(".")[1] || "").length);
          body[s] = { price: price.bid, prev, open: today?.open ?? price.bid, high: today?.high ?? price.bid, low: today?.low ?? price.bid, digits, brokerSymbol: r.name };
        } catch {}
      }
      quoteCache.set(key, { at: Date.now(), body });
      return json(body);
    }
  } catch (e) {
    if (e instanceof mp.ProviderError) return json({ error: "provider-error", code: e.code }, 502);
    return json({ error: "unavailable" }, 502);
  }
  return json({ error: "not found" }, 404);
}
