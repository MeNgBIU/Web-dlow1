"use client";
// The small bar over the chart for the selected drawing, and the one for several.
import { CopyPlus, Ellipsis, Eye, EyeOff, Group, LayoutTemplate, Lock, LockOpen, Magnet, PaintBucket, Settings2, Trash2, Type, Ungroup } from "lucide-react";
import { useRef, useState, type MouseEvent, type ReactNode } from "react";
import type { ToolState } from "@/lib/chartEngine";
import { hex } from "@/lib/color";
import type { Drawing } from "@/lib/drawings";
import { CAN, type Style, type XY } from "@/lib/drawingStyle";
import type { Template } from "@/lib/toolPrefs";
import { Handle, useFloat } from "./DrawTools";
import { ColorPanel, DASHES, dashName, Line, plain, widthOf, widthsOf } from "./StyleParts";
import { Pop, type T } from "./ui";

/** The magnet, for what is drawn or edited from now on. */
export function MagnetButton({ t, on, click }: { t: T; on: boolean; click: () => void }) {
  const name = t("ឆក់ជាប់តម្លៃ", "Magnet");
  return (
    <button type="button" className="ic angle" title={name + " (Ctrl)"} aria-label={name} aria-pressed={on} onClick={click}>
      <Magnet />
    </button>
  );
}

type Common = {
  t: T;
  who: string;
  act: (name: string, value?: string) => void;
  more: (at: XY) => void;
  grips: () => XY[];
};
const below = (e: MouseEvent): XY => {
  const r = e.currentTarget.getBoundingClientRect();
  return { x: r.left, y: r.bottom + 6 };
};
type Extra = { cls?: string; open?: boolean; off?: boolean };
const Button = ({ name, icon, click, cls = "", open, off }: { name: string; icon: ReactNode; click: (e: MouseEvent) => void } & Extra) => (
  <button type="button" className={"ic " + cls} title={name} aria-label={name} aria-expanded={open} disabled={off} onClick={click}>
    {icon}
  </button>
);

type BarProps = Common & { d: Drawing; put: (d: Drawing) => void; settings: (tab?: string) => void; angle: ReactNode; magnet: ReactNode; templates: Template[] };
/** What can be done at once with the selected drawing. On a phone only what is needed most; the rest is behind the last button. */
export function DrawingBar({ t, who, d, put, act, settings, angle, magnet, more, grips, templates }: BarProps) {
  const [open, setOpen] = useState<"" | "color" | "fill" | "dash" | "width" | "looks">("");
  const box = useRef<HTMLDivElement>(null);
  const { style: place, handle } = useFloat(box, "drawing", grips, d.id);
  const can = CAN[d.type] ?? {};
  const style = (s: Style) => put({ ...d, style: { ...d.style, ...s } });
  const toggle = (name: typeof open) => setOpen(open === name ? "" : name);
  const [lock, hide] = [d.locked ? t("ដោះសោ", "Unlock") : t("ចាក់សោ", "Lock"), d.hidden ? t("បង្ហាញ", "Show") : t("លាក់", "Hide")];
  const mine = templates.filter((x) => x.type === d.type);
  return (
    <Pop className="drawbar" role="toolbar" aria-label={t("គំនូរដែលបានជ្រើស", "Selected drawing")} style={place} data-float="drawing">
      <div className="barrow" ref={box}>
        <Handle t={t} {...handle} />
        {!!mine.length && <Button name={t("គំរូ", "Templates")} icon={<LayoutTemplate />} click={() => toggle("looks")} cls="wideonly" open={open === "looks"} />}
        <Button name={t("ពណ៌", "Color")} icon={<i style={{ background: d.color }} />} click={() => toggle("color")} cls="barcolor" open={open === "color"} />
        {can.fill && !can.zones && <Button name={t("ពណ៌ផ្ទៃ", "Fill color")} icon={<PaintBucket />} click={() => toggle("fill")} cls="wideonly" open={open === "fill"} />}
        {can.text && <Button name={t("អក្សរ", "Text")} icon={<Type />} click={() => settings("text")} cls="wideonly" />}
        {can.line && (
          <>
            <Button name={t("រចនាប័ទ្មបន្ទាត់", "Line style")} icon={<Line dash={d.style?.dash} />} click={() => toggle("dash")} cls="wideonly" open={open === "dash"} />
            <Button name={t("កម្រាស់បន្ទាត់", "Line width")} icon={widthOf(d) + "px"} click={() => toggle("width")} cls="barwidth wideonly" open={open === "width"} />
          </>
        )}
        {can.align && angle}
        {(can.time || can.price) && magnet}
        <Button name={t("ការកំណត់", "Settings")} icon={<Settings2 />} click={() => settings()} />
        <Button name={t("ចម្លងនៅជាប់", "Duplicate")} icon={<CopyPlus />} click={() => act("duplicate")} />
        <Button name={lock} icon={d.locked ? <Lock /> : <LockOpen />} click={() => put({ ...d, locked: !d.locked })} cls={(d.locked ? "chosen" : "") + (can.align ? " wideonly" : "")} />
        <Button name={hide} icon={d.hidden ? <EyeOff /> : <Eye />} click={() => put({ ...d, hidden: !d.hidden })} cls={"wideonly" + (d.hidden ? " chosen" : "")} />
        <Button name={t("លុប", "Delete")} icon={<Trash2 />} click={() => act("delete")} off={d.locked} />
        <Button name={t("ច្រើនទៀត", "More")} icon={<Ellipsis />} click={(e) => more(below(e))} />
      </div>
      {open === "color" && <ColorPanel t={t} who={who} value={d.color} change={(color) => put({ ...d, color })} />}
      {open === "fill" && <ColorPanel t={t} who={who} value={d.style?.fill ?? hex(d.color) ?? d.color} change={(fill) => style({ fill })} />}
      {open === "looks" && (
        <div className="barlist">
          {mine.map((x) => (
            <button key={x.id} type="button" onClick={() => (put({ ...plain(d), ...x.look }), setOpen(""))}>
              <i style={{ background: x.look.color ?? d.color }} />
              {x.name}
            </button>
          ))}
        </div>
      )}
      {open === "dash" && (
        <div className="barrow barpick">
          {DASHES.map((x) => (
            <Button key={x} name={dashName(t, x)} icon={<Line dash={x} />} click={() => (style({ dash: x }), setOpen(""))} cls={(d.style?.dash ?? "solid") === x ? "chosen" : ""} />
          ))}
        </div>
      )}
      {open === "width" && (
        <div className="barrow barpick">
          {widthsOf(d.type).map((x) => (
            <Button key={x} name={x + "px"} icon={<Line width={Math.min(x, 12)} />} click={() => (style({ width: x }), setOpen(""))} cls={widthOf(d) === x ? "chosen" : ""} />
          ))}
        </div>
      )}
    </Pop>
  );
}

