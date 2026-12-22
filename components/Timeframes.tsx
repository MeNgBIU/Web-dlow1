"use client";
import { Star } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { load, save } from "@/lib/data";
import { MAIN_TIMEFRAMES, ordered, TIMEFRAMES, type Tf } from "@/lib/market/candles";
import type { T } from "./ui";

const PATH = "/api/market/timeframes";
/** Where the last choice of stars is. "failed": the server did not take it, so it is only in this browser. */
export type Kept = "account" | "guest" | "failed";

/** "M5" in words: 5 minutes, ៥ នាទី. */
export function frameName(tf: Tf, t: T) {
  if (tf === "MN1") return t("1 ខែ", "1 month");
  const n = tf.slice(1);
  const [km, en] = ({ M: ["នាទី", "minute"], H: ["ម៉ោង", "hour"], D: ["ថ្ងៃ", "day"], W: ["សប្ដាហ៍", "week"] } as Record<string, [string, string]>)[tf[0]];
  return n + " " + t(km, n === "1" ? en : en + "s");
}

/**
 * The starred timeframes of the signed-in person. The server keeps them; this browser keeps a copy, so the toolbar does not
 * jump while the page loads. A guest has only this browser.
 */
export function useFavorites(on: boolean): [Tf[], (next: Tf[]) => void, Kept] {
  const [list, setList] = useState<Tf[]>(MAIN_TIMEFRAMES);
  const [kept, setKept] = useState<Kept>("account");
  const guest = useRef(false);
  const touched = useRef(false);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  useEffect(() => {
    if (!on) return;
    const here = load<unknown>("timeframes", null);
    if (Array.isArray(here)) setList(ordered(here));
    fetch(PATH, { cache: "no-store" })
      .then((r) => {
        guest.current = r.status === 401;
        if (guest.current) setKept("guest");
        return r.ok ? r.json() : null;
      })
      .then((j) => {
        if (!j || touched.current) return;
        const mine = Array.isArray(j.favorites) ? ordered(j.favorites) : MAIN_TIMEFRAMES; // not the choice of who used this browser before
        setList(mine);
        save("timeframes", mine);
      })
      .catch(() => {});
  }, [on]);
  const change = useCallback((next: Tf[]) => {
    touched.current = true;
    const favorites = ordered(next);
    setList(favorites);
    save("timeframes", favorites);
    if (guest.current) return;
    // One after the other, so quick clicks cannot overtake each other.
    queue.current = queue.current.then(() =>
      fetch(PATH, { method: "PUT", headers: { "Content-Type": "application/json", "X-Angkor": "timeframes" }, body: JSON.stringify({ favorites }), keepalive: true }).then(
        (r) => setKept(r.ok ? "account" : r.status === 401 ? "guest" : "failed"),
        () => setKept("failed"),
      ),
    );
  }, []);
  return [list, change, kept];
}

/** Shows as many timeframe buttons as the toolbar has room for. The one in use is always shown. */
export function useFit() {
  const bar = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<HTMLDivElement | null>(null); // the toolbar can come and go: of several charts only the one in use has it
  const put = useCallback((el: HTMLDivElement | null) => {
    bar.current = el;
    setBox(el);
  }, []);
  const fit = useCallback(() => {
    const el = bar.current;
    const space = el?.querySelector<HTMLElement>(".grow");
    const box = el?.querySelector<HTMLElement>(".times");
    if (!el || !space || !box) return;
    const all = [...box.querySelectorAll<HTMLElement>(".opt, .chosen")];
    for (const b of all) b.hidden = false;
    const gap = parseFloat(getComputedStyle(box).columnGap) || 0;
    const widths = all.map((b) => b.getBoundingClientRect().width + gap);
    for (const b of all) b.hidden = true;
    let room = space.getBoundingClientRect().width; // what is left beside the other buttons
    const now = all.findIndex((b) => b.classList.contains("chosen"));
    if (now >= 0) room -= widths[now];
    let full = false;
    all.forEach((b, i) => {
      if (i !== now && !full) {
        full = widths[i] > room;
        if (!full) room -= widths[i];
      }
      b.hidden = i !== now && full;
    });
  }, []);
  useEffect(() => {
    if (!box) return;
    const o = new ResizeObserver(fit);
    o.observe(box);
    document.fonts?.ready.then(fit);
    return () => o.disconnect();
  }, [fit, box]);
  useEffect(fit); // the starred timeframes, the one in use or the language may have changed
  return put;
}

