// Brings the drawings of a member to their account and back. The browser keeps its own copy, so drawing never waits for the network: what
// could not be sent is sent later, also after a reload. A finished step is sent once, about a second later; moving the pointer sends nothing.
import type { Drawings, Pull } from "./drawings.ts";

const PATH = "/api/market/drawings";
const WAIT = 1200;
const LOOK = 6e4; // how often a page that is open asks for changes of another device
const MANY = 100;
/** saved: the account has everything. waiting: it will. off: these drawings are only in this browser. full: the account has no room. */
export type SyncState = "saved" | "waiting" | "off" | "full";

const running = new WeakMap<Drawings, { shows: Set<(s: SyncState) => void>; last: SyncState; stop: () => void }>();
/** The same for charts that show the same drawings side by side: they are sent once, and it goes on until the last chart is gone. */
export function shareSync(store: Drawings, show: (s: SyncState) => void): () => void {
  let r = running.get(store);
  if (r) {
    r.shows.add(show);
    show(r.last);
  } else {
    const mine = (r = { shows: new Set([show]), last: "off" as SyncState, stop: () => {} });
    running.set(store, mine);
    mine.stop = syncDrawings(store, (s) => {
      mine.last = s;
      for (const f of mine.shows) f(s);
    });
  }
  const mine = r;
  return () => {
    mine.shows.delete(show);
    if (mine.shows.size) return;
    running.delete(store);
    mine.stop();
  };
}

export function syncDrawings(store: Drawings, show: (s: SyncState) => void = () => {}): () => void {
  const home = store.home;
  if (!home) {
    show("off");
    return () => {};
  }
  const { workspace, source, symbol } = home;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let busy = false;
  let over = false;
  let failed = 0;
  const later = (ms: number) => {
    clearTimeout(timer);
    if (!over) timer = setTimeout(go, ms);
  };
  async function go(last = false) {
    clearTimeout(timer);
    if (over || busy) return;
    busy = true;
    let next = document.hidden ? 0 : LOOK;
    try {
      const { since, changes: all } = store.pending();
      const changes = all.slice(0, MANY);
      const body = JSON.stringify({ workspace, source, symbol, since, changes });
      const r = changes.length
        ? await fetch(PATH, { method: "PUT", headers: { "Content-Type": "application/json", "X-Angkor": "drawings" }, body, keepalive: last && body.length < 6e4 })
        : await fetch(`${PATH}?${new URLSearchParams({ source, symbol, since: String(since) })}`, { cache: "no-store" });
      if (r.ok) {
        const answer = (await r.json()) as Pull & { workspace: string };
        if (answer.workspace !== workspace) return stop(); // another person has signed in
        failed = 0;
        store.accept(changes, answer); // also when the chart shows another symbol by now
        if (over) return;
        const left = store.pending().changes.length;
        show(left ? "waiting" : "saved");
        if (left) next = all.length > MANY ? 300 : WAIT;
      } else if ([401, 403, 409].includes(r.status)) {
        show("off");
        return stop();
      } else {
        show(r.status === 413 ? "full" : "waiting");
        next = r.status === 413 ? 0 : Math.min(LOOK, 3000 * 2 ** failed++);
      }
    } catch {
      show("waiting"); // no network: the drawings are safe in this browser
      next = Math.min(LOOK, 3000 * 2 ** failed++);
    } finally {
      busy = false;
      if (next) later(next);
    }
  }
  const back = () => !document.hidden && later(50);
  const leave = () => store.pending().changes.length && go(true);
  function stop() {
    over = true;
    clearTimeout(timer);
    store.onDirty = () => {};
    document.removeEventListener("visibilitychange", back);
    window.removeEventListener("online", back);
    window.removeEventListener("pagehide", leave);
  }
  store.onDirty = () => {
    show("waiting");
    later(WAIT);
  };
  document.addEventListener("visibilitychange", back);
  window.addEventListener("online", back);
  window.addEventListener("pagehide", leave);
  show(store.pending().changes.length ? "waiting" : "saved");
  later(0);
  return () => {
    if (!over) leave();
    stop();
  };
}
