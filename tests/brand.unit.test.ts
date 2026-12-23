// The public name and the Lirunex referral link: one place each, and stored listings follow a new link.
import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import sharp from "sharp";
import { BRAND, BRAND_PARTS, ICONS, LOGO } from "../lib/brand.ts";
import { httpsHost, LIRUNEX_URL, OLD_LIRUNEX_URLS } from "../lib/brokers.ts";

const root = path.resolve(import.meta.dirname, "..");
const sources = ["app", "components", "lib"].flatMap((d) =>
  readdirSync(path.join(root, d), { recursive: true, encoding: "utf8" })
    .filter((f) => /\.tsx?$/.test(f))
    .map((f) => [path.posix.join(d, f.replaceAll("\\", "/")), readFileSync(path.join(root, d, f), "utf8")] as const),
);

test("the referral link has exactly the two approved parameters", () => {
  assert.equal(httpsHost(LIRUNEX_URL), "client.lirunextrd.com");
  assert.equal(new URL(LIRUNEX_URL).search, "?partnerId=376601&affiliateId=82020");
});

test("the link and the public name are written in one file each", () => {
  assert.deepEqual(sources.filter(([, s]) => /partnerId=|affiliateId=/.test(s)).map(([f]) => f), ["lib/brokers.ts"]);
  assert.equal(BRAND, "Dlowfinancial");
  assert.deepEqual(sources.filter(([, s]) => s.includes(BRAND)).map(([f]) => f), ["lib/brand.ts"]);
  assert.deepEqual(sources.filter(([, s]) => /angkor trading community|trading community/i.test(s)).map(([f]) => f), []);
});

test("the old temple logo is gone from the pages and the public folder", () => {
  const TEMPLE = /favicon\.svg|M27\.9 7 30 13|m28 7 2 6h-1/; // the two drawings of the old logo and its file
  const pictures = readdirSync(path.join(root, "public"), { recursive: true, encoding: "utf8" });
  // The only pictures of this kind are the owner's official logo.
  assert.deepEqual(pictures.filter((f) => /favicon|apple|manifest|og[-.]|logo\./i.test(f)).map((f) => "/" + f.replaceAll("\\", "/")).sort(), [ICONS.apple, LOGO].sort());
  const drawn = pictures.filter((f) => f.endsWith(".svg")).map((f) => ["public/" + f, readFileSync(path.join(root, "public", f), "utf8")] as const);
  assert.deepEqual([...sources, ...drawn].filter(([, s]) => TEMPLE.test(s)).map(([f]) => f), []);
});

test("the official logo is small, square and round, and every page shows it with the name in the approved colours", async () => {
  for (const [file, format, size] of [[LOGO, "webp", 144], [ICONS.small, "png", 32], [ICONS.large, "png", 192], [ICONS.apple, "png", 180]] as const) {
    const bytes = readFileSync(path.join(root, "public", file));
    const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.deepEqual([(await sharp(bytes).metadata()).format, info.width, info.height], [format, size, size], file);
    assert.ok(bytes.length < 20_000, file + " is small");
    assert.equal(data[3], 0, file + ": nothing in the corner outside the circle");
    assert.ok(data[(size * (size / 2) + size / 2) * 4 + 3] > 240, file + ": the circle is filled");
  }
  assert.deepEqual(BRAND_PARTS, ["Dlow", "financial"]);
  const css = readFileSync(path.join(root, "app/shell.css"), "utf8");
  const server = readFileSync(path.join(root, "lib/server/html.ts"), "utf8");
  for (const text of [css, server]) for (const colour of ["#0f172a", "#00877f", "#f8fafc", "#2dd4bf"]) assert.ok(text.includes(colour), colour);
  // A person's picture never falls back to the logo, and the logo is never a choice for a person.
  assert.deepEqual(sources.filter(([, s]) => /\bLOGO\b|\/brand\//.test(s)).map(([f]) => f), ["components/Brand.tsx", "lib/brand.ts", "lib/server/html.ts"]);
});

test("a stored listing with the earlier Lirunex link gets the current one; other links stay", async () => {
  const dir = mkdtempSync(path.join(tmpdir(), "atc-brand-"));
  const file = path.join(dir, "site.db");
  const old = new DatabaseSync(file);
  old.exec(`CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL); INSERT INTO meta VALUES ('brokers_seeded', '1');
    CREATE TABLE brokers (id TEXT PRIMARY KEY, name TEXT NOT NULL, url TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', platform TEXT NOT NULL DEFAULT '',
      accent TEXT NOT NULL DEFAULT 'blue', published INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, updated INTEGER NOT NULL);`);
  const add = old.prepare("INSERT INTO brokers (id, name, url, published, created, updated) VALUES (?, ?, ?, ?, 1, 1)");
  const other = "https://example.com/signup?partnerId=365519&affiliateId=68247";
  const own = "https://client.lirunextrd.com/auth/signup?partnerId=1&affiliateId=2";
  add.run("a", "Lirunex", OLD_LIRUNEX_URLS[0], 1);
  add.run("b", "Other", other, 0);
  add.run("c", "Lirunex 2", own, 1);
  old.close();
  process.env.ATC_DB_FILE = file;
  const { getDb } = await import("../lib/server/db.ts");
  const rows = getDb().prepare("SELECT id, url, published, updated > 1 AS changed FROM brokers ORDER BY id").all().map((r) => ({ ...r }));
  assert.deepEqual(rows, [
    { id: "a", url: LIRUNEX_URL, published: 1, changed: 1 },
    { id: "b", url: other, published: 0, changed: 0 },
    { id: "c", url: own, published: 1, changed: 0 },
  ]);
  getDb().close();
  rmSync(dir, { recursive: true, force: true });
});
