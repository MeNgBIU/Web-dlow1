"use client";
import { DEFAULT_SYNC, LAYOUTS, SYNCS, type Desk, type Layout } from "@/lib/desk";
import { Modal, type T } from "./ui";

/** A small picture of a layout: one frame for each chart. */
export function LayoutIcon({ layout, size = 20 }: { layout: Layout; size?: number }) {
  const { cols, rows, spots } = LAYOUTS[layout];
  const [w, h, gap] = [20 / cols, 16 / rows, 1.6];
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} aria-hidden="true">
      {spots.map(([c, r, wide, high]) => (
        <rect key={c + "," + r} x={2 + c * w + gap / 2} y={4 + r * h + gap / 2} width={wide * w - gap} height={high * h - gap} rx={1.4} />
      ))}
    </svg>
  );
}
const NAMES: Record<Layout, [km: string, en: string]> = {
  "1": ["ក្រាហ្វមួយ", "One chart"],
  "2c": ["ពីរ ទន្ទឹមគ្នា", "Two side by side"],
  "2r": ["ពីរ លើក្រោម", "Two stacked"],
  "3": ["បី", "Three charts"],
  "4": ["បួន (2×2)", "Four (2×2)"],
  "6": ["ប្រាំមួយ (3×2)", "Six (3×2)"],
};

/** How many charts stand beside each other, and what they do together. */
export function LayoutMenu({ t, desk, now, choices, choose, sync, replaySync, close }: { t: T; desk: Desk; now: Layout; choices: Layout[]; choose: (l: Layout) => void; sync: (what: keyof typeof DEFAULT_SYNC, on: boolean) => void; replaySync: (on: boolean) => void; close: () => void }) {
  const words: Record<keyof typeof DEFAULT_SYNC, [string, string?]> = {
    symbol: [t("គូ (Symbol)", "Symbol")],
    tf: ["Timeframe"],
    cross: [t("ទ្រនិច", "Crosshair")],
    time: [t("ថ្ងៃ និងម៉ោង", "Date and time"), t("គែមស្ដាំនៃក្រាហ្វទាំងអស់នៅពេលតែមួយ", "The right edges of all charts at the same moment")],
    drawings: [t("គំនូរ", "Drawings"), t("តែរវាងក្រាហ្វដែលមានគូដូចគ្នា", "Only between charts of the same symbol")],
  };
  const row = (id: string, [name, more]: [string, string?], on: boolean, change: (on: boolean) => void) => (
    <label key={id} className="check" data-sync={id}>
      <span>
        {name}
        {more && <small>{more}</small>}
      </span>
      <input type="checkbox" checked={on} onChange={() => change(!on)} />
    </label>
  );
  return (
    <Modal title={t("ប្លង់ក្រាហ្វ", "Chart layout")} close={close}>
      <div className="layouts" role="group" aria-label={t("ចំនួនក្រាហ្វ", "Number of charts")}>
        {choices.map((l) => (
          <button key={l} type="button" data-layout={l} className={l === now ? "chosen" : ""} aria-pressed={l === now} onClick={() => choose(l)}>
            <LayoutIcon layout={l} size={38} />
            <span>{t(...NAMES[l])}</span>
          </button>
        ))}
      </div>
      <h3 className="studygroup">{t("ធ្វើជាមួយគ្នា រវាងក្រាហ្វ", "Together on all charts")}</h3>
      {SYNCS.map((k) => row(k, words[k], desk.sync[k], (on) => sync(k, on)))}
      {row("replay", [t("នាឡិកា Bar Replay", "Bar Replay clock")], desk.replay.sync, replaySync)}
    </Modal>
  );
}
