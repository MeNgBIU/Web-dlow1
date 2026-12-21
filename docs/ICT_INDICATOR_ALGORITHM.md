# "Dlow ICT Liquidity & FVG": the rules

Code: `lib/ict.ts` (detection), `lib/ictPaint.ts` (painting), `lib/chartEngine.ts` (`ict`, `ictResult`). Tests: `tests/ict.unit.test.ts`.
Written from the code on 2026-12-21. Original work: no Pine Script, no copied indicator code.

The indicator only marks prices where something already happened. It does not predict prices, give signals, or know about real orders:
"liquidity" here is the usual name for the price of a confirmed swing, nothing more.

## Candles it reads
- **Closed candles only.** The newest candle of the chart is taken as the running one and never read.
- The last `lookback` closed candles (5,000 by default, 100 to 20,000).
- Candles are read one at a time, oldest first (`ictMachine().push`). A candle at or before the last one read is ignored.
- The chart reads the whole history once (new symbol, timeframe, history, or settings), then **only the candle that has just closed**.
  A new price of the running candle costs nothing.
- **No look-ahead.** What is known after candle *n* depends only on candles up to *n*. Replay: `calcIct(candlesUpToTheReplayTime, …)`.
- `tick` = the broker's smallest price step (`point` from the market data server), else 10^-digits.

## Average true range (ATR)
Wilder's: true range = max(high − low, |high − previous close|, |low − previous close|) (the first candle: high − low). For the first
`atrLength` candles the plain average of those so far; then `atr + (tr − atr) / atrLength`. Used only by the ATR options.

## Liquidity levels
**Swing high (buy-side liquidity, BSL).** A candle whose high is
- strictly higher than the highs of the `left` candles before it, and
- at least as high as the highs of the `right` candles after it (of two equal highs side by side, the first one is the swing).

**Swing low (sell-side liquidity, SSL):** the same with lows, lower instead of higher.

- **Confirmation:** when the last of the `right` candles has closed. `confirmed` = its time; `pivot` = the swing candle's time.
  Before that, nothing is shown.
- **Equal highs and lows** (`equal` on): a new swing within the tolerance of an active level of the same side is merged into it instead of
  making a second level. The level moves to the outermost price (the highest for BSL, the lowest for SSL), keeps its first id and counts the
  swings (`count`). Its label becomes EQH or EQL. Tolerance: `tol` ticks or `tol` × ATR at the time of confirmation.
  Exactly equal prices are one level even with the option off. (With "Reached" that cannot happen: the second swing's candle has already
  taken the first level. It happens with "Beyond".)
- **Taken (consumed):** checked from the first candle after the confirming one.
  - "Reached" (default, `touch`): BSL when a high ≥ the level; SSL when a low ≤ the level.
  - "Beyond" (`breach`): BSL when a high > the level; SSL when a low < the level.
  - `consumed` = the time of that candle. A taken level stays in the history (faint, no label) and is never active again.
- **Limits:** at most `maxLevels` active levels per side (15): when one more is confirmed, the oldest active one is dropped.
  At most `maxHistory` taken levels per side (20), the oldest dropped first.
- Lifecycle fields (`Level`): `id` (`bsl:<pivot time>`), `side`, `price`, `pivot`, `confirmed`, `consumed`, `count`. The symbol and
  timeframe are the chart's: each chart works on one of each.

## Fair value gaps (three candles)
Candles 1, 2, 3 in a row (3 has just closed):
- **Bullish:** low of 3 > high of 1. The gap is from the high of 1 (`bottom`) to the low of 3 (`top`).
- **Bearish:** high of 3 < low of 1. The gap is from the high of 3 (`bottom`) to the low of 1 (`top`).
- Touching or overlapping candles (3.low = 1.high) make no gap.
- `start` = time of candle 1 (where the box begins), `created` = candle 2, `confirmed` = candle 3. Id: `fvg:<bull|bear>:<time of candle 2>`.

**Filters**, both off by default. A gap they leave out is counted, never silently dropped: the Inputs tab shows "Gaps left out: n smaller
than the minimum, n without displacement".
- Minimum size: `top − bottom` ≥ `min` ticks, or `min` × ATR.
- Displacement: the body of candle 2, |close − open|, ≥ `dispAtr` × ATR.

**Mitigation**, checked from the first candle after candle 3:

| Method | Bullish gap is mitigated when | Bearish gap is mitigated when |
|---|---|---|
| First touch (`touch`) | a low ≤ top | a high ≥ bottom |
| 50% fill (`half`) | a low ≤ middle | a high ≥ middle |
| Full fill (`full`, default) | a low ≤ bottom | a high ≥ top |
| Close through (`close`) | a close ≤ bottom | a close ≥ top |

- `mitigated` = the time of that candle. A mitigated gap stays in the history (faint, no label) and is never open again.
- **Price that jumps over a gap** (a weekend, a news gap): when the mitigating candle's whole range is beyond the gap (bullish: its high is
  below the bottom), the gap is still mitigated, and `jumped` is true: nothing was traded inside it.
- **Limits:** at most `maxZones` open gaps per direction (10), the oldest dropped first; at most `maxHistory` mitigated per direction (20).

## Order of work for one closed candle
1. Levels and gaps that were already active are checked against it (taken, mitigated). So a candle never takes a level it confirms.
2. ATR.
3. Swing high, swing low (with merging), each confirmed by this candle.
4. A gap of the last three candles.
5. The limits.

## Painting
- Gaps are painted **behind the candles**: a box from candle 1 to the right edge while open (`extendZones`), else to the last candle; to
  the mitigating candle once mitigated. Background at `opacity` (15%); optional border; optional 50% line (dashed); "FVG" inside at its right end when it fits.
- Levels and labels are painted **above the candles** and **below the person's drawings**: a line from the swing candle to the right edge
  while active (`extendLevels`), to the candle that took it afterwards. 1 px dashed by default. Label at the right end: BSL above its line,
  SSL below it, EQH/EQL for merged ones, with the price when "Price beside the label" is on.
- History (taken, mitigated) at about half strength, no labels. "Show taken levels and filled gaps" off, or "Hide taken liquidity" /
  "Hide filled gaps", leaves them out.
- A word is shown whole or not at all, and two words never lie on each other.
- Nothing can be clicked or dragged: the drawing tools work exactly as without the indicator.
- Only what is on the screen is painted.

## Timeframes
Worked out from the candles of the open timeframe, again on every change of timeframe or symbol. The Visibility tab picks timeframes where
it is shown (all by default). A higher-timeframe overlay is NOT BUILT.
