"use client";
// Everything to choose a drawing tool with, and to look after the drawings: the list of a group, the library, the bar of starred tools, the
// menu of a drawing, the list of all drawings, and the keys.
import { ArrowDown, ArrowUp, BringToFront, Captions, CaptionsOff, ClipboardPaste, Copy, CopyPlus, Eye, EyeOff, GripVertical, Group, Layers, Lock, LockOpen, Magnet, Pencil, Redo2, RotateCcw, Search, SendToBack, Settings2, SquareCheckBig, Star, Trash2, Undo2, Ungroup, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent as Keys, type PointerEvent, type ReactNode, type RefObject } from "react";
import type { ToolState } from "@/lib/chartEngine";
import { load, save } from "@/lib/data";
import { GROUPS, POSITIONS, toolOf, TOOLS, type Group as GroupId, type ToolId } from "@/lib/draw/tools";
import type { Drawing } from "@/lib/drawings";
import type { XY } from "@/lib/drawingStyle";
import type { SyncState } from "@/lib/drawingSync";
import { keysOf, keyText, MOUSE, SHORTCUTS } from "@/lib/shortcuts";
import type { Cursor, Prefs } from "@/lib/toolPrefs";
import { ToolIcon } from "./ToolIcon";
import { Modal, Pop, type T } from "./ui";

export const RAIL: GroupId[] = ["lines", "channels", "fib", "shapes", "notes", "measure", "patterns"];
export const groupTools = (g: GroupId) => (Object.keys(TOOLS) as ToolId[]).filter((id) => TOOLS[id].group === g);
export const toolName = (t: T, type: string) => {
  const tool = toolOf(type);
  return tool ? t(tool.km, tool.en) : type === "eraser" ? t("ជ័រលុប", "Eraser") : t("គំនូរ", "Drawing");
};
/** What a drawing is called in lists: the person's own name, its first words, or its tool. */
export const drawingName = (t: T, d: Drawing) => d.name || (d.text ? d.text.split("\n")[0].slice(0, 40) : toolName(t, d.type));
export const CURSORS: [Cursor | "eraser", string, string, string][] = [
  ["cross", "cross", "ទ្រនិច", "Crosshair"],
  ["arrow", "pointer", "ព្រួញធម្មតា", "Arrow pointer"],
  ["dot", "dot", "ចំណុច", "Dot"],
  ["eraser", "eraser", "ជ័រលុប", "Eraser"],
];

const Keyed = ({ name, keys }: { name: string; keys?: string }) => (
  <>
    <span>{name}</span>
    {keys && <kbd>{keyText(keys)}</kbd>}
  </>
);
/** Arrow keys go through the buttons of a list, Home and End to its ends. */
function walk(e: Keys<HTMLElement>) {
  if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
  e.preventDefault();
  const all = [...e.currentTarget.querySelectorAll<HTMLElement>("button:not(:disabled):not(.starframe)")];
  const i = all.indexOf(document.activeElement as HTMLElement);
  all[e.key === "Home" ? 0 : e.key === "End" ? all.length - 1 : (i + (e.key === "ArrowDown" ? 1 : -1) + all.length) % all.length]?.focus();
}
const StarButton = ({ t, on, name, click }: { t: T; on: boolean; name: string; click: () => void }) => {
  const label = (on ? t("ដកចេញពីចំណូលចិត្ត", "Remove from favorites") : t("ដាក់ក្នុងចំណូលចិត្ត", "Add to favorites")) + ": " + name;
  return (
    <button type="button" className="ic starframe" aria-pressed={on} aria-label={label} title={label} onClick={click}>
      <Star fill={on ? "currentColor" : "none"} />
    </button>
  );
};
export const starred = (p: Prefs, id: string): Prefs => ({ ...p, stars: p.stars.includes(id) ? p.stars.filter((x) => x !== id) : [...p.stars, id], bar: p.stars.includes(id) ? p.bar : true });

