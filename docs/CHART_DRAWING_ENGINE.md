# Chart drawing engine

How the drawings of the native chart work. The chart itself is lightweight-charts 5.4 (Apache 2.0, credited on the Credits page); every
drawing is our own code, painted on the chart's own canvas through its primitive interface. No TradingView code, asset or internal is used.

## Files

| File | Job |
|---|---|
| `lib/draw/tools.ts` | The registry: 51 tools in 7 groups, their names (Khmer and English), number of points and what each can do (`can`). |
| `lib/draw/levels.ts` | Levels of the Fibonacci and Gann tools: level sets (Default, Standard, Standard + extension, ICT OTE), their calculation. |
| `lib/draw/place.ts` | Between the screen and the chart: pixel ↔ time/price, magnet (weak 14 px, strong), 45° steps, long/short anchors. |
| `lib/draw/parts.ts` | What each tool is made of on screen (lines, areas, labels, handles), computed once per drawing and view. |
| `lib/draw/canvas.ts` | Paints those parts. |
| `lib/draw/hands.ts` | Mouse, touch and keys: select, drag, handles, menus, clipboard, groups, order, multi-select, undo steps. |
| `lib/chartEngine.ts` | Puts it together with the chart: layers, look, the engine API (`act`, `put`, `edit`, `select`, `remove`, `order`, `grips`). |
| `lib/drawings.ts` | The store: records, versions, undo/redo, the browser copy, what still has to go to the account. |
| `lib/drawingSync.ts` | Brings the store to the account and back. |
| `lib/server/drawings.ts`, `app/api/market/drawings` | The account side. |
| `lib/toolPrefs.ts`, `app/api/market/tools` | Favorites, templates, default looks, magnet and cursor of one person. |
| `lib/shortcuts.ts` | Every key, in one list (`docs/CHART_KEYBOARD_SHORTCUTS.md`). |
| `components/DrawTools.tsx` | Toolbar lists, library, favorites bar, context menu, object manager, key guide. |
| `components/DrawBar.tsx` | The floating bar of the selected drawing, and of several. |
| `components/ChartStyle.tsx`, `LookParts.tsx`, `StyleParts.tsx` | Settings of a drawing (Style, Text, Coordinates, Visibility, Presets) and of the chart (General, Symbol, Appearance, Scales). |

## A drawing

```
id, type, color, points: [{ t: seconds UTC, p: price }], tf (where it was made),
text?, style?, label?, levels?, name?, group?, z?, locked?, hidden?, off?: [timeframes], at?, edited?, spot?, tags?: false
```

- **Time and price are the truth.** Pixels are worked out again for every view, so a drawing stays at its candles on every timeframe, zoom,
  size of the window and after a reload. A drawing is never stored in pixels (except `spot`, the screen place of an Anchored Text, which is
  the point of that tool).
- Records have version 4. Versions 2 and 3 are read and brought up on the way in; nothing is thrown away. Unknown or broken fields are
  cleaned (`cleanLooks`), so a damaged record cannot break the chart.
- Text is stored as text and only painted on a canvas, never put into HTML.
- Limits: 500 drawings per symbol, 2000 points per drawing, 24 levels, text of `MAX_TEXT` characters.

## Labels of a Long or Short Position

- Four small labels stand 8 px beside the right edge: `TP`, `Entry`, `R/R` directly below it, and `SL`, each at the height of its line (`aside` in
  `lib/draw/parts.ts`). White box, thin border, 12 px, radius 4; green, blue and red are fixed, also when the zones have other colours. None covers
  another one or is cut off: near the top or bottom they give way, and without room on the right they go inside the edge, clear of the handles. A label
  whose line is off the screen is not shown. Percent and points are still calculated (`riskOf`) but no longer written.
- A click or tap on a position shows or hides its labels. The zones, lines and handles always stay. Each
  position has its own state, kept in the drawing as `tags: false`; without the field the labels are shown, so older records look as before.
- The click that selects a position counts too. A press that moves (4 px with a mouse, 8 with a finger) is a drag and never counts; nor does a press on
  a visible handle, Ctrl+Click, a long press, the right button or a second finger. Two quick clicks open the settings and leave the labels as they were.
- The labels lie beside the zones. A second click at the same place brings it back; after a click elsewhere that place is only the chart again.
- The drawing menu has "Hide labels" or "Show labels" (both when several chosen positions differ). A locked position answers too. While "Lock
  all drawings" is on, no drawing can be clicked.
- It is saved like any change (browser and account), but it is **no step of undo**: a click neither adds a step nor empties redo, and undo and redo
  leave the labels as they are (`Drawings.tag`).

## Ownership

One store per **person + data source + symbol**. A guest's drawings stay in this browser (localStorage). A member's drawings are in the
browser and in the account (`chart_drawings`, added by the additive database migration 7). The person always comes from the session on the
server, never from the request. A page that is still open after someone else signed in is refused (409), so it cannot write into the other
account. Drawings from before the upgrade are found again and taken over by the first person who opens them in that browser.

## Saving to the account

- The browser copy is written at once; drawing never waits for the network.
- A finished change is sent about 1.2 s later; moving the pointer sends nothing. One PUT carries up to 100 changes.
- Each drawing has a revision. A change made on an older revision than the server has is answered with the server's version (the newer
  one wins), so two devices cannot silently overwrite each other's later work.
- Deleted drawings leave a tombstone (up to 2000), so another device deletes them too.
- Another open device asks for news every 60 s and when the page comes back to the front; the last changes are sent when the page closes.
- Server limits: 500 live drawings per symbol, 12 MB per person, 90 KB per drawing, 200 changes per request, 240 requests per minute.

## Speed

Parts of a drawing are kept until the view changes. Settled drawings are painted on the lower layer and, from 20 drawings on, kept as one
picture while the view stands still; only the selected, hovered and new drawing are painted on every move of the pointer. The time axis is
built again only when candles are added. Numbers: `docs/CHART_PERFORMANCE_REPORT.md`.

## What is left out on purpose

- Money amounts in Long/Short Position: the feed gives digits and point size, but not contract size or tick value, so a money figure would
  be invented. The tools show price distance, percent and the risk/reward ratio only.
- "Bars measurement" is part of Date and Bars Range; "Risk/Reward" is part of Long/Short Position.
