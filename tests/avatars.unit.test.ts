// Profile pictures: the ready ones, the crop, what happens to an uploaded file, and the step of the database that brought them.
// Every picture is made here; the people are invented; the database is a temporary one.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { after, test } from "node:test";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
import { cropSide, firstCrop, fitCrop, INITIALS, isPreset, letterOf, maskEmail, MAX_ZOOM, photoType, PRESETS, sameAvatar, sizeProblem } from "../lib/avatars.ts";
import { accountTag, type AccountView, type Status } from "../lib/status.ts";

const dir = mkdtempSync(path.join(tmpdir(), "atc-avatars-"));
const file = path.join(dir, "old.db");
process.env.ATC_DB_FILE = file;
const { getDb } = await import("../lib/server/db.ts");
const { avatarOf, choosePreset, cleanPhoto, photoOf, removeAvatar, savePhoto } = await import("../lib/server/avatars.ts");
after(() => {
  try {
    rmSync(dir, { recursive: true, force: true });
  } catch {} // Windows can hold the open database a little longer; it is in the temporary folder
});

const plain = (width: number, height: number, color = "#336699") => sharp({ create: { width, height, channels: 3, background: color } });
const refused = (code: string) => (e: any) => e.code === code || assert.fail(`${e.code ?? e} instead of ${code}`);

test("a database of version 8 keeps every account, and nobody has a picture before choosing one", () => {
  // A complete database of today, taken back to version 8. Another process makes it: this one opens the file for the first time below.
  const made = spawnSync(process.execPath, ["--input-type=module", "-e", `(await import(${JSON.stringify(pathToFileURL(path.resolve(import.meta.dirname, "../lib/server/db.ts")).href)})).getDb().close()`], { encoding: "utf8", env: process.env });
  assert.equal(made.status, 0, made.stderr);
  const old = new DatabaseSync(file);
  old.exec(`DROP TABLE google_requests; DROP TABLE user_google; DROP TABLE user_avatars; PRAGMA user_version = 8;
    INSERT INTO users (id, email, name, password_hash, role, created, updated) VALUES ('u-ana', 'ana@example.test', 'Ana', 'x', 'admin', 5, 5), ('u-ben', 'ben@example.test', 'Ben', 'x', 'member', 6, 6);`);
  const before = JSON.stringify(old.prepare("SELECT * FROM users ORDER BY id").all());
  old.close();
  const d = getDb();
  assert.equal((d.prepare("PRAGMA user_version").get() as any).user_version, 10);
  assert.equal(JSON.stringify(d.prepare("SELECT * FROM users ORDER BY id").all()), before);
  assert.deepEqual([avatarOf("u-ana"), avatarOf("u-ben")], [INITIALS, INITIALS]);
});

test("one person's picture never touches another's; a new one replaces the old one, removing gives the letter back", async () => {
  const count = () => (getDb().prepare("SELECT count(*) AS n FROM user_avatars").get() as any).n;
  assert.deepEqual(choosePreset("u-ana", "woman-long"), { kind: "preset", id: "woman-long" });
  assert.deepEqual(avatarOf("u-ben"), INITIALS);
  const one: any = await savePhoto("u-ben", await plain(300, 200).jpeg().toBuffer());
  assert.match(one.v, /^[0-9a-f-]{36}$/);
  assert.ok(photoOf("u-ben", one.v)!.length > 50);
  assert.equal(photoOf("u-ana", one.v), undefined, "its name is no key to another person's photo");
  const two: any = await savePhoto("u-ben", await plain(200, 300, "#aa2200").png().toBuffer());
  assert.notEqual(two.v, one.v);
  assert.equal(photoOf("u-ben", one.v), undefined, "the old photo is gone");
  assert.equal(count(), 2);
  await assert.rejects(savePhoto("u-ben", Buffer.from("no picture")), refused("bad-type"));
  assert.deepEqual(avatarOf("u-ben"), two, "a refused photo changes nothing");
  choosePreset("u-ben", "shape-waves");
  assert.equal((getDb().prepare("SELECT photo FROM user_avatars WHERE user = 'u-ben'").get() as any).photo, null, "nothing of the photo stays behind a ready picture");
  assert.deepEqual(removeAvatar("u-ben"), INITIALS);
  assert.deepEqual(avatarOf("u-ana"), { kind: "preset", id: "woman-long" });
  assert.equal(count(), 1);
  getDb().prepare("UPDATE user_avatars SET preset = 'gone' WHERE user = 'u-ana'").run();
  assert.deepEqual(avatarOf("u-ana"), INITIALS, "a ready picture that no longer exists");
  assert.throws(() => getDb().prepare("INSERT INTO user_avatars (user, kind, updated) VALUES ('x', 'photo', 1)").run(), /CHECK/);
});

