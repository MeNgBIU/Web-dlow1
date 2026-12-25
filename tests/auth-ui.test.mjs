// The sign-in and the register page in a real browser: production build, its own temporary database, invented people, no mail is sent.
// Run: npm run build && npm run test:auth-ui      Pictures too: ATC_SHOTS=<folder> npm run test:auth-ui
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { after, before, describe, test } from "node:test";
import { chrome, launch, sleep } from "./browser.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
// A free port, so this can run beside the other suites and never talks to a server of theirs.
const PORT = String(await new Promise((ok) => { const s = createServer().listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => ok(port)); }); }));
const BASE = "http://127.0.0.1:" + PORT;
const PASS = "a-long-test-phrase-9";
const SHOTS = process.env.ATC_SHOTS;
const dir = mkdtempSync(path.join(tmpdir(), "atc-auth-"));
const file = path.join(dir, "test.db");
const outbox = path.join(dir, "outbox");
const skip = chrome ? false : "Chrome or Edge is not installed (set ATC_CHROME)";
let site, browser, db;
let logs = "";

before(async () => {
  if (skip) return;
  site = spawn(process.execPath, [path.join(ROOT, "node_modules/next/dist/bin/next"), "start", "-p", PORT, "-H", "127.0.0.1"], {
    cwd: ROOT,
    env: { ...process.env, ATC_DB_FILE: file, ATC_LOCAL_AUTH: "0", ATC_PILOT_AUTH: "1", ATC_ACCOUNTS: "1", ATC_MAIL_OUTBOX: outbox, ATC_SESSION_SECRET: "test-secret-".padEnd(40, "x"), ATC_MT5_SELFHOST: "", ATC_MT5_PUBLIC_ORIGIN: "", ATC_MARKET_DIR: path.join(dir, "market"), ATC_METAAPI_ENABLED: "", ATC_ECON_OFFLINE: "1" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  for (const s of [site.stdout, site.stderr]) s.on("data", (d) => (logs += d));
  for (const end = Date.now() + 40000; !(await fetch(BASE + "/api/brokers").then((r) => r.ok, () => false)); await sleep(200)) if (Date.now() > end || site.exitCode !== null) throw Error("the site did not start\n" + logs);
  db = new DatabaseSync(file);
  browser = await launch();
});
after(async () => {
  await browser?.close();
  db?.close();
  if (site) {
    const gone = new Promise((r) => site.once("exit", r));
    site.kill();
    await Promise.race([gone, sleep(5000)]);
  }
  rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
});

let people = 0;
/** Every person comes from an address of their own, so the limit of a few registrations in an hour does not stop the tests. */
const post = (url, fields) => fetch(BASE + url, { method: "POST", redirect: "manual", headers: { Origin: BASE, "X-Forwarded-For": "10.1.0." + ++people, "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(fields) });
async function member(name) {
  const email = name.toLowerCase() + "@example.test";
  assert.equal((await post("/account/register", { email, name, password: PASS, confirm: PASS })).status, 303);
  return email;
}
async function visit(url, { lang = "en", theme = "light", ...rest } = {}) {
  const p = await browser.page(BASE, { ...rest, hash: null });
  await p.s("Network.setExtraHTTPHeaders", { headers: { "X-Forwarded-For": "10.2.0." + ++people } });
  for (const [name, value] of [["atc_lang", lang], ["atc_theme", theme]]) await p.s("Network.setCookie", { name, value, url: BASE });
  await p.open(url);
  await p.ev("document.fonts.ready.then(() => 1)");
  return p;
}
const shot = async (p, name) => {
  if (!SHOTS) return;
  mkdirSync(SHOTS, { recursive: true });
  await sleep(250);
  writeFileSync(path.join(SHOTS, name + ".jpg"), Buffer.from((await p.s("Page.captureScreenshot", { format: "jpeg", quality: 88 })).data, "base64"));
};
const users = () => db.prepare("SELECT COUNT(*) AS n FROM users").get().n;
/** The messages a person sees now, by field. */
const WHY = `Object.fromEntries([...document.querySelectorAll(".field")].map((f) => [f.querySelector("input").name, f.querySelector(".why").innerText.trim()]).filter(([, t]) => t))`;
const TYPES = `[...document.querySelectorAll(".secret input")].map((i) => i.type).join()`;
const signedIn = (p, name) => p.ev(`fetch("/api/account").then((r) => r.json()).then((j) => j.person?.name === ${JSON.stringify(name)})`);
const mail = (to, view) => /token=(\S+)/.exec(readdirSync(outbox).map((f) => readFileSync(path.join(outbox, f), "utf8")).find((m) => m.includes("To: " + to) && m.includes("/account/" + view)))[1];

describe("sign in and register", { skip, concurrency: 4 }, () => {
  test("register: messages beside the fields, one eye for each password, nothing is sent while something is wrong", async () => {
    const p = await visit("/account/register?return_to=%2F%23brokers");
    await p.ev("window.same = true"); // gone as soon as a new page is loaded
    assert.equal(await p.ev(TYPES), "password,password", "masked at first");
    await p.click(".go");
    assert.deepEqual(await p.ev(WHY), { name: "Please enter a name.", email: "Please enter your email.", password: "Please create a password.", confirm: "Please enter the password again." });
    assert.equal(await p.ev("document.activeElement.name"), "name", "the cursor goes to the first one");
    await p.type("#name", "Dara");
    await p.type("#email", "dara@example");
    await p.type("#password", "short-9");
    await p.type("#confirm", "sho");
    assert.deepEqual(await p.ev(WHY), { email: "That email address is not valid.", password: "The password must have 10 to 128 characters.", confirm: "Passwords do not match" });
    await p.still("#confirm");
    const red = await p.ev(`[getComputedStyle(document.querySelector("#confirm-why")).color, getComputedStyle(document.querySelector("#confirm")).borderColor, document.querySelector("#confirm").getAttribute("aria-invalid"), document.querySelector("#confirm").getAttribute("aria-describedby")]`);
    assert.deepEqual(red, ["rgb(194, 39, 64)", "rgb(194, 39, 64)", "true", "confirm-why"]);
    await shot(p, "register-errors");
    await p.key("Enter");
    assert.ok(await p.ev("window.same"), "still the same page");
    // Each eye belongs to its own field, keeps the text and leaves the cursor where it is.
    await p.type("#password", PASS);
    await p.click(".eye");
    assert.equal(await p.ev(TYPES), "text,password");
    assert.deepEqual(await p.ev(`[document.activeElement.id, document.querySelector("#password").value, document.querySelector(".eye").getAttribute("aria-pressed"), document.querySelector(".eye").innerText.trim()]`), ["password", PASS, "true", "Show password"]);
    await p.ev(`document.querySelectorAll(".eye")[1].click()`);
    assert.equal(await p.ev(TYPES), "text,text");
    await p.click(".eye");
    assert.equal(await p.ev(TYPES), "password,text");
    await p.type("#confirm", PASS + "x");
    assert.deepEqual(await p.ev(WHY), { email: "That email address is not valid.", confirm: "Passwords do not match" });
    await p.type("#email", "dara@example.test");
    await p.type("#confirm", PASS.slice(0, 6));
    await p.type("#confirm", PASS);
    assert.deepEqual(await p.ev(WHY), {});
    await p.type("#password", PASS + "-new"); // changed afterwards
    assert.deepEqual(await p.ev(WHY), { confirm: "Passwords do not match" });
    await p.type("#password", PASS);
    assert.deepEqual(await p.ev(WHY), {});
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM users WHERE email LIKE 'dara%'").get().n, 0);
    // Enter in the last field sends the form; then the person is signed in and back where they wanted to go.
    await p.ev(`document.querySelector("#confirm").focus()`);
    await p.key("Enter");
    await p.until(`location.pathname + location.hash === "/#brokers" && !!document.querySelector(".app .content")`);
    assert.ok(await signedIn(p, "Dara"));
    assert.deepEqual(p.errors, []);
    // The password is nowhere but in its hash, the repeated one is nowhere at all.
    assert.deepEqual(db.prepare("SELECT name FROM pragma_table_info('users')").all().map((c) => c.name).filter((n) => /confirm|repeat/.test(n)), []);
    assert.ok(!JSON.stringify(["users", "audit_events"].map((t) => db.prepare("SELECT * FROM " + t).all())).includes(PASS));
    assert.ok(!(await p.ev("JSON.stringify([{ ...localStorage }, { ...sessionStorage }, document.cookie, location.href])")).includes(PASS));
    assert.ok(!logs.includes(PASS));
    await p.close();
  });

  test("an address that has an account already, and a password that is easy to guess: the server's message stands at the field", async () => {
    const email = await member("Bopha");
    const p = await visit("/account/register?return_to=%2F%23lessons");
    for (const [id, text] of [["name", "Bopha <2>"], ["email", email], ["password", PASS], ["confirm", PASS]]) await p.type("#" + id, text);
    await p.click(".go");
    await p.until(`document.querySelector("#email")?.getAttribute("aria-invalid") === "true"`);
    assert.deepEqual(await p.ev(WHY), { email: "This email already has an account. Please sign in." });
    assert.deepEqual(await p.ev(`[...document.querySelectorAll(".field input")].map((i) => i.value)`), ["Bopha <2>", email, "", ""], "what was typed stays, the passwords do not");
    await p.until(`document.activeElement.id === "email"`);
    assert.equal(await p.ev(`document.querySelector('[name="return_to"]').value`), "/#lessons");
    assert.ok(!(await p.ev("document.documentElement.outerHTML")).includes(PASS));
    for (const [id, text] of [["email", "bopha2@example.test"], ["password", "Password123!"], ["confirm", "Password123!"]]) await p.type("#" + id, text);
    await p.click(".go");
    await p.until(`document.querySelector("#password")?.getAttribute("aria-invalid") === "true"`);
    assert.deepEqual(await p.ev(WHY), { password: "That password is too easy to guess." });
    await p.click(".other a", "Sign in");
    await p.until(`location.pathname + location.search === "/account/login?return_to=%2F%23lessons"`);
    await p.close();
  });

  test("sign in: a wrong password says so and keeps the address, the right one returns to the page before", async () => {
    const email = await member("Chan");
    const p = await visit("/account/login?return_to=%2F%23economy");
    await p.click(".go");
    assert.deepEqual(await p.ev(WHY), { email: "Please enter your email.", password: "Please enter your password." });
    await p.type("#email", email);
    await p.type("#password", "wrong-phrase-1");
    await p.click(".eye");
    assert.equal(await p.ev(TYPES), "text");
    await p.click(".go");
    await p.until(`document.querySelector('.msg[role="alert"]')?.innerText === "The email or password is not correct."`);
    await p.until(`document.activeElement.id === "password"`);
    assert.deepEqual(await p.ev(`[document.querySelector("#email").value, document.querySelector("#password").value]`), [email, ""]);
    assert.equal(await p.ev(TYPES), "password");
    assert.ok(!(await p.ev("document.documentElement.outerHTML")).includes("wrong-phrase-1"));
    await shot(p, "login-wrong");
    await p.type("#password", PASS);
    await p.key("Enter");
    await p.until(`location.pathname + location.hash === "/#economy" && !!document.querySelector(".app .content")`);
    assert.ok(await signedIn(p, "Chan"));
    assert.deepEqual(p.errors, []);
    await p.close();
  });

  test("a form is sent once, however often the button is pressed, and a shown password is hidden before it leaves", async () => {
    const email = await member("Sovan");
    const p = await visit("/account/login");
    await p.type("#email", email);
    await p.type("#password", PASS);
    await p.click(".eye");
    await p.ev(`(() => { window.sent = 0; const f = document.querySelector(".sign"); f.addEventListener("submit", (e) => { if (!e.defaultPrevented) window.sent++; }); })()`);
    await p.s("Network.emulateNetworkConditions", { offline: false, latency: 1500, downloadThroughput: -1, uploadThroughput: -1 });
    const state = await p.ev(`(() => { const b = document.querySelector(".go"); b.click(); b.click(); b.form.requestSubmit(); return { sent: window.sent, busy: b.getAttribute("aria-busy"), text: b.innerText.trim(), turns: getComputedStyle(b.querySelector("i")).animationName, type: document.querySelector("#password").type }; })()`);
    assert.deepEqual(state, { sent: 1, busy: "true", text: "Signing in…", turns: "turn", type: "password" });
    await shot(p, "login-busy");
    await p.until(`!!document.querySelector(".app .content")`);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM audit_events a JOIN users u ON a.user = u.id WHERE u.email = ? AND a.action = 'login'").get(email).n, 1);
    await p.close();
  });

  test("the language changes in place: typed text stays, all words change, and the website keeps the choice", async () => {
    const p = await visit("/account/register");
    await p.type("#name", "Vanna");
    await p.type("#email", "wrong");
    await p.type("#password", "short");
    await p.type("#confirm", "x");
    await p.click(".lang summary");
    await p.click(".lang button", "ភាសាខ្មែរ");
    await p.until(`document.body.className === "km" && document.documentElement.lang === "km"`);
    assert.deepEqual(await p.ev(`[...document.querySelectorAll(".field input")].map((i) => i.value)`), ["Vanna", "wrong", "short", "x"]);
    assert.deepEqual(await p.ev(WHY), { email: "អ៊ីមែលមិនត្រឹមត្រូវ", password: "លេខសម្ងាត់ត្រូវមាន 10 ទៅ 128 តួ", confirm: "លេខសម្ងាត់មិនដូចគ្នាទេ" });
    const LATIN = `(document.querySelector("main").innerText + [...document.querySelectorAll(".field input")].map((i) => i.placeholder).join(" ")).match(/[A-Za-z]{2,}/g)`;
    assert.deepEqual(await p.ev(LATIN), ["Dlowfinancial", "MT5"].map((w) => w.replace("5", "")), "only the name and MT5 are not Khmer");
    assert.equal(await p.ev(`document.querySelector(".lang").open`), false);
    await p.open("/account/login");
    assert.equal(await p.ev(`document.querySelector("h1").innerText.trim()`), "សូមស្វាគមន៍ការត្រឡប់មកវិញ");
    assert.deepEqual(await p.ev(LATIN), ["Dlowfinancial", "MT", "Access", "code"]);
    await p.click(".back");
    await p.until(`!!document.querySelector(".app.kh .content")`);
    // The list closes with Escape and with a press beside it.
    await p.open("/account/login");
    await p.click(".lang summary");
    await p.key("Escape");
    assert.equal(await p.ev(`document.querySelector(".lang").open`), false);
    await p.click(".lang summary");
    await p.click(".lead");
    assert.equal(await p.ev(`document.querySelector(".lang").open`), false);
    assert.deepEqual(p.errors, []);
    await p.close();
  });

  test("without any script the pages still work, and the server says what is wrong", async () => {
    const p = await visit("/account/register");
    await p.s("Emulation.setScriptExecutionDisabled", { value: true });
    await p.open("/account/register?return_to=%2F%23news");
    assert.equal(await p.ev(`[...document.querySelectorAll(".eye")].filter((e) => e.getClientRects().length).length`), 0, "no button that does nothing");
    for (const [id, text] of [["name", "Rith"], ["email", "rith@example.test"], ["password", PASS], ["confirm", PASS + "x"]]) await p.type("#" + id, text);
    await p.click(".go");
    await p.until(`document.querySelector("#confirm")?.getAttribute("aria-invalid") === "true"`);
    assert.deepEqual(await p.ev(WHY), { confirm: "Passwords do not match" });
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM users WHERE email = 'rith@example.test'").get().n, 0);
    await p.open("/account/login?return_to=%2F%23news");
    await p.click(".lang summary");
    await p.click(".lang button", "ភាសាខ្មែរ");
    await p.until(`document.body.className === "km" && location.search === "?return_to=%2F%23news"`);
    await p.close();
  });

  test("forgotten password and confirming the address, with the links of the letters", async () => {
    const email = await member("Kosal");
    const p = await visit("/account/login");
    await p.click(".forgot a");
    await p.until(`location.pathname === "/account/forgot"`);
    await p.type('input[name="email"]', email);
    await p.click("main button");
    await p.until(`!!document.querySelector('.msg[role="status"]')`);
    await p.open("/account/reset?token=" + mail(email, "reset"));
    await p.type('input[name="password"]', "another-phrase-22");
    await p.click("main button");
    await p.until(`location.pathname === "/account" && !!document.querySelector(".ac-who")`);
    assert.equal((await post("/account/login", { email, password: PASS })).status, 401, "the old password is worthless");
    assert.equal((await post("/account/login", { email, password: "another-phrase-22" })).status, 303);
    const confirmed = () => db.prepare("SELECT email_verified AS v FROM users WHERE email = ?").get(email).v;
    assert.equal(confirmed(), null);
    await p.open("/account/verify?token=" + mail(email, "verify"));
    await p.click("main button");
    await p.until(`!!document.querySelector("h1.ok")`);
    assert.ok(confirmed() > 0);
    await p.close();
  });

  test("an earlier access code still opens the website and returns to the page before", async () => {
    const made = spawnSync(process.execPath, [path.join(ROOT, "scripts/pilot-user.mjs"), "add", "Early member"], { env: { ...process.env, ATC_DB_FILE: file, ATC_MT5_PILOTS_FILE: path.join(dir, "pilots.json") }, encoding: "utf8" });
    const code = /ATM-[A-Za-z0-9_-]{27}/.exec(made.stdout)?.[0];
    assert.ok(code, "an access code was made");
    const p = await visit("/account/login?return_to=%2F%23news");
    await p.click(".other a", "Use an earlier access code");
    await p.until(`!!document.querySelector('input[name="code"]')`);
    await p.type('input[name="code"]', code);
    await p.click("button.full");
    await p.until(`location.pathname + location.hash === "/#news" && !!document.querySelector(".app .content")`);
    await p.close();
  });

  test("the keyboard reaches everything in the order of the page", async () => {
    const p = await visit("/account/register");
    const seen = [];
    for (let i = 0; i < 11; i++) {
      await p.key("Tab");
      seen.push(await p.ev(`(() => { const e = document.activeElement, s = getComputedStyle(e); return (e.id || (e.className && String(e.className)) || e.tagName) + (s.outlineStyle === "none" && s.boxShadow === "none" ? " NO MARK" : ""); })()`));
    }
    assert.deepEqual(seen, ["name", "SUMMARY", "back", "name", "email", "password", "eye", "confirm", "eye", "go", "A"]);
    await p.close();
  });

  test("only the page's own script may run, and the other account pages have none", async () => {
    const rule = async (url) => (await fetch(BASE + url)).headers.get("content-security-policy");
    for (const url of ["/account/login", "/account/register"]) assert.match(await rule(url), /^default-src 'none'; script-src 'sha256-[A-Za-z0-9+/]{43}='; img-src 'self';.*form-action 'self';.*frame-ancestors 'none'$/);
    for (const url of ["/account/forgot", "/account/reset?token=x", "/admin/login", "/signin-with-chatgpt?code=1"]) assert.doesNotMatch(await rule(url), /script-src|unsafe-eval/);
    const r = await fetch(BASE + "/account/login?return_to=" + encodeURIComponent("/\t/evil.example"));
    assert.match(await r.text(), /class="back" href="\/"/, "the link back cannot leave this website");
    assert.equal(r.headers.get("cache-control"), "no-store");
  });

  test("the design: 44 to 56, all in view on a desktop, one column on phones, nothing cut off, in both languages and all themes", async () => {
    const LOOK = `(() => {
      const box = (s) => { const r = document.querySelector(s).getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height }; };
      const size = (s) => parseFloat(getComputedStyle(document.querySelector(s)).fontSize);
      const seen = [...document.querySelectorAll("main *")].filter((e) => e.getClientRects().length && !e.closest(".sr, .art, svg, .lang form"));
      const m = box("main"), room = box(".room"), tools = box(".lang summary");
      return { page: document.documentElement.scrollWidth - innerWidth, tall: document.documentElement.scrollHeight - innerHeight, main: m, room, name: box(".name"), tools, back: box(".back"), go: box(".go"),
        art: !!document.querySelector(".art").getClientRects().length, aside: document.querySelector("aside").getBoundingClientRect().width / m.w,
        sizes: { brand: size(".name"), h1: size("h1"), lead: size(".lead"), label: size("label"), input: size("input"), go: size(".go"), help: document.querySelector("small") ? size("small") : 13 },
        cut: seen.filter((e) => { const r = e.getBoundingClientRect(); return r.right > innerWidth + 1 || r.left < -1 || (e.matches("h1, p, label, a, button, summary, .lead") && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline"); }).map((e) => e.tagName + "." + e.className),
        small: seen.filter((e) => e.matches("button, a, summary, input") && e.getBoundingClientRect().height < 40).map((e) => e.className || e.tagName) };
    })()`;
    const bad = [];
    const check = (ok, what) => ok || bad.push(what);
    const jobs = ["login", "register"].flatMap((view) => ["en", "km"].flatMap((lang) => ["light", "midnight", "emerald"].map((theme) => [view, lang, theme])));
    const work = async () => {
      for (let job; (job = jobs.shift()); ) {
        const [view, lang, theme] = job;
        const p = await visit("/account/" + view, { lang, theme });
        for (const [w, h] of theme === "light" ? [[1920, 1080], [1440, 900], [1366, 650], [1024, 768], [820, 1180], [768, 1024], [440, 956], [430, 932], [414, 896], [393, 852], [390, 844], [375, 667], [360, 740], [320, 640]] : [[1440, 900], [390, 844], [320, 640]]) {
          await p.size(w, h);
          await p.until(`innerWidth === ${w}`);
          const v = await p.ev(LOOK), at = [view, lang, theme, w].join(" "), s = v.sizes;
          check(v.page <= 0, at + ": the page moves sideways");
          check(!v.cut.length, at + ": cut off " + v.cut);
          check(v.room.t >= v.tools.b - 1 && v.room.t >= v.back.b - 1, at + ": the heading touches the row above it");
          if (w > 760) {
            check(Math.abs(v.aside - 0.44) < 0.005 && v.art, at + ": 44 to 56, was " + v.aside);
            check(v.tall <= 0 && v.main.t >= 0 && v.main.b <= h, at + ": the whole form is in view, was " + v.main.t + " to " + v.main.b);
            check(Math.abs((v.main.t + v.main.b) / 2 - h / 2) < 2, at + ": in the middle");
          } else {
            check(!v.art, at + ": no artwork");
            check(v.name.b < v.room.t && v.name.r < v.tools.l, at + ": the brand stands above the form, clear of the language");
            check(s.input === 16 && s.go === 16 && s.label === 14 && s.brand >= 20 && s.brand <= 22 && s.help >= 12 && s.help <= 13 && s.h1 <= 26 && s.h1 >= (w < 346 ? 21 : 24), at + ": sizes " + JSON.stringify(s)); // under 16 an iPhone would zoom into the fields
            check(v.room.l >= 16 && v.room.r <= w - 16 && v.go.h === 48, at + ": the card keeps clear of the edges, and the button is 48 high");
            check(!v.small.length, at + ": too small for a thumb: " + v.small);
          }
          if (w >= 1024 && lang === "en") check(s.brand >= 20 && s.brand <= 23 && s.h1 >= 26 && s.h1 <= 28 && s.lead >= 28 && s.lead <= 32 && s.label === 14 && s.input >= 14 && s.input <= 16 && s.go >= 14 && s.go <= 16 && s.help >= 12 && s.help <= 13, at + ": sizes " + JSON.stringify(s));
          if ((theme === "light" && [1440, 820, 390].includes(w)) || theme === "midnight") await shot(p, [view, w, lang, theme].join("-"));
        }
        await p.close();
      }
    };
    await Promise.all([work(), work(), work()]);
    assert.deepEqual(bad, []);
  });

  test("phones follow the theme of the website: the same places and sizes in each, other colours, kept after signing out and a refresh", async () => {
    // Where everything is, and the colours that carry the design.
    const SEEN = `(() => {
      const css = (s, k, part) => getComputedStyle(document.querySelector(s), part)[k];
      const places = [...document.querySelectorAll("main *")].filter((e) => e.getClientRects().length && !e.closest("svg")).map((e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return [e.tagName, r.x, r.y, r.width, r.height, s.fontSize, s.fontWeight, s.borderRadius].join(" "); });
      return { places, theme: document.documentElement.dataset.theme, scheme: css("html", "colorScheme"), bar: document.querySelector('meta[name="theme-color"]').content,
        colors: { page: css("body", "backgroundColor"), text: css("h1", "color"), note: css(".note", "color"), field: css("#email", "backgroundColor"), edge: css("#email", "borderTopColor"), go: css(".go", "backgroundColor"), link: css(".other a", "color"), brand: css(".name span span", "color") } };
    })()`;
    const LIGHT = { page: "rgb(233, 242, 250)", text: "rgb(16, 36, 59)", note: "rgb(100, 116, 139)", field: "rgb(248, 250, 252)", edge: "rgb(203, 216, 229)", go: "rgb(0, 82, 255)", link: "rgb(0, 82, 255)", brand: "rgb(0, 135, 127)" };
    const DARK = { page: "rgb(6, 24, 39)", text: "rgb(255, 255, 255)", note: "rgb(176, 192, 207)", field: "rgb(6, 24, 39)", edge: "rgb(70, 100, 125)", go: "rgb(0, 82, 255)", link: "rgb(0, 217, 208)", brand: "rgb(45, 212, 191)" };
    for (const view of ["login", "register"]) {
      const seen = {};
      for (const theme of ["light", "midnight", "emerald"]) {
        const p = await visit("/account/" + view, { theme, width: 390, height: 844 });
        await p.ev("document.activeElement.blur()");
        await sleep(250);
        seen[theme] = await p.ev(SEEN);
        assert.equal(seen[theme].theme, theme);
        await p.close();
      }
      assert.deepEqual([seen.light.colors, seen.light.scheme, seen.light.bar], [LIGHT, "light", "#e9f2fa"]);
      assert.deepEqual([seen.midnight.colors, seen.midnight.scheme, seen.midnight.bar], [DARK, "dark", "#061827"]);
      assert.equal(seen.emerald.scheme, "dark");
      for (const theme of ["midnight", "emerald"]) assert.deepEqual(seen[theme].places, seen.light.places, view + ": nothing moves in " + theme);
    }
    // The theme is in the first bytes of the page, so there is nothing to correct after the first picture. No choice, or a strange one: light.
    const first = async (theme) => /<html[^>]*data-theme="(\w+)"/.exec(await (await fetch(BASE + "/account/login", { headers: theme ? { Cookie: "atc_theme=" + theme } : {} })).text())[1];
    assert.deepEqual([await first("midnight"), await first("emerald"), await first("light"), await first(""), await first("constructor")], ["midnight", "emerald", "light", "light", "light"]);
    // Chosen on the website, by a person who signs out afterwards.
    const email = await member("Theary");
    const p = await visit("/account/login", { width: 390, height: 844 });
    await p.type("#email", email);
    await p.type("#password", PASS);
    await p.key("Enter");
    await p.until(`!!document.querySelector(".app .content")`);
    const now = () => p.ev("document.documentElement.dataset.theme");
    for (const [name, theme] of [["Midnight Blue", "midnight"], ["Light", "light"], ["Midnight Blue", "midnight"]]) {
      await p.open("/#settings");
      await p.click(".themeChoice", name);
      await p.until(`document.cookie.includes("atc_theme=${theme}")`);
      if (await signedIn(p, "Theary")) {
        await p.click('form[action="/account/logout"] button');
        await p.until(`fetch("/api/account").then((r) => r.json()).then((j) => !j.person)`);
      }
      await p.open("/account/login");
      assert.equal(await now(), theme, "after signing out");
      await p.open("/account/login");
      assert.equal(await now(), theme, "after a refresh");
      await p.click(".other a", "Create an account");
      await p.until(`location.pathname === "/account/register"`);
      assert.equal(await now(), theme, "on the other page");
    }
    assert.deepEqual(p.errors, []);
    await p.close();
  });

  test("a phone's keyboard over the lower half of the screen: the field that is typed in, its name and its message stay in view", async () => {
    const bad = [];
    for (const [view, lang] of [["login", "en"], ["register", "en"], ["register", "km"]]) {
      const p = await visit("/account/" + view, { lang, theme: "midnight", width: 375, height: 330 });
      for (const id of await p.ev(`[...document.querySelectorAll(".field input")].map((i) => i.id)`)) {
        await p.ev("scrollTo(0, 0)");
        await p.type("#" + id, "x");
        await p.key("Enter"); // the messages come, and the cursor goes to the first field that is wrong
        await p.ev(`document.getElementById("${id}").focus()`);
        await sleep(250);
        const r = await p.ev(`(() => { const f = document.getElementById("${id}").closest(".field"); return [f.querySelector("label").getBoundingClientRect().top, f.getBoundingClientRect().bottom, innerHeight]; })()`);
        if (r[0] < 0 || r[1] > r[2]) bad.push([view, lang, id, r].join(" "));
      }
      await p.ev(`document.querySelector(".other a").scrollIntoView()`);
      if (await p.ev(`document.querySelector(".other a").getBoundingClientRect().bottom > innerHeight + 1`)) bad.push(view + ": the end of the page cannot be reached");
      await p.close();
    }
    assert.deepEqual(bad, []);
  });
});