/** The tools of one group, beside their button. `top`: its height on the chart. */
export function ToolMenu({ t, title, top, prefs, change, tools, now, pick }: { t: T; title: string; top: number; prefs: Prefs; change: (p: Prefs) => void; tools: ToolId[]; now: string; pick: (id: string) => void }) {
  return (
    <Pop className="shapes toolmenu" role="menu" aria-label={title} style={{ "--at": Math.round(top) + "px", "--rows": tools.length } as CSSProperties} onKeyDown={walk}>
      {tools.map((id) => (
        <div key={id} className={"toolrow" + (now === id ? " chosen" : "")}>
          <button type="button" role="menuitemradio" aria-checked={now === id} onClick={() => pick(id)}>
            <ToolIcon name={id} />
            <Keyed name={toolName(t, id)} keys={keysOf("tool", id)} />
          </button>
          <StarButton t={t} on={prefs.stars.includes(id)} name={toolName(t, id)} click={() => change(starred(prefs, id))} />
        </div>
      ))}
    </Pop>
  );
}
export function CursorMenu({ t, top, now, pick }: { t: T; top: number; now: string; pick: (c: Cursor | "eraser") => void }) {
  return (
    <Pop className="shapes toolmenu" role="menu" aria-label={t("ទ្រនិច", "Cursor")} style={{ "--at": Math.round(top) + "px", "--rows": 4 } as CSSProperties} onKeyDown={walk}>
      {CURSORS.map(([id, icon, km, en]) => (
        <div key={id} className={"toolrow" + (now === id ? " chosen" : "")}>
          <button type="button" role="menuitemradio" aria-checked={now === id} onClick={() => pick(id)}>
            <ToolIcon name={icon} />
            <span>{t(km, en)}</span>
          </button>
        </div>
      ))}
    </Pop>
  );
}
export function MagnetMenu({ t, top, on, pull, pick }: { t: T; top: number; on: boolean; pull: string; pick: (v: "off" | "weak" | "strong") => void }) {
  const now = on ? pull : "off";
  return (
    <Pop className="shapes toolmenu" role="menu" aria-label={t("មេដែក", "Magnet")} style={{ "--at": Math.round(top) + "px", "--rows": 4 } as CSSProperties} onKeyDown={walk}>
      {(
        [
          ["off", t("បិទ", "Off"), ""],
          ["weak", t("ខ្សោយ", "Weak"), t("ចាប់តែពេលនៅជិតតម្លៃទៀន", "Only near a price of a candle")],
          ["strong", t("ខ្លាំង", "Strong"), t("ចាប់ជានិច្ច", "Always holds")],
        ] as const
      ).map(([id, name, note]) => (
        <div key={id} className={"toolrow" + (now === id ? " chosen" : "")}>
          <button type="button" role="menuitemradio" aria-checked={now === id} onClick={() => pick(id)}>
            {id === "off" ? <X /> : <Magnet />}
            <span>
              {name}
              {note && <small>{note}</small>}
            </span>
          </button>
        </div>
      ))}
    </Pop>
  );
}

