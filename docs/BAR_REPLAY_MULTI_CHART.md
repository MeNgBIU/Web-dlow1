# Bar Replay and several charts

Built 2026-12-23 from the owner's brief. Neither existed before. **On 3010 since 2026-12-23 01:57, committed the same night (owner asked). Not pushed.**
Tests and pictures use the FIXTURE bridge (invented prices). Nothing here is proof of real Lirunex prices.

## For the person

**Replay** (button "Replay" in the chart toolbar, native chart only)
- Start: click or tap a candle, or type a date and time. What comes later disappears.
- Row below the chart: restart, previous candle, play or pause, next candle, speed 0.5x to 20x, the clock (click: go to another date), Live, Exit.
  1x is one candle in a second. With several timeframes "Step" chooses whose candles one step follows.
- **Exit** leaves the replay and stays at that time. **Live** goes to the newest candle.
- Drawings of the replay are only in it. On leaving, the website asks: save them to the live chart, or discard them. The live drawings are not shown in the replay.
- No history that far back: a message with the oldest moment, and "Go there". No candles at all, or older ones do not arrive within 8 seconds: a message that says so. A chart without candles does not stop the others.

**Layouts** (button beside Replay)
- One; two side by side; two above each other; three; four; six. Phone: one or two. Tablet: one, two or four. A saved layout that does not fit is kept and comes back on a larger screen.
- The chart in use has a thin blue border. Press a chart to use it. Toolbar, drawing tools and settings belong to it. The corner button enlarges it.
- Each chart has its own symbol, timeframe, indicators, chart type, colours, scale and zoom.
- Together, each can be switched: symbol, timeframe, crosshair, date and time, drawings, replay clock. At first crosshair, drawings and replay clock are on.
- Drawings are shared only by charts of the **same symbol**. Off: each chart has its own.

## Rules

| Rule | Where |
|---|---|
| A candle is shown only when it had closed at the clock. The newest candle of the feed may still be running and is never part of a replay | `closedAt`, `cut` in `lib/replay.ts` |
| A larger candle whose close is still ahead is shown only as the part that real smaller candles on screen (closed by then) make, marked "Not closed yet". Without them it is not shown | `partOf` |
| Candle by candle. The feed has no old ticks, so no movement inside a candle is made up | `lib/replay.ts` |
| Indicators (moving averages, RSI, ICT and the others) get the shown candles only; the engine never has the later ones | `repaint` in `components/Chart.tsx`, `engine.update(bars, reset, closed)` |
| Live prices do not move a replay; the feed goes on in the background for "Live" | `repaint` |
| Between charts only a time and a price are passed on, never pixels | `cross`, `moveTo`, `edge` in `lib/chartEngine.ts` |
| Analysis only. No code here can send an order | |

## How it works

- `components/Charts.tsx` is the workspace: layout, chart in use, what goes together, replays. `components/Chart.tsx` is one chart; only the chart in use puts its toolbars on the page.
- `lib/marketFeed.ts`: **one WebSocket for all charts**. Charts with the same symbol and timeframe share one stream and one history. A stream that nobody looks at ends after a second; its candles stay
  for a quick return (8 at most). Updates are painted once per frame. The MT5 side does not change: one terminal, one bridge.
- `lib/market/protocol.ts`, `lib/server/market/hub.ts`: `sub` with `add`, `unsub`, `older` for a named chart, 8 streams for one connection. Older browsers and older servers still work: with an older server
  the website opens one connection for each chart. **The market data server (3020) needs a restart to get this.**
- Kept: `lib/desk.ts` puts any record right. Members: `user_settings`, key `chart-desk`, through `/api/market/desk` (no migration). Guests: `atc:desk:guest` in the browser.
  Each record has its owner's name; another person's is never read. **New:** symbol, timeframe and indicators of the native chart now follow the account, before they were only in the browser.
- Prices for guests: unchanged. `ATC_MARKET_PUBLIC` still decides, for replay too.

## Limits

- History: at most 6,000 candles for each symbol and timeframe are kept by the market data server. For M1 that is about 4 trading days, for M5 about 21, if the server has them all. A replay cannot begin earlier.
- With several timeframes the clock begins where every chart has something to show. Where the small ones have no history, one step follows the larger ones.
- While a start is being chosen the live chart goes on. When a candle closes just then, everything moves by one; the replay starts at the candle under the pointer at the moment of the click.
- Replay needs the native chart. The TradingView widget, the demo chart and the older MT5 chart have neither replay nor layouts.
- A replay itself (its clock and its unsaved drawings) does not survive a reload. The browser asks first when there are drawings.
- Public use of Lirunex prices: written permission of the broker is still missing. PENDING OWNER.

