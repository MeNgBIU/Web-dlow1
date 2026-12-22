"use client";
import { useCallback, useEffect, useRef } from "react";
import { Drawings, keyOf, type Old, type Scope } from "@/lib/drawings";

/** Whose candles are on a chart: the source and the broker's exact symbol. `old`: where earlier versions kept the drawings of them. */
export type Place = { source: string; symbol: string; old?: Old };
/** The drawings of each symbol seen here. They live on while a chart is made anew for another timeframe or setting, and charts beside each other share them. */
export function useBoards(workspace: string | null) {
  const all = useRef(new Map<string, Drawings>());
  const person = useRef(workspace);
  person.current = workspace;
  useEffect(() => {
    const other = (e: StorageEvent) => e.key && all.current.get(e.key)?.reload();
    window.addEventListener("storage", other);
    return () => window.removeEventListener("storage", other);
  }, []);
  return useCallback(({ old, ...where }: Place): Drawings => {
    const scope: Scope = { workspace: person.current ?? "?", ...where };
    const key = keyOf(scope);
    let found = all.current.get(key);
    if (!found && !person.current) all.current.set(key, (found = new Drawings())); // in memory until the owner is known
    if (!found) {
      let store: Storage | null = null;
      try {
        store = localStorage;
      } catch {}
      all.current.set(key, (found = new Drawings(scope, store, old)));
      if (found.refused) console.warn(`${found.refused} older drawings of ${where.symbol} could not be converted. Their records were left as they are.`);
    }
    return found;
  }, []);
}
