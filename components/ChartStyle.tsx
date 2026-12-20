"use client";
// Everything that changes how the chart and its drawings look: colours, the bar of the selected drawing, and the settings.
import { AlignCenter, AlignLeft, AlignRight, Bold, Eye, EyeOff, Italic, Lock, LockOpen, PaintBucket, RotateCcw, Settings2, Trash2, Type } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CANDLE, paintOf, SCENE, type Look, type Pair, type Part } from "@/lib/chartLook";
import { hex } from "@/lib/color";
import { load, save } from "@/lib/data";
import { ALONG, BOXES, CAN, cleanLooks, FILL, LINE, labelOf, MAX_TEXT, SIZES, WIDTHS, type Dash, type Label, type Style } from "@/lib/drawingStyle";
import { carry, handlesOf, type Drawing } from "@/lib/drawings";
import type { ChartTheme } from "@/lib/themes";
import { Segments } from "./Parts";
import { DrawIcon, Modal, Pop, type T } from "./ui";

const PALETTE = [
  "#ffffff", "#e2e8f0", "#b4bfcd", "#8593a6", "#5b6b80", "#37465a", "#1b2738", "#000000",
  "#ec4759", "#f2762e", "#e8a221", "#2f9e5b", "#099575", "#1597c4", "#2166ee", "#865ce0",
  "#f7a8b1", "#fbc08f", "#f6d58a", "#9fdcb4", "#8fdccb", "#98d8ee", "#a3c4fb", "#cdb8f7",
  "#8f1d2c", "#93400f", "#7d5506", "#17602f", "#055643", "#0b5a78", "#173f97", "#4c2b92",
];

function Opacity({ label, value, change, min = 0 }: { label: string; value: number; change: (v: number) => void; min?: number }) {
  return (
    <label className="setrow setrange">
      <span>{label}</span>
      <input type="range" min={min * 100} max={100} step={5} value={Math.round(value * 100)} onChange={(e) => change(+e.target.value / 100)} />
      <output>{Math.round(value * 100)}%</output>
    </label>
  );
}

function lastColors(who: string): string[] {
  const list = load<unknown>("colors:" + who, []);
  return Array.isArray(list) ? list.flatMap((c) => hex(c) ?? []).slice(0, 8) : [];
}
/** Ready colours, a colour by its number, and the ones used last. `who`: each person has their own last colours. */
export function ColorPanel({ t, who, value, change }: { t: T; who: string; value: string; change: (c: string) => void }) {
  const [recent, setRecent] = useState(() => lastColors(who));
  const [typed, setTyped] = useState(value);
  useEffect(() => setTyped(value), [value]);
  const take = (c: string) => {
    const next = [c, ...lastColors(who).filter((x) => x !== c)].slice(0, 8);
    setRecent(next);
    save("colors:" + who, next);
    change(c);
  };
  const dots = (list: string[]) =>
    list.map((c) => <button key={c} type="button" className="colordot" aria-label={c} title={c} aria-pressed={c === value} style={{ background: c }} onClick={() => take(c)} />);
  const wrong = !hex(typed);
  return (
    <div className="colorpanel">
      <div className="dots">{dots(PALETTE)}</div>
      {!!recent.length && (
        <>
          <small>{t("បានប្រើថ្មីៗ", "Recently used")}</small>
          <div className="dots recent">{dots(recent)}</div>
        </>
      )}
      <label className="hexrow">
        <span>HEX</span>
        <input
          value={typed}
          maxLength={7}
          spellCheck={false}
          autoComplete="off"
          aria-label="HEX"
          aria-invalid={wrong}
          onChange={(e) => {
            setTyped(e.target.value);
            const c = e.target.value.replace("#", "").length === 6 && hex(e.target.value);
            if (c) take(c);
          }}
          onKeyDown={(e) => {
            const c = e.key === "Enter" && hex(typed);
            if (c) e.preventDefault(), take(c);
          }}
          onBlur={() => (wrong ? setTyped(value) : hex(typed) !== value && take(hex(typed)!))}
        />
        <i style={{ background: hex(typed) ?? value }} />
      </label>
    </div>
  );
}

