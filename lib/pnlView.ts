// Display helpers for the P&L calendar. They only read figures the server already calculated; nothing is stored here.

export type DealParts = { side: string; volume: string; profit: number; commission: number; swap: number; fee: number };
const N = "(-?\\d+(?:\\.\\d+)?)";
const BODY = new RegExp(`^(\\S+)(?: (\\S+))? · P ${N} · C ${N} · S ${N} · F ${N}$`);

/** The parts of an MT5 deal's text ("SELL 0.1 · P 12.5 · C -0.5 · S 0 · F 0"), or null when the text is something else. */
export function dealParts(body: string | undefined): DealParts | null {
  const m = BODY.exec(body || "");
  return m && { side: m[1], volume: m[2] ? String(Number(Number(m[2]).toFixed(8)) || m[2]) : "", profit: Number(m[3]), commission: Number(m[4]), swap: Number(m[5]), fee: Number(m[6]) };
}

const micro = (n: number) => Math.round(n * 1e6);

/** Commission, swap and fees of a day's deals. Null when a deal came without them: unknown is not zero. */
export function dayCosts(rows: { body?: string }[]): { commission: number; swap: number; fee: number } | null {
  const sum = { commission: 0, swap: 0, fee: 0 };
  for (const r of rows) {
    const p = dealParts(r.body);
    if (!p) return null;
    // A separate commission posting carries its amount as "profit"; the server counts it as commission too.
    sum.commission += micro(p.commission) + (p.side === "BUY" || p.side === "SELL" ? 0 : micro(p.profit));
    sum.swap += micro(p.swap);
    sum.fee += micro(p.fee);
  }
  return { commission: sum.commission / 1e6, swap: sum.swap / 1e6, fee: sum.fee / 1e6 };
}

/** Win rate and profit factor of hand-written entries, rounded the same way the server rounds MT5 figures. */
export function journalStats(amounts: number[]): { winRate: number | null; profitFactor: number | null } {
  const gain = amounts.reduce((s, v) => s + Math.max(0, micro(v)), 0);
  const loss = amounts.reduce((s, v) => s + Math.min(0, micro(v)), 0);
  return {
    winRate: amounts.length ? Math.round((amounts.filter((v) => v > 0).length / amounts.length) * 1000) / 10 : null,
    profitFactor: loss < 0 ? Math.round((gain / -loss) * 100) / 100 : null,
  };
}

/** An amount short enough for a phone's calendar cell: +48.05, -924, +1.3K, +2.5M. The exact amount is one tap away. */
export function shortMoney(v: number): string {
  const a = Math.abs(v);
  const sign = v > 0 ? "+" : v < 0 ? "-" : "";
  const cut = (n: number, unit: string) => (n < 99.95 ? n.toFixed(1).replace(/\.0$/, "") : String(Math.round(n))) + unit;
  if (a >= 999_500) return sign + cut(a / 1e6, "M");
  if (a >= 999.5) return sign + cut(a / 1e3, "K");
  return sign + (a >= 99.995 ? String(Math.round(a)) : a.toFixed(2));
}

/** Round limits and grid lines for a chart that must include both values. At most five lines, always one at zero. */
export function niceScale(low: number, high: number): { min: number; max: number; ticks: number[] } {
  const span = high - low || 1;
  const raw = span / 3;
  const unit = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 2.5, 5, 10].find((m) => m * unit >= raw) || 10) * unit;
  const first = Math.floor(low / step + 1e-9);
  const last = Math.max(first + 1, Math.ceil(high / step - 1e-9));
  const round = (n: number) => Number((n * step).toPrecision(12)) + 0; // "+ 0" turns -0 into 0
  return { min: round(first), max: round(last), ticks: Array.from({ length: last - first + 1 }, (_, i) => round(first + i)) };
}
