// Exact money arithmetic in integer micro-units (1e-6) with BigInt. Provider numbers are parsed from
// their decimal text, never multiplied as floating point, so 0.1 + 0.2 stays 0.3.

const SCALE = 6;

/** Parse a provider amount (number or decimal string) into micro-units, rounding half away from zero. */
export function toMicro(v: unknown): bigint {
  if (v === undefined || v === null || v === "") return 0n;
  let s: string;
  if (typeof v === "number") {
    if (!Number.isFinite(v)) throw new Error("amount");
    s = v.toFixed(10);
  } else if (typeof v === "string" && /^[+-]?\d+(\.\d+)?$/.test(v.trim())) s = v.trim();
  else throw new Error("amount");
  const neg = s.startsWith("-");
  s = s.replace(/^[+-]/, "");
  const [int, frac = ""] = s.split(".");
  const padded = (frac + "0".repeat(SCALE + 1)).slice(0, SCALE + 1);
  let micro = BigInt(int) * 10n ** BigInt(SCALE) + BigInt(padded.slice(0, SCALE));
  if (Number(padded[SCALE]) >= 5) micro += 1n;
  return neg ? -micro : micro;
}

/** Micro-units back to a decimal string with at least two decimals, e.g. 11750000n -> "11.75". */
export function fromMicro(m: bigint): string {
  const neg = m < 0n;
  const a = neg ? -m : m;
  const int = a / 1000000n;
  let frac = (a % 1000000n).toString().padStart(SCALE, "0").replace(/0+$/, "");
  if (frac.length < 2) frac = frac.padEnd(2, "0");
  return (neg && a !== 0n ? "-" : "") + int.toString() + "." + frac;
}

export const microToNumber = (m: bigint) => Number(fromMicro(m));
