"use client";
// Everything a person sees of the indicators of a chart, for every kind: the list to add them from and those that are there, their names and
// values above the candles, the menu of one, and its settings. What a kind has to set comes from its entry in lib/indicators.ts; only the ICT
// indicator brings parts of its own (components/IctSettings.tsx).
import { CopyPlus, Ellipsis, Eye, EyeOff, Pencil, Plus, RotateCcw, Settings2, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Paint } from "@/lib/chartLook";
import { fmt } from "@/lib/data";
import type { XY } from "@/lib/drawingStyle";
import type { IctResult, IctSettings } from "@/lib/ict";
import { settingsOf, STUDIES, studyOf, type Param, type Settings, type Study, type StudyId } from "@/lib/indicators";
import { add, duplicate, edit, inkOf, isOn, labelOf, MAX_INSTANCES, names, panesFor, paneOf, place, remove, reset, setParam, setStyle, type Instance } from "@/lib/instances";
import type { Values } from "@/lib/studyLayer";
import type { Prefs } from "@/lib/toolPrefs";
import { RowMenu } from "./DrawTools";
import { IctTab } from "./IctSettings";
import { Segments } from "./Parts";
import { Colors, DASHES, dashName, kept, Line, Opacity } from "./StyleParts";
import { Modal, type T } from "./ui";

/** The list, and what puts another one in its place: on the chart at once, and kept. */
export type Listed = { t: T; list: Instance[]; change: (next: Instance[]) => void };
export type StudyTab = "inputs" | "style" | "shown" | "general";
type Open = (id: string, tab?: StudyTab) => void;

const full = (t: T) => t(`មានរួចហើយ ${MAX_INSTANCES}៖ ច្រើនបំផុតសម្រាប់ក្រាហ្វមួយ។`, `${MAX_INSTANCES} already: the most that one chart can have.`);
const Small = ({ label, of, on, click, children, tab }: { label: string; of: string; on?: boolean; click: (e: { currentTarget: HTMLElement }) => void; children: ReactNode; tab?: string }) => (
  <button type="button" className={tab} aria-label={label + ": " + of} title={label} aria-pressed={on} onClick={click}>
    {children}
  </button>
);
/** Eye, settings, remove, and the menu with the rest. `brief`: only the menu, which has all of them. */
function Buttons({ t, x, name, list, change, open, more, size, look, brief = false }: Listed & { x: Instance; name: string; open: Open; more: (id: string, at: XY) => void; size: number; look?: string; brief?: boolean }) {
  return (
    <>
      {!brief && (
        <>
          <Small label={x.hidden ? t("បង្ហាញ", "Show") : t("លាក់", "Hide")} of={name} on={!!x.hidden} tab={look} click={() => change(edit(list, x.id, { hidden: x.hidden ? undefined : true }))}>
            {x.hidden ? <EyeOff size={size} /> : <Eye size={size} />}
          </Small>
          <Small label={t("ការកំណត់", "Settings")} of={name} tab={look} click={() => open(x.id)}>
            <Settings2 size={size} />
          </Small>
          <Small label={t("ដកចេញ", "Remove")} of={name} tab={look} click={() => change(remove(list, x.id))}>
            <X size={size} />
          </Small>
        </>
      )}
      <Small
        label={t("ច្រើនទៀត", "More")}
        of={name}
        tab={look}
        click={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          more(x.id, { x: r.left, y: r.bottom + 4 });
        }}
      >
        <Ellipsis size={size} />
      </Small>
    </>
  );
}
/** The menu of one indicator. */
export function StudyMenu({ t, id, at, list, change, open, close }: Listed & { id: string; at: XY; open: Open; close: () => void }) {
  const x = list.find((y) => y.id === id);
  if (!x) return null;
  return (
    <RowMenu
      label={names(list).get(id)!}
      at={at}
      close={close}
      rows={[
        { name: t("ការកំណត់", "Settings"), icon: <Settings2 />, do: () => open(id) },
        { name: x.hidden ? t("បង្ហាញ", "Show") : t("លាក់", "Hide"), icon: x.hidden ? <Eye /> : <EyeOff />, do: () => change(edit(list, id, { hidden: x.hidden ? undefined : true })) },
        null,
        { name: t("ចម្លង", "Duplicate"), icon: <CopyPlus />, off: list.length >= MAX_INSTANCES, do: () => change(duplicate(list, id)) },
        { name: t("ប្ដូរឈ្មោះ", "Rename"), icon: <Pencil />, do: () => open(id, "general") },
        { name: t("កំណត់ដូចដើម", "Reset settings"), icon: <RotateCcw />, do: () => change(reset(list, id)) },
        null,
        { name: t("ដកចេញ", "Remove"), icon: <Trash2 />, bad: true, do: () => change(remove(list, id)) },
      ]}
    />
  );
}

