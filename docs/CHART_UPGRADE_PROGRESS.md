# Chart upgrade (Task O): progress

Last updated 2026-12-21 13:30. Nothing is committed, deployed or pushed. The site on 3010 still runs the version before this work.

## Completed (code written)
- Phases 01–07, 11, 12 (engine): 45 tools in `lib/draw/`, `lib/chartEngine.ts`, record version 4 in `lib/drawings.ts` (reads 2 and 3), shortcuts, magnet, groups, clipboard.
- Phase 10, 15: account storage (`lib/server/drawings.ts`, migration 7 is additive, `app/api/market/drawings`, `app/api/market/tools`, `lib/drawingSync.ts`). In the browser one finished drawing made one PUT.
- Phases 05, 08, 13, 14 (screen): `components/DrawTools.tsx`, `DrawBar.tsx`, `LookParts.tsx`, `StyleParts.tsx`, `ToolIcon.tsx`, `useKept.ts`, `app/drawing.css`; `Chart.tsx` and `ChartStyle.tsx` use them.

## Checks (2026-12-21, on a copy outside the project)
The copy had no `data/` and no `.env.local`, and was built with `ATC_MARKET_PORT=3121` (the build's feed port was checked: 3121). FIXTURE prices only:
a pass is not evidence of real prices or of a broker connection.

| Check | Result |
|---|---|
| `tsc --noEmit`, `npm run build` | PASS |
| `npm test` | 168/168 |
| `npm run test:mt5` | Python 29 OK, Node 27/27 |
| `npm run test:api` | 31/31 |
| `npm run test:ui` | 28/28 |
| `npm run test:market` | Python 24 OK, Node 21/21 |
| `npm run test:chart` | 18/18 |
| `npm run test:market-ui` | first run 29/34; after the five test fixes below 34/34 (one whole run, with screenshots) |

The file `tests/market-ui.test.mjs` in the project is byte for byte the one that passed 34/34. `node --check` passes here. The suites were
not run again inside the project folder (see `CLAUDE.md`: they share `.next` with the running sites).

### The five failures were in the test, not in the chart
Each was reproduced alone on the copy and its cause seen before the change.
1. Far drawings: the price was taken from a line drawn on H1 and then looked at on M1, where it can be outside the view. The line is now drawn on M1.
2. Visibility by timeframe: still drawings are painted with the candles (phase 12), so moving the pointer repaints only the crosshair. `visible()`
   now waits for a whole picture before it looks. Seen: false at once, true 1.5 s later at the next price.
3. Handles with a finger have radius 6 (4 with a mouse). The handle finder accepts both.
4. Tablet 1180 × 820: the 45° drag sent the end to the top edge (y = 2 px), where the next touch can miss after a new price. Both drags now stay inside the plot.
5. The tests share one member. "The magnet stays a mode of its own" left the strong magnet on in the account, so the phone test's line snapped
   to candle prices and the two taps missed it. `clean()` now also deletes that member's `chart-tools` setting. Each test page already has its own browser storage.

### Seen on the phone screenshots (390 and 360 px, light theme, fixture)
- FIXED (owner approved 2026-12-21): on a phone the tool hint and the bar of a selected drawing covered part of the label
  FIXTURE · TEST DATA · NOT REAL PRICES. While that label is shown, they now stand above it (`app/drawing.css`, rules starting `.fixture ~`):
  hint 80 px from the bottom, bar of a drawing and the hidden count 74 px, the bar of the chosen tool 136 px (still above the hint).
  Nothing moves when the prices are real, because then there is no FIXTURE label. New checks in the finger test: nothing lies over the label, at 390, 360, 820 and 1180 px.
- NOT A FAULT: "the last Khmer tab is cut at 360 px" was a misreading of the small picture. Enlarged, the tab "គំរូ" is whole, and every tab
  measures its full text. No change; a new check in the phone test keeps it so (whole row and every tab's words).
- Checks after this change (copy rebuilt with port 3121, rule seen in the built CSS): finger and phone tests PASS; new label check FAILED on the
  build without the fix (proof that it finds the fault). Whole `test:market-ui`: one run 32/34, the next 34/34. In the 32/34 run, "a trend line and a
  rectangle made on H1 are on all 21 timeframes" put the line's start one H1 candle late while it was being drawn with the magnet, in the middle of
  the chart, away from anything that moved, and the last test then found that page still open. That test passed 3 of 3 alone on the same build. Cause NOT PROVEN; watch it.
- Dark theme on phone sizes: tested later the same day (see below). Physical phones: NOT TESTED.

## Added 2026-12-21 afternoon (owner sent the Task O brief again: continue)
- Six new browser tests in `tests/market-ui.test.mjs`: object manager, tool library and favorites, templates, Fibonacci levels, several drawings
  (mouse and finger), dark theme on phone sizes. All six PASS on the copy (FIXTURE). Details and first-run failures (all in the tests): `docs/CHART_TEST_REPORT.md`.
- Dark theme at 390 and 360 px: checked by the new test (fits, finger size, contrast) and by eye on the pictures. No fault found.
- Speed measured, old engine (commit 1b543f3) against new: `docs/CHART_PERFORMANCE_REPORT.md`. New is faster in every case; panning with
  250 drawings is not better (about 45–51 fps); single slow frames on new prices with 250 drawings (cause NOT PROVEN).
- `docs/CHART_FEATURE_MATRIX.md` updated with the new coverage.
- Whole `test:market-ui` on the copy: 38/40, then after a test fix 40/40 (see the test report: a magnet assumption in one test).
- No app code was changed in this part; only the test file and documents.

## Remaining
1. Faster panning with many drawings (above 100), and find the slow frames on new prices with 250 drawings.
2. Browser tests still missing: dragging the favorites bar; colour, opacity and style of one Fibonacci level; two devices editing one drawing;
   the new parts of Chart appearance (gradient, saved looks, volume colours, scales tab).
3. Short videos of the features (none made). Physical phones: NOT TESTED.
4. Ask the owner for approval to commit (the pull request is paused at the owner's request), and separately to build and restart 3010.

Left out on purpose: money amounts in long/short positions (the feed has no contract size or tick value).

## Exact next action
Remaining 1 (panning with 250 drawings): profile one pan with 250 drawings in `tests/chart-engine/bench.mjs` and see what is painted per frame.
