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
  swings (`count`). Its label gets "(EQH)" or "(EQL)". Tolerance: `tol` ticks or `tol` × ATR at the time of confirmation.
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

## What is shown (the clean chart, settings version 4, 2026-12-21)
The result above is never changed by what is shown. `ictVisible` (lib/ict.ts) picks, before painting and again when the result, the
settings or the latest price change:
- **Active levels**: on each side the `showBsl` / `showSsl` (3 / 3) nearest the latest price (|price − level|), then the newer
  (confirmation time), then by id. Two levels of one side at the same price: only the first is shown, the next one takes the free place.
- **Open gaps**: in each direction the `showBull` / `showBear` (2 / 2) nearest the latest price (0 while price is inside the gap, else the
  distance to its nearer edge), same order and the same rule for two gaps with the same edges. Left out first:
  - **touched** gaps while `hideTouched` (on): a gap that a later closed candle entered (bullish: low ≤ top; bearish: high ≥ bottom).
    The first touch is recorded as `touched` beside `mitigated` and never changes the mitigation: entered is not filled.
  - **small** gaps: smaller than `viewMin` × the ATR at the gap's confirmation (`atr`, recorded with the gap; 0.15 × ATR(14)), or
    `viewMin` ticks, or no limit (`viewMinUnit` atr / ticks / off). Different from the Inputs minimum, which leaves gaps out of the result.
- **History**: taken levels and filled gaps only with `history` on and `hideConsumed` / `hideMitigated` off (all off by default).
- The same candles, settings and price always give the same picture. Settings saved before (version 3) still at the old defaults (border
  on, history shown) take the new ones; chosen values stay.

## Painting
- Gaps are painted **behind the candles**, at their exact prices: a box from candle 1 to the mitigating candle once mitigated; while
  open, to the same place as the open liquidity lines, `extendBars` bars (5) past the latest candle (at it with `extendZones` off), never
  to the edge of the chart by themselves. Since 2026-12-21 (owner's look): bullish green `#16a34a`, bearish red `#dc2626`, background 12%,
  no border (a 1 px solid border in the same colour when turned on); filled gaps at half strength. Optional 50% line (dashed). "FVG" inside open gaps: 500 weight,
  11 px (setting), the gap's colour, right-aligned 5 px inside the box's visible right side, in the middle of its height; left out when the
  box is lower than the word + 4 px or narrower than the word + 10 px, or when it would touch a Buyside or Sell Side label (they stay).
  Settings saved before (versions 1 and 2) still at the old gap look (teal and red, 15%, no border) take the new one; chosen values stay.
- Levels and labels are painted **above the candles** and **below the person's drawings**: a line from the swing candle to the right edge
  while active, to the candle that took it afterwards. Since 2026-12-21 (owner's look): an active line ends `extendBars` bars (5) past
  the latest candle (at it with `extendLevels` off), not at the right edge. Solid, 1 px; Buyside green `#16a34a`, Sell Side red
  `#dc2626`. Label "Buyside" / "Sell Side" ("(EQH)"/"(EQL)" added for merged ones; the price when "Price beside the label" is on):
  600 weight, 12 px, the line's colour, no background, right-aligned at the end of the line (at the right edge only while that end is past
  it); Buyside 5 px above the line, Sell Side 5 px below it. "FVG" has its own size setting.
  Settings saved before (version 1) that still have the old look (dashed, #e0606e / #14a38b, 10 px) take the new one; chosen values stay.
- The painter paints what `ictVisible` gives it. History, when shown, at about half strength, no labels.
- A word is shown whole or not at all, and two words never lie on each other.
- Nothing can be clicked or dragged: the drawing tools work exactly as without the indicator.
- Only what is on the screen is painted.

## Timeframes
Worked out from the candles of the open timeframe, again on every change of timeframe or symbol. The Visibility tab picks timeframes where
it is shown (all by default). A higher-timeframe overlay is NOT BUILT.
