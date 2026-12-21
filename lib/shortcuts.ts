// Every key of the chart, in one list: the engine and the page ask it, the tooltips and the guide are written from it.

export type Shortcut = { id: string; value?: string; keys: string; code?: string; key?: string; ctrl?: true; alt?: true; shift?: true; en: string; km: string; group: "edit" | "tools" | "mouse" };
/** `keys` is for reading: Ctrl and Alt become ⌘ and ⌥ on a Mac. `code` is the place on the keyboard, so Khmer and other layouts work too. */
export const SHORTCUTS: Shortcut[] = [
  { id: "tool", value: "trend", keys: "Alt+T", code: "KeyT", alt: true, en: "Trend Line", km: "Trend Line", group: "tools" },
  { id: "tool", value: "level", keys: "Alt+H", code: "KeyH", alt: true, en: "Horizontal Line", km: "Horizontal Line", group: "tools" },
  { id: "tool", value: "vline", keys: "Alt+V", code: "KeyV", alt: true, en: "Vertical Line", km: "Vertical Line", group: "tools" },
  { id: "tool", value: "crossline", keys: "Alt+C", code: "KeyC", alt: true, en: "Cross Line", km: "បន្ទាត់ខ្វែង", group: "tools" },
  { id: "tool", value: "fib", keys: "Alt+F", code: "KeyF", alt: true, en: "Fibonacci Retracement", km: "Fibonacci Retracement", group: "tools" },
  { id: "tool", value: "rect", keys: "Alt+Shift+R", code: "KeyR", alt: true, shift: true, en: "Rectangle", km: "ចតុកោណ", group: "tools" },
  { id: "undo", keys: "Ctrl+Z", code: "KeyZ", ctrl: true, en: "Undo", km: "ត្រឡប់វិញ", group: "edit" },
  { id: "redo", keys: "Ctrl+Shift+Z", code: "KeyZ", ctrl: true, shift: true, en: "Redo", km: "ធ្វើឡើងវិញ", group: "edit" },
  { id: "redo", keys: "Ctrl+Y", code: "KeyY", ctrl: true, en: "Redo", km: "ធ្វើឡើងវិញ", group: "edit" },
  { id: "copy", keys: "Ctrl+C", code: "KeyC", ctrl: true, en: "Copy the selected drawing", km: "ចម្លងគំនូរដែលបានជ្រើស", group: "edit" },
  { id: "paste", keys: "Ctrl+V", code: "KeyV", ctrl: true, en: "Paste", km: "បិទភ្ជាប់", group: "edit" },
  { id: "delete", keys: "Delete", key: "Delete", en: "Delete the selected drawing", km: "លុបគំនូរដែលបានជ្រើស", group: "edit" },
  { id: "delete", keys: "Backspace", key: "Backspace", en: "Delete the selected drawing", km: "លុបគំនូរដែលបានជ្រើស", group: "edit" },
  { id: "cancel", keys: "Esc", key: "Escape", en: "Cancel the drawing, or select nothing", km: "បោះបង់ការគូរ ឬឈប់ជ្រើស", group: "edit" },
  { id: "finish", keys: "Enter", key: "Enter", en: "Finish a polyline or a path", km: "បញ្ចប់បន្ទាត់ច្រើនជ្រុង", group: "edit" },
  { id: "nudge", value: "left", keys: "←", key: "ArrowLeft", en: "Move by one candle", km: "រំកិលមួយទៀន", group: "edit" },
  { id: "nudge", value: "right", keys: "→", key: "ArrowRight", en: "Move by one candle", km: "រំកិលមួយទៀន", group: "edit" },
  { id: "nudge", value: "up", keys: "↑", key: "ArrowUp", en: "Move up a little", km: "រំកិលឡើងបន្តិច", group: "edit" },
  { id: "nudge", value: "down", keys: "↓", key: "ArrowDown", en: "Move down a little", km: "រំកិលចុះបន្តិច", group: "edit" },
  { id: "help", keys: "?", key: "?", shift: true, en: "This list of keys", km: "បញ្ជីគ្រាប់ចុចនេះ", group: "edit" },
];
/** What the mouse does together with a key. These are part of the pointer, so they are only written down here. */
export const MOUSE: Pick<Shortcut, "keys" | "en" | "km">[] = [
  { keys: "Ctrl+Click", en: "Select several drawings", km: "ជ្រើសគំនូរច្រើន" },
  { keys: "Ctrl+Drag", en: "Duplicate a drawing and move the copy", km: "ចម្លងគំនូរ រួចរំកិលច្បាប់ចម្លង" },
  { keys: "Shift+Drag", en: "Move only sideways or only up and down", km: "រំកិលតែផ្ដេក ឬតែបញ្ឈរ" },
  { keys: "Shift", en: "While drawing or dragging a point: steps of 45°, a square, a circle", km: "ពេលគូរ ឬទាញចំណុច៖ មុំ 45°, ការ៉េ, រង្វង់" },
  { keys: "Ctrl", en: "While drawing or dragging a point: the magnet the other way round", km: "ពេលគូរ ឬទាញចំណុច៖ បើក ឬបិទមេដែកបណ្ដោះអាសន្ន" },
  { keys: "Double-click", en: "Open the settings of a drawing", km: "បើកការកំណត់គំនូរ" },
];

type Keys = Pick<KeyboardEvent, "key" | "code" | "ctrlKey" | "metaKey" | "altKey" | "shiftKey">;
/** The shortcut of a key press, or undefined. Ctrl together with Alt is AltGr, which people need for writing. */
export function shortcutOf(e: Keys): Shortcut | undefined {
  const ctrl = e.ctrlKey || e.metaKey;
  if (ctrl && e.altKey) return;
  // Arrow keys and Delete do the same with Shift; an arrow then goes further.
  return SHORTCUTS.find((s) => (s.code ? s.code === e.code : s.key === e.key) && !!s.ctrl === ctrl && !!s.alt === e.altKey && (s.code ? !!s.shift === e.shiftKey : true));
}
export const isMac = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
export const keyText = (keys: string, mac = isMac()) => (mac ? keys.replace("Ctrl", "⌘").replace("Alt", "⌥").replace("Shift", "⇧").replaceAll("+", " ") : keys);
/** The keys of a tool or an action, for its tooltip. */
export const keysOf = (id: string, value?: string) => SHORTCUTS.find((s) => s.id === id && s.value === value)?.keys;

/** Someone is writing, or a dialog is open: then the keys belong to it. */
export function busy(target: EventTarget | null): boolean {
  const e = target as HTMLElement | null;
  return !!document.querySelector("dialog[open]") || (!!e?.tagName && (/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName) || e.isContentEditable));
}
