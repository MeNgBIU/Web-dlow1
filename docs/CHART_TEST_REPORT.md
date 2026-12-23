# Chart upgrade (Task O): test report

Last updated 2026-12-21. **Every result here was made with invented (FIXTURE) prices**, on a copy of the project outside the project folder,
built with `ATC_MARKET_PORT=3121` (checked in `.next/routes-manifest.json`), without `data/` and without `.env.local`. A pass is not
evidence of real Lirunex prices or of a broker connection. No physical phone or tablet was used: phone and tablet sizes are Chrome with
emulated screens and touch.

## Whole suites (copy built 11:57 with the label fix; the app code has not changed since)

| Check | Result |
|---|---|
| `tsc --noEmit`, `npm run build` | PASS |
| `npm test` (unit) | 168/168 |
| `npm run test:mt5` | Python 29 OK, Node 27/27 |
| `npm run test:api` | 31/31 |
| `npm run test:ui` | 28/28 |
| `npm run test:market` | Python 24 OK, Node 21/21 |
| `npm run test:chart` | 18/18 |
| `npm run test:market-ui` (40 tests with the six new ones) | **40/40** (whole run, 643 s). The run before it: 38/40, see "Watch" |

## New browser tests (added 2026-12-21, in `tests/market-ui.test.mjs`)

| Test | What it does | Result |
|---|---|---|
| the object manager | 3 drawings; front first; search; rename; hide and show; lock (delete then refused); send backward (order kept with the drawings); select all and delete (the locked one stays); Undo brings both back in their places | PASS |
| the tool library and favorites | search "fib" shows only Fibonacci tools; star two, change their order; the bar follows that order; a tool chosen from the bar draws; hide the bar; after a reload hidden; the stars come back from the account | PASS |
| templates of a tool | dotted 6 px saved as a template; changed; template used again; renamed; "use this look for new drawings" → a new line has it; factory look → new lines plain again; template deleted; the account has the same each time | PASS (first run failed: the test compared the style as text in a fixed key order; fixed in the test) |
| Fibonacci levels | ICT OTE set (0, 0.236, 0.382, 0.5, 0.62, 0.705, 0.79, 1); 0.5 off; 0.236 removed; 1.272 added; prices; reverse; the same on H4 | PASS |
| several drawings at once | mouse: click and Ctrl+Click, bar for 2: group, lock (delete refused), unlock, ungroup, duplicate, delete the copies. Phone 390 px: long press → menu from the bottom fits → Select several → tap the second line → bar for 2 fits, FIXTURE label not covered | PASS |
| the dark theme on phone sizes | 390 px English and 360 px Khmer, website theme `midnight` (checked on the page): bar of the chosen tool, bar of the drawing, menu of a drawing, object list, tool library. Each box inside the screen, controls at least 30 px high, text contrast at least 4.5 and icons at least 3 against what is behind them | PASS (first run measured a sheet that was still sliding in; the test now waits. A second run passed while the page was still LIGHT, because the test asked for a theme called `dark`, which the site does not have; that pass was not counted. The test now asks for `midnight` and checks it) |

Run: `ATC_SHOTS=<folder> node --test --test-name-pattern="object manager|tool library|templates of a tool|Fibonacci levels|several drawings|dark theme on phone" tests/market-ui.test.mjs`
on the copy. Pictures: `e1` … `e7` in that folder.

## Labels of a position beside the right edge (2026-12-23 00:32)

FIXTURE prices, on a copy. Build and its type check PASS; `draw.unit` 22/22 (2 new: the layout, and about 2,000 places and sizes where no label may be cut off or cover another);
`test:chart` 30/30 (3 new: moving, resizing, scrolling and zooming, Long and Short, and the edge of the chart); the two position tests of `test:market-ui` 2/2.
Whole `test:market-ui` and the other suites NOT RUN again. Seen on 3010 with real prices as a guest. The table below is of the step before.

## Labels of a position (2026-12-22 and 23)

