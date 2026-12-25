# "Dlow ICT Liquidity & FVG": progress

Started 2026-12-21 (owner's brief: BSL, SSL and FVG only; no order blocks, BOS, CHoCH, MSS, IFVG, premium/discount, signals or trading).
Branch: `ict-liquidity-fvg`, on top of `chart-upgrade-task-o` (pull request #1). **Committed (`2a83b9c`; the later looks 2026-12-22), not pushed. On 3010 since 2026-12-21 15:10**
(owner asked).

## Phase 00: audit (done)
- Lightweight Charts **5.4.0**. Indicators live in `lib/indicators.ts` (machines that read closed candles once); the engine feeds them in
  `lib/chartEngine.ts` (`studyAll` on new history, `studyTail` per tick and per closed candle).
- Since 2026-12-23 it is one of the indicators of `INDICATOR_INSTANCES.md`: it can be on a chart several times, and `engine.indicators(list)`
  and `engine.found(id)` replace `engine.ict` and `engine.ictResult`. Detection, painting and settings are as they were.
- Bar Replay and Multi-Chart Layout: built 2026-12-23 (`BAR_REPLAY_MULTI_CHART.md`), on 3010 since 01:57. When this indicator was made they did not exist.
- Settings storage: the person's tool settings (`lib/toolPrefs.ts`, `Prefs`) already follow the account (`/api/market/tools`,
  `user_settings` key `chart-tools`) and stay in the browser for a guest. The indicator's settings and presets were added there (`Prefs.ict`).

## Built
| Part | File | State |
|---|---|---|
| Detection (BSL, SSL, equal highs/lows, consumption, FVG, filters, 4 mitigation methods, limits) | `lib/ict.ts` | done, unit tests 19/19 |
| Painting (gaps behind the candles, levels and labels above; not clickable) | `lib/ictPaint.ts` | done, seen on a copy (FIXTURE), desktop and phone, light and dark |
| Engine: closed candles only, one candle per close, whole history only on new history or new settings | `lib/studyLayer.ts` (`painted`) | done; speed measured (`ICT_INDICATOR_TEST_REPORT.md`) |
| Settings (Inputs, Style, Visibility, General with defaults and presets) | `components/IctSettings.tsx` | done, browser test PASS (FIXTURE) |
| Indicators menu (group "ICT / Smart Money Concepts"), legend chip (settings, show/hide, remove) | `components/Indicators.tsx`, `app/native.css` | done, browser test PASS (FIXTURE) |
| Stored settings checked and bounded | `lib/ict.ts` `cleanIct`, `lib/toolPrefs.ts` | done, unit test |

## Replay and multi-chart
- Replay: `calcIct(barsUpToReplayTime, settings, tick)` gives exactly what was known at that time; going back is the same call with fewer
  candles. Every level and gap carries its confirmation time. A replay feature must give only closed candles up to its clock.
- Multi-chart: each chart has its own engine, so its own indicator state; each instance has its own settings (`inds` of a chart). Those of the first one on the first chart are also kept in `Prefs.ict`, for an older version of the website.
- Higher-timeframe overlay: NOT BUILT.

## Done on 2026-12-21
- Copy built with `ATC_MARKET_PORT=3121`; looked at on desktop and phones, light and dark. Fixed what was seen: a runtime error
  (state used before it was made), labels cut at the left edge or lying on each other, words on taken levels and filled gaps (now none),
  "FVG" under the candles (now at the right end of the box), phone buttons under 30 px.
- Two browser tests, speed test, guide, rules, test report. Screenshots and a short video: `docs/screenshots/ict-indicator/`.

## New look of the liquidity lines (2026-12-21, owner's request)
Green "Buyside" and red "Sell Side", solid 1 px, labels 12 px at the end of the line (5 px above / below), lines end 5 bars past the
latest candle (setting "Bars past the latest candle" in General). FVG unchanged. Rules unchanged. Tested on a copy; **on 3010 since 15:32; committed 2026-12-22.** Labels no longer lie on each other (whole boxes compared).

## New look of the gaps (2026-12-21, owner's request)
Green/red at 12% with a 1 px border, open gaps end with the liquidity lines 5 bars past the latest candle, "FVG" 11 px right-aligned and
centred inside. Rules unchanged. Tested on a copy; on 3010 since 15:58; **committed 2026-12-22.** Bar replay does not exist: nothing to check there.

## Clean chart (2026-12-21 16:39, owner's request)
Shown by default: the 3 Buyside and 3 Sell Side lines and the 2 bullish and 2 bearish open gaps nearest the price; no history, no touched
gaps (first touch recorded apart from the filling), no gaps under 0.15 × ATR(14), no border. All settings in General → Clean chart. Only
the picture is filtered (`ictVisible`); detection, taken and filled rules unchanged. Tested on a copy; on 3010 since 16:42; **committed 2026-12-22.**

## Remaining
1. **Owner:** look at it on 3010, then approve a commit (suggested: a new branch on top of PR #1's branch).
2. Compare a few levels and gaps by hand with real candles (M5, H1); look as a signed-in member.
3. Not built: higher-timeframe overlay; replay and several charts came on 2026-12-23.

## Exact next action
The owner looks at it on 3010 (step 1).