/** All the tools, with a search, and the starred ones in their own order. */
export function Library({ t, prefs, change, pick, keep, setKeep, close, help }: { t: T; prefs: Prefs; change: (p: Prefs) => void; pick: (id: string) => void; keep: boolean; setKeep: () => void; close: () => void; help: () => void }) {
  const [words, setWords] = useState("");
  const wanted = words.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const fits = (id: ToolId) => wanted.every((w) => (TOOLS[id].km + " " + TOOLS[id].en + " " + id).toLowerCase().includes(w));
  const move = (i: number, by: number) => {
    const stars = [...prefs.stars];
    [stars[i], stars[i + by]] = [stars[i + by], stars[i]];
    change({ ...prefs, stars });
  };
  const row = (id: ToolId, extra?: ReactNode) => (
    <div className="toolrow" key={id}>
      <button type="button" onClick={() => pick(id)}>
        <ToolIcon name={id} />
        <Keyed name={toolName(t, id)} keys={keysOf("tool", id)} />
      </button>
      {extra}
      <StarButton t={t} on={prefs.stars.includes(id)} name={toolName(t, id)} click={() => change(starred(prefs, id))} />
    </div>
  );
  const found = GROUPS.map(([g, km, en]) => [t(km, en), groupTools(g).filter(fits)] as const).filter(([, list]) => list.length);
  return (
    <Modal side="left" title={t("ឧបករណ៍គូរ", "Drawing tools")} close={close}>
      <label className="toolsearch">
        <Search size={18} />
        <input type="search" value={words} placeholder={t("ស្វែងរកឧបករណ៍", "Search tools")} aria-label={t("ស្វែងរកឧបករណ៍", "Search tools")} onChange={(e) => setWords(e.target.value)} />
      </label>
      <div className="toolset">
        {!wanted.length && (
          <section>
            <h3>{t("ចំណូលចិត្ត", "Favorites")}</h3>
            {!prefs.stars.length && <p className="muted">{t("ចុចផ្កាយ ដើម្បីដាក់ឧបករណ៍ក្នុងរបារលើក្រាហ្វ។", "Star a tool to put it in a small bar on the chart.")}</p>}
            {prefs.stars.map((id, i) =>
              row(
                id as ToolId,
                <>
                  <button type="button" className="ic" disabled={!i} aria-label={t("ឡើងលើ", "Move up") + ": " + toolName(t, id)} onClick={() => move(i, -1)}>
                    <ArrowUp size={17} />
                  </button>
                  <button type="button" className="ic" disabled={i === prefs.stars.length - 1} aria-label={t("ចុះក្រោម", "Move down") + ": " + toolName(t, id)} onClick={() => move(i, 1)}>
                    <ArrowDown size={17} />
                  </button>
                </>,
              ),
            )}
            {!!prefs.stars.length && (
              <label className="setrow">
                <span>{t("បង្ហាញរបារចំណូលចិត្ត", "Show the favorites bar")}</span>
                <input type="checkbox" checked={prefs.bar} onChange={() => change({ ...prefs, bar: !prefs.bar })} />
              </label>
            )}
            <label className="setrow">
              <span>{t("គូរបន្តដោយឧបករណ៍ដដែល", "Keep drawing with the same tool")}</span>
              <input type="checkbox" checked={keep} onChange={setKeep} />
            </label>
          </section>
        )}
        {found.map(([name, list]) => (
          <section key={name}>
            <h3>{name}</h3>
            {list.map((id) => row(id))}
          </section>
        ))}
        {!found.length && <p className="muted">{t("រកមិនឃើញឧបករណ៍នេះទេ។", "No such tool.")}</p>}
      </div>
      <div className="setfoot">
        <button type="button" className="btn-flat" onClick={help}>
          {t("គ្រាប់ចុចរហ័ស", "Keyboard shortcuts")}
        </button>
      </div>
    </Modal>
  );
}

/**
 * The place of a small bar over the chart. It can be dragged by its handle, stays inside the chart, and is remembered. Without a place of its
 * own it keeps out of the way of `avoid` (the handles of the selected drawing). Two clicks on the handle put it back. `box`: something in the
 * bar; the bar itself has data-float.
 */
