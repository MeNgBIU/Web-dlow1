# "Dlow ICT Liquidity & FVG": how to use it

An indicator on the Dlowfinancial chart that marks three things, from closed candles only:
- **Buyside** (buy-side liquidity, green solid line, label above its end): the high of a confirmed swing high, until a later candle reaches it.
- **Sell Side** (sell-side liquidity, red solid line, label below its end): the low of a confirmed swing low, until a later candle reaches it.
- **FVG** (fair value gap, light green or red box): a price range that three candles in a row left untraded, until price fills it.

To keep the chart clean it shows only the 3 Buyside and 3 Sell Side lines and the 2 bullish and 2 bearish gaps nearest the price, and
no gaps that price has already entered or that are very small. Everything else is still worked out and comes back when a setting is changed.

It is **not** a signal to buy or sell, and it places no trades. The exact rules: `docs/ICT_INDICATOR_ALGORITHM.md`.

## Add it, hide it, remove it
1. On the chart, press **Indicators** (the ƒx button).
2. Under **ICT / Smart Money Concepts**, press **Dlow ICT Liquidity & FVG**. Each press adds another one with its own settings.
3. Its name appears at the top left of the chart, beside the volume: **ICT Liq & FVG**, with these buttons (on a phone they are all behind `⋯`):
   - the eye hides or shows it (the settings stay),
   - the sliders open its settings (pressing the name does the same),
   - × removes it,
   - `⋯` has Duplicate, Rename and Reset settings.

A member's choice and settings follow the account to every device. A guest's stay in this browser.

## Settings
Every change shows on the chart at once; the chart is not loaded again. **Done** closes the settings.

**Inputs**
- Show buy-side / sell-side liquidity.
- Swing: candles on the left and on the right (5 and 5). More candles: fewer, larger swings. A swing shows only after the candles on its right have closed.
- Equal highs and lows (off): swings at nearly the same price become one level, labelled "Buyside (EQH)" or "Sell Side (EQL)". Tolerance in ticks or in ATR.
- Liquidity is taken when: **Reached (≥)**, the usual, or **Beyond (>)**, price must go past it.
- Show bullish / bearish FVG.
- Minimum size (off): leave out gaps smaller than so many ticks or ATR.
- Displacement (off): keep only gaps whose middle candle has a body of at least so many ATR.
- ATR length (14).
- A gap is mitigated at: first touch, 50% fill, full fill (the usual), or a close through the far edge.
- How many are worked out: active levels per side (15), active gaps per direction (10), taken or filled ones kept (20), candles read (5,000).
- When the filters leave gaps out, the number is shown here: nothing is hidden without saying so.

**Style**: colours of Buyside, Sell Side and the two kinds of gap; line width; solid, dashed or dotted; label size; price beside the label;
background opacity of gaps (12%); border (off); 50% line; the "FVG" word and its size (11).

**Visibility**: the timeframes where it is shown (all). On each timeframe it is worked out from that timeframe's candles.

**General**: extend liquidity lines and open gaps past the latest candle, and by how many bars (5, the same for both).
**Clean chart** (only what is shown changes): Buyside lines shown (3), Sell Side lines shown (3), bullish gaps shown (2), bearish gaps
shown (2), the nearest to the price; hide a gap after its first touch (on: price entered it, even if it is not filled); smallest gap shown
(0.15 × ATR, or ticks, or off); show history (off), and then the taken liquidity and the filled gaps (both off). **Restore defaults**; **presets**: type a name and press Save, press a preset's name to use it, the bin deletes it.

## Reading the chart
- With "Show history" on, a level that was taken and a gap that was filled stay faintly where they ended, without a word.
- Which lines and gaps are shown can change as price moves: always the nearest ones.
- The newest candle is still running, so it never makes, takes or fills anything until it closes.
- Your drawings always lie on top of the indicator, and it never catches a click.

## Not there yet
- A higher-timeframe overlay (for example H4 gaps on M15).
- In Bar Replay it reads only the candles up to the replay clock. With several charts, each has it switched on or off by itself (`BAR_REPLAY_MULTI_CHART.md`).
- The clean chart was counted on real XAUUSD candles of 3010 (8 or 9 objects shown instead of 102 to 110); its look on 3010 needs the owner's go.
