// Compares the candles that the website received with a file exported from the real MT5 terminal of the same broker server.
// In MT5: Ctrl+U (Symbols), choose the symbol, tab "Bars", choose the timeframe and the days, "Request", "Export Bars".
//   node scripts/market-compare.mjs "C:\...\XAUUSD_H1.csv" XAUUSD H1
// Both use the same server clock, so time, open, high, low, close and tick volume must be equal. Nothing is changed.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const stop = (text) => {
  console.error(text);
  process.exit(2);
};
const [file, symbol = "XAUUSD", tf = "H1"] = process.argv.slice(2);
if (!file || !existsSync(file)) stop('Usage: node scripts/market-compare.mjs "exported file.csv" XAUUSD H1');
const db = path.join(process.env.ATC_MARKET_DIR || path.resolve(import.meta.dirname, "..", "data", "market"), "market.db");
if (!existsSync(db)) stop("The market data server has not stored anything yet.");

const raw = readFileSync(file);
const text = raw[0] === 0xff && raw[1] === 0xfe ? raw.toString("utf16le") : raw.toString("utf8");
const theirs = new Map();
for (const line of text.replace(/^\uFEFF/, "").split(/\r?\n/)) {
  const cells = line.split(/[\t,;]/).map((s) => s.trim());
  const day = cells[0]?.match(/^(\d{4})[.\-/](\d\d)[.\-/](\d\d)(?:\s+(\d\d):(\d\d))?/);
  if (!day) continue; // the heading
  const clock = day[4] ? null : cells[1]?.match(/^(\d\d):(\d\d)(?::\d\d)?$/); // daily bars have no time column
  const [h, m] = day[4] ? [day[4], day[5]] : clock ? [clock[1], clock[2]] : [0, 0];
  const n = cells.slice(clock ? 2 : 1).map(Number);
  if (n.length >= 5 && n.slice(0, 5).every(Number.isFinite)) theirs.set(Date.UTC(+day[1], +day[2] - 1, +day[3], +h, +m) / 1e3, n.slice(0, 5));
}
if (!theirs.size) stop("No candles were found in this file. Export it with Symbols > Bars > Export Bars.");

const store = new DatabaseSync(db, { readOnly: true });
const { source } = JSON.parse(store.prepare("SELECT value FROM meta WHERE key = 'state'").get()?.value || "{}");
const rows = store.prepare("SELECT time, open, high, low, close, volume FROM candles WHERE symbol = ? AND tf = ? ORDER BY time").all(symbol, tf);
rows.pop(); // the last one may still have been running
const ours = new Map(rows.map((r) => [r.time, [r.open, r.high, r.low, r.close, r.volume]]));
console.log(`Website: ${source?.broker} / ${source?.server}, ${symbol} ${tf}, ${ours.size} closed candles.${source?.fixture ? "  FIXTURE: test data, this proves nothing about a broker." : ""}`);

const when = (t) => new Date(t * 1e3).toISOString().slice(0, 16).replace("T", " ");
const times = [...theirs.keys()].filter((t) => ours.has(t)).sort((a, b) => a - b);
if (!times.length) stop("No candle has the same time in both. Check the symbol, the timeframe, and that both are the same broker server.");
const inside = [...theirs.keys()].filter((t) => t >= rows[0].time && t <= rows.at(-1).time);
const missing = inside.filter((t) => !ours.has(t));
const extra = [...ours.keys()].filter((t) => t >= Math.min(...theirs.keys()) && t <= Math.max(...theirs.keys()) && !theirs.has(t));
const [prices, volumes] = [[], []];
for (const t of times) {
  const [a, b] = [ours.get(t), theirs.get(t)];
  if (a.slice(0, 4).some((v, i) => Math.abs(v - b[i]) > 1e-9)) prices.push(t);
  else if (a[4] !== b[4]) volumes.push(t);
}
console.log(`Compared: ${times.length} candles, ${when(times[0])} to ${when(times.at(-1))} (server time).`);
console.log(`Different prices: ${prices.length}. Different tick volume only: ${volumes.length}. Missing on the website: ${missing.length}. Missing in the file: ${extra.length}.`);
for (const t of prices.slice(0, 5)) console.log(`  ${when(t)}  website ${ours.get(t).slice(0, 4).join(" ")}  MT5 ${theirs.get(t).slice(0, 4).join(" ")}`);
const good = !prices.length && !volumes.length && !missing.length && !extra.length && times.length >= 100;
console.log(good ? "RESULT: equal." : times.length < 100 ? "RESULT: too few candles to say (at least 100)." : "RESULT: NOT equal.");
process.exit(good ? 0 : 1);
