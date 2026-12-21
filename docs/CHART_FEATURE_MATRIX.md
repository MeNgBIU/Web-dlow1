# Chart feature matrix

Status words: **Complete** (built, and a test or a look in the browser covers it), **Partial** (built, part of it is not covered or not
there), **Missing**, **Not verified** (built, not yet checked in a browser or a test). Tests run with invented (fixture) prices only;
none of this is evidence about real Lirunex prices. No physical phone was used.

The test names: unit = `npm test`, chart = `npm run test:chart` (real Chrome, the engine alone), api = `npm run test:api`,
market-ui = `npm run test:market-ui` (the whole site in Chrome), look = opened by hand-written browser steps with pictures.

## Engine and records

| Feature | Current status | Required improvement | Test plan |
|---|---|---|---|
| Tool registry (51 tools, 7 groups) | Complete | – | unit `draw`, every tool drawn once (look) |
| Time and price as the truth, all timeframes | Complete | – | market-ui (every timeframe), chart |
| Record version 4, reads 2 and 3 | Complete | – | unit `drawing-store`, `chart-look` |
| Undo / redo, one step per action, arrow keys joined | Complete | – | unit, chart |
| Copy, paste, duplicate, Ctrl+Drag copy | Complete | – | chart |
| Multi-select (Ctrl+Click, menu mode on touch) | Complete | – | chart, market-ui (several drawings: Ctrl+Click; long press → Select several → tap, at 390 px) |
| Groups, front/back, forward/backward | Complete | – | chart, unit |
| Lock / hide one or all | Complete | – | market-ui |
| Magnet Off / Weak / Strong, Ctrl reverses | Complete | – | chart, market-ui |
| 45° steps, Shift, square, circle | Complete | – | market-ui (angle tests) |
| Hover highlight, cursors (cross, arrow, dot, eraser) | Complete | – | chart, look |
| Eraser | Complete | – | chart (fast movement) |

## Tools

| Group | Tools | Status | Note |
|---|---|---|---|
| Lines | Trend Line, Ray, Extended Line, Arrow, Info Line, Trend Angle, Horizontal Line, Horizontal Ray, Vertical Line, Cross Line | Complete | |
| Channels | Parallel Channel, Regression Channel, Flat Top/Bottom, Disjoint Channel, Pitchfork | Complete | |
| Fibonacci and Gann | Retracement, Trend-Based Extension, Channel, Time Zone, Fan, Circles, Gann Box, Gann Fan | Complete | levels editor: look; calculations: unit |
| Shapes | Rectangle, Rotated Rectangle, Ellipse, Circle, Triangle, Polyline, Path, Curve, Brush, Highlighter | Complete | |
| Measure | Measure, Price Range, Date and Bars Range, Price Projection, Long Position, Short Position | Partial | no money amounts (no broker contract data); ratio and distances only |
| Text and marks | Text, Anchored Text, Note, Price Note, Callout, Price Label, Flag, Arrow Up, Arrow Down | Complete | Khmer text: Not verified on screen |
| Patterns | Anchored VWAP, Elliott Impulse, Elliott Correction | Complete | VWAP uses the volume of the feed |

## Screen

| Feature | Current status | Required improvement | Test plan |
|---|---|---|---|
| Grouped toolbar with lists, stars, keys in tooltips | Complete | – | market-ui (`pick`), look |
| Tool library with search and favorites order | Complete | – | market-ui (tool library and favorites) |
| Favorites bar, draggable | Partial | test of dragging the bar | market-ui (order, choose a tool, hide, back from the account after a reload); dragging: look only |
| Bar of the selected drawing: drag, templates, colour, fill, text, style, width, angle, magnet, settings, duplicate, lock, hide, delete, more | Complete | – | market-ui (bar test) |
| Bar for several drawings | Complete | – | market-ui (group, lock, unlock, ungroup, duplicate, delete; fits at 390 px) |
| Context menu (right click, long press, bottom sheet on a phone) | Complete | – | look (desktop); market-ui (long press, sheet fits at 390 and 360 px, light and dark) |
| Settings: Style, Text, Coordinates, Visibility, Presets | Complete | – | market-ui (tabs per tool) |
| Fibonacci levels: add, remove, on/off, value, text, colour, opacity, style; sets incl. ICT OTE; price, ratio, side, size, reverse, fill, log | Partial | browser test of colour, opacity and style of one level | unit (calculation); market-ui (ICT OTE set, off, remove, add with a value, prices, reverse, same on H4); the rest: look |
| Templates: save, apply, rename, delete, default, factory | Complete | – | market-ui (templates of a tool; kept in the account) |
| Object manager: search, rename, select, show/hide, lock, delete with undo, duplicate, group, order, saved state | Complete | – | market-ui (object manager: search, rename, hide/show, lock, order, delete several with undo); duplicate and group: same actions as the bar, tested there |
| Shortcut guide (`?`) | Complete | – | look |
| Chart appearance: themes incl. Emerald, gradient, saved looks, volume colours, scales tab | Partial | browser test of the new parts | market-ui (themes); new parts look only |
| Phone sizes of the new screens | Complete | – | market-ui at 390 (English) and 360 (Khmer), light and dark: bars, menu, object list, library fit, controls at least 30 px high, text contrast 4.5 and icons 3. No physical phone |

## Saving

| Feature | Current status | Required improvement | Test plan |
|---|---|---|---|
| Guest: in this browser | Complete | – | market-ui (owners test) |
| Member: account, debounce, revisions, tombstones | Complete | – | api (drawings test), unit, one PUT per drawing (look) |
| Isolation between people, stored script text | Complete | – | api |
| Tool choices in the account | Complete | – | api |
| Two devices editing the same drawing | Partial | browser test with two contexts | unit (`accept`) |

## Speed

See `docs/CHART_PERFORMANCE_REPORT.md`. Measured with invented prices in headless Chrome.
