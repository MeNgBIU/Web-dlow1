# Indicators: any number of each kind

Written 2026-12-23. For the owner's brief "Universal multi-instance architecture". It holds for every indicator of the chart, those that
there are and those to come. Nothing in it is about one kind only.

## What a person can do

- **Indicators** (button above the chart): the upper list is what stands on this chart, the lower one is what can be added. Adding always
  makes a new one, also when the same indicator is there already. At most 20 on one chart.
- Each one above the candles: name, values, eye, settings, remove, and `⋯` with Duplicate, Rename and Reset settings. On a phone, and in
  charts beside each other, only the name, the values and `⋯` (which has everything). A long list is folded behind `+N`.
- Settings of each one: **Inputs** (lengths, price used, deviation, levels), **Style** (each line on or off, colour, opacity, width, dashes),
  **Visibility** (eye, timeframes), **General** (name, place, Duplicate, Restore defaults, Remove).
- A second one of a kind gets another colour. Reset takes back settings, colours and timeframes; name, place and eye stay.

| Indicator | Settings | Where |
|---|---|---|
| Volume | none | below the candles; the second one in a pane |
| SMA, EMA | length, price used | on the candles |
| Bollinger Bands | length, deviation, price used | on the candles |
| RSI | length, price used, upper and lower level | own pane, or with another RSI |
| MACD | fast, slow, signal, price used | own pane, or with a MACD or ATR |
| ATR | length | own pane, or with a MACD or ATR |
| Dlow ICT Liquidity & FVG | its own window parts and presets | on the candles |

## How it is made

| File | What |
|---|---|
| `lib/indicators.ts` | **The list of kinds** (`STUDIES`): settings, label, lines, calculation, or a painter of its own (`painted`, like ICT) |
| `lib/instances.ts` | The instances of one chart: add, duplicate, edit, reset, remove, panes, cleaning, and old records. Knows no kind |
| `lib/studyLayer.ts` | One runner for each instance on the chart: its lines, levels, calculation, painter. Compares the old and the new list |
| `lib/chartEngine.ts` | `engine.indicators(list)`, `engine.found(id)`. The chart is not made again when an indicator changes |
| `components/Indicators.tsx` | Window, legend, menu, settings, for all kinds |
| `components/IctSettings.tsx` | Only what ICT has more: its fields and presets |

An instance: `{ id, type, name?, hidden?, frames?, pane?, set?, look? }`. Only what is not usual is written. `pane`: those with the same
word share a pane; `""` is that of the candles.

**What a change costs.** Colour, width, dashes: only that line is painted again. Settings or place: only that instance is worked out again. A new price: each
one works out one candle.

### Adding a kind

1. Its name in `StudyId`, its entry in `STUDIES`. Nothing else: list, legend, settings, saving, panes, charts, replay and tests with
   "every kind" take it from there. `tests/chart-indicators.test.mjs` proves it with an indicator that is not in the project.
2. `make` must read closed candles with `push` and the running one with `peek`, which changes nothing.
3. Same `unit` means that two can share a pane (one scale).
4. Compare its values with a plain sum in `tests/market.unit.test.ts`.

## What was saved before

- Until now: `sma: true`, `lengths: { sma: 9 }`, `volume`, and ICT in the tool settings (`prefs.ict`), or `chart.ict` for the other charts.
- It is read as a list, always with the same ids. Looking writes nothing; the first change writes the list (`opts.inds`, `opts.whole`).
- The old switches, lengths and ICT settings are still written (first of each kind), so an older version can be put back. What it does not
  know (second instances, colours) is lost when that older version saves.
- A browser with an old record does not write over what was chosen since on another device.

## Limits

- At most 20 on a chart (`MAX_INSTANCES`). Many panes make each one low; the candles keep about half of the height.
- Two in one pane need the same scale: RSI with RSI, MACD with MACD or ATR, volume with volume.
- Two ICT indicators do not know of each other: their labels can lie on one another. Different colours and settings help.
- Timeframes say where an indicator is **shown**. It is always worked out from the candles of the open timeframe (no H4 average on M15).
- Volume has no settings to enter. It is the broker's tick volume in the native chart.
- MACD and ATR in one pane share the scale, so a small one can look flat beside a large one.
- The TradingView widget (Public Market) has its own indicators and is not part of this.
- ICT has no signals, order blocks or trading, as before.

## Tests (2026-12-23, on a copy; FIXTURE or invented prices)

| Command | Result |
|---|---|
| type check, `npm run build`, `npm test` | PASS, 279/279 |
| `npm run test:chart` | 42/42; ten of them new: two of every kind, only the changed one works, panes and their heights, timeframes, replay, ICT below drawings, a kind that is not in the project |
| `npm run test:indicators-ui` (new) | 8/8: three EMA, two of every kind up to 20, timeframes, several charts and replay, reload, demo chart, records of an older version, phones 360 and 390 |
| `test:market-ui`, `test:desk-ui`, `test:ui` | 45/45, 16/16, 29/29 |
| `test:mt5`, `test:market` | 56/56, 54/54 |
| `test:api` | 50/50 before the commit (2026-12-25); 49/50 on 2026-12-23, when one test still looked for the name in one colour (logo work, corrected in `bd8477b`) |

Speed on this PC, 5,000 candles, headless Chrome without a graphics card (`node tests/chart-engine/indicators-bench.mjs <older version>`, second of two rounds):

| | Before, 1 of each (8) | Now, 1 of each (8) | Now, 20 with 13 panes |
|---|---|---|---|
| Whole chart made | 26.1 ms | 25.5 ms | 51.7 ms |
| One length changed | 22.6 ms (chart made again) | 2.8 ms | 3.8 ms |
| One colour changed | not possible | 0.3 ms | 0.3 ms |
| One price | 0.43 ms | 0.41 ms | 0.84 ms |
| A picture with a new price in each one | 12.7 ms | 12.3 ms | 36.2 ms |

The last line is the hardest case; real prices come a few times a second. Several charts (`tests/desk-bench.mjs`) and ICT (`ict-bench.mjs`): 144 pictures a second as before.

On 3010 since 2026-12-23 08:13 (owner asked), checked as a guest with real prices: eight values of EMA, RSI and SMA on H1 and M15 in a replay equal the ones worked out from the broker's closed candles; two of each kind at once; phones 360 and 390 px. Details: `HANDOVER.md`.

NOT TESTED: a signed-in person on 3010, physical phones, Safari, Firefox; BB, MACD, ATR and ICT compared by number with real candles. NOT RUN: the page suites of calendar, P&L, accounts, Academy and Brokers.

Pictures: `screenshots/indicator-instances/`.