test("JPG, PNG and WebP become a 256 x 256 WebP without place, camera or anything else that came along", async () => {
  const secret = "PRIVATE-CAMERA-7";
  const tagged = plain(900, 600).withExif({ IFD0: { Make: secret, Copyright: secret }, IFD3: { GPSLatitudeRef: "N", GPSLatitude: "11/1 33/1 0/1" } });
  for (const [type, photo] of [["jpeg", tagged.clone().jpeg()], ["png", tagged.clone().png()], ["webp", tagged.clone().webp()]] as const) {
    const sent = await photo.toBuffer();
    assert.equal(photoType(sent), "image/" + type);
    assert.ok(sent.includes(secret), "the test picture really has it: " + type);
    const clean = Buffer.from(await cleanPhoto(Buffer.concat([sent, Buffer.from("<script>alert(1)</script>MZ")])));
    const about = await sharp(clean).metadata();
    assert.deepEqual([about.format, about.width, about.height, about.exif, about.icc, about.xmp], ["webp", 256, 256, undefined, undefined, undefined], type);
    for (const x of [secret, "script", "Exif", "EXIF"]) assert.ok(!clean.includes(x), type + " " + x);
    assert.ok(clean.length < 100e3);
  }
});

test("a photo that was taken sideways is turned upright before that note is dropped", async () => {
  const top = await plain(200, 100, "#ff0000").png().toBuffer(); // the left half of the stored picture is red
  const sent = await plain(200, 200, "#0000ff").composite([{ input: await sharp(top).resize(100, 200, { fit: "fill" }).toBuffer(), left: 0, top: 0 }]).withMetadata({ orientation: 6 }).jpeg().toBuffer();
  const { data } = await sharp(await cleanPhoto(sent)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const at = (x: number, y: number) => [...data.subarray((y * 256 + x) * 3, (y * 256 + x) * 3 + 3)];
  assert.ok(at(128, 40)[0] > 200 && at(128, 215)[2] > 200, "red on top, blue below: " + at(128, 40) + " / " + at(128, 215));
});

test("what is no photo, or an unreasonable one, never gets stored", async () => {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><script>alert(1)</script></svg>';
  const jpg = await plain(300, 300).jpeg().toBuffer();
  for (const [name, bytes, code] of [
    ["SVG", Buffer.from(svg), "bad-type"],
    ["HTML", Buffer.from("<!doctype html><script>1</script>"), "bad-type"],
    ["Windows program", Buffer.concat([Buffer.from("MZ"), Buffer.alloc(500)]), "bad-type"],
    ["GIF", await plain(100, 100).gif().toBuffer(), "bad-type"],
    ["empty", Buffer.alloc(0), "bad-type"],
    ["a program behind three bytes of a JPG", Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.from("MZ"), Buffer.alloc(500)]), "unreadable"],
    ["an SVG behind the head of a PNG", Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from(svg)]), "unreadable"],
    ["half a JPG", jpg.subarray(0, jpg.length >> 1), "unreadable"],
    ["too small", await plain(63, 400).png().toBuffer(), "too-small"],
    ["too long", await plain(10001, 70).png().toBuffer(), "too-many-pixels"],
    ["a small file with very many pixels", await plain(9000, 6000).png({ compressionLevel: 9 }).toBuffer(), "too-many-pixels"],
  ] as const)
    await assert.rejects(cleanPhoto(bytes), refused(code), name);
});

