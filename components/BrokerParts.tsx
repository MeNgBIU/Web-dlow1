"use client";
import { ChevronDown, Search } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { initials } from "@/lib/brokers";
import { mt5Broker } from "@/lib/mt5Brokers";
import { Pop, type T } from "./ui";

/** The broker's logo from this site's own files, or its initials when there is none or it cannot load. */
export function BrokerLogo({ name, small }: { name: string; small?: boolean }) {
  const { logo } = mt5Broker(name);
  const [broken, setBroken] = useState("");
  const cls = "brokerlogo" + (small ? " small" : "");
  return logo && broken !== logo ? (
    <img className={cls} src={logo} alt="" width={96} height={96} loading="lazy" decoding="async" onError={() => setBroken(logo)} />
  ) : (
    <i className={cls} aria-hidden="true">
      {initials(name.replace(/\(.*\)/, "")) || "?"}
    </i>
  );
}

export function TypeBadge({ real }: { real: boolean }) {
  return <b className={"typebadge " + (real ? "real" : "demo")}>{real ? "REAL" : "DEMO"}</b>;
}

export type Choice = { value: string; text: string; label: ReactNode };
/** A drop-down list whose rows can hold a logo and a badge, which a native select cannot. */
export function Picker({ t, label, value, choices, change, search, empty, disabled, invalid }: { t: T; label: string; value: string; choices: Choice[]; change: (value: string) => void; search?: string; empty?: string; disabled?: boolean; invalid?: string }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const rows = () => [...(box.current?.querySelectorAll<HTMLElement>("[role=option]") || [])];
  useEffect(() => {
    if (!open) return;
    const search = box.current?.querySelector<HTMLInputElement>("input");
    // On a phone the keyboard would cover the list, so the search box waits for a tap there.
    if (search && matchMedia("(hover: hover)").matches) search.focus();
    else (rows().find((r) => r.getAttribute("aria-selected") === "true") ?? rows()[0])?.focus();
    const outside = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  function close() {
    setOpen(false);
    setQuery("");
    button.current?.focus();
  }
  function keys(e: React.KeyboardEvent) {
    if (!open) return;
    if (e.key === "Escape") {
      e.preventDefault(); // closes this list, not the dialog around it
      e.stopPropagation();
      close();
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const all = rows();
      const at = all.indexOf(document.activeElement as HTMLElement);
      all[e.key === "ArrowDown" ? Math.min(at + 1, all.length - 1) : Math.max(at - 1, 0)]?.focus();
    } else if (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT") {
      e.preventDefault(); // Enter in the search box takes the first result instead of sending the form
      rows()[0]?.click();
    }
  }
  const q = query.trim().toLowerCase();
  const shown = choices.filter((c) => c.text.toLowerCase().includes(q));
  const current = choices.find((c) => c.value === value);
  return (
    <div className="picker" ref={box} onKeyDown={keys}>
      <button type="button" ref={button} className="pickerbutton" aria-haspopup="listbox" aria-expanded={open} aria-label={label + ": " + (current?.text || empty || "")} aria-describedby={invalid} disabled={disabled} onClick={() => (open ? close() : setOpen(true))}>
        {current?.label ?? (empty && <span className="pickerempty">{empty}</span>)}
        <ChevronDown size={17} />
      </button>
      {open && (
        <Pop className="pickermenu">
          {search && (
            <div className="finder">
              <Search size={17} />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={search} aria-label={search} autoComplete="off" />
            </div>
          )}
          <div role="listbox" aria-label={label}>
            {shown.map((c) => (
              <button
                type="button"
                role="option"
                key={c.value}
                aria-selected={c.value === value}
                className={c.value === value ? "chosen" : ""}
                onClick={() => {
                  change(c.value);
                  close();
                }}
              >
                {c.label}
              </button>
            ))}
            {!shown.length && <p className="muted">{t("រកមិនឃើញ", "Nothing found")}</p>}
          </div>
        </Pop>
      )}
    </div>
  );
}
