// MetaApi (metaapi.cloud) client for read-only MT5 connections. The API token lives only in the server
// environment (ATC_METAAPI_TOKEN). Provisioning (billable) stays off until the owner sets ATC_METAAPI_ENABLED=1.
// The user's investor password is entered on MetaApi's own hosted page, never in Angkor.

const PROVISIONING = "https://mt-provisioning-api-v1.agiliumtrade.agiliumtrade.ai";
const REGION_RE = /^[a-z0-9-]{2,30}$/;
export const LINK_HOSTS = new Set(["app.metaapi.cloud"]);

export type MetaApiConfig = { enabled: boolean; configured: boolean; reason: string | null };

export function metaApiConfig(): MetaApiConfig {
  const configured = !!process.env.ATC_METAAPI_TOKEN;
  const enabled = configured && process.env.ATC_METAAPI_ENABLED === "1";
  return {
    enabled,
    configured,
    reason: !configured ? "no-token" : !enabled ? "provisioning-disabled" : null,
  };
}

/** Test mode only: a local fake provider on 127.0.0.1. Ignored unless ATC_TEST_MODE=1. */
function testBase(): string | null {
  const u = process.env.ATC_METAAPI_TEST_URL;
  if (!u || process.env.ATC_TEST_MODE !== "1") return null;
  const parsed = new URL(u);
  if (parsed.hostname !== "127.0.0.1" || parsed.protocol !== "http:") return null;
  return parsed.origin;
}

function host(kind: "provisioning" | "client" | "market", region?: string | null) {
  const test = testBase();
  if (test) return test;
  if (kind === "provisioning") return PROVISIONING;
  const r = region && REGION_RE.test(region) ? region : process.env.ATC_METAAPI_REGION || "new-york";
  if (!REGION_RE.test(r)) throw new Error("bad region");
  return kind === "client" ? `https://mt-client-api-v1.${r}.agiliumtrade.ai` : `https://mt-market-data-client-api-v1.${r}.agiliumtrade.ai`;
}

export class ProviderError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function call(kind: "provisioning" | "client" | "market", path: string, init: RequestInit & { region?: string | null; txid?: string } = {}) {
  const token = process.env.ATC_METAAPI_TOKEN;
  if (!token) throw new ProviderError(503, "E_NOT_CONFIGURED", "provider not configured");
  const headers: Record<string, string> = { "auth-token": token, Accept: "application/json" };
  if (init.body) headers["Content-Type"] = "application/json";
  if (init.txid) headers["transaction-id"] = init.txid;
  const r = await fetch(host(kind, init.region) + path, {
    method: init.method || "GET",
    body: init.body,
    headers,
    signal: AbortSignal.timeout(20e3),
    cache: "no-store",
    redirect: "error",
  });
  const text = await r.text();
  let body: any = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = null;
  }
  if (r.status === 202) return { status: 202, body, retryAfter: Number(r.headers.get("retry-after")) || 5 };
  if (!r.ok) {
    // Provider messages may echo request details; keep only the error code and status.
    throw new ProviderError(r.status, String(body?.error || body?.details?.code || "E_PROVIDER").slice(0, 60), `provider error ${r.status}`);
  }
  return { status: r.status, body, retryAfter: 0 };
}

const enc = encodeURIComponent;
const idOk = (id: string) => /^[A-Za-z0-9-]{8,64}$/.test(id);
const accountPath = (id: string) => {
  if (!idOk(id)) throw new ProviderError(400, "E_BAD_ID", "bad account id");
  return "/users/current/accounts/" + id;
};

/** Broker directory: { brokerName: [serverName] }. Real servers only, as the provider lists them. */
export async function searchServers(query: string): Promise<Record<string, string[]>> {
  const q = query.trim().slice(0, 60);
  if (q.length < 2) return {};
  const r = await call("provisioning", "/known-mt-servers/5/search?query=" + enc(q));
  const out: Record<string, string[]> = {};
  if (r.body && typeof r.body === "object")
    for (const [broker, servers] of Object.entries(r.body))
      if (Array.isArray(servers)) out[String(broker).slice(0, 80)] = servers.filter((s) => typeof s === "string").slice(0, 20);
  return out;
}