type Swatch = { label: string; value: string; change: (c: string) => void };
/** A row with one or more colours. The one that is clicked opens below the row. */
function Colors({ t, who, label, items, side, off = false }: { t: T; who: string; label: ReactNode; items: Swatch[]; side?: ReactNode; off?: boolean }) {
  const [open, setOpen] = useState(-1);
  const now = off ? undefined : items[open];
  return (
    <div className="colorset">
      <div className="setrow">
        <span>{label}</span>
        {side}
        {items.map((x, i) => (
          <button key={x.label} type="button" className="swatch" aria-label={x.label} title={x.label} aria-expanded={open === i && !off} disabled={off} onClick={() => setOpen(open === i ? -1 : i)}>
            <i style={{ background: x.value }} />
          </button>
        ))}
      </div>
      {now && <ColorPanel key={open} t={t} who={who} value={now.value} change={now.change} />}
    </div>
  );
}

const Line = ({ dash = "solid", width = 2 }: { dash?: Dash; width?: number }) => (
  <svg width="30" height="16" viewBox="0 0 30 16" aria-hidden="true">
    <path d="M3 8h24" stroke="currentColor" strokeWidth={width} strokeLinecap={dash === "dotted" ? "round" : "butt"} strokeDasharray={{ solid: undefined, dashed: "6 4", dotted: `0.1 ${width + 3}` }[dash]} fill="none" />
  </svg>
);
const DASHES: Dash[] = ["solid", "dashed", "dotted"];
const dashName = (t: T, d: Dash) => ({ solid: t("បន្ទាត់ពេញ", "Solid"), dashed: t("ដាច់ៗ", "Dashed"), dotted: t("ចុចៗ", "Dotted") })[d];
/** The button that is marked when nobody has chosen a width: the nearest one. */
const widthOf = (d: Drawing) => d.style?.width ?? (d.type === "fib" ? 1 : Math.round(LINE));

/** Angle alignment, on or off: steps of 45 degrees for what is drawn or edited from now on. */
export function AngleButton({ t, on, click }: { t: T; on: boolean; click: () => void }) {
  const name = t("តម្រង់មុំ 45°", "Angle alignment 45°");
  return (
    <button type="button" className="ic angle" title={name + " (Shift)"} aria-label={name} aria-pressed={on} onClick={click}>
      <DrawIcon name="angle" />
    </button>
  );
}

