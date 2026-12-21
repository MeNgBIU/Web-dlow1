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
