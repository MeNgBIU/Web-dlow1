// The market data server: one signed bridge in, many viewers out. It keeps the broker's candles in memory and in its own
// SQLite file, so the last verified candles are still there (marked stale) after a restart. It never asks for a price
// itself, never makes one up, and has nothing to do with members' MT5 accounts or the P&L data.
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer, type IncomingMessage, type Server } from "node:http";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { isTf, MAIN_TIMEFRAMES, ordered, Series, sound, TIMEFRAMES, usuallyShut, type Row, type Tf } from "../../market/candles.ts";
import { CHANNELS, CLOSE, PAGE, type FeedState, type FromServer, type MarketSource, type MarketStatus, type MarketSymbol, type Tick } from "../../market/protocol.ts";
import { GUEST, readTicket, ticketKey } from "./tickets.ts";
import { accept, frame, type Socket } from "./ws.ts";

const INGEST = "/market/ingest"; // the signed name of the path, the same inside and outside the website
const STALE = 10e3;
const GONE = 60e3;
const FRESH = 90e3; // a price this young counts as live
const CHECK_AGAIN = 3600e3; // the newest history is compared with the broker again this often
const VISIT = 15 * 60e3; // then the browser must show again that its person may watch
const MAX_BODY = 4e6;

const MAX_PENDING = 300; // connections that have not shown a ticket yet, together
const PENDING_EACH = 20; // and from one address

/** `maxGuests` is below `maxViewers`, so guests can never take every place from signed-in members. `perAddress` counts guests. */
export type HubOptions = { dir: string; fixture?: boolean; maxViewers?: number; maxGuests?: number; perUser?: number; perAddress?: number };
/** `on`: the charts this connection shows, the one that was asked for last at the end. */
type Viewer = { user: string; until: number; asked: boolean; on: Set<string> };

/** Allows `size` at once and `rate` a second after that. */
class Allowance {
  at = Date.now();
  private left: number;
  private size: number;
  private rate: number;
  constructor(size: number, rate: number) {
    [this.size, this.left, this.rate] = [size, size, rate];
  }
  take() {
    const t = Date.now();
    this.left = Math.min(this.size, this.left + (Math.max(0, t - this.at) / 1e3) * this.rate);
    this.at = t;
    if (this.left < 1) return false;
    this.left--;
    return true;
  }
}

export class Hub {
  symbols: MarketSymbol[] = [];
  source: MarketSource | null = null;
  frames: Tf[] = MAIN_TIMEFRAMES; // only what the bridge can read is asked for
  stats = { posts: 0, refused: 0, bad: 0, frames: 0, bytes: 0, gaps: 0, dropped: 0, viewers: 0, guests: 0, limited: 0, ingestMs: 0 };
  private series = new Map<string, Series>();
  private quotes: Record<string, Tick> = {};
  private priced: Record<string, number> = {};
  private offset: number | null = null;
  private problem = "";
  private connected = false;
  private seen = 0;
  private rtt: number | null = null;
  private session = "";
  private seq = -1;
  private ended = new Set<string>();
  private nonces = new Map<string, number>();
  private used = new Map<string, number>();
  private viewers = new Map<Socket, Viewer>();
  private channels = new Map<string, Set<Socket>>();
  private pending = new Map<string, number>(); // by address
  private pages = new Map<string, Allowance>(); // candle pages for one person or one address
  private newest = new Map<string, Buffer>(); // the first answer for a chart, made once until its candles change
  private dirty = new Set<string>();
  private lastStatus = "";
  private statusAt = 0;
  private timers: NodeJS.Timeout[] = [];
  private db: DatabaseSync;
  private key: Buffer;
  private o: Required<HubOptions>;

  constructor(o: HubOptions) {
    const most = o.maxViewers ?? 1500;
    this.o = { fixture: false, maxViewers: most, maxGuests: Math.floor(most * 0.8), perUser: 10, perAddress: 40, ...o };
    mkdirSync(o.dir, { recursive: true });
    this.key = ticketKey(true)!;
    this.db = new DatabaseSync(path.join(o.dir, "market.db"));
    this.db.exec(`PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL;
      CREATE TABLE IF NOT EXISTS candles (symbol TEXT, tf TEXT, time INTEGER, open REAL, high REAL, low REAL, close REAL, volume REAL, PRIMARY KEY (symbol, tf, time)) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT);`);
    this.restore();
    this.timers.push(setInterval(() => this.tick(), 1000), setInterval(() => this.flush(), 5000), setInterval(() => this.pings(), 20e3));
  }

