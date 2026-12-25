"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { cleanLook, DEFAULT_LOOK, type Look } from "@/lib/chartLook";
import { load, save } from "@/lib/data";
import type { ChartOptions } from "@/lib/chartEngine";
import { cleanDesk, type Desk } from "@/lib/desk";
import { isTf } from "@/lib/market/candles";
import { cleanPrefs, DEFAULT_PREFS, type Prefs } from "@/lib/toolPrefs";

/** One thing that is kept for a person. `field` is its name in the browser and in the answers of `/api/market/<field>`. */
type Kind<V> = {
  field: string;
  first: V;
  clean: (saved: unknown) => V;
  here?: (saved: unknown, who: string) => V; // reads what this browser has, when that is more than the record
  adopt?: (theirs: V) => V; // the last word before the record of the account is taken over
  alone?: boolean; // another tab keeps its own until it is loaded again
};
type Saved = { unsent?: boolean; [field: string]: unknown };
const LOOK: Kind<Look> = {
  field: "look",
  first: DEFAULT_LOOK,
  // `options.grid` is the only setting of this kind that there was before.
  clean: (saved) => cleanLook(saved, load<{ grid?: boolean }>("options", {})?.grid !== false),
};
const TOOLS: Kind<Prefs> = { field: "tools", first: DEFAULT_PREFS, clean: cleanPrefs };

/**
 * The chart workspace. Before there was one, the symbol, the timeframe and the options of the chart were kept in this browser for whoever used
 * it. They are still written, so the other chart sources and an older version of the website find them, and `deskOwner` says whose they are:
 * they are read again for that person only.
 */
export const wished: { sym: string | null } = { sym: null }; // a symbol that was chosen on another page, and that the chart in use has to show
const oldDesk = () => ({ sym: load<unknown>("sym", undefined), tf: load<unknown>("nativeTf", undefined), opts: load<unknown>("options", undefined) });
function active(d: Desk, patch: { sym?: unknown; tf?: unknown; opts?: unknown }): Desk {
  const known = { ...(patch.sym !== undefined && { sym: patch.sym }), ...(isTf(patch.tf) && { tf: patch.tf }), ...(patch.opts ? { opts: patch.opts } : {}) };
  return cleanDesk({ ...d, charts: d.charts.map((c, i) => (i === d.active ? { ...c, ...known } : c)) });
}
const wish = (d: Desk) => (wished.sym ? active(d, { sym: wished.sym }) : d);
export const deskKind = (): Kind<Desk> => ({
  field: "desk",
  first: active(cleanDesk(null), oldDesk()),
  clean: cleanDesk,
  here: (saved, who) => {
    const owner = load<string | null>("deskOwner", null);
    if (!saved) return wish(owner === null || owner === "guest" || owner === who ? active(cleanDesk(null), oldDesk()) : cleanDesk(null));
    return wish(owner === null || owner === who ? active(cleanDesk(saved), oldDesk()) : cleanDesk(saved));
  },
  adopt: wish,
  alone: true,
});
/** The options of a chart in their older place. What only the last ones had must not stay beside these; `grid` is of the look, and stays. */
export function keepOptions(opts: ChartOptions) {
  const { whole: _, lengths: __, ...was } = load<Partial<ChartOptions>>("options", {});
  save("options", { ...was, ...opts });
}
/** What the older places say about the chart in use. */
export function writeOldDesk(d: Desk, who: string | null) {
  const c = d.charts[d.active];
  save("nativeTf", c.tf);
  keepOptions(c.opts);
  if (who) save("deskOwner", who);
}

/**
 * A choice of the person of this workspace: kept in this browser under their opaque name, and in the account of someone who is signed in.
 * A guest's stays in this browser. Until the website has said who it is, everything is as usual.
 */
export function useKept<V>({ field, first, clean, here, adopt, alone }: Kind<V>, workspace: string | null): [V, (next: V) => void] {
  const path = "/api/market/" + field;
  const mineOf = useCallback(
    (who: string) => {
      const saved = load<Saved>(field + ":" + who, {})?.[field];
      return here ? here(saved, who) : clean(saved);
    },
    [field, clean, here],
  );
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
    const kept = load<Saved>(key, {})?.[field];
    // Something was chosen outside of the record since: it belongs to it. A record of an older version that only reads differently now is no
    // choice: sent as one, it would replace what the person has chosen on another device since.
    if (here && kept && JSON.stringify(clean(kept)) !== JSON.stringify(mine)) save(key, { [field]: mine, ...(workspace !== "guest" && { unsent: true }) });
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
        const theirs = adopt ? adopt(clean(j[field])) : clean(j[field]);
        setValue(theirs);
        save(key, { [field]: theirs });
      })
      .catch(() => {});
    return () => {
      gone = true;
    };
  }, [workspace, send, field, path, first, clean, mineOf, here, adopt]);

  useEffect(() => {
    // Another tab of the same person.
    const other = (e: StorageEvent) => !alone && e.key === `atc:${field}:${who.current}` && e.newValue && setValue(mineOf(who.current!));
    window.addEventListener("storage", other);
    window.addEventListener("pagehide", send);
    return () => {
      window.removeEventListener("storage", other);
      window.removeEventListener("pagehide", send);
      send();
    };
  }, [send, field, mineOf, alone]);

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
