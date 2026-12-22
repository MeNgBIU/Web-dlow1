# "Dlow ICT Liquidity & FVG": test report

2026-12-21, this PC (Windows 11, headless Chrome). Everything below ran; what did not run is marked NOT TESTED.
**All browser and speed results use invented prices** (FIXTURE market data, or a repeatable random walk). None of it is evidence about real
Lirunex prices. The indicator has not been on 3010.

## Unit tests: `tests/ict.unit.test.ts` (in `npm test`)
Hand-made candles, every expected value worked out by hand. **19/19 PASS**; whole `npm test` **187/187 PASS**.

| What | Checked |
|---|---|
| Swing high and low | confirmed only when the last right candle has closed; left and right lengths as settings; of two equal neighbours the first is the swing |
| Taken | "Reached" (≥) and "Beyond" (>), for BSL and for SSL; the confirming candle never takes its own level |
| No look-ahead | read candle by candle, a level exists from its confirming candle on, never before |
| Equal highs and lows | equal highs within a tolerance in ticks (one level at the higher price; off: only exact equals merged); equal lows with a tolerance in ATR |
| Gaps | bullish and bearish; touching and overlapping candles make none, none before the third candle has closed; minimum size in ticks (exactly the minimum is kept); displacement; the ones left out are counted. Minimum in ATR: NOT TESTED |
| Mitigation | first touch, 50%, full, close-through, both directions; price that jumps over a gap (`jumped`) |
| Duplicates and order | a candle given twice or out of order changes nothing; one candle at a time = all at once |
| Limits | active levels and gaps, history, lookback |
| Stored settings | `cleanIct`: unknown keys dropped, numbers bounded, colours and timeframes checked |

Type check `npx tsc --noEmit`: PASS.

## Browser tests: `tests/market-ui.test.mjs` (copy built with `ATC_MARKET_PORT=3121`, FIXTURE)
1. **Added from the menu, painted, changed without a new chart, hidden, other timeframes, kept, removed: PASS.**
   Listed under "ICT / Smart Money Concepts"; nothing painted before it is added; levels and gaps painted after; settings opens from the
   legend with the tabs Inputs, Style, Visibility, General; BSL off leaves only SSL/EQL; the price beside the label; M5 left out in
   Visibility paints nothing on M5; Restore defaults; **the chart canvas is the same element before and after all setting changes** (not
   re-created); hide and show; H1 worked out again; kept in the account after a reload; removed; a guest's choice kept in the browser.
2. **On a phone, dark ("midnight"), 390 px English and 360 px Khmer: PASS.** The legend chip and each of the four tabs stay inside the
   screen, touch targets ≥ 30 px, and text and icons pass the contrast check (4.5 and 3).
