# Chart engine audit (Phase 00)

The state of the native chart's drawings **before** the upgrade (commit `1b543f3`), what was found, and what the upgrade did about it. The old
engine is kept for comparison outside the project (the speed numbers in `docs/CHART_PERFORMANCE_REPORT.md` were measured against it).

## What was there

- 13 tools: Trend Line, Ray, Arrow, Horizontal Line, Vertical Line, Fibonacci Retracement, Rectangle, Ellipse, Circle, Parallel Channel,
  Brush, Text, Measure. Four shapes shared one place in the toolbar.
- Select, move, drag a point, delete, undo/redo, lock all, hide all, a colour for new drawings, the bar of the selected drawing, settings with
  Style, Text, Coordinates and Visibility, steps of 45°, a strong magnet.
- Drawings were kept per browser and symbol in localStorage (record version 3), shared by all timeframes.

## Findings

| # | Finding | Kind | What the upgrade did |
|---|---|---|---|
| 1 | Only 13 tools; no channels other than parallel, no Gann, no Fib extension, time, fan or circles, no long/short, no notes or patterns. | Missing | 51 tools in 7 groups (`lib/draw/tools.ts`). |
| 2 | The magnet had one strength and no way to reverse it for a moment. | Partial | Off / Weak / Strong; Ctrl or ⌘ reverses it while held. |
| 3 | No copy, paste, duplicate, multi-select, grouping or order of drawings. | Missing | All of them, with keys and a menu (`lib/draw/hands.ts`). |
| 4 | No right-click or long-press menu. | Missing | Context menu; a sheet from the bottom on a phone. |
| 5 | No templates, default looks or favorites. | Missing | Presets tab, default look per tool, starred tools and their bar. |
| 6 | No list of all drawings. | Missing | Object manager. |
| 7 | Drawings existed only in one browser; a member lost them on another device. | Missing | Account storage with revisions and tombstones; guests unchanged. |
| 8 | The time axis was rebuilt on every price tick. | Speed | Rebuilt only when candles are added or replaced. |
| 9 | Number formats were created on every call. | Speed | Kept and reused (`lib/data.ts`). |
| 10 | All drawings were on the top layer and painted again on every move of the crosshair. | Speed | Settled drawings on the lower layer, kept as one picture from 20 drawings; only the moving ones are painted again. |

Also checked and found in order: drawings are stored in time and price, not pixels; text is painted on a canvas and never put into HTML;
the Lightweight Charts licence notice is on the Credits page.

## Rules kept

- No change to the market data feed, the P&L logic, MT5 connection or sync, accounts or admin.
- Fixture prices are marked "FIXTURE · TEST DATA · NOT REAL PRICES" and are used only in tests.
- No money figures without broker contract data.
- The database change (migration 7) only adds a table and an index.

Feature by feature: `docs/CHART_FEATURE_MATRIX.md`.