/** Create a draft account with no credentials. Repeat with the same transaction id while the provider answers 202. */
export async function createDraftAccount(name: string, server: string, txid: string) {
  const r = await call("provisioning", "/users/current/accounts", {
    method: "POST",
    txid,
    body: JSON.stringify({ name: name.slice(0, 60), server, platform: "mt5", magic: 0, type: "cloud-g2", reliability: "regular", application: "MetaApi" }),
  });
  return r.status === 202 ? { pending: true as const, retryAfter: r.retryAfter } : { pending: false as const, id: String(r.body?.id || "") };
}

/** Short-lived link to MetaApi's own page where the user enters the investor password. */
export async function configurationLink(id: string, ttlDays = 1): Promise<string> {
  const r = await call("provisioning", accountPath(id) + "/configuration-link?ttlInDays=" + ttlDays, { method: "PUT" });
  const link = String(r.body?.configurationLink || "");
  const u = new URL(link);
  if (u.protocol !== "https:" || !LINK_HOSTS.has(u.hostname)) {
    if (!(testBase() && u.hostname === "127.0.0.1")) throw new ProviderError(502, "E_LINK_HOST", "unexpected configuration link host");
  }
  return link;
}

export async function readAccount(id: string) {
  const r = await call("provisioning", accountPath(id));
  return r.body as { _id: string; state: string; connectionStatus?: string; region?: string; login?: string; server?: string };
}

export async function deployAccount(id: string) {
  await call("provisioning", accountPath(id) + "/deploy", { method: "POST" });
}

export async function deleteAccount(id: string) {
  try {
    await call("provisioning", accountPath(id), { method: "DELETE" });
  } catch (e) {
    if (!(e instanceof ProviderError && e.status === 404)) throw e;
  }
}

export type AccountInfo = {
  broker?: string;
  currency?: string;
  server?: string;
  login?: number | string;
  type?: string;
  tradeAllowed?: boolean;
  investorMode?: boolean;
  currencyDigits?: number;
};
export async function accountInformation(id: string, region?: string | null): Promise<AccountInfo> {
  return (await call("client", accountPath(id) + "/account-information", { region })).body || {};
}

export type ProviderDeal = {
  id: string;
  type: string;
  entryType?: string;
  symbol?: string;
  time: string;
  volume?: number;
  price?: number;
  profit?: number;
  commission?: number;
  swap?: number;
  fee?: number;
  comment?: string;
};
/** Every page of deals in [start, end). */
export async function historyDeals(id: string, start: number, end: number, region?: string | null): Promise<ProviderDeal[]> {
  const out: ProviderDeal[] = [];
  const base = accountPath(id) + `/history-deals/time/${enc(new Date(start).toISOString())}/${enc(new Date(end).toISOString())}`;
  for (let offset = 0; offset < 100000; offset += 1000) {
    const r = await call("client", `${base}?offset=${offset}&limit=1000`, { region });
    const page: ProviderDeal[] = Array.isArray(r.body) ? r.body : [];
    out.push(...page);
    if (page.length < 1000) return out;
  }
  throw new ProviderError(502, "E_TOO_MANY", "too many deals");
}

export async function currentPrice(id: string, symbol: string, region?: string | null) {
  return (await call("client", accountPath(id) + "/symbols/" + enc(symbol) + "/current-price", { region })).body as { bid: number; ask: number; time: string };
}

export async function symbols(id: string, region?: string | null): Promise<string[]> {
  const b = (await call("client", accountPath(id) + "/symbols", { region })).body;
  return Array.isArray(b) ? b.filter((s) => typeof s === "string") : [];
}

export type Candle = { time: string; open: number; high: number; low: number; close: number };
/** Candles loading backwards from startTime (newest first in each page). */
export async function candles(id: string, symbol: string, tf: string, limit: number, region?: string | null, startTime?: string): Promise<Candle[]> {
  const q = `?limit=${Math.min(1000, limit)}` + (startTime ? "&startTime=" + enc(startTime) : "");
  const b = (await call("market", accountPath(id) + `/historical-market-data/symbols/${enc(symbol)}/timeframes/${enc(tf)}/candles` + q, { region })).body;
  return Array.isArray(b) ? b : [];
}
