"use client";
// The movement that CSS cannot do alone. The page has always changed already when one of these starts, so nobody waits for it.
// Durations and curves are the tokens in app/globals.css. With "reduce motion" on, none of this runs.
import { useLayoutEffect, useRef } from "react";

const calm = () => document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches;
const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
/** A duration token in milliseconds. The build may write 100ms as .1s. */
const ms = (name: string) => parseFloat(token(name)) * (token(name).endsWith("ms") ? 1 : 1e3) || 0;

/** A copy of an element for looking at only: nothing in it can be pressed, read out, found by its id, played or loaded again. */
function copyOf(el: HTMLElement) {
  const copy = el.cloneNode(true) as HTMLElement;
  copy.inert = true;
  copy.setAttribute("aria-hidden", "true");
  copy.classList.add("leaving");
  for (const e of [copy, ...copy.querySelectorAll("[id]")]) e.removeAttribute("id");
  const media = "iframe, video";
  const real = el.querySelectorAll<HTMLElement>(media);
  copy.querySelectorAll(media).forEach((e, i) => {
    const box = document.createElement("div");
    box.className = e.className;
    box.style.height = real[i].offsetHeight + "px";
    e.replaceWith(box);
  });
  for (const e of copy.querySelectorAll<HTMLInputElement>("input")) {
    if (e.type === "password" || e.dataset.secret !== undefined) e.value = ""; // also a password that is being shown
    e.removeAttribute("name"); // a copied radio button would switch off the real one
  }
  return copy;
}

/** Puts the copy on the page once React has really taken the element away, and removes it after its movement. */
function show(el: HTMLElement, copy: HTMLElement, put: () => void) {
  queueMicrotask(() => {
    if (el.isConnected) return; // only a check of React in development: the element stays
    put();
    const gone = () => copy.remove();
    copy.addEventListener("animationend", (e) => e.target === copy && gone());
    setTimeout(gone, 500); // also when the animation was cut short
  });
}

/** A dialog that closes: its picture sinks away and the dark layer fades, while the page below can be used at once. */
export function leaveDialog(d: HTMLDialogElement) {
  const home = d.closest(".app");
  if (!home || calm()) return;
  const r = d.getBoundingClientRect();
  const veil = document.createElement("div");
  veil.className = "leaving veilcopy";
  veil.style.background = getComputedStyle(d, "::backdrop").backgroundColor;
  const copy = copyOf(d);
  copy.removeAttribute("open");
  Object.assign(copy.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px", translate: "" });
  const top = d.scrollTop;
  show(d, veil, () => home.append(veil));
  show(d, copy, () => {
    home.append(copy);
    if (top) copy.scrollTop = top; // makes the browser lay out the page one time more
  });
}

/** For something that floats over the page (a list, a toolbar): it fades out instead of disappearing. */
export function useLeave<E extends HTMLElement>() {
  const ref = useRef<E>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    return () => {
      const parent = el.parentElement;
      if (!parent || calm() || getComputedStyle(el).position === "static") return; // a part of the page would keep its room
      const copy = copyOf(el);
      const name = el.classList[0];
      // Another one of the same kind has come in its place: then there is nothing to fade.
      show(el, copy, () => parent.isConnected && !parent.querySelector(`:scope > .${name}:not(.leaving)`) && parent.append(copy));
    };
  }, []);
  return ref;
}

/** The mark of the chosen item (its ::before, see motion.css) slides over from the item that was chosen before. */
export function useSlide<E extends HTMLElement>(chosen: string, value: unknown) {
  const box = useRef<E>(null);
  const before = useRef<Element | null>(null);
  useLayoutEffect(() => {
    const now = box.current?.querySelector(chosen) ?? null;
    const old = before.current;
    before.current = now;
    if (!now || !old || now === old || !old.isConnected || calm()) return;
    const [a, b] = [old.getBoundingClientRect(), now.getBoundingClientRect()];
    if (!a.width || !b.width) return;
    now.animate(
      { transform: [`translate(${a.x - b.x}px, ${a.y - b.y}px) scale(${a.width / b.width}, ${a.height / b.height})`, "none"] },
      { pseudoElement: "::before", duration: ms("--motion-normal"), easing: token("--ease-in-out") || "ease-in-out" },
    );
  }, [chosen, value]);
  return box;
}

/** A new month or year comes in from the side it lies on. `at` grows with time. */
export function useTurn<E extends HTMLElement>(at: string) {
  const ref = useRef<E>(null);
  const last = useRef(at);
  useLayoutEffect(() => {
    const from = last.current;
    last.current = at;
    if (from === at || !ref.current || calm()) return;
    ref.current.animate({ opacity: [0.35, 1], translate: [(at > from ? 14 : -14) + "px 0", "0 0"] }, { duration: ms("--motion-normal"), easing: token("--ease-out") || "ease-out" });
  }, [at]);
  return ref;
}

/**
 * The side menu changes its width. The page takes its new shape once, not on every frame, and then slides from where it was.
 * Call `note` before the change. The menu itself is moved by CSS.
 */
export function useFoldSlide<E extends HTMLElement>(fold: boolean) {
  const app = useRef<E>(null);
  const was = useRef<number[]>([]);
  const parts = () => [...(app.current?.querySelectorAll<HTMLElement>(".topbar h1, .content .inner, .terminal") ?? [])];
  useLayoutEffect(() => {
    const old = was.current;
    was.current = [];
    if (!old.length || calm()) return;
    parts().forEach((e, i) => {
      const move = old[i] - e.getBoundingClientRect().left;
      // The chart fills the page to its right edge. When the menu closes it would leave the window there, so the menu only uncovers it.
      if (!move || (move > 0 && e.matches(".terminal"))) return;
      // The box that scrolls moves with its content, or it would cut the content off at its left edge.
      (e.closest<HTMLElement>(".scrollpage") ?? e).animate({ translate: [move + "px 0", "0 0"] }, { duration: ms("--motion-sidebar"), easing: token("--ease-in-out") || "ease-in-out" });
    });
  }, [fold]);
  return { app, note: () => void (was.current = parts().map((e) => e.getBoundingClientRect().left)) };
}