/** What can be done at once with the selected drawing. */
export function DrawingBar({ t, who, d, put, remove, settings, angle }: { t: T; who: string; d: Drawing; put: (d: Drawing) => void; remove: () => void; settings: () => void; angle: ReactNode }) {
  const [open, setOpen] = useState<"" | "color" | "dash" | "width">("");
  const can = CAN[d.type] ?? {};
  const style = (s: Style) => put({ ...d, style: { ...d.style, ...s } });
  const toggle = (name: typeof open) => setOpen(open === name ? "" : name);
  const [lock, hide] = [d.locked ? t("ដោះសោ", "Unlock") : t("ចាក់សោ", "Lock"), d.hidden ? t("បង្ហាញ", "Show") : t("លាក់", "Hide")];
  return (
    <Pop className="drawbar" role="toolbar" aria-label={t("គំនូរដែលបានជ្រើស", "Selected drawing")}>
      <div className="barrow">
        <button type="button" className="ic barcolor" title={t("ពណ៌", "Color")} aria-label={t("ពណ៌", "Color")} aria-expanded={open === "color"} onClick={() => toggle("color")}>
          <i style={{ background: d.color }} />
        </button>
        {can.line && (
          <>
            <button type="button" className="ic" title={t("រចនាប័ទ្មបន្ទាត់", "Line style")} aria-label={t("រចនាប័ទ្មបន្ទាត់", "Line style")} aria-expanded={open === "dash"} onClick={() => toggle("dash")}>
              <Line dash={d.style?.dash} />
            </button>
            <button type="button" className="ic barwidth" title={t("កម្រាស់បន្ទាត់", "Line width")} aria-label={t("កម្រាស់បន្ទាត់", "Line width")} aria-expanded={open === "width"} onClick={() => toggle("width")}>
              {widthOf(d)}px
            </button>
          </>
        )}
        {can.align && angle}
        <button type="button" className="ic" title={t("ការកំណត់", "Settings")} aria-label={t("ការកំណត់", "Settings")} onClick={settings}>
          <Settings2 />
        </button>
        <button type="button" className={"ic" + (d.locked ? " chosen" : "")} title={lock} aria-label={lock} onClick={() => put({ ...d, locked: !d.locked })}>
          {d.locked ? <Lock /> : <LockOpen />}
        </button>
        <button type="button" className={"ic" + (d.hidden ? " chosen" : "")} title={hide} aria-label={hide} onClick={() => put({ ...d, hidden: !d.hidden })}>
          {d.hidden ? <EyeOff /> : <Eye />}
        </button>
        <button type="button" className="ic" title={t("លុប", "Delete")} aria-label={t("លុប", "Delete")} disabled={d.locked} onClick={remove}>
          <Trash2 />
        </button>
      </div>
      {open === "color" && <ColorPanel t={t} who={who} value={d.color} change={(color) => put({ ...d, color })} />}
      {open === "dash" && (
        <div className="barrow barpick">
          {DASHES.map((x) => (
            <button key={x} type="button" className={"ic" + ((d.style?.dash ?? "solid") === x ? " chosen" : "")} title={dashName(t, x)} aria-label={dashName(t, x)} onClick={() => (style({ dash: x }), setOpen(""))}>
              <Line dash={x} />
            </button>
          ))}
        </div>
      )}
      {open === "width" && (
        <div className="barrow barpick">
          {WIDTHS.map((x) => (
            <button key={x} type="button" className={"ic" + (widthOf(d) === x ? " chosen" : "")} title={x + "px"} aria-label={x + "px"} onClick={() => (style({ width: x }), setOpen(""))}>
              <Line width={x} />
            </button>
          ))}
        </div>
      )}
    </Pop>
  );
}

const iso = (t: number, zone: number) => new Date((t + zone * 3600) * 1e3).toISOString().slice(0, 16);

/**
 * The settings of one drawing. Every change is on the chart at once; it is saved as one step when the dialog closes, and Cancel
 * leaves the drawing as it was.
 */
