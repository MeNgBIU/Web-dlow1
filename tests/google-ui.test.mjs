// Google's button on the sign-in and register pages in a real browser: production build, its own temporary database, invented people.
// Google is SIMULATED: a small stand-in for its script is given to the page under Google's own address, so the page's real rules
// (Content-Security-Policy) decide whether it may run. No request leaves this PC, and passing is no proof of a sign-in with the real Google.
// Run: npm run build && npm run test:google-ui      Pictures too: ATC_SHOTS=<folder> npm run test:google-ui
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { after, before, describe, test } from "node:test";
import { chrome, launch, sleep } from "./browser.mjs";
import { CLIENT, fakeGoogle } from "./google-fixture.ts";

const ROOT = path.resolve(import.meta.dirname, "..");
const PORT = String(await new Promise((ok) => { const s = createServer().listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => ok(port)); }); }));
const BASE = "http://127.0.0.1:" + PORT;
const PASS = "a-long-test-phrase-9";
const SHOTS = process.env.ATC_SHOTS;
const dir = mkdtempSync(path.join(tmpdir(), "atc-google-ui-"));
const file = path.join(dir, "test.db");
const google = fakeGoogle(dir);
const skip = chrome ? false : "Chrome or Edge is not installed (set ATC_CHROME)";
let site, browser, db;
let logs = "";

