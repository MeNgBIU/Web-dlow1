// A small WebSocket server (RFC 6455) on Node's own http server: text messages, ping, pong and close. No dependency.
// Viewers send only short text messages, so compression, binary and large messages are refused.
import { createHash } from "node:crypto";
import type { IncomingMessage } from "node:http";
import type { Duplex } from "node:stream";

const GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";
const MAX_MESSAGE = 4096;
const MAX_WAITING = 1 << 20; // a viewer that is this many bytes behind is dropped and can connect again

/** One frame from the server. Made once and sent to every viewer of a channel. */
export function frame(data: string | Buffer, opcode = 1): Buffer {
  const body = typeof data === "string" ? Buffer.from(data) : data;
  const n = body.length;
  const head = n < 126 ? Buffer.from([0x80 | opcode, n]) : n < 65536 ? Buffer.from([0x80 | opcode, 126, n >> 8, n & 255]) : Buffer.alloc(10);
  if (n >= 65536) {
    head[0] = 0x80 | opcode;
    head[1] = 127;
    head.writeBigUInt64BE(BigInt(n), 2);
  }
  return Buffer.concat([head, body]);
}

export class Socket {
  onmessage: (text: string) => void = () => {};
  onclose: () => void = () => {};
  open = true;
  private io: Duplex;
  private waiting: Buffer = Buffer.alloc(0);
  private parts: Buffer[] = [];
  private answered = true;

  constructor(io: Duplex) {
    this.io = io;
    io.on("data", (d: Buffer) => this.read(d));
    io.on("error", () => this.gone());
    io.on("close", () => this.gone());
    io.on("end", () => this.gone());
  }
  /** Bytes not yet taken by the network. */
  get behind() {
    return this.io.writableLength;
  }
  send(message: string | Buffer) {
    if (!this.open) return;
    if (this.behind > MAX_WAITING) return this.close(4003, "too slow");
    this.io.write(typeof message === "string" ? frame(message) : message);
  }
  /** Asks for a sign of life. Returns false when the last question was never answered. */
  ping() {
    if (!this.answered) {
      this.io.destroy();
      return false;
    }
    this.answered = false;
    if (this.open) this.io.write(frame(Buffer.alloc(0), 9));
    return true;
  }
  close(code = 1000, reason = "") {
    if (!this.open) return;
    const body = Buffer.alloc(2 + Buffer.byteLength(reason));
    body.writeUInt16BE(code);
    body.write(reason, 2);
    this.io.end(frame(body, 8));
    setTimeout(() => this.io.destroy(), 2000).unref();
    this.gone();
  }
  private gone() {
    if (!this.open) return;
    this.open = false;
    if (!this.io.writableEnded) this.io.destroy();
    this.onclose();
  }
  private read(data: Buffer) {
    this.waiting = this.waiting.length ? Buffer.concat([this.waiting, data]) : data;
    while (this.open && this.waiting.length >= 2) {
      const b = this.waiting;
      const [fin, op, masked, short] = [b[0] & 0x80, b[0] & 15, b[1] & 0x80, b[1] & 127];
      if (b[0] & 0x70 || !masked || short === 127) return this.close(1002);
      const head = (short === 126 ? 4 : 2) + 4;
      if (b.length < head) return;
      const length = short === 126 ? b.readUInt16BE(2) : short;
      if (length > MAX_MESSAGE) return this.close(1009);
      if (b.length < head + length) return;
      const mask = b.subarray(head - 4, head);
      const body = Buffer.from(b.subarray(head, head + length));
      for (let i = 0; i < length; i++) body[i] ^= mask[i & 3];
      this.waiting = b.subarray(head + length);
      if (op === 8) return this.close(1000);
      if (op === 9) this.io.write(frame(body, 10));
      else if (op === 10) this.answered = true;
      else if (op === 1 || (op === 0 && this.parts.length)) {
        if (op === 1 && this.parts.length) return this.close(1002);
        this.parts.push(body);
        if (this.parts.reduce((n, p) => n + p.length, 0) > MAX_MESSAGE) return this.close(1009);
        if (!fin) continue;
        const text = Buffer.concat(this.parts).toString("utf8");
        this.parts = [];
        this.onmessage(text);
      } else return this.close(1003);
    }
  }
}

/** Answers an upgrade request. Returns null, with the connection closed, when it is not a WebSocket request. */
export function accept(req: IncomingMessage, io: Duplex, head: Buffer): Socket | null {
  const key = String(req.headers["sec-websocket-key"] || "");
  if (req.method !== "GET" || String(req.headers.upgrade).toLowerCase() !== "websocket" || req.headers["sec-websocket-version"] !== "13" || Buffer.from(key, "base64").length !== 16) {
    io.end("HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n");
    return null;
  }
  const answer = createHash("sha1").update(key + GUID).digest("base64");
  io.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${answer}\r\n\r\n`);
  (io as any).setNoDelay?.(true);
  (io as any).setTimeout?.(0);
  if (head.length) io.unshift(head);
  return new Socket(io);
}
