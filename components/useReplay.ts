"use client";
import { useCallback, useSyncExternalStore } from "react";
import type { Replay, ReplayState } from "@/lib/replay";

/** What `pick` reads from a replay, new whenever that changes. null: there is no replay. */
export function useReplay<V>(replay: Replay | null, pick: (s: ReplayState) => V): V | null {
  const watch = useCallback((changed: () => void) => replay?.watch(changed) ?? (() => {}), [replay]);
  return useSyncExternalStore(watch, () => (replay ? pick(replay.state) : null));
}