/** All timeframes of MT5 in groups, each with a star that puts it on the toolbar. */
export function TimeframeList({ t, now, favorites, change, choose, offered, kept }: { t: T; now: Tf; favorites: Tf[]; change: (next: Tf[]) => void; choose: (tf: Tf) => void; offered: Tf[] | null; kept: Kept }) {
  const missing = offered ? TIMEFRAMES.filter((tf) => !offered.includes(tf)) : [];
  const group = (title: string, letter: string) => (
    <section key={letter}>
      <h3>{title}</h3>
      <div className="set">
        {TIMEFRAMES.filter((tf) => tf.replace(/\d+/, "") === letter).map((tf) => {
          const starred = favorites.includes(tf);
          const name = frameName(tf, t);
          return (
            <div key={tf} className={"frame" + (tf === now ? " now" : "")}>
              <button className="pickframe" title={name} aria-label={tf + ", " + name} aria-current={tf === now || undefined} disabled={missing.includes(tf)} onClick={() => choose(tf)}>
                {tf}
              </button>
              <button
                className="starframe"
                aria-pressed={starred}
                aria-label={tf + ": " + t("បង្ហាញលើរបារឧបករណ៍", "show on the toolbar")}
                title={starred ? t("ដកពីរបារឧបករណ៍", "Remove from the toolbar") : t("ដាក់លើរបារឧបករណ៍", "Add to the toolbar")}
                onClick={() => change(starred ? favorites.filter((x) => x !== tf) : [...favorites, tf])}
              >
                <Star fill={starred ? "currentColor" : "none"} />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
  return (
    <div className="frames">
      {group(t("នាទី", "Minutes"), "M")}
      {group(t("ម៉ោង", "Hours"), "H")}
      <div className="last">
        {group(t("ថ្ងៃ", "Days"), "D")}
        {group(t("សប្ដាហ៍", "Weeks"), "W")}
        {group(t("ខែ", "Months"), "MN")}
      </div>
      {missing.length > 0 && (
        <p className="muted" role="note">
          {t("Timeframe ពណ៌ប្រផេះត្រូវការធ្វើបច្ចុប្បន្នភាពកម្មវិធី Market Data នៅ VPS ជាមុនសិន។", "The grey timeframes need the update of the market data program on the VPS first.")}
        </p>
      )}
      <div className="framesfoot">
        <small role="status">
          {kept === "guest"
            ? t("ផ្កាយ ★ បង្ហាញលើរបារឧបករណ៍ ហើយរក្សាទុកក្នុង Browser នេះ។", "★ shows it on the toolbar. Kept in this browser.")
            : kept === "failed"
            ? t("មិនទាន់រក្សាទុកក្នុងគណនីទេ។ វានៅក្នុង Browser នេះប៉ុណ្ណោះ។", "Not saved to your account yet. It is only in this browser.")
            : t("ផ្កាយ ★ បង្ហាញលើរបារឧបករណ៍ ហើយរក្សាទុកក្នុងគណនីរបស់អ្នក។", "★ shows it on the toolbar. Saved to your account.")}
        </small>
        <button className="btn-flat" onClick={() => change(MAIN_TIMEFRAMES)}>
          {t("កំណត់ដើមវិញ", "Reset")}
        </button>
      </div>
    </div>
  );
}