export function useFloat(box: RefObject<HTMLElement | null>, name: string, avoid: () => XY[], when: unknown) {
  const [at, setAt] = useState<XY | null>(() => {
    const v = load<XY | null>("place:" + name, null);
    return v && Number.isFinite(v.x) && Number.isFinite(v.y) ? v : null;
  });
  const [auto, setAuto] = useState<XY | null>(null);
  const from = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const keep = useRef(avoid);
  keep.current = avoid;
  const bar = () => box.current!.closest<HTMLElement>("[data-float]")!;
  const places = () => {
    const [b, a] = [bar().getBoundingClientRect(), bar().offsetParent!.getBoundingClientRect()];
    return { left: b.left - a.left, top: b.top - a.top };
  };
  const inside = (x: number, y: number): XY => {
    const e = bar();
    const area = e.offsetParent!;
    return { x: Math.max(4, Math.min(area.clientWidth - e.offsetWidth - 4, x)), y: Math.max(4, Math.min(area.clientHeight - e.offsetHeight - 4, y)) };
  };
  useLayoutEffect(() => {
    if (!box.current) return;
    const e = bar();
    const area = e.offsetParent;
    if (!area) return;
    if (at) {
      // A smaller window: the bar comes in as far as it must.
      const fit = () => {
        const next = inside(at.x, at.y);
        e.style.left = next.x + "px";
        e.style.top = next.y + "px";
      };
      fit();
      const watch = new ResizeObserver(fit);
      watch.observe(area);
      watch.observe(e);
      return () => watch.disconnect();
    }
    // Only when the drawing changes, never when a price comes in, so the bar stands still.
    const had = e.style.cssText;
    e.style.cssText = "animation: none";
    const own = e.getBoundingClientRect();
    const r = area.getBoundingClientRect();
    const [w, h] = [own.width, own.height];
    const usual = { x: own.left - r.left, y: own.top - r.top };
    e.style.cssText = had;
    const points = keep.current();
    const free = (p: XY) => !points.some((q) => q.x > p.x - 14 && q.x < p.x + w + 14 && q.y > p.y - 14 && q.y < p.y + h + 14);
    const other = [usual, { x: (r.width - w) / 2, y: 8 }, { x: usual.x, y: r.height - h - 44 }, { x: (r.width - w) / 2, y: r.height - h - 44 }, { x: 8, y: 64 }].find(free);
    setAuto(other && other !== usual ? other : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [when, at]);
  return {
    style: (at ?? auto ? { left: (at ?? auto)!.x, top: (at ?? auto)!.y, right: "auto", bottom: "auto", transform: "none" } : undefined) as CSSProperties | undefined,
    handle: {
      onPointerDown: (e: PointerEvent<HTMLElement>) => {
        from.current = { x: e.clientX, y: e.clientY, ...places() };
        e.currentTarget.setPointerCapture(e.pointerId);
      },
      onPointerMove: (e: PointerEvent<HTMLElement>) => {
        const s = from.current;
        if (s && (at || Math.hypot(e.clientX - s.x, e.clientY - s.y) > 4)) setAt(inside(s.left + e.clientX - s.x, s.top + e.clientY - s.y));
      },
      onPointerUp: () => {
        if (from.current && at) save("place:" + name, at);
        from.current = null;
      },
      onPointerCancel: () => void (from.current = null),
      onDoubleClick: () => {
        save("place:" + name, null);
        setAt(null);
      },
      onKeyDown: (e: Keys<HTMLElement>) => {
        const by = { ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] }[e.key];
        if (!by) return;
        e.preventDefault();
        e.stopPropagation();
        const now = places();
        const next = inside(now.left + by[0], now.top + by[1]);
        setAt(next);
        save("place:" + name, next);
      },
    },
  };
}
export const Handle = ({ t, ...props }: { t: T } & ReturnType<typeof useFloat>["handle"]) => (
  <button type="button" className="ic grab" title={t("អូសដើម្បីរំកិលរបារ", "Drag to move the bar")} aria-label={t("រំកិលរបារ", "Move the bar")} {...props}>
    <GripVertical size={16} />
  </button>
);

/** The starred tools, always at hand. */
export function FavoritesBar({ t, prefs, now, pick, hide }: { t: T; prefs: Prefs; now: string; pick: (id: string) => void; hide: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const { style, handle } = useFloat(box, "stars", () => [], prefs.stars.length);
  return (
    <div className="starbar" data-float="stars" ref={box} style={style} role="toolbar" aria-label={t("ឧបករណ៍ចំណូលចិត្ត", "Favorite tools")}>
      <Handle t={t} {...handle} />
      <div>
        {prefs.stars.map((id) => {
          const keys = keysOf("tool", id);
          return (
            <button key={id} type="button" className={"ic" + (now === id ? " chosen" : "")} aria-pressed={now === id} aria-label={toolName(t, id)} title={toolName(t, id) + (keys ? ` (${keyText(keys)})` : "")} onClick={() => pick(now === id ? "cross" : id)}>
              <ToolIcon name={id} />
            </button>
          );
        })}
      </div>
      <button type="button" className="ic grab" title={t("លាក់របារ", "Hide the bar")} aria-label={t("លាក់របារ", "Hide the bar")} onClick={hide}>
        <X size={15} />
      </button>
    </div>
  );
}

export type Menu = { x: number; y: number; id: string | null };
export type Row = { name: string; icon: ReactNode; do: () => void; keys?: string; off?: boolean; on?: boolean; bad?: boolean } | null;
/** A menu at a point of the screen. null is a line between two groups of rows. */
export function RowMenu({ label, at, rows, close }: { label: string; at: XY; rows: Row[]; close: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<CSSProperties>({ left: at.x, top: at.y, visibility: "hidden" });
  useLayoutEffect(() => {
    const { offsetWidth: w, offsetHeight: h } = box.current!;
    setPlace({ left: Math.max(8, Math.min(innerWidth - w - 8, at.x)), top: Math.max(8, at.y + h + 8 > innerHeight ? Math.min(at.y - h, innerHeight - h - 8) : at.y) });
    box.current!.querySelector<HTMLElement>("button:not(:disabled)")?.focus({ preventScroll: true });
  }, [at]);
  const done = useRef(close);
  done.current = close;
  useEffect(() => {
    const away = (e: Event) => !box.current?.contains(e.target as Node) && done.current();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && (e.preventDefault(), e.stopPropagation(), done.current()); // a window below the menu stays open
    window.addEventListener("pointerdown", away, true);
    window.addEventListener("wheel", away, { passive: true });
    window.addEventListener("blur", away);
    window.addEventListener("keydown", esc, true);
    return () => {
      window.removeEventListener("pointerdown", away, true);
      window.removeEventListener("wheel", away);
      window.removeEventListener("blur", away);
      window.removeEventListener("keydown", esc, true);
    };
  }, []);
  return (
    <div className="ctxmenu" ref={box} role="menu" aria-label={label} style={place} onKeyDown={walk} onContextMenu={(e) => e.preventDefault()}>
      {rows.map((r, i) =>
        r ? (
          <button
            key={r.name}
            type="button"
            role={r.on === undefined ? "menuitem" : "menuitemcheckbox"}
            aria-checked={r.on}
            className={(r.bad ? "bad" : "") + (r.on ? " chosen" : "")}
            disabled={r.off}
            onClick={() => {
              close();
              r.do();
            }}
          >
            {r.icon}
            <Keyed name={r.name} keys={r.keys} />
          </button>
        ) : i && rows[i - 1] ? (
          <hr key={i} />
        ) : null,
      )}
    </div>
  );
}
/** What can be done with the selected drawings, or with the empty place that was clicked. On a phone it comes up from the bottom. */
export function ContextMenu({ t, at, s, act, close, settings, manager, help, point }: { t: T; at: Menu; s: ToolState; act: (name: string, value?: string) => void; close: () => void; settings: () => void; manager: () => void; help: () => void; point: string }) {
  const some = s.list.filter((d) => s.ids.includes(d.id));
  const locked = some.length > 0 && some.every((d) => d.locked);
  const hidden = some.length > 0 && some.every((d) => d.hidden);
  const grouped = some.some((d) => d.group);
  const positions = some.filter((d) => POSITIONS.includes(d.type)); // several can be mixed: then both choices are there
  const rows: Row[] = some.length
    ? [
        some.length === 1 ? { name: t("ការកំណត់…", "Settings…"), icon: <Settings2 />, do: settings } : null,
        { name: t("ចម្លង", "Copy"), icon: <Copy />, do: () => act("copy"), keys: keysOf("copy") },
        { name: t("ចម្លងនៅជាប់", "Duplicate"), icon: <CopyPlus />, do: () => act("duplicate") },
        { name: t("បិទភ្ជាប់", "Paste"), icon: <ClipboardPaste />, do: () => act("paste", point), keys: keysOf("paste"), off: !s.canPaste },
        null,
        { name: t("ជ្រើសច្រើន", "Select several"), icon: <SquareCheckBig />, do: () => act("multi"), on: s.multi },
        grouped ? { name: t("បំបែកក្រុម", "Ungroup"), icon: <Ungroup />, do: () => act("ungroup") } : { name: t("ដាក់ជាក្រុម", "Group"), icon: <Group />, do: () => act("group"), off: some.length < 2 },
        { name: t("នាំមកមុខគេ", "Bring to front"), icon: <BringToFront />, do: () => act("front") },
        { name: t("ឡើងមួយជាន់", "Bring forward"), icon: <ArrowUp />, do: () => act("forward") },
        { name: t("ចុះមួយជាន់", "Send backward"), icon: <ArrowDown />, do: () => act("backward") },
        { name: t("ទៅក្រោយគេ", "Send to back"), icon: <SendToBack />, do: () => act("back") },
        null,
        locked ? { name: t("ដោះសោ", "Unlock"), icon: <LockOpen />, do: () => act("unlock") } : { name: t("ចាក់សោ", "Lock"), icon: <Lock />, do: () => act("lock") },
        hidden ? { name: t("បង្ហាញ", "Show"), icon: <Eye />, do: () => act("show") } : { name: t("លាក់", "Hide"), icon: <EyeOff />, do: () => act("hide") },
        ...(positions.some((d) => d.tags === false) ? [{ name: t("បង្ហាញស្លាក", "Show labels"), icon: <Captions />, do: () => act("labels", "show") }] : []),
        ...(positions.some((d) => d.tags !== false) ? [{ name: t("លាក់ស្លាក", "Hide labels"), icon: <CaptionsOff />, do: () => act("labels", "hide") }] : []),
        { name: t("លុប", "Delete"), icon: <Trash2 />, do: () => act("delete"), keys: keysOf("delete"), off: some.every((d) => d.locked), bad: true },
      ]
    : [
        { name: t("បិទភ្ជាប់នៅទីនេះ", "Paste here"), icon: <ClipboardPaste />, do: () => act("paste", point), off: !s.canPaste },
        { name: t("ជ្រើសគំនូរទាំងអស់", "Select all drawings"), icon: <SquareCheckBig />, do: () => act("all"), off: !s.list.length || s.hidden },
        { name: t("បញ្ជីគំនូរ…", "Object manager…"), icon: <Layers />, do: manager },
        null,
        { name: s.hidden ? t("បង្ហាញគំនូរទាំងអស់", "Show all drawings") : t("លាក់គំនូរទាំងអស់", "Hide all drawings"), icon: s.hidden ? <Eye /> : <EyeOff />, do: () => act("hidden") },
        { name: s.locked ? t("ដោះសោទាំងអស់", "Unlock all drawings") : t("ចាក់សោទាំងអស់", "Lock all drawings"), icon: s.locked ? <LockOpen /> : <Lock />, do: () => act("locked") },
        { name: t("ត្រឡប់វិញ", "Undo"), icon: <Undo2 />, do: () => act("undo"), keys: keysOf("undo"), off: !s.canUndo },
        { name: t("ធ្វើឡើងវិញ", "Redo"), icon: <Redo2 />, do: () => act("redo"), keys: keysOf("redo"), off: !s.canRedo },
        null,
        { name: t("កំណត់ទិដ្ឋភាពឡើងវិញ", "Reset view"), icon: <RotateCcw />, do: () => act("fit") },
        { name: t("គ្រាប់ចុចរហ័ស", "Keyboard shortcuts"), icon: <kbd>?</kbd>, do: help },
      ];
  return <RowMenu label={t("ម៉ឺនុយគំនូរ", "Drawing menu")} at={at} rows={rows} close={close} />;
}

type ManagerProps = {
  t: T;
  s: ToolState;
  symbol: string;
  saved: SyncState;
  act: (name: string, value?: string) => void;
  select: (ids: string[]) => void;
  edit: (change: (d: Drawing) => Drawing, ids: string[]) => void;
  remove: (ids: string[]) => void;
  order: (how: "forward" | "backward", ids: string[]) => void;
  settings: () => void;
  close: () => void;
};
/** Every drawing of this symbol, the one in front first. */
export function ObjectManager({ t, s, symbol, saved, act, select, edit, remove, order, settings, close }: ManagerProps) {
  const [words, setWords] = useState("");
  const [naming, setNaming] = useState("");
  const [gone, setGone] = useState(0);
  const find = words.trim().toLowerCase();
  const list = [...s.list].reverse().filter((d) => !find || (drawingName(t, d) + " " + toolName(t, d.type) + " " + d.type + " " + (d.text ?? "")).toLowerCase().includes(find));
  const groups = [...new Set(s.list.flatMap((d) => d.group ?? []))];
  const chosen = s.list.filter((d) => s.ids.includes(d.id));
  const many = chosen.length;
  const when = (d: Drawing) => (d.edited ?? d.at ? new Date((d.edited ?? d.at)! + 252e5).toISOString().slice(0, 16).replace("T", " ") : "");
  const toggle = (id: string) => select(s.ids.includes(id) ? s.ids.filter((x) => x !== id) : [...s.ids, id]);
  const drop = (ids: string[]) => {
    const n = s.list.filter((d) => ids.includes(d.id) && !d.locked).length;
    if (!n) return;
    remove(ids);
    setGone(n);
  };
  const button = (name: string, icon: ReactNode, click: () => void, off = !many) => (
    <button type="button" className="ic" title={name} aria-label={name} disabled={off} onClick={click}>
      {icon}
    </button>
  );
  return (
    <Modal side="right" title={t("បញ្ជីគំនូរ", "Object manager")} close={close}>
      <p className="muted objhead">
        {symbol} · {s.list.length} {t("គំនូរ", s.list.length === 1 ? "drawing" : "drawings")}
      </p>
      <label className="toolsearch">
        <Search size={18} />
        <input type="search" value={words} placeholder={t("ស្វែងរកគំនូរ", "Search drawings")} aria-label={t("ស្វែងរកគំនូរ", "Search drawings")} onChange={(e) => setWords(e.target.value)} />
      </label>
      <div className="objbar" role="toolbar" aria-label={t("គំនូរដែលបានជ្រើស", "Selected drawings")}>
        <label className="setcheck">
          <input type="checkbox" checked={!!list.length && list.every((d) => s.ids.includes(d.id))} disabled={!list.length} onChange={(e) => select(e.target.checked ? list.map((d) => d.id) : [])} />
          {many ? many + " " + t("បានជ្រើស", "selected") : t("ទាំងអស់", "All")}
        </label>
        <div className="grow" />
        {button(t("ឡើងមួយជាន់", "Bring forward"), <ArrowUp />, () => order("forward", s.ids))}
        {button(t("ចុះមួយជាន់", "Send backward"), <ArrowDown />, () => order("backward", s.ids))}
        {button(t("ចម្លងនៅជាប់", "Duplicate"), <CopyPlus />, () => act("duplicate"))}
        {chosen.some((d) => d.group) ? button(t("បំបែកក្រុម", "Ungroup"), <Ungroup />, () => act("ungroup")) : button(t("ដាក់ជាក្រុម", "Group"), <Group />, () => act("group"), many < 2)}
        {chosen.every((d) => d.hidden) && many ? button(t("បង្ហាញ", "Show"), <Eye />, () => act("show")) : button(t("លាក់", "Hide"), <EyeOff />, () => act("hide"))}
        {chosen.every((d) => d.locked) && many ? button(t("ដោះសោ", "Unlock"), <LockOpen />, () => act("unlock")) : button(t("ចាក់សោ", "Lock"), <Lock />, () => act("lock"))}
        {button(t("លុបដែលបានជ្រើស", "Delete selected drawings"), <Trash2 />, () => drop(s.ids), !chosen.some((d) => !d.locked))}
      </div>
      {gone > 0 && (
        <div className="objundo" role="status">
          <span>
            {t("បានលុប", "Deleted")} {gone}
          </span>
          <button
            type="button"
            className="btn-flat"
            onClick={() => {
              act("undo");
              setGone(0);
            }}
          >
            <Undo2 size={16} />
            {t("យកមកវិញ", "Undo")}
          </button>
        </div>
      )}
      <ul className="objlist">
        {list.map((d) => {
          const name = drawingName(t, d);
          const on = s.ids.includes(d.id);
          return (
            <li key={d.id} className={(on ? "chosen" : "") + (d.hidden ? " faint" : "")}>
              <input type="checkbox" checked={on} aria-label={t("ជ្រើស", "Select") + ": " + name} onChange={() => toggle(d.id)} />
              <i style={{ color: d.color }}>
                <ToolIcon name={d.type} />
              </i>
              {naming === d.id ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const next = String(new FormData(e.currentTarget).get("name")).trim();
                    edit((x) => ({ ...x, name: next || undefined }), [d.id]);
                    setNaming("");
                  }}
                >
                  <input name="name" defaultValue={d.name ?? ""} placeholder={toolName(t, d.type)} maxLength={60} autoFocus aria-label={t("ឈ្មោះ", "Name")} onBlur={(e) => e.currentTarget.form?.requestSubmit()} />
                </form>
              ) : (
                <button type="button" className="objname" onClick={() => select([d.id])} onDoubleClick={() => (select([d.id]), settings())}>
                  <b>{name}</b>
                  <small>
                    {[name !== toolName(t, d.type) && toolName(t, d.type), d.group && t("ក្រុម", "Group") + " " + (groups.indexOf(d.group) + 1), when(d)].filter(Boolean).join(" · ")}
                  </small>
                </button>
              )}
              <button type="button" className="ic" aria-label={t("ប្ដូរឈ្មោះ", "Rename") + ": " + name} title={t("ប្ដូរឈ្មោះ", "Rename")} onClick={() => setNaming(d.id)}>
                <Pencil size={16} />
              </button>
              <button type="button" className="ic" aria-pressed={!!d.hidden} aria-label={(d.hidden ? t("បង្ហាញ", "Show") : t("លាក់", "Hide")) + ": " + name} title={d.hidden ? t("បង្ហាញ", "Show") : t("លាក់", "Hide")} onClick={() => edit((x) => ({ ...x, hidden: !d.hidden }), [d.id])}>
                {d.hidden ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
              <button type="button" className="ic" aria-pressed={!!d.locked} aria-label={(d.locked ? t("ដោះសោ", "Unlock") : t("ចាក់សោ", "Lock")) + ": " + name} title={d.locked ? t("ដោះសោ", "Unlock") : t("ចាក់សោ", "Lock")} onClick={() => edit((x) => ({ ...x, locked: !d.locked }), [d.id])}>
                {d.locked ? <Lock size={17} /> : <LockOpen size={17} />}
              </button>
              <button type="button" className="ic" aria-label={t("លុប", "Delete") + ": " + name} title={t("លុប", "Delete")} disabled={d.locked} onClick={() => drop([d.id])}>
                <Trash2 size={17} />
              </button>
            </li>
          );
        })}
      </ul>
      {!list.length && <p className="muted">{find ? t("រកមិនឃើញទេ។", "Nothing found.") : t("មិនទាន់មានគំនូរលើគូនេះទេ។", "No drawings on this symbol yet.")}</p>}
      <div className="setfoot">
        <small className="muted">
          {
            {
              saved: t("រក្សាទុកក្នុងគណនីរបស់អ្នក។", "Kept in your account."),
              waiting: t("រក្សាទុកក្នុង Browser នេះ · កំពុងបញ្ជូនទៅគណនី", "Kept in this browser · on the way to your account"),
              off: t("រក្សាទុកក្នុង Browser នេះ។", "Kept in this browser."),
              full: t("រក្សាទុកក្នុង Browser នេះ។ គណនីអស់កន្លែងសម្រាប់គំនូរហើយ។", "Kept in this browser. Your account has no more room for drawings."),
            }[saved]
          }
        </small>
      </div>
    </Modal>
  );
}

/** The list of keys. It is written from the same list that the chart listens to. */
export function ShortcutGuide({ t, close }: { t: T; close: () => void }) {
  // Two ways to do the same stand in one row.
  const rows = (list: readonly { keys: string; km: string; en: string }[]) =>
    list
      .filter((s, i) => list.findIndex((x) => x.en === s.en) === i)
      .map((s) => (
        <div key={s.en}>
          <dt>{t(s.km, s.en)}</dt>
          <dd>
            {list
              .filter((x) => x.en === s.en)
              .map((x) => (
                <kbd key={x.keys}>{keyText(x.keys)}</kbd>
              ))}
          </dd>
        </div>
      ));
  return (
    <Modal title={t("គ្រាប់ចុចរហ័ស", "Keyboard shortcuts")} close={close}>
      <div className="keys">
        <h3>{t("ឧបករណ៍", "Tools")}</h3>
        <dl>{rows(SHORTCUTS.filter((s) => s.group === "tools"))}</dl>
        <h3>{t("កែគំនូរ", "Editing")}</h3>
        <dl>{rows(SHORTCUTS.filter((s) => s.group === "edit"))}</dl>
        <h3>{t("ជាមួយ Mouse", "With the mouse")}</h3>
        <dl>{rows(MOUSE)}</dl>
      </div>
    </Modal>
  );
}
