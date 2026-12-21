# "Dlow ICT Liquidity & FVG": how to use it

An indicator on the Dlowfinancial chart that marks three things, from closed candles only:
- **BSL** (buy-side liquidity, soft red dashed line): the high of a confirmed swing high, until a later candle reaches it.
- **SSL** (sell-side liquidity, teal dashed line): the low of a confirmed swing low, until a later candle reaches it.
- **FVG** (fair value gap, light box): a price range that three candles in a row left untraded, until price fills it.

It is **not** a signal to buy or sell, and it places no trades. The exact rules: `docs/ICT_INDICATOR_ALGORITHM.md`.

## Add it, hide it, remove it
1. On the chart, press **Indicators** (the ƒx button).
2. Under **ICT / Smart Money Concepts**, tick **Dlow ICT Liquidity & FVG**. It can be added once.
3. Its name appears at the top left of the chart, beside the volume: **ICT Liq & FVG**, with three buttons:
   - the eye hides or shows it (the settings stay),
   - the sliders open its settings (pressing the name does the same),
   - × removes it.

A member's choice and settings follow the account to every device. A guest's stay in this browser.

## Settings
Every change shows on the chart at once; the chart is not loaded again. **Done** closes the settings.

**Inputs**
- Show buy-side / sell-side liquidity.
- Swing: candles on the left and on the right (5 and 5). More candles: fewer, larger swings. A swing shows only after the candles on its right have closed.
- Equal highs and lows (off): swings at nearly the same price become one level, labelled EQH or EQL. Tolerance in ticks or in ATR.
- Liquidity is taken when: **Reached (≥)**, the usual, or **Beyond (>)**, price must go past it.
- Show bullish / bearish FVG.
- Minimum size (off): leave out gaps smaller than so many ticks or ATR.
- Displacement (off): keep only gaps whose middle candle has a body of at least so many ATR.
- ATR length (14).
- A gap is mitigated at: first touch, 50% fill, full fill (the usual), or a close through the far edge.
- How many: active levels per side (15), active gaps per direction (10), taken or filled ones kept (20), candles read (5,000).
- When the filters leave gaps out, the number is shown here: nothing is hidden without saying so.

**Style**: colours of BSL, SSL and the two kinds of gap; line width; solid, dashed or dotted; label size; price beside the label;
background opacity of gaps (15%); border; 50% line; the "FVG" word.

**Visibility**: the timeframes where it is shown (all). On each timeframe it is worked out from that timeframe's candles.

**General**: extend lines and gaps to the right; show taken levels and filled gaps at all; hide only the taken levels or only the filled
gaps; **Restore defaults**; **presets**: type a name and press Save, press a preset's name to use it, the bin deletes it.

## Reading the chart
- A level that was taken and a gap that was filled stay faintly where they ended, without a word, while "Show taken levels and filled gaps" is on.
- The newest candle is still running, so it never makes, takes or fills anything until it closes.
- Your drawings always lie on top of the indicator, and it never catches a click.

## Not there yet
- A higher-timeframe overlay (for example H4 gaps on M15).
- Bar replay and several charts side by side do not exist on the site; the indicator is ready for them (see the algorithm document).
- Checked only with the invented test prices so far; on real prices it needs the owner's look on 3010 after an approved build.
