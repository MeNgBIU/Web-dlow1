// Attempt limits kept in memory (one server process). A restart clears them.
const KEY = Symbol.for("angkor.limits");
const hits: Map<string, number[]> = ((globalThis as any)[KEY] ??= new Map());

/** Is this key over its limit? A call that is under the limit also counts as one event. */
export function limited(key: string, max: number, windowMs: number) {
  const t = Date.now();
  if (hits.size > 5000) for (const [k, v] of hits) if (t - v[v.length - 1] > 36e5) hits.delete(k);
  const list = (hits.get(key) || []).filter((x) => t - x < windowMs);
  const full = list.length >= max;
  if (!full) list.push(t);
  hits.set(key, list);
  return full;
}
export const clearLimit = (key: string) => hits.delete(key);

/** The address the proxy in front of this site reports. The site itself listens on 127.0.0.1 only. */
export const clientIp = (req: Request) => (req.headers.get("x-forwarded-for") || "").split(",").pop()!.trim() || "local";
