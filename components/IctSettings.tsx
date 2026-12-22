"use client";
// The settings of "Dlow ICT Liquidity & FVG". Every change is on the chart at once; they are kept with the person's tool settings
// (in the account of a member, in this browser for a guest).
import { BookmarkPlus, RotateCcw, Trash2 } from "lucide-react";
import { useState } from "react";
import { cleanIct, ICT_DEFAULTS, type IctResult, type IctSettings } from "@/lib/ict";
import type { Prefs } from "@/lib/toolPrefs";
import { Segments } from "./Parts";
import { Colors, DASHES, dashName, Line, Opacity } from "./StyleParts";
import { Modal, type T } from "./ui";

export const ICT_NAME = "Dlow ICT Liquidity & FVG";

export function IctSettingsDialog({ t, who, prefs, setPrefs, frames, found, close }: { t: T; who: string; prefs: Prefs; setPrefs: (p: Prefs) => void; frames: string[]; found: IctResult | null; close: () => void }) {
  const s = prefs.ict.s;
  const set = (patch: Partial<IctSettings>) => setPrefs({ ...prefs, ict: { ...prefs.ict, s: cleanIct({ ...s, ...patch }) } });
  const [tab, setTab] = useState<"inputs" | "style" | "shown" | "general">("inputs");
  const [name, setName] = useState("");
  /** `flip`: the box is ticked when the setting is off (a "Hide …" setting shown as "Show …"). */
  const check = (label: string, key: keyof IctSettings, flip = false, off = false) => (
    <label className="setrow">
      <span>{label}</span>
      <input type="checkbox" checked={flip ? !s[key] : !!s[key]} disabled={off} onChange={(e) => set({ [key]: flip ? !e.target.checked : e.target.checked })} />
    </label>
  );
  /** A whole number or a decimal; what is out of range is brought inside it when it is kept. */
  const number = (label: string, key: keyof IctSettings, step = 1, off = false) => (
    <label className="setrow">
      <span>{label}</span>
      <input
        type="number"
        inputMode="decimal"
        step={step}
        key={key + ":" + String(s[key])}
        defaultValue={String(s[key])}
        disabled={off}
        aria-label={label}
        onBlur={(e) => e.target.value !== "" && Number.isFinite(+e.target.value) && set({ [key]: +e.target.value })}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      />
    </label>
  );
  const saved = prefs.ict.presets;
  const tabs = [
    ["inputs", t("ការបញ្ចូល", "Inputs")],
    ["style", t("រចនាប័ទ្ម", "Style")],
    ["shown", t("ការបង្ហាញ", "Visibility")],
    ["general", t("ទូទៅ", "General")],
  ] as const;
  return (
    <Modal side="right" title={ICT_NAME} close={close}>
      <div className="settabs">
        <Segments label={t("ផ្នែក", "Section")} value={tab} change={setTab} choices={tabs} />
      </div>
      {tab === "inputs" && (
        <div className="setlist ictset">
          <h3>{t("Liquidity", "Liquidity")}</h3>
          {check(t("បង្ហាញ Buy-side Liquidity (BSL)", "Show buy-side liquidity (BSL)"), "bsl")}
          {check(t("បង្ហាញ Sell-side Liquidity (SSL)", "Show sell-side liquidity (SSL)"), "ssl")}
          {number(t("ទៀនខាងឆ្វេងនៃ Swing", "Swing: candles on the left"), "left")}
          {number(t("ទៀនខាងស្ដាំនៃ Swing", "Swing: candles on the right"), "right")}
          {check(t("រក Equal Highs / Lows", "Equal highs and lows"), "equal")}
          <div className="setrow">
            <span>{t("គម្លាតអនុញ្ញាត", "Tolerance")}</span>
            <input type="number" step={0.1} min={0} key={"tol:" + s.tol} defaultValue={s.tol} disabled={!s.equal} aria-label={t("គម្លាតអនុញ្ញាត", "Tolerance")} onBlur={(e) => e.target.value !== "" && set({ tol: +e.target.value })} />
            <select aria-label={t("ឯកតានៃគម្លាត", "Tolerance unit")} value={s.tolUnit} disabled={!s.equal} onChange={(e) => set({ tolUnit: e.target.value as IctSettings["tolUnit"] })}>
              <option value="ticks">{t("Tick", "ticks")}</option>
              <option value="atr">ATR</option>
            </select>
          </div>
          <div className="setrow">
            <span>{t("Liquidity ត្រូវបានយក នៅពេល", "Liquidity is taken when")}</span>
            <Segments
              label={t("Liquidity ត្រូវបានយក នៅពេល", "Liquidity is taken when")}
              value={s.consume}
              change={(consume) => set({ consume })}
              choices={[["touch", t("ប៉ះ (≥)", "Reached (≥)")], ["breach", t("ហួស (>)", "Beyond (>)")]]}
            />
          </div>
          <hr />
          <h3>Fair Value Gap</h3>
          {check(t("បង្ហាញ FVG ឡើង", "Show bullish FVG"), "bull")}
          {check(t("បង្ហាញ FVG ចុះ", "Show bearish FVG"), "bear")}
          <div className="setrow">
            <span>{t("ទំហំតូចបំផុត", "Minimum size")}</span>
            <input type="number" step={0.1} min={0} key={"min:" + s.min} defaultValue={s.min} disabled={s.minUnit === "off"} aria-label={t("ទំហំតូចបំផុត", "Minimum size")} onBlur={(e) => e.target.value !== "" && set({ min: +e.target.value })} />
            <select aria-label={t("ឯកតានៃទំហំតូចបំផុត", "Minimum size unit")} value={s.minUnit} onChange={(e) => set({ minUnit: e.target.value as IctSettings["minUnit"] })}>
              <option value="off">{t("បិទ", "Off")}</option>
              <option value="ticks">{t("Tick", "ticks")}</option>
              <option value="atr">ATR</option>
            </select>
          </div>
          {check(t("តម្រូវ Displacement (តួទៀនកណ្ដាល)", "Displacement (body of the middle candle)"), "disp")}
          {number(t("Displacement តិចបំផុត (ATR)", "Least displacement (ATR)"), "dispAtr", 0.1, !s.disp)}
          {number(t("ប្រវែង ATR", "ATR length"), "atrLength")}
          <div className="setrow">
            <span>{t("FVG ត្រូវបានបំពេញ នៅពេល", "A gap is mitigated at")}</span>
            <select aria-label={t("វិធីបំពេញ FVG", "Mitigation")} value={s.mitigation} onChange={(e) => set({ mitigation: e.target.value as IctSettings["mitigation"] })}>
              <option value="touch">{t("ប៉ះលើកដំបូង", "First touch")}</option>
              <option value="half">{t("បំពេញ 50%", "50% fill")}</option>
              <option value="full">{t("បំពេញពេញ", "Full fill")}</option>
              <option value="close">{t("បិទហួសគែមម្ខាងទៀត", "Close through the far edge")}</option>
            </select>
          </div>
          <hr />
          {number(t("Liquidity សកម្មដែលគណនា ម្ខាងៗ", "Active liquidity levels worked out per side"), "maxLevels")}
          {number(t("FVG សកម្មដែលគណនា ម្ខាងៗ", "Active gaps worked out per direction"), "maxZones")}
          {number(t("ចំនួនចាស់ៗដែលរក្សាទុក ម្ខាងៗ", "Taken or filled ones kept per side"), "maxHistory")}
          {number(t("ទៀនដែលអាន", "Candles read (lookback)"), "lookback", 100)}
          {found && (found.filtered.small > 0 || found.filtered.weak > 0) && (
            <p className="muted" role="status">
              {t("FVG ដែលមិនបង្ហាញ", "Gaps left out")}: {found.filtered.small} {t("តូចជាងទំហំតូចបំផុត", "smaller than the minimum")}, {found.filtered.weak} {t("គ្មាន Displacement", "without displacement")}
            </p>
          )}
        </div>
      )}
      {tab === "style" && (
        <div className="setlist">
          <Colors
            t={t}
            who={who}
            label="Liquidity"
            items={[
              { label: t("ពណ៌ BSL", "BSL color"), value: s.bslColor, change: (bslColor) => set({ bslColor }) },
              { label: t("ពណ៌ SSL", "SSL color"), value: s.sslColor, change: (sslColor) => set({ sslColor }) },
            ]}
          />
          <div className="setrow">
            <span>{t("កម្រាស់", "Width")}</span>
            <Segments label={t("កម្រាស់", "Width")} value={String(s.width)} change={(v) => set({ width: +v })} choices={["1", "2", "3", "4"].map((w) => [w, w] as const)} />
          </div>
          <div className="setrow">
            <span>{t("ប្រភេទបន្ទាត់", "Line style")}</span>
            <Segments label={t("ប្រភេទបន្ទាត់", "Line style")} value={s.dash} change={(dash) => set({ dash })} choices={DASHES.map((x) => [x, <span key={x} title={dashName(t, x)} aria-label={dashName(t, x)}><Line dash={x} /></span>] as const)} />
          </div>
          <div className="setrow">
            <span>{t("ទំហំស្លាក", "Label size")}</span>
            <select aria-label={t("ទំហំស្លាក", "Label size")} value={s.labelSize} onChange={(e) => set({ labelSize: +e.target.value })}>
              {[8, 9, 10, 11, 12, 13, 14, 16].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </div>
          {check(t("តម្លៃនៅក្បែរស្លាក", "Price beside the label"), "prices")}
          <hr />
          <Colors
            t={t}
            who={who}
            label="Fair Value Gap"
            items={[
              { label: t("ពណ៌ FVG ឡើង", "Bullish FVG color"), value: s.bullColor, change: (bullColor) => set({ bullColor }) },
              { label: t("ពណ៌ FVG ចុះ", "Bearish FVG color"), value: s.bearColor, change: (bearColor) => set({ bearColor }) },
            ]}
          />
          <Opacity label={t("ភាពច្បាស់នៃផ្ទៃ", "Background opacity")} value={s.opacity} change={(opacity) => set({ opacity })} />
          <Colors
            t={t}
            who={who}
            off={!s.border}
            label={
              <label className="setcheck">
                <input type="checkbox" checked={s.border} onChange={(e) => set({ border: e.target.checked })} />
                {t("ស៊ុម", "Border")}
              </label>
            }
            items={[{ label: t("ពណ៌ស៊ុម", "Border color"), value: s.borderColor || s.bullColor, change: (borderColor) => set({ borderColor }) }]}
          />
          {check(t("បន្ទាត់ 50%", "50% line"), "mid")}
          {check(t("ស្លាក FVG", "FVG label"), "labels")}
          <div className="setrow">
            <span>{t("ទំហំស្លាក FVG", "FVG label size")}</span>
            <select aria-label={t("ទំហំស្លាក FVG", "FVG label size")} value={s.fvgLabelSize} disabled={!s.labels} onChange={(e) => set({ fvgLabelSize: +e.target.value })}>
              {[8, 9, 10, 11, 12, 13, 14, 16].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </div>
        </div>
      )}
      {tab === "shown" && (
        <div className="setlist">
          <label className="setrow">
            <span>{t("គ្រប់ Timeframe", "All timeframes")}</span>
            <input type="checkbox" checked={!s.frames} onChange={(e) => set({ frames: e.target.checked ? null : [...frames] })} />
          </label>
          <div className="framechips" role="group" aria-label="Timeframes">
            {frames.map((f) => {
              const on = !s.frames || s.frames.includes(f);
              return (
                <button key={f} type="button" aria-pressed={on} onClick={() => set({ frames: on ? frames.filter((x) => x !== f && (!s.frames || s.frames.includes(x))) : [...(s.frames ?? []), f] })}>
                  {f}
                </button>
              );
            })}
          </div>
          <p className="muted">{t("គណនាពីទៀននៃ Timeframe ដែលកំពុងបើក។", "It is worked out from the candles of the timeframe that is open.")}</p>
        </div>
      )}
      {tab === "general" && (
        <div className="setlist">
          {check(t("បន្តបន្ទាត់ Liquidity ហួសទៀនចុងក្រោយ", "Extend liquidity lines past the latest candle"), "extendLevels")}
          {check(t("បន្ត FVG ហួសទៀនចុងក្រោយ", "Extend open gaps past the latest candle"), "extendZones")}
          {number(t("ចំនួនទៀនហួសទៀនចុងក្រោយ (បន្ទាត់ និង FVG)", "Bars past the latest candle"), "extendBars", 1, !s.extendLevels && !s.extendZones)}
          <hr />
          <h3>{t("តារាងស្អាត", "Clean chart")}</h3>
          <p className="muted">{t("បង្ហាញតែអ្វីដែលនៅជិតតម្លៃបច្ចុប្បន្នបំផុត។ ការគណនាមិនផ្លាស់ប្ដូរទេ។", "Only the nearest to the current price is shown. What is worked out does not change.")}</p>
          {number(t("បន្ទាត់ Buyside ដែលបង្ហាញ", "Buyside lines shown"), "showBsl")}
          {number(t("បន្ទាត់ Sell Side ដែលបង្ហាញ", "Sell Side lines shown"), "showSsl")}
          {number(t("FVG ឡើង ដែលបង្ហាញ", "Bullish gaps shown"), "showBull")}
          {number(t("FVG ចុះ ដែលបង្ហាញ", "Bearish gaps shown"), "showBear")}
          {check(t("លាក់ FVG បន្ទាប់ពីការប៉ះលើកដំបូង", "Hide a gap after its first touch"), "hideTouched")}
          <div className="setrow">
            <span>{t("FVG តូចបំផុតដែលបង្ហាញ", "Smallest gap shown")}</span>
            <input type="number" step={0.05} min={0} key={"viewMin:" + s.viewMin} defaultValue={s.viewMin} disabled={s.viewMinUnit === "off"} aria-label={t("FVG តូចបំផុតដែលបង្ហាញ", "Smallest gap shown")} onBlur={(e) => e.target.value !== "" && Number.isFinite(+e.target.value) && set({ viewMin: +e.target.value })} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
            <select aria-label={t("ឯកតានៃ FVG តូចបំផុតដែលបង្ហាញ", "Smallest gap shown: unit")} value={s.viewMinUnit} onChange={(e) => set({ viewMinUnit: e.target.value as IctSettings["viewMinUnit"] })}>
              <option value="off">{t("បិទ", "Off")}</option>
              <option value="atr">{"× ATR(" + s.atrLength + ")"}</option>
              <option value="ticks">{t("Tick", "ticks")}</option>
            </select>
          </div>
          {check(t("បង្ហាញប្រវត្តិ (Liquidity ដែលបានយក និង FVG ដែលបានបំពេញ)", "Show history (taken levels and filled gaps)"), "history")}
          {check(t("បង្ហាញ Liquidity ដែលបានយក", "Show taken liquidity"), "hideConsumed", true, !s.history)}
          {check(t("បង្ហាញ FVG ដែលបានបំពេញ", "Show filled gaps"), "hideMitigated", true, !s.history)}
          <button type="button" className="btn-flat addlevel" onClick={() => setPrefs({ ...prefs, ict: { ...prefs.ict, s: ICT_DEFAULTS } })}>
            <RotateCcw size={17} />
            {t("កំណត់ដូចដើម", "Restore defaults")}
          </button>
          <hr />
          <div className="setrow">
            <input type="text" value={name} maxLength={40} placeholder={t("ឈ្មោះគំរូ", "Preset name")} aria-label={t("ឈ្មោះគំរូ", "Preset name")} onChange={(e) => setName(e.target.value)} />
            <button
              type="button"
              className="outline"
              disabled={!name.trim()}
              onClick={() => {
                const called = name.trim();
                const id = saved.find((x) => x.name === called)?.id ?? "i" + Date.now().toString(36);
                setPrefs({ ...prefs, ict: { ...prefs.ict, presets: [...saved.filter((x) => x.id !== id), { id, name: called, s }].slice(-20) } });
                setName("");
              }}
            >
              <BookmarkPlus size={17} />
              {t("រក្សាទុក", "Save")}
            </button>
          </div>
          {saved.map((x) => (
            <div key={x.id} className="setrow template">
              <button type="button" className="btn-flat" title={t("ប្រើគំរូនេះ", "Use this preset")} onClick={() => setPrefs({ ...prefs, ict: { ...prefs.ict, s: x.s } })}>
                {x.name}
              </button>
              <button type="button" className="ic" title={t("លុប", "Delete")} aria-label={t("លុប", "Delete") + ": " + x.name} onClick={() => setPrefs({ ...prefs, ict: { ...prefs.ict, presets: saved.filter((y) => y.id !== x.id) } })}>
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
      )}
      <div className="setfoot">
        <small className="muted">{t("គណនាពីទៀនដែលបានបិទតែប៉ុណ្ណោះ។ មិនមែនជាសញ្ញាទិញ ឬលក់ទេ។", "Worked out from closed candles only. Not a signal to buy or sell.")}</small>
        <button type="button" className="primary" onClick={close}>
          {t("រួចរាល់", "Done")}
        </button>
      </div>
    </Modal>
  );
}
