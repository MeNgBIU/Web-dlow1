// Draws the laptop of the Brokers page again: a small path tracer in laptop.html, in headless Chrome. No package, nothing from outside, no foreign picture.
// The candles on its screen are invented decoration, not market data. Run: node tools/broker-laptop/render.mjs [samples, normally 1000]
// Writes public/art/broker-laptop.webp and broker-laptop-small.webp.
import { readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { launch, sleep } from "../../tests/browser.mjs";

const server = createServer((_, r) => {
  r.setHeader("Content-Type", "text/html");
  r.end(readFileSync(new URL("./laptop.html", import.meta.url)));
}).listen(0, "127.0.0.1");
await new Promise((r) => server.on("listening", r));
const base = "http://127.0.0.1:" + server.address().port;
const browser = await launch();
try {
  const p = await browser.page(base, { hash: null });
  await p.s("Page.navigate", { url: base + "/?spp=" + (Number(process.argv[2]) || 1000) });
  for (const end = Date.now() + 90000; !(await p.ev("!!window.done").catch(() => false)); await sleep(300)) {
    if (p.errors.length) throw Error(p.errors.join("\n"));
    if (Date.now() > end) throw Error("timed out");
  }
  const done = await p.ev("window.done");
  for (const [key, name] of [["big", "broker-laptop"], ["small", "broker-laptop-small"]]) writeFileSync(new URL(`../../public/art/${name}.webp`, import.meta.url), Buffer.from(done[key], "base64"));
  console.log(await p.ev("window.info"));
} finally {
  await browser.close();
  server.close();
}
