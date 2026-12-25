// A small headless Chrome driver for the UI tests (no dependency). It uses its own temporary profile, never yours.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PLACES = [process.env.ATC_CHROME, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"];
export const chrome = PLACES.find((p) => p && existsSync(p));
const CODES = { Enter: 13, Escape: 27, Tab: 9 };

/** `more`: further switches for Chrome, for example to give a name another address. */
export async function launch(more = []) {
  const dir = mkdtempSync(path.join(tmpdir(), "atc-ui-"));
  const child = spawn(chrome, ["--headless=new", "--remote-debugging-port=0", "--user-data-dir=" + dir, "--no-first-run", "--no-default-browser-check", "--hide-scrollbars", "--mute-audio", ...more, "about:blank"], { stdio: "ignore" });
  const gone = new Promise((r) => child.once("exit", r));
  const file = path.join(dir, "DevToolsActivePort");
  let address = [];
  for (let i = 0; i < 150 && address.length < 2; i++) {
    await sleep(100);
    if (existsSync(file)) address = readFileSync(file, "utf8").trim().split("\n");
  }
  const ws = new WebSocket(`ws://127.0.0.1:${address[0]}${address[1]}`);
  await new Promise((ok, no) => ((ws.onopen = ok), (ws.onerror = no)));
  let count = 0;
  const waiting = new Map();
  const listeners = new Map();
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (!d.id) return listeners.get(d.sessionId)?.(d);
    const [ok, no] = waiting.get(d.id);
    waiting.delete(d.id);
    d.error ? no(Error(d.error.message)) : ok(d.result);
  };
  const send = (method, params = {}, sessionId) =>
    new Promise((ok, no) => {
      waiting.set(++count, [ok, no]);
      ws.send(JSON.stringify({ id: count, method, params, sessionId }));
    });

  /** A page in its own private context, or a second tab `beside` another page. `errors` collects uncaught errors and console errors.
   *  `outside(url)` stands in for the internet: it gives { type, body } for an address of another website, or null when that cannot be reached;
   *  a promise answers later, or never. */
  async function page(base, { width = 1440, height = 900, cookie = "", hash = "", lang = "en", theme = "light", beside = null, outside = null } = {}) {
    const { browserContextId } = beside ? { browserContextId: beside.context } : await send("Target.createBrowserContext");
    const { targetId } = await send("Target.createTarget", { url: "about:blank", browserContextId });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    const s = (method, params) => send(method, params, sessionId);
    const errors = [];
    let film = null; // frames of a recording, while one runs
    listeners.set(sessionId, ({ method, params }) => {
      if (method === "Page.screencastFrame" && film) {
        film.push({ data: params.data, t: params.metadata.timestamp });
        s("Page.screencastFrameAck", { sessionId: params.sessionId }).catch(() => {});
      }
      if (method === "Fetch.requestPaused") {
        const { requestId, request } = params;
        const own = request.url.startsWith(base) || /^(data|blob):/.test(request.url);
        Promise.resolve(own || outside(request.url))
          .then((a) => (own ? s("Fetch.continueRequest", { requestId }) : a ? s("Fetch.fulfillRequest", { requestId, responseCode: 200, responseHeaders: [{ name: "Content-Type", value: a.type }], body: Buffer.from(a.body).toString("base64") }) : s("Fetch.failRequest", { requestId, errorReason: "InternetDisconnected" })))
          .catch(() => {}); // the page went away in the meantime
      }
      if (method === "Runtime.exceptionThrown") errors.push(params.exceptionDetails.exception?.description || params.exceptionDetails.text);
      if (method === "Runtime.consoleAPICalled" && params.type === "error") errors.push(params.args.map((a) => a.value || a.description).join(" "));
    });
    await Promise.all([s("Page.enable"), s("Runtime.enable"), s("Network.enable"), outside && s("Fetch.enable", { patterns: [{ urlPattern: "*" }] })]);
    const size = (w, h = height) => s("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
    await size(width);
    for (const pair of cookie ? [cookie] : []) await s("Network.setCookie", { name: pair.slice(0, pair.indexOf("=")), value: pair.slice(pair.indexOf("=") + 1), url: base });
    // The first visit of this page has a language and a theme; a later choice on the page itself is kept.
    await s("Page.addScriptToEvaluateOnNewDocument", {
      source: `try{if(!localStorage.getItem("atc:khmer")){localStorage.setItem("atc:khmer","${lang === "km"}");localStorage.setItem("atc:appearance",'"${theme}"')}}catch{}`,
    });
    const ev = async (expression) => {
      const r = await s("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true, userGesture: true });
      if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    };
    const until = async (expression, ms = 20000) => {
      for (const end = Date.now() + ms; ; await sleep(50)) {
        const v = await ev(expression).catch(() => null);
        if (v) return v;
        if (Date.now() > end) throw Error(`timed out: ${expression}\npage: ${await ev("location.href + ' ' + document.body.innerText.slice(0, 600)")}`);
      }
    };
    const open = async (url) => {
      await s("Page.navigate", { url: base + url });
      await until("document.readyState === 'complete' && !!document.querySelector('.content, body > main')");
    };
    /** The first visible element that matches, and (when given) has this text or label. */
    const find = (selector, text) =>
      `[...document.querySelectorAll(${JSON.stringify(selector)})].find((e) => e.getClientRects().length${text ? ` && (e.textContent.trim() + " | " + (e.getAttribute("aria-label") || "")).includes(${JSON.stringify(text)})` : ""})`;
    /** Waits until the element has stopped moving (a sheet that is still sliding in, a smooth scroll). */
    const still = async (selector, text) => {
      for (let i = 0, last = ""; i < 60; i++, await sleep(40)) {
        const busy = await ev(`document.getAnimations().some((a) => a.playState === "running" && a.effect.getComputedTiming().endTime < 5000)`);
        const now = await ev(`JSON.stringify(${find(selector, text)}?.getBoundingClientRect() || "")`);
        if (now === last && !busy) return;
        last = now;
      }
      throw Error("never stops moving: " + selector);
    };
    /** A real mouse press in the middle of the element, so something lying on top of it is found out. */
    const click = async (selector, text) => {
      const e = find(selector, text);
      await until(`!!${e} && !${e}.disabled`);
      await ev(`${e}.scrollIntoView({ block: "center", inline: "center", behavior: "instant" })`);
      await still(selector, text);
      const { x, y, hit, by } = await ev(`(() => { const e = ${e}, r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, on = document.elementFromPoint(x, y); return { x, y, hit: !!on && (e.contains(on) || on.contains(e)), by: on ? on.tagName + "." + on.getAttribute("class") : "nothing, outside the screen at " + [x, y] } })()`);
      if (!hit) throw Error(`covered: ${selector} ${text || ""} by ${by}`);
      for (const type of ["mousePressed", "mouseReleased"]) await s("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 });
    };
    const type = async (selector, text) => {
      await until(`!!${find(selector)}`);
      await ev(`(() => { const e = ${find(selector)}; e.focus(); e.select?.() })()`);
      await s("Input.insertText", { text });
    };
    const key = async (name) => {
      const p = { key: name, code: name, windowsVirtualKeyCode: CODES[name], ...(name === "Enter" ? { text: "\r" } : {}) };
      await s("Input.dispatchKeyEvent", { type: "keyDown", ...p });
      await s("Input.dispatchKeyEvent", { type: "keyUp", ...p });
    };
    if (hash !== null) await open("/" + (hash && "#" + hash));
    /** A recording of the screen for a short video (opt-in: only a test that calls it records). The function it gives stops it and returns the frames. */
    const record = async () => {
      film = [];
      await s("Page.startScreencast", { format: "jpeg", quality: 80 });
      return async () => {
        await s("Page.stopScreencast");
        const frames = film;
        film = null;
        return frames;
      };
    };
    return { context: browserContextId, record, ev, until, open, find, still, click, type, key, size, errors, s, close: () => send("Target.disposeBrowserContext", { browserContextId }).catch(() => {}) };
  }
  const close = async () => {
    await send("Browser.close").catch(() => {});
    await gone;
    try {
      rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    } catch {} // Windows can hold a profile file a little longer; it is in the temporary folder
  };
  return { page, close, send };
}