export function DrawingSettings(p: {
  t: T;
  who: string;
  title: string;
  drawing: Drawing;
  digits: number;
  side: "left" | "right"; // where the drawing is not
  zone: number; // hours to add for the clock of the time axis
  frames: string[];
  preview: (d: Drawing | null) => void;
  done: (d: Drawing | null) => void;
}) {
  const { t, who } = p;
  const [d, setD] = useState(p.drawing);
  const can = CAN[d.type] ?? {};
  const words = d.type === "text";
  const tabs = [
    ...(words ? [] : [["style", t("រចនាប័ទ្ម", "Style")] as const]),
    ...(can.text ? [["text", t("អក្សរ", "Text")] as const] : []),
    ...(can.time || can.price ? [["place", t("ទីតាំង", "Coordinates")] as const] : []),
    ["shown", t("ការបង្ហាញ", "Visibility")] as const,
  ];
  const [tab, setTab] = useState<(typeof tabs)[number][0]>(tabs[0][0]);
  const preview = useRef(p.preview);
  preview.current = p.preview;
  useEffect(() => preview.current(cleanLooks(d)), [d]);
  useEffect(() => () => preview.current(null), []);
  const style = (s: Style) => setD((x) => ({ ...x, style: { ...x.style, ...s } }));
  const label = (l: Label) => setD((x) => ({ ...x, label: { ...x.label, ...l } }));
  const keep = () => {
    // A text without words would be nothing on the chart, so it keeps the ones it had.
    const next = cleanLooks({ ...d, text: d.text?.trim() || (words ? p.drawing.text : undefined) });
    p.done(next);
  };
  const l = labelOf(d.type, d.label);
  const along = ALONG.includes(d.type);
  const box = BOXES.includes(d.type);
  const off = new Set(d.off);
  const frames = (next: Set<string>) => {
    const list = p.frames.filter((f) => next.has(f));
    // Shown on no timeframe is the same as hidden, and a hidden one can be found again.
    if (list.length === p.frames.length) setD((x) => ({ ...x, hidden: true, off: undefined }));
    else setD((x) => ({ ...x, off: [...(x.off ?? []).filter((f) => !p.frames.includes(f)), ...list] }));
  };
  const spot = (i: number, patch: { t?: number; p?: number }) =>
    setD((x) => {
      const next = { ...x.points[i], ...patch };
      return { ...x, points: x.points.map((q, n) => (n === i ? next : x.type === "channel" && i === 0 && n === 2 ? carry(x.points, next) : q)) };
    });
  // The third point of a channel is the start of its second line. It goes with the first point, so only its own fields change its width.
  const ends = handlesOf(d);
  const opacity = <Opacity label={t("ភាពច្បាស់នៃគំនូរ", "Drawing opacity")} min={0.1} value={d.style?.opacity ?? 1} change={(v) => style({ opacity: v })} />;
  return (
    <Modal side={p.side} title={p.title} close={keep}>
      <div className="settabs">
        <Segments label={t("ផ្នែក", "Section")} value={tab} change={setTab} choices={tabs} />
      </div>
      {tab === "style" && (
        <div className="setlist">
          <Colors t={t} who={who} label={can.fill ? t("ស៊ុម", "Border") : t("បន្ទាត់", "Line")} items={[{ label: can.fill ? t("ពណ៌ស៊ុម", "Border color") : t("ពណ៌បន្ទាត់", "Line color"), value: d.color, change: (color) => setD((x) => ({ ...x, color })) }]} />
          <div className="setrow">
            <span>{can.fill ? t("កម្រាស់ស៊ុម", "Border width") : t("កម្រាស់", "Width")}</span>
            <Segments label={t("កម្រាស់", "Width")} value={String(widthOf(d))} change={(v) => style({ width: +v })} choices={WIDTHS.map((w) => [String(w), w] as const)} />
          </div>
          <div className="setrow">
            <span>{t("ប្រភេទបន្ទាត់", "Line style")}</span>
            <Segments label={t("ប្រភេទបន្ទាត់", "Line style")} value={d.style?.dash ?? "solid"} change={(dash) => style({ dash })} choices={DASHES.map((x) => [x, <span key={x} title={dashName(t, x)} aria-label={dashName(t, x)}><Line dash={x} /></span>] as const)} />
          </div>
          {can.fill && (
            <>
              <Colors t={t} who={who} label={<><PaintBucket size={17} /> {t("ផ្ទៃខាងក្នុង", "Background")}</>} items={[{ label: t("ពណ៌ផ្ទៃ", "Fill color"), value: d.style?.fill ?? hex(d.color) ?? d.color, change: (fill) => style({ fill }) }]} />
              <Opacity label={t("ភាពច្បាស់នៃផ្ទៃ", "Fill opacity")} value={d.style?.fillOpacity ?? FILL} change={(v) => style({ fillOpacity: v })} />
            </>
          )}
          {opacity}
          {can.extend && (
            <>
              <label className="setrow">
                <span>{t("បន្តទៅឆ្វេង", "Extend left")}</span>
                <input type="checkbox" checked={!!d.style?.left} onChange={(e) => style({ left: e.target.checked })} />
              </label>
              <label className="setrow">
                <span>{t("បន្តទៅស្ដាំ", "Extend right")}</span>
                <input type="checkbox" checked={!!d.style?.right} onChange={(e) => style({ right: e.target.checked })} />
              </label>
            </>
          )}
        </div>
      )}
      {tab === "text" && (
        <div className="setlist">
          <textarea aria-label={t("អក្សរលើគំនូរ", "Drawing text")} rows={2} maxLength={MAX_TEXT} placeholder={t("ឧ. Support, Order Block", "For example: Support, Order Block")} value={d.text ?? ""} onChange={(e) => setD((x) => ({ ...x, text: e.target.value }))} />
          <Colors
            t={t}
            who={who}
            label={<><Type size={17} /> {t("អក្សរ", "Text")}</>}
            items={[{ label: t("ពណ៌អក្សរ", "Text color"), value: words ? d.color : (d.label?.color ?? d.color), change: (color) => (words ? setD((x) => ({ ...x, color })) : label({ color })) }]}
            side={
              <>
                <select aria-label={t("ទំហំអក្សរ", "Font size")} value={l.size} onChange={(e) => label({ size: +e.target.value })}>
                  {[...new Set([...SIZES, l.size])].sort((a, b) => a - b).map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
                <button type="button" className={"ic" + ((l.bold ?? words) ? " chosen" : "")} aria-pressed={l.bold ?? words} title={t("ដិត", "Bold")} aria-label={t("ដិត", "Bold")} onClick={() => label({ bold: !(l.bold ?? words) })}>
                  <Bold />
                </button>
                <button type="button" className={"ic" + (l.italic ? " chosen" : "")} aria-pressed={l.italic} title={t("ទ្រេត", "Italic")} aria-label={t("ទ្រេត", "Italic")} onClick={() => label({ italic: !l.italic })}>
                  <Italic />
                </button>
              </>
            }
          />
          {box && (
            <div className="setrow">
              <span>{t("ទីតាំងអក្សរ", "Text position")}</span>
              <Segments label={t("ទីតាំងអក្សរ", "Text position")} value={l.out ? "out" : "in"} change={(v) => label({ out: v === "out" })} choices={[["in", t("ខាងក្នុង", "Inside")], ["out", t("ខាងក្រៅ", "Outside")]]} />
            </div>
          )}
          <div className="setrow">
            <span>{t("ផ្ដេក", "Horizontal")}</span>
            <Segments
              label={t("ផ្ដេក", "Horizontal")}
              value={l.h}
              change={(h) => label({ h })}
              choices={[
                ["left", <AlignLeft key="l" size={18} aria-label={t("ឆ្វេង", "Left")} />],
                ["center", <AlignCenter key="c" size={18} aria-label={t("កណ្ដាល", "Center")} />],
                ["right", <AlignRight key="r" size={18} aria-label={t("ស្ដាំ", "Right")} />],
              ]}
            />
          </div>
          {!words && (
            <div className="setrow">
              <span>{t("បញ្ឈរ", "Vertical")}</span>
              <Segments
                label={t("បញ្ឈរ", "Vertical")}
                value={l.v}
                change={(v) => label({ v })}
                choices={along || d.type === "level" ? [["top", t("លើ", "Above")], ["middle", d.type === "channel" ? t("កណ្ដាល", "Middle") : t("ចំបន្ទាត់", "On line")], ["bottom", t("ក្រោម", "Below")]] : [["top", t("លើ", "Top")], ["middle", t("កណ្ដាល", "Middle")], ["bottom", t("ក្រោម", "Bottom")]]}
              />
            </div>
          )}
          {!words && d.type !== "level" && (
            <label className="setrow">
              <span>{along ? t("តម្រង់តាមបន្ទាត់", "Turn along the line") : t("អក្សរបញ្ឈរ", "Upright text")}</span>
              <input type="checkbox" checked={l.turn} onChange={(e) => label({ turn: e.target.checked })} />
            </label>
          )}
          {words && opacity}
        </div>
      )}
      {tab === "place" && (
        <div className="setlist">
          {ends.map((i, n) => (
            <fieldset key={i} disabled={d.locked}>
              {ends.length > 1 && <legend>{t("ចំណុច", "Point") + " " + (n + 1)}</legend>}
              {can.price && (
                <label className="setrow">
                  <span>{t("តម្លៃ", "Price")}</span>
                  <input type="number" step="any" inputMode="decimal" key={i === 2 ? d.points[0].p : undefined} defaultValue={+d.points[i].p.toFixed(p.digits)} onChange={(e) => e.target.value !== "" && Number.isFinite(+e.target.value) && spot(i, { p: +e.target.value })} />
                </label>
              )}
              {can.time && (
                <label className="setrow">
                  <span>{t("ពេលវេលា", "Time")}</span>
                  <input
                    type="datetime-local"
                    key={i === 2 ? d.points[0].t : undefined}
                    defaultValue={iso(d.points[i].t, p.zone)}
                    onChange={(e) => {
                      const at = Date.parse(e.target.value + "Z") / 1e3 - p.zone * 3600;
                      if (at > 0) spot(i, { t: at }); // false for NaN too
                    }}
                  />
                </label>
              )}
            </fieldset>
          ))}
          {d.locked && <p className="muted">{t("គំនូរនេះបានចាក់សោ។ ដោះសោជាមុនសិន ដើម្បីប្ដូរទីតាំង។", "This drawing is locked. Unlock it to change where it is.")}</p>}
        </div>
      )}
      {tab === "shown" && (
        <div className="setlist">
          <label className="setrow">
            <span>{t("បង្ហាញគំនូរនេះ", "Show this drawing")}</span>
            <input type="checkbox" checked={!d.hidden} onChange={(e) => setD((x) => ({ ...x, hidden: !e.target.checked }))} />
          </label>
          <label className="setrow">
            <span>{t("លើគ្រប់ Timeframe", "On every timeframe")}</span>
            <input type="checkbox" checked={!p.frames.some((f) => off.has(f))} disabled={d.hidden || !p.frames.some((f) => off.has(f))} onChange={() => setD((x) => ({ ...x, off: undefined }))} />
          </label>
          <div className="framechips" role="group" aria-label="Timeframes">
            {p.frames.map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={!off.has(f)}
                disabled={d.hidden}
                onClick={() => {
                  const next = new Set(off);
                  if (!next.delete(f)) next.add(f);
                  frames(next);
                }}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="setfoot">
        {(tab === "style" || tab === "text") && (
          <button type="button" className="btn-flat" title={t("រចនាប័ទ្មដើម", "Default style")} onClick={() => setD(({ style, label, ...x }) => x)}>
            <RotateCcw size={17} />
            {t("ដូចដើម", "Reset style")}
          </button>
        )}
        <div className="grow" />
        <button type="button" className="outline" onClick={() => p.done(null)}>
          {t("បោះបង់", "Cancel")}
        </button>
        <button type="button" className="primary" onClick={keep}>
          {t("រួចរាល់", "Done")}
        </button>
      </div>
    </Modal>
  );
}

type LookProps = { t: T; who: string; look: Look; change: (l: Look) => void; site: ChartTheme };
const kept = (t: T, who: string) => (who === "guest" ? t("រក្សាទុកក្នុង Browser នេះ។", "Kept in this browser.") : t("រក្សាទុកក្នុងគណនីរបស់អ្នក។", "Kept in your account."));
const Reset = ({ t, click }: { t: T; click: () => void }) => (
  <button type="button" className="btn-flat" onClick={click}>
    <RotateCcw size={17} />
    {t("កំណត់ដូចដើម", "Reset to default")}
  </button>
);

export function SymbolSettings({ t, who, look, change, site, candles }: LookProps & { candles: boolean }) {
  const paint = paintOf(look, site);
  const rows = [
    ["body", t("តួទៀន", "Body")],
    ["border", t("ស៊ុមទៀន", "Borders")],
    ["wick", t("ខ្សែទៀន", "Wicks")],
  ] as const;
  const set = (k: (typeof rows)[number][0], v: Partial<Pair>) => change({ ...look, [k]: { ...look[k], ...v } });
  return (
    <div className="setlist">
      {!candles && <p className="muted">{t("ពណ៌ទាំងនេះប្រើពេលក្រាហ្វជាប្រភេទទៀន។", "These colors are used when the chart type is Candles.")}</p>}
      {rows.map(([k, name]) => {
        const last = look[k].on && rows.every(([x]) => x === k || !look[x].on); // one of them has to stay
        return (
          <Colors
            key={k}
            t={t}
            who={who}
            off={!look[k].on}
            label={
              <label className="setcheck">
                <input type="checkbox" checked={look[k].on} disabled={last} onChange={(e) => set(k, { on: e.target.checked })} />
                {name}
              </label>
            }
            items={[
              { label: name + " · " + t("ឡើង", "Bullish"), value: paint[k].up, change: (up) => set(k, { up }) },
              { label: name + " · " + t("ចុះ", "Bearish"), value: paint[k].down, change: (down) => set(k, { down }) },
            ]}
          />
        );
      })}
      <div className="setfoot">
        <small className="muted">{kept(t, who)}</small>
        <div className="grow" />
        <Reset t={t} click={() => change({ ...look, ...CANDLE })} />
      </div>
    </div>
  );
}

export function AppearanceSettings({ t, who, look, change, site }: LookProps) {
  const paint = paintOf(look, site);
  // The first colour of one's own starts from what is on screen now.
  const set = (part: Part, c: string) => change({ ...look, theme: "custom", custom: { ...(look.theme === "custom" ? look.custom : { canvas: paint.theme.canvas }), [part]: c } });
  const row = (part: Part, label: string, value: string, side?: ReactNode, off = false) => <Colors key={part} t={t} who={who} label={label} off={off} side={side} items={[{ label, value, change: (c) => set(part, c) }]} />;
  const grid = (part: "vert" | "horz", label: string) =>
    row(part, label, paint[part].color, <input type="checkbox" aria-label={label + " · " + t("បង្ហាញ", "Show")} checked={look[part]} onChange={(e) => change({ ...look, [part]: e.target.checked })} />, !look[part]);
  return (
    <div className="setlist">
      <div className="settabs">
        <Segments
          label={t("រូបរាងក្រាហ្វ", "Chart theme")}
          value={look.theme}
          change={(theme) => change({ ...look, theme })}
          choices={[["site", t("ដូចគេហទំព័រ", "Website")], ["light", t("ភ្លឺ", "Light")], ["dark", t("ងងឹត", "Dark")], ["custom", t("ផ្ទាល់ខ្លួន", "Custom")]]}
        />
      </div>
      {row("canvas", t("ផ្ទៃខាងក្រោយ", "Background"), paint.theme.canvas)}
      {grid("vert", t("ក្រឡាបញ្ឈរ", "Vertical grid"))}
      {grid("horz", t("ក្រឡាផ្ដេក", "Horizontal grid"))}
      {row("price", t("អក្សរតម្លៃ", "Price scale text"), paint.price)}
      {row("time", t("អក្សរពេលវេលា", "Time scale text"), paint.time)}
      {row("cross", t("ទ្រនិច", "Crosshair"), paint.cross, <select aria-label={t("ប្រភេទបន្ទាត់ទ្រនិច", "Crosshair style")} value={look.cross} onChange={(e) => change({ ...look, cross: e.target.value as Dash })}>
        {DASHES.map((x) => (
          <option key={x} value={x}>
            {dashName(t, x)}
          </option>
        ))}
      </select>)}
      <div className="setfoot">
        <small className="muted">{kept(t, who)}</small>
        <div className="grow" />
        <Reset t={t} click={() => change({ ...look, ...SCENE })} />
      </div>
    </div>
  );
}