3. Whole `test:market-ui` with the two new tests: **42/42 PASS** (792 s). `test:api` on the same copy: **31/31 PASS** (it covers the stored tool settings, which now hold the indicator's).
4. Screenshots and a 34 s video of test 1: `docs/screenshots/ict-indicator/`.

## On 3010 (2026-12-21 15:10, owner asked "Put the ICT indicator on 3010")
Pilot backup `backups/angkor-backup-2026-12-21_150340-146` (restore check: complete), build PASS (feed port 3020), only 3010 restarted.
Mode PILOT; site and `/market/health` 200; record counts unchanged (sync history +1 from the regular sync). As a guest with **real
Lirunex prices** (XAUUSD.std H1): listed in the menu, turned on, levels, labels and gaps painted, legend chip shown. Console: only the
usual guest 401. Levels and gaps compared by hand with the candles: NOT TESTED.

## New look of the liquidity lines (2026-12-21, owner's request; not on 3010)
Unit tests **188/188** (`npm test`, two new checks: the update of version-1 settings, and the bounds of the bars setting). Type check PASS.
On a copy (FIXTURE), the desktop ICT browser test now also reads every "Buyside"/"Sell Side" label and line the chart paints: solid,
1 px, `#16a34a`/`#dc2626`, label 600 12 px in the line's colour, right-aligned at the line's end, Buyside 5 px above and Sell Side 5 px
below; lines end 5 bars past the latest candle by default, and 0 and 3 when set so. **Both ICT browser tests PASS.** Picture:
`docs/screenshots/ict-indicator/f8-ict-liquidity-look.jpg`. The whole market-ui suite was NOT run again for this change.
On 3010 since 15:32 with real prices, seen as a guest (H1). Label overlap fixed (label boxes compared); both ICT browser tests PASS again.

## Clean chart (2026-12-21 16:39, owner's request "remove excessive visual clutter"; on 3010 since 16:42, committed 2026-12-22)
Cause, counted on real XAUUSD candles of 3010 (1,500 per timeframe, read as a guest): 102 to 110 objects painted on each of M1, M5, M15,
H1, H4, of which 80 were history (40 taken levels, 40 filled gaps, on by default), 15 to 20 active lines, 6 to 10 open gaps (3 to 5 of them
already entered), 8 to 14 gaps under 0.15 ATR. No duplicate lines at one price, no overlapping open gaps, no stale layers: the defaults
let everything through. After: **8 or 9** shown on each (3 + 3 lines, at most 2 + 2 gaps); the result itself unchanged (55-60 levels,
46-50 gaps worked out).
- `npm test` **196/196** (new: first touch apart from filling; 3 + 3 nearest lines, history, duplicates at one price; 2 + 2 nearest gaps,
  touched, size in ATR and ticks and off, filled with history, price inside a gap; same picture every time, result never changed, everything
  back when the filters are off; migration of version 3). tsc PASS.
- Browser on a copy (FIXTURE): the three ICT tests PASS, including the new "clean chart on M1, M5, M15, H1 and H4" (at most 3 + 3 lines
  and 2 + 2 gaps, no faint history, no border on each). Before and after on the same candles (both in one minute, checked): objects painted
  M1 60 → 10, M5 74 → 8, M15 57 → 6, H1 65 → 5, H4 30 → 6. Pictures `f11-ict-before-after-{m1,m5,m15,h1,h4}.jpg`.
- Whole market-ui suite on the copy: 40/43. FAIL "a rectangle" and "the bar of the selected drawing" (they also fail alone, and also with
  the code of commit `2a83b9c` from before today's ICT work, so not caused by it; they passed earlier today: the test candles follow the
  clock and a click meant for the rectangle lands on the trend line). "guests and members watch one shared feed" failed only because the
  page of the timed-out test before it stayed open.

## New look of the gaps (2026-12-21, owner's request; not on 3010)
`tests/ict-paint.unit.test.ts` (new, 4 tests, a recording canvas, invented gaps): open gaps end 5 bars past the latest candle where the
open lines end (2, 0 and off too; cut at a narrow chart's edge); filled ones where they were filled; exact prices; 12% green/red, 1 px
solid border, filled at half; "FVG" 500 11 px, right-aligned 5 px inside, centred, only where it fits; Buyside/Sell Side unchanged.
`npm test` **192/192**, tsc PASS. Browser (copy, FIXTURE): both ICT tests PASS; they now also read every gap box, border and "FVG" word
the chart paints (12%, 1 px solid, 500 11 px, right 5 px inside, centred, same end as the lines). The test gaps are too thin for the word
until the chart is zoomed in, so the test zooms in for it. Found and fixed on the way: the margin between words (3 px) hid every "FVG"
next to a Sell Side label; now 1 px. Pictures: `f1-ict-m5.jpg`, `f9-ict-fvg-look.jpg`.

## "0 gaps painted" at some hours (2026-12-22): a fault of the test, not of the indicator
The test "added from the menu…" failed at some hours in its zoomed-in step ("gaps and labels painted, no border: 0 0 0"). No file of the
indicator was changed; only that step in `tests/market-ui.test.mjs`. FIXTURE prices throughout.
- **Cause:** the step was meant to zoom in on the newest candles, but turned the wheel at x = 1100, which is 793 px into the price pane; the
  newest candle is at 976 px. After 16 turns (7.4 → 33.9 px per candle) the screen ended 88 minutes before the newest candle. Gaps that
  began after that lie to the right of the screen, so painting none was correct. It passed only when an older shown gap crossed the screen.
- **Logged in the browser**, with the candles it received (M5, 1,500), at replayed hours:

| Candles of | Gaps worked out / open / shown | Screen after the zoom | Shown gaps | Before the fix |
|---|---|---|---|---|
| 12:44 | 49 / 9 / 3 | 994.79–1021.79, ends 88 min before the newest candle | bear 998.74–999.90 and 1001.43–1003.43: right prices, but begin after the screen's end; bull 988.80–990.32: below | FAIL, 0 boxes |
| 13:24 | 48 / 8 / 3 | 998.11–1021.23, same | two bear gaps begin after its end; one bull below | FAIL, 0 boxes |
| 12:00 | 46 / 6 / 3 | 991.35–1020.89, same | bull 995.89–997.40 crosses the screen | PASS |

  In the usual view, seconds before, all three shown gaps were painted at each of these hours: nothing is lost in `ict.ts`, `ictPaint.ts` or `chartEngine.ts`.
- **How often** (model with the real `ict.ts` and `ictPaint.ts`, every 5 minutes; it agrees with the browser at the hours above): the old
  step fails at 55–59% of the moments of six days. A shown gap exists at every moment tried.
- **Fix:** the wheel turns at the newest candle (20 times). When no "FVG" is painted there (gap above or below, too thin, or its word would
  touch a level's label), the chart goes back in time until one is, then once more zoomed in further. All checks are as strict as before.
  In the model it finds one at all but 3 of about 10,000 moments (0.03%).
- **After:** 3/3 PASS at the present hour (13:26–13:32), 3/3 PASS with the candles of 12:44, and PASS once each with those of 13:24, 11:45,
  2026-12-25 04:30 and 2026-12-26 22:10 (the last two need the second zoom). Each run alone, on copies. tsc PASS, `npm test` 213/213.
  The whole `test:market-ui` was NOT run again.

## Speed: `node tests/chart-engine/ict-bench.mjs` (random walk, headless Chrome)
| Candles | Whole history | One closed candle | New settings (whole history + paint) |
|---|---|---|---|
| 1,000 | 1.3 ms | 2.2 µs | 1.8 ms |
| 5,000 | 2.8 ms | 1.0 µs | 4.3 ms |
| 10,000 | 3.7 ms | 0.8 µs | 5.9 ms |

With and without the indicator (frames per second / script time per frame): moving the pointer, dragging the chart, 120 prices of the
running candle and 120 new candles were the same within noise at all three sizes (for example 10,000 candles, dragging: 100 fps,
1.33 ms without, 1.41 ms with; new candles: 93 fps without, 97 fps with). No long tasks. The full output is in the handover entry.
The 10,000-candle "new candles" run had one slow frame (20 ms) with and without the indicator: the chart's own work, not the indicator.

## NOT TESTED
- A hand comparison of levels and gaps with real candles; a signed-in member on 3010.
- Physical phones; Safari; Firefox.
- A replay feature and several charts side by side: they do not exist; only the API is ready (`calcIct` with candles up to a time).
- Higher-timeframe overlay: not built.