/** Their names and values above the candles. A long list is folded, so it does not lie over the chart. */
export function StudyChips({ t, list, change, values, look, digits, frame, up, few, brief, active, open, more }: Listed & { values: Values; look: Paint; digits: number; frame: string; up: boolean; few: number; brief: boolean; active: boolean; open: Open; more: (id: string, at: XY) => void }) {
  const [all, setAll] = useState(false);
  const called = names(list);
  // Folding away only one would save no room: its button is as large.
  const some = all || list.length <= few + 1 ? list : list.slice(0, few);
  return (
    <>
      {some.map((x) => {
        const study = studyOf(x.type);
        const name = called.get(x.id)!;
        const on = isOn(x, frame);
        const said = on ? values[x.id] : undefined;
        const lines = study.lines.filter((l) => !x.look?.[l.key]?.off);
        const title = !x.hidden && !on ? t("មិនបង្ហាញលើ Timeframe នេះ", "Not shown on this timeframe") : t("ការកំណត់", "Settings") + ": " + (x.name ?? study.name);
        return (
          <span key={x.id} className={"indchip" + (on ? "" : " off")} data-type={x.type}>
            {active ? (
              <button type="button" className="indname" title={title} onClick={() => open(x.id)}>
                {labelOf(x)}
              </button>
            ) : (
              <span className="indname">{labelOf(x)}</span>
            )}
            {said?.some((v) => v !== null) && (
              <b>
                {said.map((v, i) => {
                  const line = lines[i];
                  if (!line) return null;
                  const ink = inkOf(line, x.look?.[line.key], look);
                  const color = line.by === "candle" ? (up ? ink.up : ink.down) : line.by === "value" && (v ?? 0) < 0 ? ink.down : ink.up;
                  return (
                    <i key={line.key} style={{ color: color.slice(0, 7) }}>
                      {(i ? "  " : " ") + (v === null ? "—" : fmt(v, study.digits ?? digits))}
                    </i>
                  );
                })}
              </b>
            )}
            {active && <Buttons {...{ t, x, name, list, change, open, more, brief }} size={13} />}
          </span>
        );
      })}
      {some.length < list.length || (all && list.length > few + 1) ? (
        <button type="button" className="indmore" aria-expanded={all} title={all ? t("បង្រួម", "Show fewer") : t("បង្ហាញទាំងអស់", "Show all")} onClick={() => setAll(!all)}>
          {all ? "−" : "+" + (list.length - some.length)}
        </button>
      ) : null}
    </>
  );
}

