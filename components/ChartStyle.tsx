"use client";
// The settings of a drawing, of the candles and of the chart.
import { AlignCenter, AlignLeft, AlignRight, Bold, Italic, PaintBucket, RotateCcw, Type } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CANDLE, paintOf, SCENE, type Look, type Pair, type Part } from "@/lib/chartLook";
import { hex, mix } from "@/lib/color";
import { inkOn } from "@/lib/data";
import { ALONG, BOXES, CAN, cleanLooks, FILL, labelOf, MAX_TEXT, opacityOf, PLAIN, SIZES, spoken, type Dash, type Font, type Label, type Style } from "@/lib/drawingStyle";
import { carry, handlesOf, type Drawing } from "@/lib/drawings";
import { WIDE } from "@/lib/draw/tools";
import type { ChartTheme } from "@/lib/themes";
import type { Prefs } from "@/lib/toolPrefs";
import { LevelEditor, Scenes, Templates } from "./LookParts";
import { Segments } from "./Parts";
import { Colors, DASHES, dashName, kept, Line, Opacity, plain, Reset, widthOf, widthsOf } from "./StyleParts";
import { DrawIcon, Modal, type T } from "./ui";

/** Angle alignment, on or off: steps of 45 degrees for what is drawn or edited from now on. */
export function AngleButton({ t, on, click }: { t: T; on: boolean; click: () => void }) {
  const name = t("តម្រង់មុំ 45°", "Angle alignment 45°");
  return (
    <button type="button" className="ic angle" title={name + " (Shift)"} aria-label={name} aria-pressed={on} onClick={click}>
      <DrawIcon name="angle" />
    </button>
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
  first?: string; // the tab that is open at the beginning
  theme: ChartTheme;
  prefs: Prefs;
  setPrefs: (p: Prefs) => void;
  preview: (d: Drawing | null) => void;
  done: (d: Drawing | null) => void;
}) {
  const { t, who } = p;
  const [d, setD] = useState(p.drawing);
  const can = CAN[d.type] ?? {};
  const words = spoken(d.type);
  const alone = PLAIN.includes(d.type); // only words, nothing beside them
  const boxed = d.type === "note" || d.type === "callout"; // its words always have a box
  const beside = ["pnote", "callout", "flag", "up", "down"].includes(d.type); // its words have one place only
  const tabs = [
    ...(alone ? [] : [["style", t("រចនាប័ទ្ម", "Style")] as const]),
    ...(can.text ? [["text", t("អក្សរ", "Text")] as const] : []),
    ...(can.time || can.price ? [["place", t("ទីតាំង", "Coordinates")] as const] : []),
    ["shown", t("ការបង្ហាញ", "Visibility")] as const,
    ["looks", t("គំរូ", "Presets")] as const,
  ];
  const [tab, setTab] = useState<(typeof tabs)[number][0]>(tabs.find(([k]) => k === p.first)?.[0] ?? tabs[0][0]);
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
      return { ...x, points: x.points.map((q, n) => (n === i ? next : WIDE.includes(x.type) && i === 0 && n === 2 ? carry(x.points, next) : q)) };
    });
  // The third point of a channel is the start of its second line. It goes with the first point, so only its own fields change its width.
  const ends = handlesOf(d);
  const opacity = <Opacity label={t("ភាពច្បាស់នៃគំនូរ", "Drawing opacity")} min={0.1} value={opacityOf(d.type, d.style)} change={(v) => style({ opacity: v })} />;
  const check = (name: string, key: "start" | "end" | "mid" | "shut" | "stats" | "prices" | "times", usual = false) => (
    <label className="setrow">
      <span>{name}</span>
      <input type="checkbox" checked={d.style?.[key] ?? usual} onChange={(e) => style({ [key]: e.target.checked })} />
    </label>
  );
  return (
    <Modal side={p.side} title={p.title} close={keep}>
      <div className="settabs">
        <Segments label={t("ផ្នែក", "Section")} value={tab} change={setTab} choices={tabs} />
      </div>
      {tab === "style" && (
        <div className="setlist">
          {can.zones && (
            <Colors
              t={t}
              who={who}
              label={t("គោលដៅ និង Stop", "Target and stop")}
              items={[
                { label: t("ពណ៌គោលដៅ", "Target color"), value: d.style?.gain ?? p.theme.up, change: (gain) => style({ gain }) },
                { label: t("ពណ៌ Stop", "Stop color"), value: d.style?.loss ?? p.theme.down, change: (loss) => style({ loss }) },
              ]}
            />
          )}
          <Colors t={t} who={who} label={can.fill ? t("ស៊ុម", "Border") : t("បន្ទាត់", "Line")} items={[{ label: can.fill ? t("ពណ៌ស៊ុម", "Border color") : t("ពណ៌បន្ទាត់", "Line color"), value: d.color, change: (color) => setD((x) => ({ ...x, color })) }]} />
          <div className="setrow">
            <span>{can.fill ? t("កម្រាស់ស៊ុម", "Border width") : t("កម្រាស់", "Width")}</span>
            <Segments label={t("កម្រាស់", "Width")} value={String(widthOf(d))} change={(v) => style({ width: +v })} choices={widthsOf(d.type).map((w) => [String(w), w] as const)} />
          </div>
          <div className="setrow">
            <span>{t("ប្រភេទបន្ទាត់", "Line style")}</span>
            <Segments label={t("ប្រភេទបន្ទាត់", "Line style")} value={d.style?.dash ?? "solid"} change={(dash) => style({ dash })} choices={DASHES.map((x) => [x, <span key={x} title={dashName(t, x)} aria-label={dashName(t, x)}><Line dash={x} /></span>] as const)} />
          </div>
          {can.fill && (
            <>
              {!can.zones && <Colors t={t} who={who} label={<><PaintBucket size={17} /> {t("ផ្ទៃខាងក្នុង", "Background")}</>} items={[{ label: t("ពណ៌ផ្ទៃ", "Fill color"), value: d.style?.fill ?? hex(d.color) ?? d.color, change: (fill) => style({ fill }) }]} />}
              <Opacity label={t("ភាពច្បាស់នៃផ្ទៃ", "Fill opacity")} value={d.style?.fillOpacity ?? (can.zones ? 0.16 : FILL)} change={(v) => style({ fillOpacity: v })} />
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
          {can.heads && (
            <>
              {check(t("ព្រួញខាងដើម", "Arrow at the start"), "start")}
              {check(t("ព្រួញខាងចុង", "Arrow at the end"), "end")}
            </>
          )}
          {can.mid && check(t("បន្ទាត់កណ្ដាល", "Middle line"), "mid")}
          {can.stats && check(t("ព័ត៌មាន (ចម្ងាយ ពេល មុំ)", "Statistics (distance, time, angle)"), "stats", d.type === "info")}
          {d.type === "polyline" && check(t("បិទរាង", "Closed shape"), "shut")}
          {can.price && check(t("ស្លាកលើមាត្រដ្ឋានតម្លៃ", "Labels on the price scale"), "prices")}
          {can.time && check(t("ស្លាកលើមាត្រដ្ឋានពេល", "Labels on the time scale"), "times")}
          {can.levels && <LevelEditor t={t} who={who} d={d} dark={p.theme.dark} set={(levels) => setD((x) => ({ ...x, levels }))} />}
        </div>
      )}
      {tab === "looks" && <Templates t={t} d={d} set={setD} prefs={p.prefs} change={p.setPrefs} />}
      {tab === "text" && (
        <div className="setlist">
          <textarea aria-label={t("អក្សរលើគំនូរ", "Drawing text")} rows={3} maxLength={MAX_TEXT} placeholder={t("ឧ. Support, Order Block", "For example: Support, Order Block")} value={d.text ?? ""} onChange={(e) => setD((x) => ({ ...x, text: e.target.value }))} />
          <Colors
            t={t}
            who={who}
            label={<><Type size={17} /> {t("អក្សរ", "Text")}</>}
            items={[{ label: t("ពណ៌អក្សរ", "Text color"), value: alone && !boxed ? d.color : (d.label?.color ?? (boxed ? inkOn(hex(d.color) ?? "#808080") : d.color)), change: (color) => (alone && !boxed ? setD((x) => ({ ...x, color })) : label({ color })) }]}
            side={
              <>
                <select aria-label={t("ទំហំអក្សរ", "Font size")} value={l.size} onChange={(e) => label({ size: +e.target.value })}>
                  {[...new Set([...SIZES, l.size])].sort((a, b) => a - b).map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
                <button type="button" className={"ic" + ((l.bold ?? d.type === "text") ? " chosen" : "")} aria-pressed={l.bold ?? d.type === "text"} title={t("ដិត", "Bold")} aria-label={t("ដិត", "Bold")} onClick={() => label({ bold: !(l.bold ?? d.type === "text") })}>
                  <Bold />
                </button>
                <button type="button" className={"ic" + (l.italic ? " chosen" : "")} aria-pressed={l.italic} title={t("ទ្រេត", "Italic")} aria-label={t("ទ្រេត", "Italic")} onClick={() => label({ italic: !l.italic })}>
                  <Italic />
                </button>
              </>
            }
          />
          <div className="setrow">
            <span>{t("ពុម្ពអក្សរ", "Font")}</span>
            <select aria-label={t("ពុម្ពអក្សរ", "Font")} value={l.font} onChange={(e) => label({ font: e.target.value as Font })}>
              <option value="sans">Sans</option>
              <option value="serif">Serif</option>
              <option value="mono">Mono</option>
            </select>
          </div>
          <Colors
            t={t}
            who={who}
            label={
              <label className="setcheck">
                <input type="checkbox" checked={!!l.bg || boxed} disabled={boxed} onChange={(e) => label({ bg: e.target.checked ? "#fff3c4" : undefined })} />
                {t("ផ្ទៃក្រោយអក្សរ", "Text background")}
              </label>
            }
            off={!l.bg && !boxed}
            items={[{ label: t("ពណ៌ផ្ទៃអក្សរ", "Text background color"), value: l.bg ?? hex(d.color) ?? "#fff3c4", change: (bg) => label({ bg }) }]}
          />
          {(l.bg || boxed) && <Opacity label={t("ភាពច្បាស់នៃផ្ទៃអក្សរ", "Background opacity")} value={l.bgOpacity} change={(v) => label({ bgOpacity: v })} />}
          <Opacity label={t("ភាពច្បាស់នៃអក្សរ", "Text opacity")} min={0.1} value={l.opacity} change={(v) => label({ opacity: v })} />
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
          {!alone && !beside && (
            <div className="setrow">
              <span>{t("បញ្ឈរ", "Vertical")}</span>
              <Segments
                label={t("បញ្ឈរ", "Vertical")}
                value={l.v}
                change={(v) => label({ v })}
                choices={along || d.type === "level" || d.type === "hray" ? [["top", t("លើ", "Above")], ["middle", d.type === "channel" ? t("កណ្ដាល", "Middle") : t("ចំបន្ទាត់", "On line")], ["bottom", t("ក្រោម", "Below")]] : [["top", t("លើ", "Top")], ["middle", t("កណ្ដាល", "Middle")], ["bottom", t("ក្រោម", "Bottom")]]}
              />
            </div>
          )}
          {!alone && !beside && !["level", "hray"].includes(d.type) && (
            <label className="setrow">
              <span>{along ? t("តម្រង់តាមបន្ទាត់", "Turn along the line") : t("អក្សរបញ្ឈរ", "Upright text")}</span>
              <input type="checkbox" checked={l.turn} onChange={(e) => label({ turn: e.target.checked })} />
            </label>
          )}
          {alone && opacity}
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
                  <input type="number" step="any" inputMode="decimal" key={i === 2 && WIDE.includes(d.type) ? d.points[0].p : undefined} defaultValue={+d.points[i].p.toFixed(p.digits)} onChange={(e) => e.target.value !== "" && Number.isFinite(+e.target.value) && spot(i, { p: +e.target.value })} />
                </label>
              )}
              {can.time && (
                <label className="setrow">
                  <span>{t("ពេលវេលា", "Time")}</span>
                  <input
                    type="datetime-local"
                    key={i === 2 && WIDE.includes(d.type) ? d.points[0].t : undefined}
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
          <button type="button" className="btn-flat" title={t("រចនាប័ទ្មដើម", "Default style")} onClick={() => setD(plain)}>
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
export function SymbolSettings({ t, who, look, change, site, candles }: LookProps & { candles: boolean }) {
  const paint = paintOf(look, site);
  const rows = [
    ["body", t("តួទៀន", "Body")],
    ["border", t("ស៊ុមទៀន", "Borders")],
    ["wick", t("ខ្សែទៀន", "Wicks")],
  ] as const;
  const set = (k: (typeof rows)[number][0], v: Partial<Pair>) => change({ ...look, [k]: { ...look[k], ...v } });
  const volume = (v: NonNullable<Look["vol"]>) => change({ ...look, vol: { ...look.vol, ...v } });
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
      <Colors
        t={t}
        who={who}
        label="Volume"
        items={[
          { label: "Volume · " + t("ឡើង", "Bullish"), value: look.vol?.up ?? paint.theme.up, change: (up) => volume({ up }) },
          { label: "Volume · " + t("ចុះ", "Bearish"), value: look.vol?.down ?? paint.theme.down, change: (down) => volume({ down }) },
        ]}
      />
      <Opacity label={t("ភាពច្បាស់ Volume", "Volume opacity")} min={0.05} value={look.vol?.opacity ?? (paint.theme.dark ? 0.5 : 0.35)} change={(opacity) => volume({ opacity })} />
      <div className="setfoot">
        <small className="muted">{kept(t, who)}</small>
        <div className="grow" />
        <Reset t={t} click={() => change({ ...look, ...CANDLE, vol: undefined })} />
      </div>
    </div>
  );
}

export function AppearanceSettings({ t, who, look, change, site, prefs, setPrefs }: LookProps & { prefs: Prefs; setPrefs: (p: Prefs) => void }) {
  const paint = paintOf(look, site);
  // The first colour of one's own starts from what is on screen now.
  const set = (part: Part, c: string) => change({ ...look, theme: "custom", custom: { ...(look.theme === "custom" ? look.custom : { canvas: paint.theme.canvas }), [part]: c } });
  const sky = (c?: string) => change({ ...look, theme: "custom", custom: look.theme === "custom" ? look.custom : { canvas: paint.theme.canvas }, sky: c });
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
          choices={[["site", t("ដូចគេហទំព័រ", "Website")], ["light", t("ភ្លឺ", "Light")], ["dark", t("ងងឹត", "Dark")], ["emerald", "Emerald"], ["custom", t("ផ្ទាល់ខ្លួន", "Custom")]]}
        />
      </div>
      {row("canvas", t("ផ្ទៃខាងក្រោយ", "Background"), paint.theme.canvas)}
      <Colors
        t={t}
        who={who}
        off={!paint.sky}
        label={
          <label className="setcheck">
            <input type="checkbox" checked={!!paint.sky} onChange={(e) => sky(e.target.checked ? mix(paint.theme.canvas, paint.theme.accent, 0.18) : undefined)} />
            {t("ពណ៌ពីរ (Gradient)", "Two colors (gradient)")}
          </label>
        }
        items={[{ label: t("ពណ៌ខាងលើ", "Upper color"), value: paint.sky ?? paint.theme.canvas, change: sky }]}
      />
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
      <Scenes t={t} look={look} change={change} prefs={prefs} setPrefs={setPrefs} ground={(l) => paintOf(l, site).theme.canvas} />
      <div className="setfoot">
        <small className="muted">{kept(t, who)}</small>
        <div className="grow" />
        <Reset t={t} click={() => change({ ...look, ...SCENE, sky: undefined })} />
      </div>
    </div>
  );
}
