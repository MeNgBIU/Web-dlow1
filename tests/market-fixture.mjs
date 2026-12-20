// FIXTURE ONLY: invented, repeatable candles that stand in for the bridge on the VPS in automatic tests.
// They are not market prices. The market data server refuses them unless ATC_MARKET_ALLOW_FIXTURE=1, and the chart then
// carries the words "FIXTURE · TEST DATA · NOT REAL PRICES".
import { createHash, createHmac, randomBytes } from "node:crypto";

export const SECRET = "ab".repeat(32);
export const SOURCE = { broker: "Fixture Broker", server: "Fixture-Demo", type: "demo", fixture: true };
export const GOLD = { symbol: "XAUUSD", broker: "XAUUSD.x", digits: 2, point: 0.01, description: "Fixture gold", basis: "bid" };
export const STEPS = {
  M1: 60, M2: 120, M3: 180, M4: 240, M5: 300, M6: 360, M10: 600, M12: 720, M15: 900, M20: 1200, M30: 1800,
  H1: 3600, H2: 7200, H3: 10800, H4: 14400, H6: 21600, H8: 28800, H12: 43200, D1: 86400, W1: 604800, MN1: 2592000,
};
const round = (n) => Math.round(n * 100) / 100;
/** A smooth, repeatable made-up price for a moment. */
export const priceAt = (t) => round(1000 + 12 * Math.sin(t / 5400) + 5 * Math.sin(t / 700) + 1.5 * Math.sin(t / 61));

/** The opening time of the bar that holds a moment, on the server clock. */
export function opening(tf, t) {
  if (tf === "MN1") return Date.UTC(new Date(t * 1e3).getUTCFullYear(), new Date(t * 1e3).getUTCMonth(), 1) / 1e3;
  if (tf === "W1") return Math.floor((t - 259200) / 604800) * 604800 + 259200; // Sunday
  return Math.floor(t / STEPS[tf]) * STEPS[tf];
}
export function bar(tf, start, until = Infinity) {
  const end = Math.min(start + STEPS[tf] - 1, until);
  const points = Array.from({ length: 13 }, (_, i) => priceAt(start + ((end - start) * i) / 12));
  return [start, points[0], Math.max(...points), Math.min(...points), points[12], 1 + Math.floor((end - start) / 2)];
}
/** `count` bars up to a moment, the last one still running. Weekends are left out when `weekends` is false. */
export function bars(tf, count, now, weekends = true) {
  const out = [];
  for (let t = opening(tf, now); out.length < count && t > 0; t = opening(tf, t - 1)) {
    const day = new Date(t * 1e3).getUTCDay();
    if (weekends || STEPS[tf] > 86400 || (day !== 0 && day !== 6)) out.push(bar(tf, t, now));
  }
  return out.reverse();
}

/** Speaks the bridge's language: signed messages, one session, rising numbers. */
export class FixtureBridge {
  seq = 0;
  session = randomBytes(8).toString("hex");
  constructor(url, secret = SECRET) {
    this.url = url;
    this.secret = secret;
  }
  async post(body, { stamp = Math.floor(Date.now() / 1e3), nonce = randomBytes(16).toString("hex"), secret = this.secret } = {}) {
    const raw = JSON.stringify(body);
    const text = ["POST", "/market/ingest", stamp, nonce, createHash("sha256").update(raw).digest("hex")].join("\n");
    const r = await fetch(this.url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Market-Time": String(stamp), "X-Market-Nonce": nonce, "X-Market-Signature": createHmac("sha256", secret).update(text).digest("hex") },
      body: raw,
    });
    return { status: r.status, body: await r.json() };
  }
  send(part = {}) {
    return this.post({ v: 1, session: this.session, seq: ++this.seq, connected: true, rtt: 5, offset: 7200, ...part });
  }
  /** `timeframes: null` is a bridge before version 1.1, which does not name them. */
  hello(symbols = [GOLD], source = SOURCE, timeframes = Object.keys(STEPS)) {
    return this.send({ hello: { source, symbols, ...(timeframes && { timeframes }) } });
  }
  /** Sends everything the server asks for, as of `now` on the server clock. */
  async fillAll(first, now, count = 400, weekends = true) {
    let r = first;
    for (let i = 0; r.body.want?.length && i < 200; i++) {
      const [symbol, tf, since] = r.body.want[0];
      const all = bars(tf, count, now, weekends);
      const part = all[0][0] <= since ? all.filter((b) => b[0] >= since) : all;
      r = await this.send({ history: { symbol, tf, rows: part, replace: all[0][0] > since, done: true } });
    }
    return r;
  }
  /** A new price: the last two bars of every timeframe, as the real bridge sends them. */
  price(now, symbol = "XAUUSD", moved = true) {
    const bid = priceAt(now);
    return this.send({ prices: { [symbol]: { tick: [Math.round(now * 1e3), bid, round(bid + 0.2)], moved, bars: Object.fromEntries(Object.keys(STEPS).map((tf) => [tf, bars(tf, 2, now)])) } } });
  }
}
/** The fixture's server clock: two hours ahead of UTC. */
export const serverNow = () => Date.now() / 1e3 + 7200;

if (process.argv[1] === import.meta.filename) {
  // A running fixture for looking at the screens: node tests/market-fixture.mjs <port>
  const b = new FixtureBridge(`http://127.0.0.1:${process.argv[2] || 3121}/ingest`);
  await b.fillAll(await b.hello(), serverNow(), 4000);
  console.log("FIXTURE bridge is running (test data).");
  for (;;) {
    const r = await b.price(serverNow());
    if (r.body.want?.length) await b.fillAll(r, serverNow(), 4000);
    await new Promise((ok) => setTimeout(ok, 250));
  }
}
