"use client";
import { LoaderCircle, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, type ComponentProps, type PointerEvent, type ReactNode } from "react";
import { SYMBOLS } from "@/lib/data";
import { leaveDialog, useLeave } from "./motion";

export type T = (km: string, en: string) => string;

/** Turns while something is really going on. Beside the text of the button that started it. */
export const Spinner = () => <LoaderCircle size={17} className="spin" aria-hidden="true" />;

/** Something that floats over the page while it is open. It fades out when React takes it away. */
export function Pop(props: ComponentProps<"div">) {
  return <div ref={useLeave<HTMLDivElement>()} {...props} />;
}

/** On a phone a dialog can be pulled down by its head, as its handle promises. Further than 90 px, or fast, closes it. */
function usePull(close: () => void) {
  const from = useRef<{ y: number; at: number } | null>(null);
  const move = (e: PointerEvent<HTMLElement>, by: number) => {
    e.currentTarget.closest("dialog")!.style.translate = by > 0 ? `0 ${by}px` : "";
  };
  return {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (!e.isPrimary || e.pointerType === "mouse" || (e.target as Element).closest("button") || !matchMedia("(max-width: 760px)").matches) return;
      from.current = { y: e.clientY, at: e.timeStamp };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => from.current && move(e, e.clientY - from.current.y),
    onPointerUp: (e: PointerEvent<HTMLElement>) => {
      const start = from.current;
      from.current = null;
      if (!start) return;
      const by = e.clientY - start.y;
      if (by > 90 || (by > 24 && by / (e.timeStamp - start.at) > 0.6)) close();
      else move(e, 0);
    },
    onPointerCancel: (e: PointerEvent<HTMLElement>) => {
      from.current = null;
      move(e, 0);
    },
  };
}

/** Native modal dialog: close button, Escape and backdrop click all close it. `sheet` rises from the bottom on a phone. */
export function Modal({ title, close, children, wide = false, sheet = false, side }: { title: string; close: () => void; children: ReactNode; wide?: boolean; sheet?: boolean; side?: "left" | "right" }) {
  const ref = useRef<HTMLDialogElement>(null);
  const pull = usePull(close);
  useEffect(() => {
    const d = ref.current!;
    const opener = document.activeElement as HTMLElement | null;
    d.showModal();
    return () => {
      d.close();
      // Give focus back to the control that opened the dialog when it is still on the page.
      if (opener && opener.isConnected && !document.querySelector("dialog[open]")) opener.focus({ preventScroll: true });
    };
  }, []);
  // Runs while the dialog is still on the page: afterwards there would be nothing left to copy.
  useLayoutEffect(() => {
    const d = ref.current!;
    return () => leaveDialog(d);
  }, []);
  return (
    <dialog
      ref={ref}
      className={sheet ? "sheet" : side ? "side " + side : wide ? "wide" : ""}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="modalbody">
        <div className="modalhead" {...pull}>
          <h2>{title}</h2>
          <button type="button" aria-label="Close" className="ic" onClick={close}>
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

/** Paired flags, or a metal / coin badge. */
export function Asset({ sym, large = false }: { sym: string; large?: boolean }) {
  const [, base, quote] = SYMBOLS[sym];
  const coin = ["gold", "silver", "btc", "eth"].includes(base);
  return (
    <span className={"asset " + (large ? "big " : "") + (coin ? "coin" : "")}>
      {coin ? (
        <span className={"metal " + base}>
          {base === "btc" ? (
            "₿"
          ) : base === "eth" ? (
            "♦"
          ) : (
            <svg viewBox="0 0 30 25" width="83%" fill="currentColor" aria-hidden="true">
              <path d="m12 4-3 7h12l-3-7zM5 13l-3 7h12l-3-7zm14 0-3 7h12l-3-7z" />
            </svg>
          )}
        </span>
      ) : (
        <>
          <img alt="" src={"/flags/" + base + ".svg"} />
          <img alt="" src={"/flags/" + quote + ".svg"} />
        </>
      )}
    </span>
  );
}

/** Custom drawing-tool glyphs used by the V4 rail. */
export function DrawIcon({ name }: { name: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" fill="none" aria-hidden="true">
      {name === "fib" ? (
        <>
          <path d="M3 4H21M6 9h15M3 14h15M3 19h18" />
          <circle cx="4" cy="9" r="1.5" />
          <circle cx="20" cy="14" r="1.5" />
        </>
      ) : name === "level" ? (
        <>
          <path d="M2 12h8m4 0h8" />
          <circle cx="12" cy="12" r="2" />
        </>
      ) : name === "vline" ? (
        <>
          <path d="M12 2v8m0 4v8" />
          <circle cx="12" cy="12" r="2" />
        </>
      ) : name === "trend" ? (
        <>
          <circle cx="4" cy="20" r="2" />
          <circle cx="20" cy="4" r="2" />
          <path d="M5.5 18.5l13-13" />
        </>
      ) : name === "ray" ? (
        <>
          <circle cx="5" cy="19" r="2" />
          <circle cx="13" cy="11" r="2" />
          <path d="M6.5 17.5l5-5M14.5 9.5L21 3" />
        </>
      ) : name === "channel" ? (
        <>
          <path d="M3 14L15 3M9 21L21 10" />
          <circle cx="3.5" cy="13.5" r="1.7" />
          <circle cx="15" cy="3.5" r="1.7" />
          <circle cx="9" cy="20.5" r="1.7" />
        </>
      ) : name === "ellipse" ? (
        <ellipse cx="12" cy="12" rx="10" ry="6" />
      ) : name === "circle" ? (
        <circle cx="12" cy="12" r="8.5" />
      ) : name === "angle" ? (
        <path d="M18 4L4 19h17M13.5 19a9 9 0 0 0-3.2-6.6" />
      ) : name === "arrow" ? (
        <path d="M4 20L20 4M11 4h9v9" />
      ) : name === "cross" ? (
        <path d="M12 2v6m0 8v6M2 12h6m8 0h6M12 12h.01" />
      ) : (
        <path d="M3 20C10 20 6 4 14 4m-10 6h9m1 4 6 7m0-7-7 7" />
      )}
    </svg>
  );
}
