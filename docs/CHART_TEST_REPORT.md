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

## Watch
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