test("the ready pictures: 16 with the letter, each with its own name and its own small drawing", () => {
  assert.equal(PRESETS.length + 1, 16);
  assert.equal(new Set(PRESETS.map((p) => p.id)).size, PRESETS.length);
  for (const lang of ["en", "km"] as const) assert.equal(new Set(PRESETS.map((p) => p[lang])).size, PRESETS.length);
  const folder = path.resolve(import.meta.dirname, "../public/avatars");
  const drawn = PRESETS.filter((p) => !p.letter);
  for (const p of drawn) {
    assert.ok(existsSync(path.join(folder, p.id + ".svg")), p.id);
    assert.doesNotMatch(readFileSync(path.join(folder, p.id + ".svg"), "utf8").replace("http://www.w3.org/2000/svg", ""), /<script|https?:|href|\son\w+=/i, "nothing from elsewhere");
  }
  assert.equal(readdirSync(folder).length, drawn.length);
  for (const x of ["", "nobody", "../../data/angkor", "__proto__", null, 3, {}]) assert.equal(isPreset(x), false);
  assert.equal(sameAvatar({ kind: "preset", id: "a" }, { kind: "preset", id: "b" }), false);
  assert.equal(sameAvatar({ kind: "photo", v: "1" }, { kind: "photo", v: "1" }), true);
  assert.equal(sameAvatar(INITIALS, { kind: "preset", id: "a" }), false);
});

test("the letter and the shortened address", () => {
  assert.deepEqual(["meng", "  ana", "សុខា", "", "😀x"].map(letterOf), ["M", "A", "ស", "?", "😀"]);
  assert.deepEqual(["meng@example.test", "a@b.c", "", "@x"].map(maskEmail), ["m•••@example.test", "a•••@b.c", "•••", "•••"]);
});

test("the crop is always a square that lies completely on the photo", () => {
  const wide = { width: 800, height: 400 };
  assert.deepEqual(firstCrop(wide), { zoom: 1, x: 400, y: 200 });
  assert.equal(cropSide(wide, 2), 200);
  assert.deepEqual(fitCrop(wide, { zoom: 1, x: -50, y: 999 }), { zoom: 1, x: 200, y: 200 });
  assert.deepEqual(fitCrop(wide, { zoom: 2, x: 790, y: 0 }), { zoom: 2, x: 700, y: 100 });
  assert.equal(fitCrop(wide, { zoom: 99, x: 1, y: 1 }).zoom, MAX_ZOOM);
  assert.equal(fitCrop(wide, { zoom: 0.1, x: 1, y: 1 }).zoom, 1);
  assert.equal(fitCrop(wide, { zoom: NaN, x: 1, y: 1 }).zoom, 1);
  for (const photo of [wide, { width: 64, height: 9000 }, { width: 333, height: 333 }])
    for (const zoom of [1, 1.7, 4]) {
      const c = fitCrop(photo, { zoom, x: 1e6, y: -1e6 }), half = cropSide(photo, c.zoom) / 2;
      assert.ok(c.x - half >= -1e-9 && c.y - half >= -1e-9 && c.x + half <= photo.width + 1e-9 && c.y + half <= photo.height + 1e-9);
    }
  assert.deepEqual([sizeProblem(64, 64), sizeProblem(63, 64), sizeProblem(NaN, 9), sizeProblem(8064, 6048), sizeProblem(10001, 100), sizeProblem(9000, 6000)], [null, "too-small", "too-small", null, "too-many-pixels", "too-many-pixels"]);
});

test("the state of an MT5 account on My account: synced green, going on blue, reconnect red, disconnected grey", () => {
  const at = (status: Status, live = false, error: string | null = null) => ({ status, live, error }) as Pick<AccountView, "status" | "error" | "live">;
  const tag = (a: ReturnType<typeof at>, offline = false) => { const { look, en } = accountTag(a, offline); return [look, en]; };
  assert.deepEqual(tag(at("synced", true)), ["ok", "Synced"]);
  assert.deepEqual(tag(at("synchronizing", true)), ["busy", "Synchronizing"]);
  assert.deepEqual(tag(at("connecting")), ["busy", "Connecting"]);
  for (const why of ["session-expired", "replaced", null]) assert.deepEqual(tag(at("reconnect", false, why)), ["bad", "Reconnect required"]);
  assert.deepEqual(tag(at("disconnected")), ["off", "Disconnected"]);
  assert.deepEqual(tag(at("vps-offline")), ["off", "Offline"]);
  assert.deepEqual(tag(at("synced", true), true), ["off", "Offline"], "never green while the website does not answer");
  assert.deepEqual(tag(at("broker-error", true)), ["bad", "Sync failed"]);
});