/** The same for several drawings at once. */
export function ManyBar({ t, who, s, act, edit, more, grips }: Common & { s: ToolState; edit: (change: (d: Drawing) => Drawing) => void }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const { style, handle } = useFloat(box, "drawing", grips, s.ids.join());
  const some = s.list.filter((d) => s.ids.includes(d.id));
  const [locked, hidden, grouped] = [some.every((d) => d.locked), some.every((d) => d.hidden), some.some((d) => d.group)];
  return (
    <Pop className="drawbar" role="toolbar" aria-label={t("គំនូរដែលបានជ្រើស", "Selected drawings")} style={style} data-float="drawing">
      <div className="barrow" ref={box}>
        <Handle t={t} {...handle} />
        <b className="barcount">{s.ids.length}</b>
        <Button name={t("ពណ៌", "Color")} icon={<i style={{ background: some[0]?.color }} />} click={() => setOpen(!open)} cls="barcolor" open={open} />
        <Button name={t("ចម្លងនៅជាប់", "Duplicate")} icon={<CopyPlus />} click={() => act("duplicate")} />
        {grouped ? <Button name={t("បំបែកក្រុម", "Ungroup")} icon={<Ungroup />} click={() => act("ungroup")} /> : <Button name={t("ដាក់ជាក្រុម", "Group")} icon={<Group />} click={() => act("group")} />}
        <Button name={locked ? t("ដោះសោ", "Unlock") : t("ចាក់សោ", "Lock")} icon={locked ? <Lock /> : <LockOpen />} click={() => act(locked ? "unlock" : "lock")} />
        <Button name={hidden ? t("បង្ហាញ", "Show") : t("លាក់", "Hide")} icon={hidden ? <EyeOff /> : <Eye />} click={() => act(hidden ? "show" : "hide")} cls="wideonly" />
        <Button name={t("លុប", "Delete")} icon={<Trash2 />} click={() => act("delete")} off={locked} />
        <Button name={t("ច្រើនទៀត", "More")} icon={<Ellipsis />} click={(e) => more(below(e))} />
      </div>
      {open && <ColorPanel t={t} who={who} value={some[0]?.color ?? "#2166ee"} change={(color) => edit((d) => ({ ...d, color }))} />}
    </Pop>
  );
}
