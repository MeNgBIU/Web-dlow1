"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { cleanLook, DEFAULT_LOOK, type Look } from "@/lib/chartLook";
import { load, save } from "@/lib/data";

const PATH = "/api/market/look";
type Kept = { look?: unknown; unsent?: boolean };
/** What this browser has for the person. `options.grid` is the only setting of this kind that there was before. */
const kept = (who: string) => cleanLook(load<Kept>("look:" + who, {})?.look, load<{ grid?: boolean }>("options", {})?.grid !== false);

/**
 * The look of the chart for the person of this workspace: kept in this browser under their opaque name, and in the account of someone
 * who is signed in. A guest's stays in this browser. Until the website has said who it is, the chart has its usual look.
 */
export function useLook(workspace: string | null): [Look, (next: Look) => void] {
  const [look, setLook] = useState<Look>(() => (workspace ? kept(workspace) : DEFAULT_LOOK));
  const who = useRef(workspace);
  const waiting = useRef<{ workspace: string; look: Look } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const send = useCallback(() => {
    clearTimeout(timer.current);
    const body = waiting.current;
    waiting.current = null;
    if (!body) return;
    const key = "look:" + body.workspace;
    // One after the other, so quick changes cannot overtake each other. What could not be sent is sent on the next visit.
    queue.current = queue.current.then(() =>
      fetch(PATH, { method: "PUT", headers: { "Content-Type": "application/json", "X-Angkor": "look" }, body: JSON.stringify(body), keepalive: true }).then(
        (r) => r.ok && JSON.stringify(load<Kept>(key, {}).look) === JSON.stringify(body.look) && save(key, { look: body.look }),
        () => {},
      ),
    );
  }, []);

  useEffect(() => {
    who.current = workspace;
    if (!workspace) return setLook(DEFAULT_LOOK);
    const key = "look:" + workspace;
    const mine = kept(workspace);
    setLook(mine);
    if (workspace === "guest") return;
    if (load<Kept>(key, {})?.unsent) {
      waiting.current = { workspace, look: mine };
      return send();
    }
    let gone = false;
    fetch(PATH, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (gone || !j?.look || j.workspace !== workspace || load<Kept>(key, {})?.unsent) return; // changed here meanwhile
        const theirs = cleanLook(j.look);
        setLook(theirs);
        save(key, { look: theirs });
      })
      .catch(() => {});
    return () => {
      gone = true;
    };
  }, [workspace, send]);

  useEffect(() => {
    // Another tab of the same person.
    const other = (e: StorageEvent) => e.key === "atc:look:" + who.current && e.newValue && setLook(cleanLook(load<Kept>("look:" + who.current, {})?.look));
    window.addEventListener("storage", other);
    window.addEventListener("pagehide", send);
    return () => {
      window.removeEventListener("storage", other);
      window.removeEventListener("pagehide", send);
      send();
    };
  }, [send]);

  const change = useCallback(
    (next: Look) => {
      setLook(next);
      const workspace = who.current;
      if (!workspace) return;
      const account = workspace !== "guest";
      save("look:" + workspace, { look: next, ...(account && { unsent: true }) });
      if (!account) return;
      waiting.current = { workspace, look: next };
      clearTimeout(timer.current);
      timer.current = setTimeout(send, 500);
    },
    [send],
  );
  return [look, change];
}
