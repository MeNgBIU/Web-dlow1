// Market data server of the Dlowfinancial Native Chart. It receives the broker's candles from the bridge on the VPS and
// streams them to the viewers the website lets in (guests too, with ATC_MARKET_PUBLIC). It listens on this PC only; the website passes /market/... on to it.
//   npm run market               start
//   npm run market -- status     what it last received (no prices are invented, no secret is shown)
// Copy C:\DlowMarketData\bridge.secret from the VPS into data/market/ yourself. Guide: docs/MARKET_DATA_SETUP.md
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
process.env.ATC_MARKET_DIR ||= path.join(root, "data", "market");
const dir = process.env.ATC_MARKET_DIR;
const port = Number(process.env.ATC_MARKET_PORT || 3020);
const iso = (ms) => (ms ? new Date(ms).toISOString().slice(0, 19).replace("T", " ") + " UTC" : "never");

if (process.argv[2] === "status") {
  const f = path.join(dir, "status.json");
  if (!existsSync(f)) {
    console.log("Nothing yet. Start it with: npm run market");
    process.exit(1);
  }
  const s = JSON.parse(readFileSync(f, "utf8"));
  const { TIMEFRAMES } = await import("../lib/market/candles.ts");
  console.log(`Written: ${iso(s.now)}${Date.now() - s.now > 15e3 ? "  (the server is NOT running now)" : ""}`);
  console.log(`Bridge: ${s.link}${s.problem ? " (" + s.problem + ")" : ""}, last heard ${iso(s.seen)}, round trip ${s.rtt ?? "?"} ms`);
  console.log(`Source: ${s.source ? `${s.source.broker} / ${s.source.server} (${s.source.type}${s.source.fixture ? ", FIXTURE: test data" : ""})` : "none"}`);
  console.log(`Server clock: ${s.offset === null ? "not measured yet" : "UTC" + (s.offset < 0 ? "" : "+") + s.offset / 3600}`);
  for (const x of s.symbols) {
    const q = s.quotes[x.symbol];
    console.log(`${x.symbol} (broker name ${x.broker}): ${s.states[x.symbol]}, ${q ? `bid ${q[1]} ask ${q[2]}, server time ${new Date(q[0]).toISOString().slice(0, 19).replace("T", " ")}` : "no price"}`);
    console.log("  bars: " + TIMEFRAMES.map((tf) => `${tf} ${s.bars[x.symbol + "|" + tf] ?? 0}`).join(", "));
  }
  console.log(`Viewers: ${s.stats.viewers} (guests ${s.stats.guests ?? "?"}). Messages: ${s.stats.posts}, refused ${s.stats.refused}, bad values ${s.stats.bad}, gaps filled ${s.stats.gaps}.`);
  process.exit(0);
}

mkdirSync(dir, { recursive: true });
const { Hub } = await import("../lib/server/market/hub.ts");
const hub = new Hub({ dir, fixture: process.env.ATC_MARKET_ALLOW_FIXTURE === "1", perUser: Number(process.env.ATC_MARKET_PER_USER || 10), perAddress: Number(process.env.ATC_MARKET_PER_ADDRESS || 40), maxViewers: Number(process.env.ATC_MARKET_MAX_VIEWERS || 1500) });
await hub.listen(port).catch((e) => {
  console.error(e.code === "EADDRINUSE" ? `Port ${port} is in use: the market data server may be running already.` : String(e.code || e.name));
  process.exit(1);
});
console.log(`Market data server: http://127.0.0.1:${port} (this PC only)`);
console.log(existsSync(path.join(dir, "bridge.secret")) ? "Bridge secret: found." : "Bridge secret: MISSING. Copy bridge.secret from the VPS into data/market/.");
for (const s of ["SIGINT", "SIGTERM", "disconnect"])
  process.on(s, () => {
    hub.stop();
    process.exit(0);
  });
