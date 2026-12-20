// The browser's side of the market data stream: one WebSocket for the chart on screen. It reconnects by itself and then
// loads the candles again, so nothing that happened in between is missing.
import { STEP, type Row, type Tf } from "./market/candles.ts";
import { CLOSE, type FeedState, type FromServer, type MarketStatus, type Tick } from "./market/protocol.ts";
import type { Bar } from "./data";

/** Why there is no stream, or "on". */
export type Link = "connecting" | "on" | "signin" | "denied" | "off" | "offline" | "busy";
export type Feed = { link: Link; status: MarketStatus | null; lag: number | null };
export type Candles = { symbol: string; tf: Tf; bars: Bar[]; more: boolean; synced: boolean; reset: boolean };

export const toBar = (r: Row): Bar => ({ time: r[0], open: r[1], high: r[2], low: r[3], close: r[4], volume: r[5] });
const SILENT = 20e3; // the server speaks every five seconds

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

export class MarketFeed {
  private ws: WebSocket | null = null;
  private feed: Feed = { link: "connecting", status: null, lag: null };
  private want: { symbol: string; tf: Tf } | null = null;
  private bars: Bar[] = [];
  private more = false;
  private asking = false;
  private heard = 0;
  private tries = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private watch: ReturnType<typeof setInterval>;
  private dead = false;
  private onFeed: (f: Feed) => void;
  private onCandles: (c: Candles) => void;
  private onTick: (symbol: string, t: Tick) => void;

  constructor(onFeed: (f: Feed) => void, onCandles: (c: Candles) => void, onTick: (symbol: string, t: Tick) => void) {
    [this.onFeed, this.onCandles, this.onTick] = [onFeed, onCandles, onTick];
    this.connect();
    this.watch = setInterval(() => {
      if (this.ws?.readyState !== WebSocket.OPEN) return;
      if (Date.now() - this.heard > SILENT) return this.lost("offline"); // a dead network does not always close the socket
      this.say({ op: "ping", t: Math.round(performance.now()) });
    }, 5000);
    window.addEventListener("online", this.now);
    document.addEventListener("visibilitychange", this.now);
  }
  private now = () => {
    if (!document.hidden && !this.ws && this.feed.link !== "denied") {
      clearTimeout(this.timer);
      this.connect();
    }
  };
  private say(m: object) {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(m));
  }
  private set(patch: Partial<Feed>) {
    this.feed = { ...this.feed, ...patch };
    this.onFeed(this.feed);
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
    ws.onopen = () => {
      ws.send(JSON.stringify({ op: "auth", ticket })); // in a message, so it never stands in an address or a log
      if (this.want) ws.send(JSON.stringify({ op: "sub", ...this.want }));
    };
    ws.onmessage = (e) => this.ws === ws && this.read(JSON.parse(e.data));
    ws.onclose = (e) => this.ws === ws && this.lost(e.code === CLOSE.tooMany ? "busy" : "offline");
  }
  private lost(link: Link) {
    const ws = this.ws;
    this.ws = null;
    this.asking = false;
    ws?.close();
    if (this.dead) return;
    this.set({ link, lag: null });
    clearTimeout(this.timer);
    const wait = ["signin", "denied", "off", "busy"].includes(link) ? 15e3 : Math.min(15e3, 500 * 2 ** this.tries++);
    this.timer = setTimeout(() => this.connect(), wait * (0.75 + Math.random() / 2));
  }
  private read(m: FromServer) {
    this.heard = Date.now();
    if (m.op === "status") {
      this.tries = 0;
      const had = this.want && this.feed.status?.symbols.some((s) => s.symbol === this.want!.symbol);
      this.set({ link: "on", status: m.status });
      // The symbol was not known when we asked (the bridge had just started): ask again.
      if (this.want && !had && m.status.symbols.some((s) => s.symbol === this.want!.symbol)) this.say({ op: "sub", ...this.want });
      for (const [s, t] of Object.entries(m.status.quotes)) this.onTick(s, t);
    } else if (m.op === "pong") this.set({ lag: Math.max(0, Math.round(performance.now()) - m.t) });
    else if (m.op === "renew") this.ticket().then((ticket) => this.say({ op: "auth", ticket }), () => {});
    else if (!this.want || m.symbol !== this.want.symbol || m.tf !== this.want.tf) return; // an answer for the chart before this one
    else if (m.op === "history") {
      if (m.older) this.asking = false;
      const next = join(this.bars, m.rows.map(toBar), m.older);
      if (m.older || next.length === m.rows.length) this.more = m.more;
      this.bars = next;
      this.show(true, m.synced);
    } else if (m.op === "bar") {
      if (m.tick) this.onTick(m.symbol, m.tick);
      if (!m.rows.length || !this.bars.length) return;
      const rows = m.rows.map(toBar);
      const last = this.bars[this.bars.length - 1].time;
      if (rows.at(-1)!.time < last) return;
      if (rows[0].time > last) return this.say({ op: "sub", ...this.want }); // a bar was missed: load the candles again
      const keep = this.bars.findIndex((b) => b.time === rows[0].time);
      this.bars = [...this.bars.slice(0, keep), ...rows];
      this.show(false, true);
    }
  }
  private show(reset: boolean, synced: boolean) {
    this.onCandles({ ...this.want!, bars: this.bars, more: this.more, synced, reset });
  }
  /** The chart on screen. Only its candles are sent. */
  open(symbol: string, tf: Tf) {
    if (this.want?.symbol === symbol && this.want.tf === tf) return void (this.bars.length && this.show(true, true)); // the chart was made anew
    this.want = { symbol, tf };
    this.bars = [];
    this.more = false;
    this.asking = false;
    this.say({ op: "sub", symbol, tf });
  }
  /** Older candles, when the person scrolls to the left edge. */
  older() {
    if (!this.more || this.asking || !this.bars.length) return;
    this.asking = true;
    this.say({ op: "older", before: this.bars[0].time });
  }
  close() {
    this.dead = true;
    clearTimeout(this.timer);
    clearInterval(this.watch);
    window.removeEventListener("online", this.now);
    document.removeEventListener("visibilitychange", this.now);
    this.lost("offline");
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