/** Add indicators, and look after those on the chart. */
export function StudyWindow({ t, list, change, native, ict, open, close }: Listed & { native: boolean; ict: IctSettings; open: Open; close: () => void }) {
  const [menu, setMenu] = useState<{ id: string; x: number; y: number } | null>(null);
  const called = names(list);
  const no = list.length >= MAX_INSTANCES;
  const groups: [Study["group"], string][] = [
    ["volume", t("បរិមាណ", "Volume")],
    ["price", t("លើទៀនតម្លៃ", "On the candles")],
    ["own", t("ក្នុងផ្ទាំងខាងក្រោម", "In a pane below")],
    ["ict", "ICT / Smart Money Concepts"],
  ];
  const put = (id: StudyId) => {
    // The first ICT indicator begins with the settings that the person had last.
    const again = id === "ict" && !list.some((x) => x.type === "ict");
    change(add(list, id, again ? { set: ict, ...(ict.frames && { frames: ict.frames }) } : undefined));
  };
  return (
    <Modal title={t("សូចនាករ", "Indicators")} close={close}>
      <h3 className="studygroup">
        {t("នៅលើក្រាហ្វនេះ", "On this chart")} <span>{list.length + " / " + MAX_INSTANCES}</span>
      </h3>
      {!list.length && <p className="muted">{t("មិនទាន់មានសូចនាករទេ។", "No indicator yet.")}</p>}
      {!!list.length && (
        <div className="indlist">
          {list.map((x) => {
            const name = called.get(x.id)!;
            return (
              <div key={x.id} className={"indrow" + (x.hidden ? " off" : "")} data-type={x.type}>
                <button type="button" className="indname" title={t("ការកំណត់", "Settings") + ": " + name} onClick={() => open(x.id)}>
                  <span>{name}</span>
                  <small>{studyOf(x.type).name}</small>
                </button>
                <Buttons {...{ t, x, name, list, change, open }} more={(id, at) => setMenu({ id, ...at })} size={17} look="ic" />
              </div>
            );
          })}
        </div>
      )}
      {no && <p className="muted" role="status">{full(t)}</p>}
      {groups.map(([group, title]) => (
        <section key={group} className="indadd">
          <h3 className="studygroup">{title}</h3>
          {STUDIES.filter((s) => s.group === group).map((s) => {
            const count = list.filter((x) => x.type === s.id).length;
            return (
              <button key={s.id} type="button" id={"study-" + s.id} className="addstudy" disabled={no} title={t("បន្ថែម", "Add") + ": " + s.name} onClick={() => put(s.id)}>
                <span>
                  {s.name}
                  {s.id === "vol" && native && " (tick)"}
                </span>
                {!!count && <small aria-label={t("នៅលើក្រាហ្វ", "On the chart") + ": " + count}>×{count}</small>}
                <Plus size={18} />
              </button>
            );
          })}
        </section>
      ))}
      <p className="muted">{t("សូចនាករដដែលអាចបន្ថែមបានច្រើនដង។ នីមួយៗមានការកំណត់ដាច់ដោយឡែក។", "The same indicator can be added several times. Each has its own settings.")}</p>
      <p className="muted">{t("សូចនាករផ្ទាល់ខ្លួនរបស់អ្នកនឹងបន្ថែមនៅដំណាក់កាលក្រោយ។", "Your custom indicator is planned for a later phase.")}</p>
      {menu && <StudyMenu {...{ t, list, change, open }} id={menu.id} at={menu} close={() => setMenu(null)} />}
    </Modal>
  );
}

/** One thing that can be set. A number is on the chart as soon as it makes sense; what does not is put right when the field is left. */
function Field({ t, p, value, put }: { t: T; p: Param; value: any; put: (v: any) => void }) {
  const [typed, setTyped] = useState(String(value));
  useEffect(() => setTyped((s) => (+s === value ? s : String(value))), [value]);
  const label = t(p.km, p.en);
  if (p.kind === "choice")
    return (
      <label className="setrow">
        <span>{label}</span>
        <select aria-label={label} value={value} onChange={(e) => put(e.target.value)}>
          {p.options.map(([v, km, en]) => (
            <option key={v} value={v}>
              {t(km, en)}
            </option>
          ))}
        </select>
      </label>
    );
  const good = (s: string) => s !== "" && Number.isFinite(+s) && +s >= p.min && +s <= p.max && (!!p.step || Number.isInteger(+s));
  return (
    <label className="setrow">
      <span>{label}</span>
      <input
        type="number"
        inputMode="decimal"
        min={p.min}
        max={p.max}
        step={p.step ?? 1}
        aria-label={label}
        aria-invalid={!good(typed)}
        value={typed}
        onChange={(e) => {
          setTyped(e.target.value);
          if (good(e.target.value)) put(+e.target.value);
        }}
        onBlur={() => {
          if (good(typed)) return;
          const n = typed === "" || !Number.isFinite(+typed) ? value : Math.min(p.max, Math.max(p.min, p.step ? +typed : Math.round(+typed)));
          setTyped(String(n));
          put(n);
        }}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      />
    </label>
  );
}