FIXTURE prices and SIMULATED accounts, on a copy built with `ATC_MARKET_PORT=3122`.

| Check | Result |
|---|---|
| `tsc --noEmit`, `npm run build` | PASS |
| `npm test` | 237/237 (5 new) |
| `npm run test:api` | 50/50 |
| `npm run test:mt5` | Python 29 OK, Node 27/27 |
| `npm run test:chart` | 27/27 (9 new) |
| `npm run test:market-ui` | 45/45 in one run (2 new). The run before: 44/45, a new test left its page open and was counted as a viewer; test repaired |
| `npm run test:ui` | **27/28**. "register, see the profile, sign out" is unsteady: 9 of 12 alone; 12 of 12 when it waits for the address `/` after "Sign out". Not changed here |
| `npm run test:market` and the suites of the other pages | NOT RUN |

New browser tests: several positions, click, click again, click outside, hover, drag, menu, reload, other timeframes and a second device; taps on phone sizes 390 px English
and 360 px Khmer. Pictures looked at: `screenshots/position-labels/`.

## Watch
- 2026-12-22: both "angle alignment" tests failed every time around 11:30-11:50. Cause PROVEN, in the test file; drawing code is right and unchanged.
  - *Shapes, the magnet*: the upright line went to a fixed side. Its end goes to the nearest price of the candle under the pointer (strong magnet).
    At that hour this candle's high was almost the anchor's own price, so the line had no length (under 4 px), was not made, and the test read the
    level line before it (22 hours long: the two different times). Of 22 candles tried, the old way made no line on one. Now the test
    reads the candle and goes to the side where it is farther from the anchor: 18 of 18 candles right.
  - *A finger*: only a knock-on. The failed test left its page open, and that page sent its last line to the account 1.2 s later, so the phone page
    began with one drawing too many (the same id was seen on both pages). Alone it passed unchanged, 2 of 2; events of the finger were traced
    on 6 fresh phone pages: 6 of 6 drawn. Now every page a test opened is closed after it, also when it fails.
  - *Guests and members*: the same open page, counted as a viewer.
  - After the repair: both angle tests 3 of 3 alone. One whole run (12:00-12:12, 714 s): 43 tests, 40 passed, 3 failed; both angle tests and
    "guests and members" passed. Failed: "a rectangle", "candles and appearance", "Dlow ICT ... clean chart on M1"; each then passed 3 of 3 alone, cause NOT PROVEN.
  - Second whole run, in three parts at the same time (about 12:38-12:46, with the new P&L page): 41 of 43. The angle tests and the three above passed.
    Failed: the guest test (expected the old P&L page, changed, then PASS) and "Dlow ICT ... added from the menu" (0 gaps painted; also fails
    without the P&L files at 12:50, passed around 12:00: changes with the hour, cause NOT FOUND).
- 38/40 in one whole run: "angle alignment of shapes ... the magnet stays a mode of its own" (and, as a knock-on, the last test, which finds its page
  still open). Cause FOUND, in the test: the strong magnet puts the first anchor on the nearest price of its candle, which can be far from where the
  pointer pressed, and the angle is measured from that anchor (correct). The test assumed the anchor stays near the press, which depends on the
  invented prices. The test now draws again from the anchor itself. Then: 3 of 3 alone, and the whole suite 40/40. The earlier unexplained
  "one H1 candle late with the magnet" failure (below) may have the same kind of cause; NOT PROVEN.
- One whole `test:market-ui` run gave 32/34: "a trend line and a rectangle made on H1 are on all 21 timeframes" put the line's start one H1
  candle late while it was drawn with the magnet; the last test then found that page still open. That test passed 3 of 3 alone and the next
  whole run was 34/34. Cause NOT PROVEN.

## Not tested
- Physical iPhone, iPad, Android: NOT TESTED.
- Real Lirunex prices in these tests: NOT TESTED (the tests never use them, by design).
- Dragging the favorites bar; colour, opacity and line style of one Fibonacci level; two devices editing the same drawing at once (unit only).
- Short videos of the features: NOT MADE.