before(async () => {
  if (skip) return;
  site = spawn(process.execPath, [path.join(ROOT, "node_modules/next/dist/bin/next"), "start", "-p", PORT, "-H", "127.0.0.1"], {
    cwd: ROOT,
    env: { ...process.env, ...google.env, ATC_DB_FILE: file, ATC_LOCAL_AUTH: "0", ATC_PILOT_AUTH: "1", ATC_ACCOUNTS: "1", ATC_MAIL_OUTBOX: path.join(dir, "outbox"), ATC_SESSION_SECRET: "test-secret-".padEnd(40, "x"), ATC_MT5_SELFHOST: "", ATC_MT5_PUBLIC_ORIGIN: "", ATC_MARKET_DIR: path.join(dir, "market"), ATC_METAAPI_ENABLED: "", ATC_ECON_OFFLINE: "1" },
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

// Stands in for https://accounts.google.com/gsi/client: keeps what the page asked for, and draws a button of the same size. Like the real one,
// it takes the words of the button from its own address (hl) and not from `locale` (seen with the real one on 2026-12-25).
const WORDS = { en: "Continue with Google (SIMULATED)", km: "បន្តដោយប្រើ Google (SIMULATED)" };
const standIn = (lang) => `window.gis ??= { set: [], drawn: [] };
window.google = { accounts: { id: {
  initialize: (o) => gis.set.push(o),
  renderButton: (box, o) => { gis.drawn.push(o); const b = document.createElement("button"); b.type = "button"; b.className = "stand-in"; b.textContent = ${JSON.stringify(WORDS[lang])}; b.style.cssText = "width:" + o.width + "px;height:40px;border:1px solid #747775;border-radius:4px;background:#fff;font:14px sans-serif"; b.onclick = () => { gis.pressed = true; }; box.append(b); },
} } };`;
const SCRIPT = "https://accounts.google.com/gsi/client?hl=";
const fromGoogle = (u) => (u.startsWith(SCRIPT) && WORDS[u.slice(SCRIPT.length)] ? { type: "text/javascript", body: standIn(u.slice(SCRIPT.length)) } : null);
let people = 0;
async function visit(url, { lang = "en", theme = "light", outside = fromGoogle, ...rest } = {}) {
  const asked = [];
  const p = await browser.page(BASE, { ...rest, hash: null, outside: (u) => (asked.push(u), outside(u)) });
  await p.s("Network.setExtraHTTPHeaders", { headers: { "X-Forwarded-For": "10.4.0." + ++people } });
  await p.s("Page.addScriptToEvaluateOnNewDocument", { source: `window.refused = []; addEventListener("securitypolicyviolation", (e) => refused.push(e.violatedDirective + " " + e.blockedURI));` });
  for (const [name, value] of [["atc_lang", lang], ["atc_theme", theme]]) await p.s("Network.setCookie", { name, value, url: BASE });
  await p.open(url);
  await p.ev("document.fonts.ready.then(() => 1)");
  return Object.assign(p, { asked });
}
/** The person presses the button, chooses an account in Google's window, and Google hands a token to the page. */
async function choose(p, person, options) {
  await p.click(".stand-in");
  assert.ok(await p.ev("gis.pressed"));
  const credential = google.token(person, await p.ev("gis.set.at(-1).nonce"), options);
  await p.ev(`void gis.set.at(-1).callback({ credential: ${JSON.stringify(credential)}, select_by: "btn" })`);
  return credential;
}
const shot = async (p, name) => {
  if (!SHOTS) return;
  mkdirSync(SHOTS, { recursive: true });
  await sleep(250);
  writeFileSync(path.join(SHOTS, name + ".jpg"), Buffer.from((await p.s("Page.captureScreenshot", { format: "jpeg", quality: 88 })).data, "base64"));
};
const post = (url, fields) => fetch(BASE + url, { method: "POST", redirect: "manual", headers: { Origin: BASE, "X-Forwarded-For": "10.5.0." + ++people, "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(fields) });
const me = (p) => p.ev(`fetch("/api/account").then((r) => r.json())`);

describe("Continue with Google", { skip, concurrency: 4 }, () => {
  test("a new person: Google's button in popup mode with this page's nonce, one press, signed in on the page before", async () => {
    const p = await visit("/account/register?return_to=%2F%23brokers");
    await p.until(`!!document.querySelector(".stand-in")`);
    const { set, drawn } = await p.ev("({ set: gis.set.map(({ callback, ...o }) => o), drawn: gis.drawn })");
    assert.deepEqual(set, [{ client_id: CLIENT, nonce: await p.ev(`document.querySelector(".google").dataset.nonce`), ux_mode: "popup", context: "signup", auto_select: false }], "set up once, and nothing beyond who the person is was asked for");
    assert.deepEqual(drawn, [{ type: "standard", theme: "outline", size: "large", text: "continue_with", shape: "rectangular", logo_alignment: "center", width: 400, locale: "en" }]);
    assert.deepEqual(p.asked, [SCRIPT + "en"], "the only address outside this website");
    assert.ok(!(await p.ev("document.cookie")).includes("atc_google"), "no script can read the value behind the nonce");
    await p.ev(`window.sent = 0; HTMLFormElement.prototype.submit = ((real) => function () { sent++; return real.call(this); })(HTMLFormElement.prototype.submit)`);
    await p.s("Network.emulateNetworkConditions", { offline: false, latency: 900, downloadThroughput: -1, uploadThroughput: -1 });
    const credential = await choose(p, { sub: "91", email: "lina.test@gmail.com", name: "Lina" });
    const busy = await p.ev(`(() => { gis.set[0].callback({ credential: "again" }); document.querySelector(".go").click(); return { sent, busy: document.querySelector(".google").getAttribute("aria-busy"), text: document.querySelector(".google .busy").innerText.trim(), button: !!document.querySelector(".stand-in").getClientRects().length, kept: document.querySelector('[name="credential"]').value }; })()`);
    assert.deepEqual(busy, { sent: 1, busy: "true", text: "Signing in…", button: false, kept: "" }, "sent once, and the token does not stay in the page");
    await shot(p, "google-busy");
    await p.until(`location.pathname + location.hash === "/#brokers" && !!document.querySelector(".app .content")`);
    assert.deepEqual([(await me(p)).person.name, (await me(p)).account.verified], ["Lina", true]);
    assert.ok(!(await p.ev("JSON.stringify([{ ...localStorage }, { ...sessionStorage }, document.cookie, location.href])")).includes(credential.slice(0, 60)));
    assert.deepEqual(p.errors, []);
    // My account: there is no password to change, and it says how to get one.
    await p.open("/account");
    await p.until(`!!document.querySelector(".ac-who")`);
    assert.equal(await p.ev(`document.querySelectorAll('input[type="password"]').length`), 0);
    assert.match(await p.ev(`document.querySelector(".ac-page").innerText`), /You sign in with Google\. This account has no password yet\./);
    await shot(p, "account-google-only");
    // Out, and in again as the same person.
    await p.click(".ac-outs button", "Sign out");
    await p.until(`location.pathname === "/" && !!document.querySelector(".app .content")`);
    assert.equal((await me(p)).error, "sign-in required");
    await p.open("/account/login");
    await p.until(`!!document.querySelector(".stand-in")`);
    assert.equal(await p.ev("gis.set[0].context"), "signin");
    await choose(p, { sub: "91", email: "lina.test@gmail.com", name: "Lina" });
    await p.until(`location.pathname === "/" && !!document.querySelector(".app .content")`);
    assert.equal((await me(p)).person.name, "Lina");
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM users WHERE email = 'lina.test@gmail.com'").get().n, 1);
    // A reload and a new tab of the same browser are still signed in.
    await p.open("/");
    const second = await browser.page(BASE, { beside: p, hash: null });
    await second.open("/");
    assert.deepEqual([(await me(p)).person.name, (await me(second)).person.name], ["Lina", "Lina"]);
    await p.close();
  });

  test("an account with a password: the page asks for it once, in the same design, and then connects", async () => {
    await post("/account/register", { email: "mony.test@gmail.com", name: "Mony", password: PASS, confirm: PASS });
    const p = await visit("/account/login?return_to=%2F%23economy");
    await p.until(`!!document.querySelector(".stand-in")`);
    await choose(p, { sub: "92", email: "mony.test@gmail.com", name: "Mony G." });
    await p.until(`location.pathname === "/account/google" && !!document.querySelector("#password")`);
    assert.equal(await p.ev(`document.querySelector("h1").innerText.trim()`), "Connect your Google account");
    assert.match(await p.ev(`document.querySelector(".ask").innerText`), /mony\.test@gmail\.com already has an account here/);
    assert.equal(await p.ev(`!!document.querySelector(".google")`), false);
    const names = (await p.s("Network.getCookies", { urls: [BASE + "/account/google"] })).cookies.map((c) => c.name);
    assert.ok(names.includes("atc_google_ask") && !names.includes("atc_session"), "Google alone did not open it");
    await shot(p, "link");
    await p.click(".go");
    assert.equal(await p.ev(`document.querySelector(".why").innerText.trim()`), "Please enter your password.");
    await p.type("#password", "wrong-phrase-1");
    await p.key("Enter");
    await p.until(`document.querySelector("#password")?.getAttribute("aria-invalid") === "true"`);
    assert.equal(await p.ev(`document.querySelector(".why").innerText.trim()`), "The password is not correct.");
    await p.until(`document.activeElement.id === "password"`);
    await shot(p, "link-wrong");
    await p.type("#password", PASS);
    await p.click(".go");
    await p.until(`location.pathname + location.hash === "/#economy" && !!document.querySelector(".app .content")`);
    assert.deepEqual([(await me(p)).person.name, (await me(p)).account.google], ["Mony", "also"]);
    await p.open("/account");
    await p.until(`!!document.querySelector(".ac-who")`);
    assert.equal(await p.ev(`document.querySelectorAll('input[type="password"]').length`), 2, "the password can still be changed");
    assert.match(await p.ev(`document.querySelector(".ac-page").innerText`), /Google is connected too/);
    assert.deepEqual(p.errors, []);
    await p.close();
  });

  test("a refused token: the reason stands above the form, and the next press works with a new nonce", async () => {
    const p = await visit("/account/login?return_to=%2F%23news");
    await p.until(`!!document.querySelector(".stand-in")`);
    const first = await p.ev("gis.set[0].nonce");
    await choose(p, { sub: "93", email: "nita.test@gmail.com", name: "Nita" }, { claims: { exp: Math.floor(Date.now() / 1000) - 5 } });
    await p.until(`document.querySelector('.room > .msg[role="alert"]')?.innerText === "Google sign-in did not work. Please try again."`);
    await p.until(`!!document.querySelector(".stand-in")`);
    assert.notEqual(await p.ev("gis.set[0].nonce"), first);
    await shot(p, "google-refused");
    await choose(p, { sub: "93", email: "nita.test@gmail.com", name: "Nita" });
    await p.until(`location.pathname + location.hash === "/#news" && !!document.querySelector(".app .content")`);
    await p.close();
  });

  test("Google cannot be loaded, or does not work: a clear message in both languages, and the password works", async () => {
    await post("/account/register", { email: "oun@example.test", name: "Oun", password: PASS, confirm: PASS });
    const p = await visit("/account/login", { outside: () => null });
    await p.until(`!document.querySelector(".google .msg").hidden`);
    assert.equal(await p.ev(`document.querySelector(".google .msg").innerText`), "Google sign-in is not available right now. Please use your email and password.");
    assert.equal(await p.ev(`document.querySelector(".gbox").getClientRects().length`), 0);
    await shot(p, "google-away");
    await p.click(".lang summary");
    await p.click(".lang button", "ភាសាខ្មែរ");
    assert.equal(await p.ev(`document.querySelector(".google .msg").innerText`), "ឥឡូវនេះមិនអាចចូលដោយ Google បានទេ។ សូមប្រើអ៊ីមែល និងលេខសម្ងាត់");
    await p.type("#email", "oun@example.test");
    await p.type("#password", PASS);
    await p.key("Enter");
    await p.until(`!!document.querySelector(".app .content")`);
    assert.equal((await me(p)).person.name, "Oun");
    await p.close();
    // Its script comes but is empty (a blocker), and one that never comes at all.
    const q = await visit("/account/register", { outside: () => ({ type: "text/javascript", body: "" }) });
    await q.until(`!document.querySelector(".google .msg").hidden`);
    await q.close();
    const r = await browser.page(BASE, { hash: null, outside: () => new Promise(() => {}) });
    await r.s("Page.navigate", { url: BASE + "/account/login" });
    await r.until(`document.querySelector(".google") && !document.querySelector(".google").hidden`);
    assert.equal(await r.ev(`document.querySelector(".google .msg").hidden`), true, "it waits first");
    await r.until(`!document.querySelector(".google .msg").hidden`, 15000);
    await r.close();
  });

  test("the rules of the page: Google's script may run, nobody else's; without scripts there is no dead button", async () => {
    const p = await visit("/account/login", { outside: (u) => fromGoogle(u) ?? { type: "text/javascript", body: "window.evil = true" } });
    await p.until(`!!document.querySelector(".stand-in")`);
    assert.deepEqual(await p.ev("refused"), []);
    await p.ev(`for (const src of ["https://evil.example/x.js", "https://accounts.google.com/other.js", "https://apis.google.com/js/api.js"]) document.head.append(Object.assign(document.createElement("script"), { src }))`);
    await p.ev(`document.body.append(Object.assign(document.createElement("script"), { textContent: "window.evil = true" }))`);
    await p.ev(`fetch("https://evil.example/").catch(() => 0)`);
    await p.until("refused.length >= 5");
    assert.equal(await p.ev("window.evil"), undefined);
    await p.s("Emulation.setScriptExecutionDisabled", { value: true });
    await p.open("/account/login");
    assert.equal(await p.ev(`document.querySelector(".google").getClientRects().length`), 0);
    assert.ok(await p.ev(`document.querySelector(".go").getClientRects().length`));
    await p.close();
  });

  test("another language: the button is drawn again in it, and typed text stays", async () => {
    const p = await visit("/account/register");
    await p.until(`!!document.querySelector(".stand-in")`);
    await p.type("#name", "Vanna");
    await p.type("#password", PASS);
    await p.click(".lang summary");
    await p.click(".lang button", "ភាសាខ្មែរ");
    await p.until("gis.drawn.length === 2");
    assert.deepEqual(await p.ev(`[gis.drawn.map((d) => d.locale), gis.set.length, document.querySelectorAll(".stand-in").length, document.querySelector("#name").value, document.querySelector("#password").value, document.querySelector(".or").innerText.trim()]`), [["en", "km"], 2, 1, "Vanna", PASS, "ឬ"]);
    assert.deepEqual([await p.ev(`document.querySelector(".stand-in").textContent`), p.asked], [WORDS.km, [SCRIPT + "en", SCRIPT + "km"]], "the script came again for the other language");
    assert.equal(await p.ev("new Set(gis.set.map((s) => s.nonce)).size"), 1);
    // The new button works: this browser's token signs the person in.
    await choose(p, { sub: "97", email: "vanna.test@gmail.com", name: "Vanna" });
    await p.until(`location.pathname === "/" && !!document.querySelector(".app .content")`);
    assert.equal((await me(p)).person.name, "Vanna");
    await p.close();
  });

  test("the words of the button are those of the page, also after quick changes and when Google cannot be reached for the second language", async () => {
    const words = (p) => p.ev(`[...document.querySelectorAll(".stand-in")].map((b) => b.textContent)`);
    for (const lang of ["en", "km"]) {
      const p = await visit("/account/login", { lang });
      await p.until(`!!document.querySelector(".stand-in")`);
      assert.deepEqual([await words(p), p.asked], [[WORDS[lang]], [SCRIPT + lang]]);
      await p.close();
    }
    // Khmer and back before the first of the two scripts is here: the last choice stays, whichever arrives first.
    const slow = await visit("/account/login", { outside: (u) => (u === SCRIPT + "km" ? sleep(700).then(() => fromGoogle(u)) : fromGoogle(u)) });
    await slow.until(`!!document.querySelector(".stand-in")`);
    await slow.ev(`for (const l of ["km", "en"]) document.querySelector('.lang button[value="' + l + '"]').click()`);
    await slow.until("gis.set.length === 2");
    await sleep(900);
    assert.deepEqual([await words(slow), await slow.ev("document.documentElement.lang")], [[WORDS.en], "en"]);
    await slow.close();
    const away = await visit("/account/login", { outside: (u) => (u === SCRIPT + "km" ? null : fromGoogle(u)) });
    await away.until(`!!document.querySelector(".stand-in")`);
    await away.ev(`document.querySelector('.lang button[value="km"]').click()`);
    await sleep(500);
    assert.deepEqual([await words(away), await away.ev(`document.querySelector(".google .msg").hidden`)], [[WORDS.en], true], "the button that was there stays and works");
    await away.close();
  });

  test("the design stays: all in view on a desktop, the button as wide as the fields, nothing cut off, in both languages and all themes", async () => {
    const LOOK = `(() => {
      const box = (s) => { const r = document.querySelector(s).getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height }; };
      const seen = [...document.querySelectorAll("main *")].filter((e) => e.getClientRects().length && !e.closest(".sr, .art, svg, .lang form"));
      return { page: document.documentElement.scrollWidth - innerWidth, tall: document.documentElement.scrollHeight - innerHeight, main: box("main"), field: box(".box"), go: box(".go"), or: box(".or"), google: box(".stand-in"), other: box(".other"), aside: document.querySelector("aside").getBoundingClientRect().width / box("main").w,
        theme: gis.drawn.at(-1).theme, inputs: box("input:not([type=hidden])").h,
        cut: seen.filter((e) => { const r = e.getBoundingClientRect(); return r.right > innerWidth + 1 || r.left < -1; }).map((e) => e.tagName + "." + e.className) };
    })()`;
    const bad = [];
    const check = (ok, what) => ok || bad.push(what);
    const jobs = ["login", "register"].flatMap((view) => ["en", "km"].flatMap((lang) => ["light", "midnight", "emerald"].map((theme) => [view, lang, theme])));
    const work = async () => {
      for (let job; (job = jobs.shift()); ) {
        const [view, lang, theme] = job;
        const p = await visit("/account/" + view, { lang, theme });
        await p.until(`!!document.querySelector(".stand-in")`);
        for (const [w, h] of theme === "light" ? [[1920, 1080], [1440, 900], [1440, 800], [1366, 650], [1024, 768], [820, 1180], [768, 1024], [440, 956], [430, 932], [414, 896], [393, 852], [390, 844], [375, 667], [360, 740], [320, 640]] : [[1440, 900], [390, 844], [320, 640]]) {
          await p.size(w, h);
          await p.until(`innerWidth === ${w} && Math.abs(document.querySelector(".stand-in").offsetWidth - Math.min(400, document.querySelector(".box").offsetWidth)) < 2`, 5000).catch(() => {});
          const v = await p.ev(LOOK), at = [view, lang, theme, w, h].join(" ");
          check(v.page <= 0 && !v.cut.length, at + ": moves sideways or is cut off " + v.cut);
          check(Math.abs(v.google.w - Math.min(400, v.field.w)) < 2, at + `: the button is ${v.google.w} wide, the fields ${v.field.w}`);
          check(v.go.b < v.or.t && v.or.b < v.google.t && v.google.b < v.other.t, at + ": the order is form, or, Google, the other page");
          check(v.inputs >= 40, at + ": the fields stay easy to press");
          check(v.theme === "outline", at + ": Google's button is white in every theme, was " + v.theme);
          if (w > 760) {
            check(v.tall <= 0 && v.main.t >= 0 && v.main.b <= h, at + `: the whole form is in view, was ${v.main.t} to ${v.main.b}`);
            check(Math.abs(v.aside - 0.44) < 0.005, at + ": 44 to 56");
          }
        }
        await p.close();
      }
    };
    await Promise.all([work(), work(), work()]);
    assert.deepEqual(bad, []);
  });

  test("the page that asks for the password: in view, both languages, desktop and phones", async () => {
    await post("/account/register", { email: "a.rather.long.address.for.a.small.phone@gmail.com", name: "Phally", password: PASS, confirm: PASS });
    const bad = [];
    for (const [lang, theme] of [["en", "light"], ["km", "midnight"]]) {
      const p = await visit("/account/login", { lang, theme });
      await p.until(`!!document.querySelector(".stand-in")`);
      await choose(p, { sub: "94", email: "a.rather.long.address.for.a.small.phone@gmail.com", name: "Phally" });
      await p.until(`location.pathname === "/account/google" && !!document.querySelector("#password")`);
      for (const [w, h] of [[1440, 900], [1366, 650], [820, 1180], [390, 844], [320, 640]]) {
        await p.size(w, h);
        await p.until(`innerWidth === ${w}`);
        const v = await p.ev(`({ page: document.documentElement.scrollWidth - innerWidth, tall: document.documentElement.scrollHeight - innerHeight, cut: [...document.querySelectorAll(".room *")].filter((e) => e.getClientRects().length && !e.closest(".sr, svg") && e.getBoundingClientRect().right > innerWidth + 1).length })`);
        if (v.page > 0 || v.cut || (w > 760 && v.tall > 0)) bad.push([lang, w, JSON.stringify(v)].join(" "));
        await shot(p, `link-${w}-${lang}-${theme}`);
      }
      await p.close();
    }
    assert.deepEqual(bad, []);
  });
});