/** The settings of one indicator. Every change is on the chart at once and touches only this one. */
export function StudySettings({ t, who, id, first = "inputs", list, change, look, frames, found, presets, setPresets, close }: Listed & { who: string; id: string; first?: StudyTab; look: Paint; frames: string[]; found: IctResult | null; presets: Prefs["ict"]["presets"]; setPresets: (p: Prefs["ict"]["presets"]) => void; close: () => void }) {
  const [tab, setTab] = useState(first);
  const x = list.find((y) => y.id === id);
  const naming = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (first === "general") naming.current?.select(); // it was opened to give it a name
  }, [first]);
  if (!x) return null;
  const study = studyOf(x.type);
  const s = settingsOf(study, x.set);
  const put = (patch: Settings) => change(setParam(list, id, patch));
  const name = names(list).get(id)!;
  const others = panesFor(list, x);
  const alone = !list.some((y) => y.id !== id && paneOf(y) && paneOf(y) === paneOf(x));
  const ict = study.id === "ict" && tab !== "shown" && (
    <IctTab
      t={t}
      who={who}
      tab={tab}
      s={{ ...(s as IctSettings), frames: x.frames ?? null }}
      set={put}
      found={found}
      presets={presets}
      setPresets={setPresets}
      use={(p) => change(edit(list, id, { set: p, frames: p.frames ?? undefined }))}
    />
  );
  return (
    <Modal side="right" title={x.name ?? (study.painted ? study.name : name)} close={close}>
      <div className="settabs">
        <Segments
          label={t("ផ្នែក", "Section")}
          value={tab}
          change={setTab}
          choices={[
            ["inputs", t("ការបញ្ចូល", "Inputs")],
            ["style", t("រចនាប័ទ្ម", "Style")],
            ["shown", t("ការបង្ហាញ", "Visibility")],
            ["general", t("ទូទៅ", "General")],
          ]}
        />
      </div>
      {tab === "inputs" && !study.own && (
        <div className="setlist">
          {study.params.map((p) => (
            <Field key={p.key} t={t} p={p} value={s[p.key]} put={(v) => put({ [p.key]: v })} />
          ))}
          {!study.params.length && <p className="muted">{t("សូចនាករនេះគ្មានអ្វីត្រូវបញ្ចូលទេ។", "This indicator has nothing to enter.")}</p>}
        </div>
      )}
      {tab === "style" && !study.own && (
        <div className="setlist">
          {study.lines.map((l) => {
            const own = x.look?.[l.key];
            const ink = inkOf(l, own, look);
            const style = (patch: Parameters<typeof setStyle>[3]) => change(setStyle(list, id, l.key, patch));
            const two = !!l.tint(look).down;
            const seen = own?.opacity ?? (ink.up.length > 7 ? parseInt(ink.up.slice(7), 16) / 255 : 1);
            return (
              <fieldset key={l.key}>
                <Colors
                  t={t}
                  who={who}
                  off={own?.off}
                  label={
                    <label className="setcheck">
                      <input type="checkbox" checked={!own?.off} onChange={(e) => style({ off: e.target.checked ? undefined : true })} />
                      {l.name}
                    </label>
                  }
                  items={[
                    { label: two ? t("ពណ៌ឡើង", "Color up") : t("ពណ៌", "Color"), value: ink.up.slice(0, 7), change: (color) => style({ color }) },
                    ...(two ? [{ label: t("ពណ៌ចុះ", "Color down"), value: ink.down.slice(0, 7), change: (down: string) => style({ down }) }] : []),
                  ]}
                />
                <Opacity label={t("ភាពស្រអាប់", "Opacity")} value={seen} min={0.05} change={(v) => style({ opacity: Math.round(v * 100) / 100 })} />
                {l.kind !== "histogram" && (
                  <>
                    <div className="setrow">
                      <span>{t("កម្រាស់", "Width")}</span>
                      <Segments label={l.name + " · " + t("កម្រាស់", "Width")} value={String(own?.width ?? l.width ?? 2)} change={(v) => style({ width: +v })} choices={["1", "2", "3", "4"].map((w) => [w, w] as const)} />
                    </div>
                    <div className="setrow">
                      <span>{t("ប្រភេទបន្ទាត់", "Line style")}</span>
                      <Segments label={l.name + " · " + t("ប្រភេទបន្ទាត់", "Line style")} value={own?.dash ?? "solid"} change={(dash) => style({ dash })} choices={DASHES.map((d) => [d, <span key={d} title={dashName(t, d)} aria-label={dashName(t, d)}><Line dash={d} /></span>] as const)} />
                    </div>
                  </>
                )}
              </fieldset>
            );
          })}
        </div>
      )}
      {tab === "shown" && (
        <div className="setlist">
          <label className="setrow">
            <span>{t("បង្ហាញលើក្រាហ្វ", "Show on the chart")}</span>
            <input type="checkbox" checked={!x.hidden} onChange={(e) => change(edit(list, id, { hidden: e.target.checked ? undefined : true }))} />
          </label>
          <label className="setrow">
            <span>{t("គ្រប់ Timeframe", "All timeframes")}</span>
            <input type="checkbox" checked={!x.frames} onChange={(e) => change(edit(list, id, { frames: e.target.checked ? undefined : [...frames] }))} />
          </label>
          <div className="framechips" role="group" aria-label="Timeframes">
            {frames.map((f) => {
              const on = !x.frames || x.frames.includes(f);
              return (
                <button key={f} type="button" aria-pressed={on} onClick={() => change(edit(list, id, { frames: on ? (x.frames ?? frames).filter((y) => y !== f) : [...(x.frames ?? []), f] }))}>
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
          <label className="setrow">
            <span>{t("ឈ្មោះ", "Name")}</span>
            <input ref={naming} type="text" maxLength={40} aria-label={t("ឈ្មោះ", "Name")} placeholder={labelOf({ ...x, name: undefined })} defaultValue={x.name ?? ""} onChange={(e) => change(edit(list, id, { name: e.target.value }))} onKeyDown={(e) => e.key === "Enter" && close()} />
          </label>
          {study.places.includes("own") && (
            <label className="setrow">
              <span>{t("ទីតាំង", "Place")}</span>
              <select aria-label={t("ទីតាំង", "Place")} value={!paneOf(x) || !alone ? paneOf(x) : "own"} onChange={(e) => change(place(list, id, e.target.value === "own" ? null : e.target.value))}>
                {study.places.includes("price") && <option value="">{t("ក្រោមទៀនតម្លៃ", "With the candles")}</option>}
                <option value="own">{t("ផ្ទាំងផ្ទាល់ខ្លួន", "A pane of its own")}</option>
                {others.map(({ pane, who }) => (
                  <option key={pane} value={pane}>
                    {t("ជាមួយ", "With")} {who.map((y) => names(list).get(y.id)).join(", ")}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="indacts">
            <button type="button" className="btn-flat" disabled={list.length >= MAX_INSTANCES} onClick={() => change(duplicate(list, id))}>
              <CopyPlus size={17} />
              {t("ចម្លង", "Duplicate")}
            </button>
            <button type="button" className="btn-flat addlevel" onClick={() => change(reset(list, id))}>
              <RotateCcw size={17} />
              {t("កំណត់ដូចដើម", "Restore defaults")}
            </button>
            <button
              type="button"
              className="btn-flat bad"
              onClick={() => {
                close();
                change(remove(list, id));
              }}
            >
              <Trash2 size={17} />
              {t("ដកចេញ", "Remove")}
            </button>
          </div>
          {study.own && <hr />}
        </div>
      )}
      {ict}
      <div className="setfoot">
        <small className="muted">{study.id === "ict" ? t("គណនាពីទៀនដែលបានបិទតែប៉ុណ្ណោះ។ មិនមែនជាសញ្ញាទិញ ឬលក់ទេ។", "Worked out from closed candles only. Not a signal to buy or sell.") : kept(t, who)}</small>
        <button type="button" className="primary" onClick={close}>
          {t("រួចរាល់", "Done")}
        </button>
      </div>
    </Modal>
  );
}
