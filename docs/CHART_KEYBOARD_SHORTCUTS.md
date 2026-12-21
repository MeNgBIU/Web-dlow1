# Chart keyboard shortcuts

All keys live in one list, `lib/shortcuts.ts`. The chart listens to that list, and the tooltips and the guide on screen are written from it, so
they cannot disagree. Open the guide with `?`, from the chart settings (General → Keyboard shortcuts), or from the right-click menu.

On a Mac, Ctrl is ⌘ and Alt is ⌥ (the guide shows the Mac signs there). The keys are matched by their place on the keyboard (`code`), so they
also work with a Khmer keyboard layout.

## Tools

| Keys | What it does |
|---|---|
| Alt+T | Trend Line |
| Alt+H | Horizontal Line |
| Alt+V | Vertical Line |
| Alt+C | Cross Line |
| Alt+F | Fibonacci Retracement |
| Alt+Shift+R | Rectangle |

## Editing

| Keys | What it does |
|---|---|
| Ctrl+Z | Undo |
| Ctrl+Shift+Z, Ctrl+Y | Redo |
| Ctrl+C | Copy the selected drawings |
| Ctrl+V | Paste (shifted a little, so the copy can be seen) |
| Delete, Backspace | Delete the selected drawings (locked ones stay) |
| Esc | Cancel the drawing that was begun, or select nothing |
| Enter | Finish a polyline or a path |
| ← → | Move the selected drawings by one candle |
| ↑ ↓ | Move them up or down a little (with Shift: further) |
| ? | The list of keys |

Holding an arrow key is one step of undo.

## With the mouse

| Keys | What it does |
|---|---|
| Ctrl+Click | Select several drawings |
| Ctrl+Drag | Duplicate a drawing and move the copy |
| Shift+Drag | Move only sideways, or only up and down |
| Shift (while drawing or dragging a point) | Steps of 45°, a square, a circle |
| Ctrl (while drawing or dragging a point) | The magnet the other way round, for as long as it is held |
| Double-click | The settings of a drawing |
| Right-click | The menu of a drawing, or of the empty chart |

## When keys do nothing

- While someone writes in a field, a text box or a list, the keys belong to that field.
- While a dialog is open, the keys belong to the dialog.
- Ctrl together with Alt is AltGr, which some keyboards need for writing, so it never starts a shortcut.
- When the window loses focus (Alt+Tab), Shift and Ctrl count as let go, so nothing stays held.
- Browser keys that people rely on (Ctrl+T, Ctrl+W, Ctrl+L, Ctrl+F, F5) are not used.

## Phones and tablets

There are no keys there. Buttons do the same: the magnet and the angle on the bar of a drawing, Duplicate, Lock, and "Select several" in the
menu that a long press opens. Undo and redo are in the toolbar. See `docs/CHART_MOBILE_USER_GUIDE.md`.