## Tests (2026-12-23, copy of the folder without data and secrets, FIXTURE and SIMULATED)

| Check | Result |
|---|---|
| Type check and production build (`ATC_MARKET_PORT=3121`) | PASS, on the final code |
| `npm run test:desk-ui` (new, in Chrome) | **16/16**, on the code that is on 3010 (02:00), with `npm test` 265/265. An earlier run was 15/16: a minute had ended between reading and clicking a candle; proven, the test was corrected |
| `npm test` | 265/265 (26 new: replay 18, workspace 8) |
| `npm run test:chart` | 32/32 (2 new) |
| `npm run test:market` | bridge 24/24; server 21/21 and the new feed test 9/9 |
| `npm run test:market-ui` (the chart page as it was) | 45/45, before the last small changes (waiting limit, messages); the 10 that touch what changed again on the final build: 10/10 |
| `npm run test:api` | 50/50, with the new checks of `/api/market/desk` (two members, wrong header, wrong workspace, damaged record) |
| `npm run test:mt5` | connector 29/29, website 27/27 (SIMULATED) |
| `test:ui`, `econ-ui`, `pnl-ui`, `accounts-ui`, `account-ui`, `academy-ui`, `brokers-ui` | 28/28, 7/7, 9/9, 15/15, 20/20, 11/11, 12/12, before the same small changes |

The new browser test covers: start by click, tap and date; every speed measured; next, previous, restart, pause; no later candle (compared with the broker's own candles of the fixture);
frozen under live prices; EMA worked out again by the test from the candles before the clock; the ICT indicator; trend line, rectangle, Fibonacci, Long and Short in a replay, saved and discarded; six layouts; independent charts; each
"together" switch; M1, M5, M15 and H1 on one clock; return to live; saved workspace after a reload and on a second device; guest and member apart; phone 360 and 390 px, tablet, touch; no
candles at all; streams, canvases and memory after six changes between one and six charts.

On 3010 with real Lirunex prices, as a guest in a temporary browser: four charts (M1, M5, M15, H1) at one replay clock, 2026-12-22 15:19 server time. Open, high, low and close of each equal
the broker's own candles, and the running M5, M15 and H1 candles equal the traded part made from M1. One WebSocket. Playing, a date that is too old, the way back to live and the layout after a
reload work; no page error. Two charts in a replay at 360 and 390 px: two rows, nothing cut off.
Found there and corrected: with two charts on a phone the replay bar had three rows, and the words in the Speed and Step selects were cut off. A test now measures both; it failed on the old look.

NOT TESTED: a signed-in member on 3010, physical phones and tablets, Safari, Firefox, a screen reader. No linter in the project.
Pictures: `screenshots/bar-replay/` (invented prices). Pictures of 3010 with real prices are not in git: the repository is public.

## Measured (2026-12-23, `npm run bench:desk`)

This PC (144 Hz), headless Chrome 1440 x 900 without a graphics card, invented prices four times a second. 4 seconds live and 4 seconds replay, 200 pointer moves each for crosshair and dragging.

| Charts | Frames a second (live, crosshair, drag, replay 20x) | Slowest 5% of frames | Main thread (live, crosshair, drag, replay) | Page memory | JavaScript | WebSockets | Messages, data |
|---|---|---|---|---|---|---|---|
| 1 | 144, 144, 145, 144 | 7.1 ms | 3%, 48%, 44%, 10% | 84 MB | 8 MB | 1 | 4.7/s, 0.7 KB/s |
| 2 | 144, 145, 144, 144 | 7.1 ms | 3%, 50%, 46%, 13% | 90 MB | 9 MB | 1 | 10.5/s, 1.4 KB/s |
| 4 | 144, 145, 145, 144 | 7.1 ms | 4%, 59%, 53%, 17% | 97 MB | 13 MB | 1 | 20.5/s, 2.6 KB/s |
| 6 | 145, 145, 145, 144 | 7.1 ms (one frame 14 ms) | 6%, 69%, 61%, 21% | 103 MB | 16 MB | 1 | 32/s, 4.1 KB/s |

All of Chrome (painting by the processor): live 11 to 16% of one core; crosshair 103% with one chart, 161% with six; dragging 93% and 240%. The market data server: under 2% of one core for this one viewer.
One run each, so small differences mean nothing. NOT MEASURED: real phones, a slower PC, Safari and Firefox, many viewers with several charts each, hours of use.
