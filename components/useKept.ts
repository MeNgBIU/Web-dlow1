"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { cleanLook, DEFAULT_LOOK, type Look } from "@/lib/chartLook";
import { load, save } from "@/lib/data";
import { cleanPrefs, DEFAULT_PREFS, type Prefs } from "@/lib/toolPrefs";

/** One thing that is kept for a person. `field` is its name in the browser and in the answers of `/api/market/<field>`. */
type Kind<V> = { field: string; first: V; clean: (saved: unknown) => V };
type Saved = { unsent?: boolean; [field: string]: unknown };
const LOOK: Kind<Look> = {
  field: "look",
  first: DEFAULT_LOOK,
  // `options.grid` is the only setting of this kind that there was before.
  clean: (saved) => cleanLook(saved, load<{ grid?: boolean }>("options", {})?.grid !== false),
};
const TOOLS: Kind<Prefs> = { field: "tools", first: DEFAULT_PREFS, clean: cleanPrefs };

/**
 * A choice of the person of this workspace: kept in this browser under their opaque name, and in the account of someone who is signed in.
 * A guest's stays in this browser. Until the website has said who it is, everything is as usual.
 */
function useKept<V>({ field, first, clean }: Kind<V>, workspace: string | null): [V, (next: V) => void] {
  const path = "/api/market/" + field;
  const mineOf = useCallback((who: string) => clean(load<Saved>(field + ":" + who, {})?.[field]), [field, clean]);
  const [value, setValue] = useState<V>(() => (workspace ? mineOf(workspace) : first));
  const who = useRef(workspace);
  const waiting = useRef<{ workspace: string; value: V } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const send = useCallback(() => {
    clearTimeout(timer.current);
    const next = waiting.current;
    waiting.current = null;
    if (!next) return;
    const key = field + ":" + next.workspace;
    const body = JSON.stringify({ workspace: next.workspace, [field]: next.value });
    // One after the other, so quick changes cannot overtake each other. What could not be sent is sent on the next visit.
    queue.current = queue.current.then(() =>
      fetch(path, { method: "PUT", headers: { "Content-Type": "application/json", "X-Angkor": field }, body, keepalive: body.length < 6e4 }).then(
        (r) => r.ok && JSON.stringify(load<Saved>(key, {})[field]) === JSON.stringify(next.value) && save(key, { [field]: next.value }),
        () => {},
      ),
    );
  }, [field, path]);

  useEffect(() => {
    who.current = workspace;
    if (!workspace) return setValue(first);
    const key = field + ":" + workspace;
    const mine = mineOf(workspace);
    setValue(mine);
    if (workspace === "guest") return;
    if (load<Saved>(key, {})?.unsent) {
      waiting.current = { workspace, value: mine };
      return send();
    }
    let gone = false;
    fetch(path, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (gone || !j?.[field] || j.workspace !== workspace || load<Saved>(key, {})?.unsent) return; // changed here meanwhile
        const theirs = clean(j[field]);
        setValue(theirs);
        save(key, { [field]: theirs });
      })
      .catch(() => {});
    return () => {
      gone = true;
    };
  }, [workspace, send, field, path, first, clean, mineOf]);

  useEffect(() => {
    // Another tab of the same person.
    const other = (e: StorageEvent) => e.key === `atc:${field}:${who.current}` && e.newValue && setValue(mineOf(who.current!));
    window.addEventListener("storage", other);
    window.addEventListener("pagehide", send);
    return () => {
      window.removeEventListener("storage", other);
      window.removeEventListener("pagehide", send);
      send();
    };
  }, [send, field, mineOf]);

  const change = useCallback(
    (next: V) => {
      setValue(next);
      const workspace = who.current;
      if (!workspace) return;
      const account = workspace !== "guest";
      save(field + ":" + workspace, { [field]: next, ...(account && { unsent: true }) });
      if (!account) return;
      waiting.current = { workspace, value: next };
      clearTimeout(timer.current);
      timer.current = setTimeout(send, 500);
    },
    [send, field],
  );
  return [value, change];
}

/** How the chart looks. */
export const useLook = (workspace: string | null) => useKept(LOOK, workspace);
/** How the drawing tools are liked: starred ones, templates, magnet, cursor. */
export const usePrefs = (workspace: string | null) => useKept(TOOLS, workspace);
