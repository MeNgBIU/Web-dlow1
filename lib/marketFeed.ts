// The browser's side of the market data stream: one WebSocket for all the charts of the page. Two charts of the same symbol and timeframe
// share one stream and one copy of the candles. It reconnects by itself and then loads the newest candles again, so nothing that happened in
// between is missing.
import { STEP, type Row, type Tf } from "./market/candles.ts";
import { CLOSE, type FeedState, type FromServer, type MarketStatus, type Tick } from "./market/protocol.ts";
import type { Bar } from "./data";

/** Why there is no stream, or "on". */
export type Link = "connecting" | "on" | "signin" | "denied" | "off" | "offline" | "busy";
export type Feed = { link: Link; status: MarketStatus | null; lag: number | null };
export type Candles = { symbol: string; tf: Tf; bars: Bar[]; more: boolean; synced: boolean; reset: boolean };

export const toBar = (r: Row): Bar => ({ time: r[0], open: r[1], high: r[2], low: r[3], close: r[4], volume: r[5] });
const SILENT = 20e3; // the server speaks every five seconds
const IDLE = 1000; // a chart that is made anew (another setting) comes back at once: until then its stream goes on
const KEPT = 8; // so many charts that were left keep their candles, for going back to them
/** The server closes a connection that sends more than 60 messages or asks for more than 40 pages at once, or 4 a second after that. This side stays below it. */
const BURST = 24;
const PACE = 3.5;

/** What the person may be told about one symbol. Never "live" while the browser itself has lost the server. */
export function stateOf(feed: Feed, symbol: string): FeedState | "connecting" {
  if (feed.link === "connecting" && !feed.status) return "connecting";
  if (feed.link !== "on") return "disconnected";
  return feed.status?.states[symbol] ?? (feed.status?.link === "ok" ? "quiet" : (feed.status?.link ?? "connecting"));
}

/** Joins a page of older candles, or the newest page after a reconnect, with the ones on screen. */
export function join(old: Bar[], part: Bar[], older: boolean): Bar[] {
  if (!part.length) return old;
  if (older) return old.length ? [...part.filter((b) => b.time < old[0].time), ...old] : part;
  // Keep older pages only when they touch the new page; a hole would look like real history.
  const start = old.findIndex((b) => b.time === part[0].time);
  return start > 0 ? [...old.slice(0, start), ...part] : part;
}

/** One symbol and timeframe: its candles, who reads them, and the connection that brings them. */
type Channel = { key: string; symbol: string; tf: Tf; bars: Bar[]; more: boolean; synced: boolean; asking: boolean; again: boolean; sent: boolean; readers: Set<(c: Candles) => void>; line: Line | null; left: number };
const keyOf = (symbol: string, tf: string) => symbol + "|" + tf;

/** One WebSocket, with its ticket, its heartbeat and its way back after a break. */
class Line {
  channels = new Set<Channel>();
  /** How many charts the server takes on one connection; null until it has said it. */
  room: number | null = null;
  private ws: WebSocket | null = null;
  private heard = 0;
  private tries = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private beat: ReturnType<typeof setInterval>;
  private dead = false;
  private denied = false;
  private queue: { c: Channel; m: object }[] = [];
  private pump: ReturnType<typeof setTimeout> | undefined;
  private left = BURST;
  private took = 0;
  private home: MarketFeed;

