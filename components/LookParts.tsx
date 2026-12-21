"use client";
// Parts of the settings: the levels of a Fibonacci, saved looks, and the scales of the chart.
import { BookmarkPlus, Pencil, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { useState } from "react";
import { SCALE_KEYS, type Look } from "@/lib/chartLook";
import { LEVEL_SETS, levelColor, levelsOf, makeLevels, MAX_LEVELS, type LevelLine, type Levels } from "@/lib/draw/levels";
import type { Drawing } from "@/lib/drawings";
import { cleanLooks, SIZES } from "@/lib/drawingStyle";
import { looksOf, MAX_TEMPLATES, type Looks, type Prefs } from "@/lib/toolPrefs";
import { Segments } from "./Parts";
import { ColorPanel, DASHES, dashName, kept, Line, Opacity, plain, Reset } from "./StyleParts";
import type { T } from "./ui";

const numeric = (v: string) => (v.trim() !== "" && Number.isFinite(+v) ? +v : null);

/** The levels of a Fibonacci or Gann drawing: each can be switched off, moved, named and coloured. */
export function LevelEditor({ t, who, d, set, dark }: { t: T; who: string; d: Drawing; set: (l: Levels) => void; dark: boolean }) {
  const [open, setOpen] = useState(-1);
  const l = d.levels ?? {};
  const list = levelsOf(d.type, l);
  const put = (next: LevelLine[]) => set({ ...l, list: next });
  const one = (i: number, v: Partial<LevelLine>) => put(list.map((x, n) => (n === i ? { ...x, ...v } : x)));
  const sets = LEVEL_SETS[d.type] ?? [];
  const same = sets.findIndex(([, v]) => v.length === list.length && v.every((x, i) => x === list[i].v));
  const priced = ["fib", "fibext", "fibfan"].includes(d.type);
  const rows = ["fib", "fibext", "fibchannel"].includes(d.type);
  const check = (name: string, key: "price" | "back" | "fill" | "log") => (
    <label className="setrow">
      <span>{name}</span>
      <input type="checkbox" checked={!!l[key]} onChange={(e) => set({ ...l, [key]: e.target.checked })} />
    </label>
  );
  return (
    <>
      <hr />
      <div className="setrow">
        <span>{t("កម្រិត", "Levels")}</span>
        <select
          aria-label={t("សំណុំកម្រិត", "Level set")}
          value={same}
          onChange={(e) => {
            put(makeLevels(sets[+e.target.value][1]));
            setOpen(-1);
          }}
        >
          {same < 0 && <option value={-1}>{t("ផ្ទាល់ខ្លួន", "Custom")}</option>}
          {sets.map(([name], i) => (
            <option key={name} value={i}>
              {name}
            </option>
          ))}
        </select>
      </div>
      <div className="levels">
        {list.map((x, i) => {
          const color = x.color ?? levelColor(i, dark);
          return (
            <div key={i} className="level">
              <input type="checkbox" checked={x.on !== false} aria-label={t("បង្ហាញកម្រិត", "Show level") + " " + x.v} onChange={(e) => one(i, { on: e.target.checked })} />
              <input
                type="text"
                inputMode="decimal"
                className="levelv"
                key={list.length + ":" + x.v}
                defaultValue={x.v}
                aria-label={t("តម្លៃកម្រិត", "Level value") + " " + (i + 1)}
                onBlur={(e) => {
                  const v = numeric(e.target.value);
                  if (v === null) e.target.value = String(x.v);
                  else if (v !== x.v) one(i, { v });
                }}
                onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
              />
              <input type="text" maxLength={40} placeholder={t("អក្សរ", "Text")} value={x.text ?? ""} aria-label={t("អក្សរកម្រិត", "Level text") + " " + x.v} onChange={(e) => one(i, { text: e.target.value || undefined })} />
              <button type="button" className="swatch" aria-label={t("ពណ៌កម្រិត", "Level color") + " " + x.v} aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
                <i style={{ background: color }} />
              </button>
              <button
                type="button"
                className="ic"
                aria-label={t("ដកកម្រិត", "Remove level") + " " + x.v}
                onClick={() => {
                  put(list.filter((_, n) => n !== i));
                  setOpen(-1);
                }}
              >
                <X size={16} />
              </button>
              {open === i && (
                <div className="levelmore">
                  <ColorPanel t={t} who={who} value={color} change={(c) => one(i, { color: c })} />
                  <Opacity label={t("ភាពច្បាស់", "Opacity")} min={0.1} value={x.opacity ?? 1} change={(v) => one(i, { opacity: v })} />
                  <div className="setrow">
                    <span>{t("ប្រភេទបន្ទាត់", "Line style")}</span>
                    <Segments
                      label={t("ប្រភេទបន្ទាត់", "Line style")}
                      value={x.dash ?? d.style?.dash ?? "solid"}
                      change={(dash) => one(i, { dash })}
                      choices={DASHES.map((v) => [v, <span key={v} title={dashName(t, v)} aria-label={dashName(t, v)}><Line dash={v} /></span>] as const)}
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <button type="button" className="btn-flat addlevel" disabled={list.length >= MAX_LEVELS} onClick={() => put([...list, { v: 0.5 }])}>
        <Plus size={17} />
        {t("បន្ថែមកម្រិត", "Add level")}
      </button>
      {d.type !== "fibtime" && (
        <div className="setrow">
          <span>{t("បង្ហាញជា", "Show as")}</span>
          <Segments label={t("បង្ហាញជា", "Show as")} value={l.ratio ?? "percent"} change={(ratio) => set({ ...l, ratio })} choices={[["percent", "%"], ["ratio", "0.618"], ["none", t("គ្មាន", "None")]]} />
        </div>
      )}
      {priced && check(t("បង្ហាញតម្លៃ", "Show prices"), "price")}
      {rows && (
        <div className="setrow">
          <span>{t("ទីតាំងស្លាក", "Label position")}</span>
          <Segments
            label={t("ទីតាំងស្លាក", "Label position")}
            value={l.side ?? "left"}
            change={(side) => set({ ...l, side })}
            choices={[["left", t("ឆ្វេង", "Left")], ...(d.type === "fibchannel" ? [] : [["center", t("កណ្ដាល", "Center")] as const]), ["right", t("ស្ដាំ", "Right")]]}
          />
        </div>
      )}
      <div className="setrow">
        <span>{t("ទំហំអក្សរ", "Font size")}</span>
        <select aria-label={t("ទំហំអក្សរ", "Font size")} value={l.size ?? 13} onChange={(e) => set({ ...l, size: +e.target.value })}>
          {SIZES.filter((n) => n <= 28).map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </div>
      {check(t("បញ្ច្រាសកម្រិត", "Reverse levels"), "back")}
      {priced && check(t("គណនាតាម Log (ភាគរយស្មើគ្នា)", "Logarithmic (equal percent)"), "log")}
      {rows && check(t("ពណ៌រវាងកម្រិត", "Color between levels"), "fill")}
      {rows && l.fill && <Opacity label={t("ភាពច្បាស់នៃផ្ទៃ", "Fill opacity")} value={l.fillOpacity ?? 0.1} change={(v) => set({ ...l, fillOpacity: v })} />}
    </>
  );
}

/** Saved looks of one tool. They hold how it looks, never where it is or what it says. */
export function Templates({ t, d, set, prefs, change }: { t: T; d: Drawing; set: (d: Drawing) => void; prefs: Prefs; change: (p: Prefs) => void }) {
  const [name, setName] = useState("");
  const [naming, setNaming] = useState("");
  const list = prefs.templates.filter((x) => x.type === d.type);
  const now: Looks = looksOf(cleanLooks(d));
  const called = name.trim();
  const { [d.type]: usual, ...others } = prefs.defaults;
  const store = () => {
    if (!called) return;
    const id = list.find((x) => x.name === called)?.id ?? "t" + Date.now().toString(36);
    change({ ...prefs, templates: [...prefs.templates.filter((x) => x.id !== id), { id, name: called, type: d.type, look: now }].slice(-MAX_TEMPLATES) });
    setName("");
  };
  return (
    <div className="setlist">
      <div className="setrow">
        <input type="text" value={name} maxLength={40} placeholder={t("ឈ្មោះគំរូ", "Template name")} aria-label={t("ឈ្មោះគំរូ", "Template name")} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && store()} />
        <button type="button" className="outline" disabled={!called} onClick={store}>
          <BookmarkPlus size={17} />
          {t("រក្សាទុក", "Save")}
        </button>
      </div>
      {!list.length && <p className="muted">{t("រក្សាទុករចនាប័ទ្មនេះជាគំរូ ដើម្បីប្រើម្ដងទៀត។", "Save this look as a template to use it again.")}</p>}
      {list.map((x) => (
        <div key={x.id} className="setrow template">
          {naming === x.id ? (
            <input
              type="text"
              autoFocus
              defaultValue={x.name}
              maxLength={40}
              aria-label={t("ឈ្មោះគំរូ", "Template name")}
              onBlur={(e) => {
                const next = e.target.value.trim();
                if (next) change({ ...prefs, templates: prefs.templates.map((y) => (y.id === x.id ? { ...y, name: next } : y)) });
                setNaming("");
              }}
              onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            />
          ) : (
            <button type="button" className="btn-flat" title={t("ប្រើគំរូនេះ", "Use this template")} onClick={() => set({ ...plain(d), ...x.look })}>
              <i style={{ background: x.look.color ?? d.color }} />
              {x.name}
            </button>
          )}
          <button type="button" className="ic" title={t("ប្ដូរឈ្មោះ", "Rename")} aria-label={t("ប្ដូរឈ្មោះ", "Rename") + ": " + x.name} onClick={() => setNaming(x.id)}>
            <Pencil size={16} />
          </button>
          <button type="button" className="ic" title={t("លុប", "Delete")} aria-label={t("លុប", "Delete") + ": " + x.name} onClick={() => change({ ...prefs, templates: prefs.templates.filter((y) => y.id !== x.id) })}>
            <Trash2 size={16} />
          </button>
        </div>
      ))}
      <hr />
      <label className="setrow">
        <span>{t("ប្រើរចនាប័ទ្មនេះពេលគូរថ្មី", "Use this look for new drawings")}</span>
        <input type="checkbox" checked={!!usual && JSON.stringify(usual) === JSON.stringify(now)} onChange={(e) => change({ ...prefs, defaults: e.target.checked ? { ...others, [d.type]: now } : others })} />
      </label>
      <button
        type="button"
        className="btn-flat addlevel"
        onClick={() => {
          change({ ...prefs, defaults: others });
          set(plain(d));
        }}
      >
        <RotateCcw size={17} />
        {t("រចនាប័ទ្មដើមរបស់ឧបករណ៍", "Factory look of this tool")}
      </button>
    </div>
  );
}

/** Saved looks of the whole chart. */
export function Scenes({ t, look, change, prefs, setPrefs, ground }: { t: T; look: Look; change: (l: Look) => void; prefs: Prefs; setPrefs: (p: Prefs) => void; ground: (l: Look) => string }) {
  const [name, setName] = useState("");
  const called = name.trim();
  const store = () => {
    if (!called) return;
    setPrefs({ ...prefs, scenes: [...prefs.scenes.filter((x) => x.name !== called), { id: "l" + Date.now().toString(36), name: called, look }].slice(-20) });
    setName("");
  };
  return (
    <>
      <hr />
      <div className="setrow">
        <input type="text" value={name} maxLength={40} placeholder={t("ឈ្មោះរូបរាងនេះ", "Name of this look")} aria-label={t("ឈ្មោះរូបរាងនេះ", "Name of this look")} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && store()} />
        <button type="button" className="outline" disabled={!called} onClick={store}>
          <BookmarkPlus size={17} />
          {t("រក្សាទុក", "Save")}
        </button>
      </div>
      {prefs.scenes.map((x) => (
        <div key={x.id} className="setrow template">
          <button type="button" className="btn-flat" title={t("ប្រើរូបរាងនេះ", "Use this look")} onClick={() => change(x.look)}>
            <i style={{ background: ground(x.look) }} />
            {x.name}
          </button>
          <button type="button" className="ic" title={t("លុប", "Delete")} aria-label={t("លុប", "Delete") + ": " + x.name} onClick={() => setPrefs({ ...prefs, scenes: prefs.scenes.filter((y) => y.id !== x.id) })}>
            <Trash2 size={16} />
          </button>
        </div>
      ))}
    </>
  );
}

/** The price scale, its labels and the line at the last price. `usual`: the free room above and below when nothing was chosen. */
export function ScaleSettings({ t, who, look, change, auto, usual }: { t: T; who: string; look: Look; change: (l: Look) => void; auto: () => void; usual: { top: number; bottom: number } }) {
  const check = (name: string, key: "labels" | "line" | "last" | "count") => (
    <label className="setrow">
      <span>{name}</span>
      <input type="checkbox" checked={look[key] !== false} onChange={(e) => change({ ...look, [key]: e.target.checked ? undefined : false })} />
    </label>
  );
  const room = (name: string, key: "top" | "bottom") => (
    <label className="setrow setrange">
      <span>{name}</span>
      <input type="range" min={0} max={45} step={1} value={look[key] ?? usual[key]} onChange={(e) => change({ ...look, [key]: +e.target.value })} />
      <output>{look[key] ?? usual[key]}%</output>
    </label>
  );
  return (
    <div className="setlist">
      {check(t("បន្ទាត់តម្លៃចុងក្រោយ", "Line at the last price"), "line")}
      {check(t("ស្លាកតម្លៃចុងក្រោយ", "Label of the last price"), "last")}
      {check(t("ម៉ោងរាប់ថយក្រោយនៃទៀន", "Countdown of the running candle"), "count")}
      {check(t("ស្លាកតម្លៃ និងពេលនៅទ្រនិច", "Price and time at the crosshair"), "labels")}
      <label className="setrow">
        <span>{t("មាត្រដ្ឋាន Log", "Logarithmic scale")}</span>
        <input type="checkbox" checked={!!look.log} onChange={(e) => change({ ...look, log: e.target.checked || undefined })} />
      </label>
      <div className="setrow">
        <span>{t("មាត្រដ្ឋានតម្លៃ", "Price scale")}</span>
        <button type="button" className="outline" onClick={auto}>
          {t("ស្វ័យប្រវត្តិ", "Auto")}
        </button>
      </div>
      <div className="setrow">
        <span>{t("ទំហំអក្សរ", "Font size")}</span>
        <select aria-label={t("ទំហំអក្សរ", "Font size")} value={look.size ?? 12} onChange={(e) => change({ ...look, size: +e.target.value })}>
          {[10, 11, 12, 13, 14, 16, 18].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </div>
      {room(t("ចន្លោះខាងលើ", "Room above"), "top")}
      {room(t("ចន្លោះខាងក្រោម", "Room below"), "bottom")}
      <div className="setfoot">
        <small className="muted">{kept(t, who)}</small>
        <div className="grow" />
        <Reset
          t={t}
          click={() => {
            const next = { ...look };
            for (const k of SCALE_KEYS) if (k !== "vol") delete next[k];
            change(next);
          }}
        />
      </div>
    </div>
  );
}
