// Daily and monthly realized P&L from provider deals. Decimal arithmetic in micro-units (BigInt).
// Net = profit + commission + swap + fee, for trade deals and separate commission charges.
// Deposits, withdrawals, transfers, credit, bonuses and corrections are excluded; floating P&L is never included.
import { fromMicro, toMicro } from "../decimal.ts";
import { khParts } from "../time.ts";

export const INCLUDED_TYPES = new Set([
  "DEAL_TYPE_BUY",
  "DEAL_TYPE_SELL",
  "DEAL_TYPE_COMMISSION",
  "DEAL_TYPE_COMMISSION_DAILY",
  "DEAL_TYPE_COMMISSION_MONTHLY",
  "DEAL_TYPE_COMMISSION_AGENT_DAILY",
  "DEAL_TYPE_COMMISSION_AGENT_MONTHLY",
]);

/** Ledger movements that are correctly left out of trading P&L. Anything else left out is flagged to the member. */
export const FUNDING_TYPES = new Set(["DEAL_TYPE_BALANCE", "DEAL_TYPE_CREDIT", "DEAL_TYPE_BONUS"]);

export type RawDeal = { id: string; type: string; symbol?: string; time: string; volume?: number; profit?: number | string; commission?: number | string; swap?: number | string; fee?: number | string; entry?: number; entryType?: string; position?: string; positionId?: string; openCost?: string };
export type NormalDeal = {
  ticket: string;
  timeUtc: number;
  khDate: string;
  type: string;
  included: boolean;
  symbol: string;
  volume: number;
  profit: bigint;
  commission: bigint;
  swap: bigint;
  fee: bigint;
  net: bigint;
  entry?: number; // 0 in, 1 out, 2 in and out, 3 closed by another position
  position?: string;
  openCost?: bigint; // this closing deal's share of what the position cost to open; already booked, so never added to net
};
const ENTRY = ["DEAL_ENTRY_IN", "DEAL_ENTRY_OUT", "DEAL_ENTRY_INOUT", "DEAL_ENTRY_OUT_BY"];

export function normalize(d: RawDeal): NormalDeal | null {
  const t = Date.parse(d.time);
  if (!d.id || !Number.isFinite(t)) return null;
  const profit = toMicro(d.profit ?? 0);
  const commission = toMicro(d.commission ?? 0);
  const swap = toMicro(d.swap ?? 0);
  const fee = toMicro(d.fee ?? 0);
  const included = INCLUDED_TYPES.has(d.type);
  return {
    ticket: String(d.id),
    timeUtc: t,
    khDate: khParts(t).date,
    type: String(d.type || ""),
    included,
    symbol: String(d.symbol || ""),
    volume: Number(d.volume) || 0,
    profit,
    commission,
    swap,
    fee,
    net: included ? profit + commission + swap + fee : 0n,
    entry: d.entry ?? (ENTRY.includes(d.entryType || "") ? ENTRY.indexOf(d.entryType!) : undefined),
    position: d.position ?? d.positionId,
    openCost: toMicro(d.openCost ?? 0),
  };
}

/** De-duplicate by ticket (last copy wins) and total by Cambodia date. */
export function totals(deals: NormalDeal[]) {
  const byTicket = new Map<string, NormalDeal>();
  for (const d of deals) byTicket.set(d.ticket, d);
  const days: Record<string, bigint> = {};
  let month = 0n;
  for (const d of byTicket.values()) {
    if (!d.included) continue;
    days[d.khDate] = (days[d.khDate] || 0n) + d.net;
    month += d.net;
  }
  return {
    days: Object.fromEntries(Object.entries(days).map(([k, v]) => [k, fromMicro(v)])),
    month: fromMicro(month),
    count: [...byTicket.values()].filter((d) => d.included).length,
  };
}