  constructor(home: MarketFeed) {
    this.home = home;
    this.connect();
    this.beat = setInterval(() => {
      if (this.ws?.readyState !== WebSocket.OPEN) return;
      if (Date.now() - this.heard > SILENT) return this.lost("offline"); // a dead network does not always close the socket
      this.say({ op: "ping", t: Math.round(performance.now()) });
    }, 5000);
    window.addEventListener("online", this.now);
    document.addEventListener("visibilitychange", this.now);
  }
  private now = () => {
    if (!document.hidden && !this.ws && !this.denied) {
      clearTimeout(this.timer);
      this.connect();
    }
  };
  private say(m: object) {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(m));
  }
  private async ticket(): Promise<string> {
    const r = await fetch("/api/market/ticket", { method: "POST", cache: "no-store", headers: { "X-Angkor": "market" }, signal: AbortSignal.timeout(10e3) });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.ticket) return j.ticket;
    throw Object.assign(Error("ticket"), { link: ["signin", "denied", "off", "busy"].includes(j.state) ? j.state : "offline" });
  }
  private async connect() {
    if (this.dead) return;
    let ticket = "";
    try {
      ticket = await this.ticket();
    } catch (e: any) {
      return this.lost(e.link || "offline");
    }
    if (this.dead || this.ws) return;
    const ws = new WebSocket((location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/market/ws");
    this.ws = ws;
    this.heard = Date.now();
    this.room = null; // the server may be another version than before
    ws.onopen = () => {
      ws.send(JSON.stringify({ op: "auth", ticket })); // in a message, so it never stands in an address or a log
      [this.left, this.took] = [BURST, performance.now()];
      const [first] = this.channels;
      if (first) this.ask(first, { op: "sub", symbol: first.symbol, tf: first.tf }); // the others when the server has said that it has room
    };
    ws.onmessage = (e) => this.ws === ws && this.read(JSON.parse(e.data));
    ws.onclose = (e) => this.ws === ws && this.lost(e.code === CLOSE.tooMany ? "busy" : "offline");
  }
  private lost(link: Link) {
    const ws = this.ws;
    this.ws = null;
    this.queue = [];
    clearTimeout(this.pump);
    this.pump = undefined;
    for (const c of this.channels) c.asking = c.again = c.sent = false;
    ws?.close();
    if (this.dead) return;
    this.denied = link === "denied";
    this.home.news(this, { link, lag: null });
    clearTimeout(this.timer);
    const wait = ["signin", "denied", "off", "busy"].includes(link) ? 15e3 : Math.min(15e3, 500 * 2 ** this.tries++);
    this.timer = setTimeout(() => this.connect(), wait * (0.75 + Math.random() / 2));
  }
  private read(m: FromServer) {
    this.heard = Date.now();
    if (m.op === "status") {
      this.tries = 0;
      const fresh = this.room === null;
      this.room = Math.max(1, m.status.channels ?? 1);
      this.home.news(this, { link: "on", status: m.status });
      if (fresh) this.home.settle(this);
      this.home.priced(m.status.quotes);
    } else if (m.op === "pong") this.home.news(this, { lag: Math.max(0, Math.round(performance.now()) - m.t) });
    else if (m.op === "renew") this.ticket().then((ticket) => this.say({ op: "auth", ticket }), () => {});
    else {
      if (m.op === "bar" && m.tick) this.home.priced({ [m.symbol]: m.tick });
      const c = [...this.channels].find((x) => x.symbol === m.symbol && x.tf === m.tf);
      if (c) this.home.candles(c, m); // or it is an answer for a chart that is gone
    }
  }
  /** Starts the stream of a chart; its newest candles come first. */
  add(c: Channel) {
    c.line = this;
    this.channels.add(c);
    this.sub(c);
  }
  sub(c: Channel) {
    this.ask(c, { op: "sub", symbol: c.symbol, tf: c.tf, ...((this.room ?? 1) > 1 && { add: true }) });
  }
  drop(c: Channel) {
    this.channels.delete(c);
    this.queue = this.queue.filter((x) => x.c !== c);
    if (c.sent && (this.room ?? 1) > 1) this.say({ op: "unsub", symbol: c.symbol, tf: c.tf });
    c.line = null;
    c.asking = c.again = c.sent = false;
  }
  /** Everything that brings a page of candles goes through here, slowly enough for the server's limit. False: there is no connection. */
  ask(c: Channel, m: object) {
    if (this.ws?.readyState !== WebSocket.OPEN) return false; // on the way back every chart is asked for again
    this.queue.push({ c, m });
    this.send();
    return true;
  }
  private send() {
    if (this.pump) return;
    const t = performance.now();
    this.left = Math.min(BURST, this.left + ((t - this.took) / 1e3) * PACE);
    this.took = t;
    while (this.queue.length && this.left >= 1) {
      this.left--;
      const { c, m } = this.queue.shift()!;
      c.sent = true;
      this.say(m);
    }
    if (!this.queue.length) return;
    this.pump = setTimeout(() => {
      this.pump = undefined;
      this.send();
    }, ((1 - this.left) / PACE) * 1e3);
  }
  close() {
    this.dead = true;
    clearTimeout(this.timer);
    clearInterval(this.beat);
    window.removeEventListener("online", this.now);
    document.removeEventListener("visibilitychange", this.now);
    this.lost("offline");
  }
}

export class MarketFeed {
  feed: Feed = { link: "connecting", status: null, lag: null };
  /** The last prices: for a list of symbols, not for the candles. */
  quotes: Record<string, Tick> = {};
  /** How often candles were given to a chart, and how many messages with prices came: for measuring. */
  stats = { messages: 0, shown: 0 };
  private channels = new Map<string, Channel>();
  private lines: Line[] = [];
  private listeners = new Set<(f: Feed) => void>();
  private moved = new Set<Channel>(); // charts with a new price that were not told yet
  private waiting: (() => void) | null = null; // takes back the next picture
  private sweep: ReturnType<typeof setInterval> | undefined;

  /** Connects. The function it gives closes everything; it can be started again after that. */
  start() {
    const main = new Line(this);
    this.lines = [main];
    for (const c of this.channels.values()) if (c.readers.size) this.assign(c);
    this.sweep = setInterval(() => this.tidy(), 500);
    return () => {
      clearInterval(this.sweep);
      this.waiting?.();
      this.waiting = null;
      for (const l of this.lines.splice(0)) l.close();
      for (const c of this.channels.values()) c.line = null;
    };
  }
  /** Tells about the connection, now and whenever something about it changes. */
  onFeed(read: (f: Feed) => void) {
    this.listeners.add(read);
    read(this.feed);
    return () => void this.listeners.delete(read);
  }
  /** The candles of a chart, now (when they are known) and with every new price. The function it gives ends it. */
  watch(symbol: string, tf: Tf, read: (c: Candles) => void) {
    const key = keyOf(symbol, tf);
    let c = this.channels.get(key);
    if (!c) this.channels.set(key, (c = { key, symbol, tf, bars: [], more: false, synced: false, asking: false, again: false, sent: false, readers: new Set(), line: null, left: 0 }));
    const mine = c;
    mine.readers.add(read);
    if (!mine.line) this.assign(mine);
    if (mine.bars.length) read({ ...this.seen(mine), reset: true });
    return () => {
      mine.readers.delete(read);
      if (!mine.readers.size) mine.left = performance.now();
    };
  }
  /** What is known of a chart now, without asking for anything. */
  peek(symbol: string, tf: Tf) {
    const c = this.channels.get(keyOf(symbol, tf));
    return c ? this.seen(c) : null;
  }
  /** Asks for older candles. False: the server has none, or they are on their way. */
  older(symbol: string, tf: Tf) {
    const c = this.channels.get(keyOf(symbol, tf));
    if (!c?.line || !c.more || c.asking || !c.bars.length) return false;
    c.asking = c.line.ask(c, { op: "older", before: c.bars[0].time, symbol, tf });
    return c.asking;
  }
  /** How many connections and streams there are now. */
  get load() {
    return { lines: this.lines.length, channels: this.lines.reduce((n, l) => n + l.channels.size, 0) };
  }

  private assign(c: Channel) {
    const [main] = this.lines;
    if (!main) return;
    if (main.channels.size && main.channels.size >= (main.room ?? 1)) {
      const idle = [...main.channels].find((x) => !x.readers.size);
      if (idle) main.drop(idle);
      else if (main.room === null) return; // `settle` finds a place for it
      else {
        // A market data server from before this version: one chart on a connection.
        const line = new Line(this);
        this.lines.push(line);
        return line.add(c);
      }
    }
    main.add(c);
  }
  /** The server has said how many charts it takes on this connection: the others get their place. */
  settle(line: Line) {
    for (const c of [...line.channels].slice(1)) {
      if (line.channels.size <= line.room!) line.sub(c);
      else line.drop(c);
    }
    if (line === this.lines[0]) for (const c of this.channels.values()) if (c.readers.size && !c.line) this.assign(c);
  }
  /** Ends the streams that nobody has read for a while, and forgets the oldest candles. */
  private tidy() {
    const t = performance.now();
    const idle = [...this.channels.values()].filter((c) => !c.readers.size && t - c.left > IDLE).sort((a, b) => b.left - a.left);
    for (const c of idle) {
      const line = c.line;
      if (line && line === this.lines[0] && (line.room ?? 1) < 2 && line.channels.size === 1 && this.lines.length === 1) continue; // an old server: the next chart takes its place
      line?.drop(c);
      if (line && line !== this.lines[0] && !line.channels.size) {
        this.lines.splice(this.lines.indexOf(line), 1);
        line.close();
      }
    }
    for (const c of idle.slice(KEPT)) if (!c.line) this.channels.delete(c.key);
  }

  // ---------- from the connections ----------
  news(line: Line, patch: Partial<Feed>) {
    if (line !== this.lines[0] && this.lines.length) return; // the first one speaks for all
    const had = this.feed.status?.symbols;
    this.feed = { ...this.feed, ...patch };
    // The symbol was not known when we asked (the bridge had just started): ask again.
    if (patch.status && had && line.room !== null)
      for (const c of this.channels.values()) if (c.line && !had.some((s) => s.symbol === c.symbol) && patch.status.symbols.some((s) => s.symbol === c.symbol)) c.line.sub(c);
    for (const read of this.listeners) read(this.feed);
  }
  priced(quotes: Record<string, Tick>) {
    Object.assign(this.quotes, quotes);
  }
  candles(c: Channel, m: Extract<FromServer, { op: "history" | "bar" }>) {
    this.stats.messages++;
    const rows = m.rows.map(toBar);
    if (m.op === "history") {
      if (m.older) c.asking = false;
      else c.again = false;
      const next = join(c.bars, rows, m.older);
      if (m.older || next.length === rows.length) c.more = m.more;
      c.bars = next;
      c.synced = m.synced;
      this.moved.delete(c);
      return this.show(c, true);
    }
    if (!rows.length || !c.bars.length) return;
    const last = c.bars[c.bars.length - 1].time;
    if (rows[rows.length - 1].time < last) return;
    if (rows[0].time > last) {
      // A bar was missed: load the candles again.
      if (!c.again) c.line?.sub(c);
      c.again = true;
      return;
    }
    const keep = c.bars.findIndex((b) => b.time === rows[0].time);
    c.bars = [...c.bars.slice(0, keep), ...rows];
    c.synced = true;
    // Several prices between two pictures of the screen, or for several charts, are one change.
    this.moved.add(c);
    if (this.waiting) return;
    if (document.hidden) {
      const id = setTimeout(this.flush, 250);
      this.waiting = () => clearTimeout(id);
    } else {
      const id = requestAnimationFrame(this.flush);
      this.waiting = () => cancelAnimationFrame(id);
    }
  }
  private flush = () => {
    this.waiting = null;
    const some = [...this.moved];
    this.moved.clear();
    for (const c of some) this.show(c, false);
  };
  private seen = (c: Channel) => ({ symbol: c.symbol, tf: c.tf, bars: c.bars, more: c.more, synced: c.synced });
  private show(c: Channel, reset: boolean) {
    const now = { ...this.seen(c), reset };
    this.stats.shown += c.readers.size;
    for (const read of [...c.readers]) read(now);
  }
}

/** Seconds until the running candle closes, or null when the server clock is unknown. Months differ in length. */
export function closesIn(tf: Tf, barTime: number, offset: number | null, now = Date.now()) {
  if (offset === null) return null;
  const d = new Date(barTime * 1e3);
  const end = tf === "MN1" ? Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) / 1e3 : barTime + STEP[tf];
  const left = Math.ceil(end - (now / 1e3 + offset));
  return left >= 0 && left <= end - barTime ? left : null;
}