  // ---------- storage ----------
  private restore() {
    const meta = this.db.prepare("SELECT value FROM meta WHERE key = 'state'").get() as { value: string } | undefined;
    if (!meta) return;
    const m = JSON.parse(meta.value);
    if (m.source?.fixture && !this.o.fixture) return this.wipe(); // test data never reaches a real site
    [this.source, this.symbols, this.quotes, this.priced, this.offset, this.seen] = [m.source, m.symbols, m.quotes, m.priced, m.offset, m.seen];
    if (Array.isArray(m.frames)) this.frames = ordered(m.frames);
    for (const s of this.symbols)
      for (const tf of TIMEFRAMES) {
        const rows = this.db.prepare("SELECT time, open, high, low, close, volume FROM candles WHERE symbol = ? AND tf = ? ORDER BY time").all(s.symbol, tf) as any[];
        this.of(s.symbol, tf).rows = rows.map((r) => [r.time, r.open, r.high, r.low, r.close, r.volume]);
      }
  }
  private store(symbol: string, tf: string, rows: Row[]) {
    const put = this.db.prepare("INSERT OR REPLACE INTO candles VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
    this.db.exec("BEGIN");
    for (const r of rows) put.run(symbol, tf, ...r);
    this.db.exec("COMMIT");
  }
  private wipe() {
    this.db.exec("DELETE FROM candles; DELETE FROM meta");
    this.series.clear();
    this.newest.clear();
    this.dirty.clear();
    [this.quotes, this.priced, this.offset, this.symbols] = [{}, {}, null, []];
  }
  flush() {
    for (const k of this.dirty) {
      const [symbol, tf] = k.split("|");
      const last = this.series.get(k)?.rows.at(-1);
      if (last) this.store(symbol, tf, [last]);
    }
    this.dirty.clear();
    if (this.source)
      this.db.prepare("INSERT OR REPLACE INTO meta VALUES ('state', ?)").run(JSON.stringify({ source: this.source, symbols: this.symbols, frames: this.frames, quotes: this.quotes, priced: this.priced, offset: this.offset, seen: this.seen }));
    try {
      writeFileSync(path.join(this.o.dir, "status.json"), JSON.stringify({ ...this.status(), stats: this.stats, bars: Object.fromEntries([...this.series].map(([k, s]) => [k, s.rows.length])) }, null, 1));
    } catch {} // an open file on Windows; the next one is in five seconds
  }
  private of(symbol: string, tf: string) {
    const k = symbol + "|" + tf;
    let s = this.series.get(k);
    if (!s) this.series.set(k, (s = new Series()));
    return s;
  }

  // ---------- from the bridge ----------
  private secret(): string {
    const f = path.join(this.o.dir, "bridge.secret");
    const s = existsSync(f) ? readFileSync(f, "utf8").replace(/^\uFEFF/, "").trim() : "";
    return /^[a-f0-9]{64}$/.test(s) ? s : "";
  }
  /** Signed with the bridge's own secret, not older than two minutes, and never used before. */
  private signed(req: IncomingMessage, raw: Buffer): "" | "signature" | "clock" {
    const [stamp, nonce, sig] = ["time", "nonce", "signature"].map((h) => String(req.headers["x-market-" + h] || ""));
    const secret = this.secret();
    if (!secret || !/^\d{10}$/.test(stamp) || !/^[a-f0-9]{32}$/.test(nonce) || !/^[a-f0-9]{64}$/.test(sig)) return "signature";
    const text = ["POST", INGEST, stamp, nonce, createHash("sha256").update(raw).digest("hex")].join("\n");
    if (!timingSafeEqual(createHmac("sha256", secret).update(text).digest(), Buffer.from(sig, "hex")) || this.nonces.has(nonce)) return "signature";
    if (Math.abs(Date.now() / 1e3 - Number(stamp)) > 120) return "clock";
    this.nonces.set(nonce, Date.now() + 300e3);
    return "";
  }

  ingest(b: any): { status: number; body: object } {
    const refuse = (error: string, status = 400) => {
      this.stats.bad++;
      return { status, body: { error } };
    };
    if (b?.v !== 1 || typeof b.session !== "string" || !/^[a-f0-9]{16}$/.test(b.session) || !Number.isSafeInteger(b.seq)) return refuse("format");
    if (b.session !== this.session) {
      if (this.ended.has(b.session)) return refuse("replaced", 409); // a second bridge took over
      if (!b.hello) return { status: 200, body: { hello: true } };
      if (this.session) this.ended.add(this.session);
      [this.session, this.seq] = [b.session, -1];
    }
    if (b.seq <= this.seq) return refuse("order", 409);
    this.seq = b.seq;
    if (b.hello) {
      const error = this.hello(b.hello);
      if (error) {
        this.session = "";
        return refuse(error, 403);
      }
    }
    this.seen = Date.now();
    this.connected = b.connected === true;
    this.problem = typeof b.problem === "string" ? b.problem.slice(0, 40) : "";
    this.rtt = typeof b.rtt === "number" && b.rtt >= 0 ? Math.round(b.rtt) : null;
    if (Number.isInteger(b.offset) && Math.abs(b.offset) <= 14 * 3600) this.offset = b.offset;
    const known = new Set(this.symbols.map((s) => s.symbol));
    if (b.history && known.has(b.history.symbol) && isTf(b.history.tf)) this.history(b.history);
    for (const [symbol, p] of Object.entries<any>(b.prices ?? {})) if (known.has(symbol)) this.prices(symbol, p);
    this.tick();
    return { status: 200, body: { ok: true, want: this.want(), watch: [...this.channels.keys()].map((k) => k.split("|")) } };
  }
  private hello(h: any): string {
    const s = h.source;
    if (!s || s.type !== "demo" || typeof s.broker !== "string" || typeof s.server !== "string") return "demo-only";
    if (s.fixture === true && !this.o.fixture) return "fixture-refused";
    if (!Array.isArray(h.symbols) || h.symbols.length > 40) return "symbols";
    const symbols: MarketSymbol[] = [];
    for (const x of h.symbols) {
      if (!/^[A-Z0-9]{3,12}$/.test(x?.symbol) || typeof x.broker !== "string" || !Number.isInteger(x.digits) || x.digits < 0 || x.digits > 8 || !(x.point > 0)) return "symbols";
      symbols.push({ symbol: x.symbol, broker: x.broker.slice(0, 40), digits: x.digits, point: x.point, description: String(x.description || "").slice(0, 80), basis: x.basis === "last" ? "last" : "bid" });
    }
    const source: MarketSource = { broker: s.broker.slice(0, 80), server: s.server.slice(0, 80), type: "demo", fixture: s.fixture === true };
    // Candles of two brokers, servers or instruments are never mixed: another source starts from nothing.
    const id = (a: MarketSource | null, list: MarketSymbol[]) => JSON.stringify([a?.broker, a?.server, a?.fixture, list.map((x) => [x.symbol, x.broker, x.digits])]);
    if (id(source, symbols) !== id(this.source, this.symbols)) this.wipe();
    this.source = source;
    this.symbols = symbols;
    this.frames = Array.isArray(h.timeframes) ? ordered(h.timeframes) : MAIN_TIMEFRAMES; // a bridge before 1.1 does not name them
    return "";
  }
  private history(h: any) {
    const tf = h.tf as Tf;
    this.newest.delete(h.symbol + "|" + tf);
    const rows = (Array.isArray(h.rows) ? h.rows : []).filter((r: unknown) => sound(tf, r)) as Row[];
    this.stats.bad += (h.rows?.length ?? 0) - rows.length;
    const s = this.of(h.symbol, tf);
    if (h.replace) {
      s.rows = [];
      this.db.prepare("DELETE FROM candles WHERE symbol = ? AND tf = ?").run(h.symbol, tf);
    }
    const changed = s.fill(rows);
    if (changed.length) this.store(h.symbol, tf, changed);
    if (!h.done) return;
    const was = s.synced;
    s.synced = true;
    s.syncedAt = Date.now();
    if (changed.length > 1 || !was) this.toChannel(h.symbol + "|" + tf, this.page(h.symbol, tf));
  }
  private prices(symbol: string, p: any) {
    const t = p?.tick;
    const tick: Tick | null = Array.isArray(t) && t.length === 3 && t.every((n: unknown) => typeof n === "number" && Number.isFinite(n) && n > 0) && t[2] >= t[1] ? (t as Tick) : null;
    if (tick) {
      this.quotes[symbol] = tick;
      if (p.moved === true) this.priced[symbol] = Date.now();
    } else if (t) this.stats.bad++;
    for (const tf of TIMEFRAMES) {
      const sent = p?.bars?.[tf];
      const good = Array.isArray(sent) && sent.length > 0 && sent.length <= 2 && sent.every((r) => sound(tf, r));
      if (sent && !good) this.stats.bad++;
      const k = symbol + "|" + tf;
      const s = this.of(symbol, tf);
      const what = good ? s.live(sent) : "same";
      if (what !== "same") this.newest.delete(k);
      if (what === "gap") this.stats.gaps += s.rows.length ? 1 : 0;
      if (what === "roll") this.store(symbol, tf, s.rows.slice(-2));
      if (what === "update") this.dirty.add(k);
      if (!s.synced || what === "gap" || what === "old" || (what === "same" && !tick)) continue;
      if (this.channels.get(k)?.size) this.toChannel(k, { op: "bar", symbol, tf, rows: what === "roll" ? s.rows.slice(-2) : what === "update" ? s.rows.slice(-1) : [], tick, at: Date.now() });
    }
  }
  /** What the bridge should read next: [symbol, timeframe, newest time we are sure of]. Watched charts come first. */
  private want() {
    const t = Date.now();
    const list: [string, Tf, number, number][] = [];
    for (const { symbol } of this.symbols)
      for (const tf of this.frames) {
        const s = this.of(symbol, tf);
        const due = s.synced && t - s.syncedAt > CHECK_AGAIN;
        if (s.synced && !due) continue;
        const watched = this.channels.get(symbol + "|" + tf)?.size ? 0 : 1;
        list.push([symbol, tf, s.rows.at(due ? -200 : -5)?.[0] ?? (due ? (s.rows[0]?.[0] ?? 0) : 0), watched + (due ? 2 : 0)]);
      }
    return list.sort((a, b) => a[3] - b[3]).slice(0, 40).map(([symbol, tf, since]) => [symbol, tf, since]);
  }

  // ---------- to the viewers ----------
  status(): MarketStatus {
    const now = Date.now();
    const age = now - this.seen;
    const link = !this.seen ? "empty" : age > GONE ? "disconnected" : age > STALE || !this.connected || this.problem ? "stale" : "ok";
    const states: Record<string, FeedState> = {};
    for (const { symbol } of this.symbols)
      states[symbol] =
        link !== "ok" ? link : now - (this.priced[symbol] || 0) < FRESH ? "live" : this.offset !== null && usuallyShut(this.of(symbol, "H1").rows, now / 1e3 + this.offset) ? "closed" : "quiet";
    return { states, link, problem: this.problem, source: this.source, symbols: this.symbols, timeframes: this.frames, channels: CHANNELS, quotes: this.quotes, offset: this.offset, seen: this.seen, priced: this.priced, rtt: this.rtt, now };
  }
  private tick() {
    if (!this.viewers.size) return;
    const t = Date.now();
    const s = this.status();
    const what = JSON.stringify([s.states, s.link, s.problem, s.source, s.symbols, s.timeframes, s.offset]);
    if (what === this.lastStatus && t - this.statusAt < 5000) return;
    [this.lastStatus, this.statusAt] = [what, t];
    const f = frame(JSON.stringify({ op: "status", status: s } satisfies FromServer));
    for (const ws of this.viewers.keys()) ws.send(f);
  }
  private pings() {
    const t = Date.now();
    for (const m of [this.nonces, this.used]) for (const [k, until] of m) if (until < t) m.delete(k);
    for (const [k, a] of this.pages) if (t - a.at > 120e3) this.pages.delete(k);
    for (const [ws, v] of this.viewers) {
      if (!ws.ping()) this.stats.dropped++;
      if (v.until + 60e3 < t) ws.close(CLOSE.unauthorized, "sign in again");
      else if (v.until < t && !v.asked) {
        v.asked = true;
        ws.send(JSON.stringify({ op: "renew" } satisfies FromServer));
      }
    }
  }
  private page(symbol: string, tf: Tf, before?: number): FromServer {
    const s = this.of(symbol, tf);
    return { op: "history", symbol, tf, ...s.tail(PAGE, before), older: before !== undefined, synced: s.synced };
  }
  /** The newest page, as one frame for everyone who opens this chart. */
  private first(symbol: string, tf: Tf): Buffer {
    const k = symbol + "|" + tf;
    let f = this.newest.get(k);
    if (!f) this.newest.set(k, (f = frame(JSON.stringify(this.page(symbol, tf)))));
    return f;
  }
  /** Candle pages are the only large answers. One connection, and one person or address, get a fair number of them. */
  private mayLoad(user: string, own: Allowance) {
    let all = this.pages.get(user);
    const limit = user.startsWith(GUEST) ? this.o.perAddress : this.o.perUser;
    if (!all) this.pages.set(user, (all = new Allowance(Math.max(100, limit * 10), Math.max(10, limit))));
    return own.take() && all.take();
  }
  private toChannel(k: string, message: FromServer) {
    const list = this.channels.get(k);
    if (!list?.size) return;
    const f = frame(JSON.stringify(message)); // made once for all viewers of this symbol and timeframe
    for (const ws of list) ws.send(f);
    this.stats.frames += list.size;
    this.stats.bytes += list.size * f.length;
  }
  private leave(ws: Socket, v: Viewer, which = [...v.on]) {
    for (const k of which) {
      const list = this.channels.get(k);
      list?.delete(ws);
      if (list && !list.size) this.channels.delete(k);
      v.on.delete(k);
    }
  }
  private count() {
    this.stats.viewers = this.viewers.size;
    this.stats.guests = [...this.viewers.values()].filter((x) => x.user.startsWith(GUEST)).length;
  }
  /** Is there room for one more connection without a ticket? */
  private mayKnock(address: string) {
    let all = 0;
    for (const n of this.pending.values()) all += n;
    return all < MAX_PENDING && (!address || (this.pending.get(address) ?? 0) < PENDING_EACH);
  }
  private visit(ws: Socket, address = "") {
    let v: Viewer | null = null;
    let knocking = true;
    this.pending.set(address, (this.pending.get(address) ?? 0) + 1);
    const known = () => {
      if (!knocking) return;
      knocking = false;
      const n = (this.pending.get(address) ?? 1) - 1;
      if (n > 0) this.pending.set(address, n);
      else this.pending.delete(address);
    };
    const messages = new Allowance(60, 10);
    const pages = new Allowance(40, 4);
    const tooFast = () => {
      this.stats.limited++;
      ws.close(CLOSE.tooMany, "too fast");
    };
    const late = setTimeout(() => !v && ws.close(CLOSE.unauthorized, "no ticket"), 10e3);
    ws.onclose = () => {
      clearTimeout(late);
      known();
      if (!v) return;
      this.leave(ws, v);
      this.viewers.delete(ws);
      this.count();
    };
    ws.onmessage = (text) => {
      if (!messages.take()) return tooFast();
      let m: any;
      try {
        m = JSON.parse(text);
      } catch {
        return ws.close(1003);
      }
      if (m?.op === "auth") {
        const user = readTicket(this.key, m.ticket);
        if (!user || this.used.has(m.ticket) || (v && v.user !== user)) return ws.close(CLOSE.unauthorized, "ticket");
        this.used.set(m.ticket, Date.now() + 120e3);
        if (!v) {
          const guest = user.startsWith(GUEST);
          let same = 0;
          for (const x of this.viewers.values()) if (x.user === user) same++;
          if (same >= (guest ? this.o.perAddress : this.o.perUser) || this.viewers.size >= this.o.maxViewers || (guest && this.stats.guests >= this.o.maxGuests)) return ws.close(CLOSE.tooMany, "too many");
          v = { user, until: 0, asked: false, on: new Set() };
          this.viewers.set(ws, v);
          known();
          this.count();
          clearTimeout(late);
          ws.send(JSON.stringify({ op: "status", status: this.status() } satisfies FromServer));
        }
        [v.until, v.asked] = [Date.now() + VISIT, false];
        return;
      }
      if (!v) return ws.close(CLOSE.unauthorized, "ticket first");
      if (m?.op === "ping") return ws.send(JSON.stringify({ op: "pong", t: Number(m.t) || 0, now: Date.now() } satisfies FromServer));
      if (m?.op === "sub") {
        if (!isTf(m.tf) || !this.symbols.some((s) => s.symbol === m.symbol)) return;
        const k = m.symbol + "|" + m.tf;
        if (m.add === true && v.on.size >= CHANNELS && !v.on.has(k)) return;
        if (!this.mayLoad(v.user, pages)) return tooFast();
        this.leave(ws, v, m.add === true ? [k] : undefined);
        v.on.add(k);
        if (!this.channels.has(k)) this.channels.set(k, new Set());
        this.channels.get(k)!.add(ws);
        ws.send(this.first(m.symbol, m.tf));
      } else if (m?.op === "unsub") {
        this.leave(ws, v, [`${m.symbol}|${m.tf}`].filter((k) => v!.on.has(k)));
      } else if (m?.op === "older" && Number.isSafeInteger(m.before)) {
        const k = m.symbol === undefined ? [...v.on].at(-1) : `${m.symbol}|${m.tf}`;
        if (!k || !v.on.has(k)) return;
        if (!this.mayLoad(v.user, pages)) return tooFast();
        const [symbol, tf] = k.split("|");
        ws.send(JSON.stringify(this.page(symbol, tf as Tf, m.before)));
      }
    };
  }

  // ---------- http ----------
  /** Listens on this PC only. The website passes /market/... on to it. */
  listen(port: number): Promise<Server> {
    const server = createServer((req, res) => {
      const send = (status: number, body: object) => {
        res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
        res.end(JSON.stringify(body));
      };
      const where = (req.url || "").split("?")[0];
      if (req.method === "GET" && where === "/health") return send(200, { ok: true });
      if (req.method !== "POST" || where !== "/ingest") return send(404, { error: "not found" });
      // This path can be reached from outside, so a message that is not even signed is refused before its content is read.
      if (!/^[a-f0-9]{64}$/.test(String(req.headers["x-market-signature"] || ""))) {
        this.stats.refused++;
        res.setHeader("Connection", "close");
        res.on("finish", () => req.destroy());
        return send(401, { error: "signature" });
      }
      const parts: Buffer[] = [];
      let size = 0;
      req.on("data", (d: Buffer) => {
        size += d.length;
        if (size > MAX_BODY) return void req.destroy();
        parts.push(d);
      });
      req.on("end", () => {
        const t = performance.now();
        const raw = Buffer.concat(parts);
        const error = this.signed(req, raw);
        if (error) {
          this.stats.refused++;
          return send(401, { error, now: Math.floor(Date.now() / 1e3) });
        }
        try {
          const r = this.ingest(JSON.parse(raw.toString("utf8")));
          this.stats.posts++;
          this.stats.ingestMs = Math.round((performance.now() - t) * 100) / 100;
          send(r.status, r.body);
        } catch (e: any) {
          console.error("market: a message could not be handled:", e?.name);
          send(400, { error: "format" });
        }
      });
    });
    server.keepAliveTimeout = 75e3;
    server.on("upgrade", (req, io, head) => {
      if ((req.url || "").split("?")[0] !== "/ws") return void io.end("HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n");
      const address = String(req.headers["x-forwarded-for"] || "").split(",").pop()!.trim(); // from the proxy in front of the site
      if (!this.mayKnock(address)) {
        this.stats.limited++;
        return void io.end("HTTP/1.1 503 Service Unavailable\r\nRetry-After: 10\r\nConnection: close\r\n\r\n");
      }
      const ws = accept(req, io, head);
      if (ws) this.visit(ws, address);
    });
    server.on("close", () => this.stop());
    return new Promise((ok, no) => server.once("error", no).listen(port, "127.0.0.1", () => ok(server)));
  }
  private stopped = false;
  stop() {
    if (this.stopped) return;
    this.stopped = true;
    this.timers.forEach(clearInterval);
    for (const ws of this.viewers.keys()) ws.close(1001, "restart");
    this.flush();
    this.db.close();
  }
}
