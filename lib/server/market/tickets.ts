// A ticket says "this person, or this guest, may watch the market data". The website makes it, the market data server checks it.
// Both read the same random key from data/market/ticket.secret on this PC. A ticket works for one minute.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

export const marketDir = () => process.env.ATC_MARKET_DIR || path.join(process.cwd(), "data", "market");
const file = () => path.join(marketDir(), "ticket.secret");
export const TICKET_SECONDS = 60;

/** Made when the market data server starts. Without it the website says that the native chart is not set up. */
export function ticketKey(create = false): Buffer | null {
  if (!existsSync(file())) {
    if (!create) return null;
    mkdirSync(marketDir(), { recursive: true });
    writeFileSync(file(), randomBytes(32).toString("hex"), { mode: 0o600 });
  }
  const key = readFileSync(file(), "utf8").trim();
  return /^[a-f0-9]{64}$/.test(key) ? Buffer.from(key, "hex") : null;
}
const sign = (key: Buffer, data: string) => createHmac("sha256", key).update("market-ticket\n" + data).digest("base64url");

export function makeTicket(key: Buffer, user: string, now = Date.now()) {
  const data = Buffer.from(JSON.stringify([user, now + TICKET_SECONDS * 1e3, randomBytes(9).toString("base64url")])).toString("base64url");
  return data + "." + sign(key, data);
}
export const GUEST = "guest:";
/** A name for the guests behind one internet address. The address cannot be read from it, and it is not stored. */
export const guestId = (key: Buffer, address: string) => GUEST + createHmac("sha256", key).update("market-guest\n" + address).digest("base64url").slice(0, 22);

/** The person the ticket was made for, or "" when it is false or too old. */
export function readTicket(key: Buffer, ticket: unknown, now = Date.now()): string {
  if (typeof ticket !== "string" || ticket.length > 600) return "";
  const [data, mac = ""] = ticket.split(".");
  const [a, b] = [Buffer.from(sign(key, data)), Buffer.from(mac)];
  if (a.length !== b.length || !timingSafeEqual(a, b)) return "";
  try {
    const [user, until] = JSON.parse(Buffer.from(data, "base64url").toString());
    return typeof user === "string" && user && typeof until === "number" && until > now && until <= now + TICKET_SECONDS * 1e3 + 5e3 ? user : "";
  } catch {
    return "";
  }
}
