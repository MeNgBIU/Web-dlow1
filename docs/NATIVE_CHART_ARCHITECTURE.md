# Native chart: architecture

State on 2026-12-20. Setup steps: `MARKET_DATA_SETUP.md`. Results: `TEST_REPORT.md`.
**Real Lirunex demo history has been received (`XAUUSD.std`, all 21 timeframes). Live ticks are PENDING; the measurements below are FIXTURE.**

## The way of a price

```
Lirunex MT5 server
  → dedicated MT5 terminal on the VPS        C:\DlowMarketData\terminal, demo account, investor password
  → market data bridge (Python)              C:\DlowMarketData, task "DlowMarketData"
  → signed HTTPS request, outbound only      POST /market/ingest on the website's private address
  → market data server (Node)                npm run market, 127.0.0.1:3020, files in data/market/
       cache and Candle Engine
  → one WebSocket for each viewer            /market/ws on the website's own address, up to 8 charts on it (2026-12-23)
  → native chart                             Lightweight Charts 5.4
```

- One terminal and one bridge serve all viewers. Viewers never cause a request to MT5.
- The website passes `/market/ws`, `/market/ingest` and `/market/health` to port 3020 (`next.config.ts`). No new public or Tailscale port.
  `ATC_MARKET_PORT` is read when the site is **built**.
- It is separate from the P&L Hybrid Sync: other folder, terminal, task, secret, process and database. If it stops, P&L is not affected.

## Files

| Part | Files |
|---|---|
| Bridge | `market-data/dlow_market/{source,service,link,config,__main__}.py`, `market-data/vps/`, `*.cmd`, `pack.py` |
| Market data server | `scripts/market-server.mjs`, `lib/server/market/{hub,ws,tickets}.ts` |
| Shared rules | `lib/market/candles.ts` (candles), `lib/market/protocol.ts` (messages) |
| Website | `app/api/market/{ticket,timeframes}/route.ts`, `lib/server/settings.ts`, `next.config.ts` |
| Browser | `lib/marketFeed.ts`, `lib/chartEngine.ts`, `lib/drawings.ts` (keeping), `lib/chartTime.ts` (place on the time axis), `lib/{indicators,instances,studyLayer}.ts`, `lib/{align,drawingStyle,chartLook,color}.ts`, `components/{App,Chart,ChartStyle,Timeframes}.tsx`, `components/useLook.ts`, `app/native.css` |
| Tools | `scripts/market-compare.mjs`, `tests/market*`, `market-data/tests/` |

## Rules for the data

- **The broker's own bars are the truth.** With each new price the bridge reads the last two bars of the timeframes that are open in a chart
  (`copy_rates_from_pos`), and of all 21 once a second. Each timeframe comes from MT5 itself, never from another one. The server never builds a candle from ticks and never fills a gap.
- The Candle Engine refuses a bar that does not start on an MT5 boundary or whose high and low do not fit. When a bar is missing, it
  asks the bridge for that history. Each series is also read again every hour.
- Price basis: the symbol's own chart mode in MT5 (Bid for most forex symbols), shown under the chart. Volume is tick volume.
- Times are the broker's server clock, as in MT5. Phnom Penh time can be chosen once the bridge has measured the clock.
- Kept: up to 6,000 bars for each symbol and timeframe, in `data/market/market.db`.
- A different broker, server or symbol list clears the stored candles, so two sources never mix. The Public Market Widget is a separate mode.

| State shown | When |
|---|---|
| Live | a new price arrived in the last 90 seconds |
| No new price | connected, but the broker sends no new price, and a closed market is not proven |
| Market closed | only when the server clock was measured **and** the broker's own H1 bars have that hour empty in each of the last four weeks |
| Stale data | nothing from the bridge for 10 seconds, or it reports a problem; the last verified candles stay, with their time |
| Disconnected | nothing from the bridge for 60 seconds, or the browser has no connection to the market data server |

## Security

- The program never handles an MT5 password. The owner types it in the terminal itself, and MT5 stores it encrypted.
- The bridge refuses a real-money account, an account that may trade, another broker, and a terminal outside its own folder. It has no
  trading call; a test fails if one is added.
- Bridge to server: HMAC-SHA256 over time, a one-time number and the content, with `bridge.secret` (64 hex characters). Old or repeated
  requests are refused.
- Browser to server: a ticket for one minute and one use, from `POST /api/market/ticket`. Other websites are refused. A guest's ticket carries a keyed hash of the address.
- **Guests:** only with `ATC_MARKET_PUBLIC` (`lib/server/market/access.ts`). `test` works on this PC and a private `*.ts.net` address, `confirmed` anywhere.
- **Limits:** 1,500 viewers, guests at most 80 % of them; 10 charts for a member, 40 for the guests behind one address; candle pages, messages, tickets and
  connections without a ticket are limited too (`hub.ts`). A viewer that is too fast is closed and tries again after about 15 seconds.
- **What a viewer is sent:** candles, the last price, and the state of the feed. Never a login, balance or anything about a person.
- **Who may watch without it:** admins only. More members need `ATC_MARKET_VIEWERS` (pilot: `node scripts/mt5-pilot.mjs market <member-id>`).
  Showing the broker's prices to other people needs the broker's permission first.
- Invented prices are refused unless `ATC_MARKET_ALLOW_FIXTURE=1`; then the chart carries "TEST DATA · NOT REAL PRICES".

## Chart

- All 21 MT5 timeframes, grouped, with stars for the toolbar (saved for each person in `user_settings`). Timeframes that the bridge does not read are grey.
- Volume, crosshair, zoom, fullscreen, older candles when scrolling back.
- Drawings: trend line, ray, arrow, parallel channel, horizontal and vertical line, rectangle, ellipse, circle, Fibonacci, text, measure, brush. See the next section.
- **Look** (`lib/chartLook.ts`): a theme (as the website, light, dark, custom), background, both grids, texts of both scales, crosshair, and the colours of body, borders and wicks. A part without a colour of its own has the theme's. `paintOf()` makes
  the colours for the engine; a background of one's own brings the light or the dark set with it, and texts that could not be read on it become black or white.
  The engine sets them with `applyOptions` (`recolor`) on the same chart. Do not put colours into `opts` of `Chart.tsx`: a change there makes the chart again.
- The look is kept for each person: `atc:look:<workspace>` in the browser, and `chart-look` in `user_settings` for a member (`/api/market/look`). The page sends its workspace; the server refuses another person's.
- Indicators: volume, SMA, EMA, Bollinger Bands, RSI, MACD, ATR and ICT, any number of each on one chart, each with its own settings, look and
  pane. How it works and how to add a kind: `INDICATOR_INSTANCES.md`. Changing one does not make the chart again. RSI and ATR use Wilder's smoothing and the MACD signal is an
  EMA. MT5's built-in ATR and MACD use simple averages there, so those two can differ slightly from MT5.
- Liquidity Matrix Pro is a later task. Its place is the `STUDIES` list in `lib/indicators.ts`.
- **Attribution:** Lightweight Charts (Apache 2.0) asks for its notice and a link to TradingView on a page the users can open. They are on the
  page `#credits` (`components/Credits.tsx`; Settings > About & Licenses) and in Help, so the native chart hides the small logo. Do not remove them. The other
  charts keep the logo, and the TradingView widget keeps its own branding.

## Drawings

- **They belong to a person, a price source and the exact symbol, never to a timeframe.** Browser key: `atc:drawings:v2:<workspace>:<source>:<symbol>`.
  `<workspace>` is `guest` or an opaque name from the server (`workspaceOf`, a hash of the member's id). An MT5 number is only written as a fingerprint.
- One drawing: `{ id, type, points: [{ t, p }], color, text?, tf?, style?, label?, locked?, hidden?, off? }` (record version 3). `t` is the trade server's clock in seconds, `p` the exact price, `tf` only a note of where
  it was made. `style` has width, dashes, opacity, fill and extended sides; `label` how the text looks and where it stands; `off` the timeframes that do not show it. All are optional: without them a
  drawing looks as it did in version 2. `cleanLooks()` leaves out a wrong value and never touches id, time or price. What each tool can have: `CAN` in `lib/drawingStyle.ts`.
- **Anchors of the shapes:** an ellipse has two opposite corners of its box; a circle its centre and a point on it; a channel the two ends of its first line and the start of its second one, which has the time of the first anchor (or its price, when the line is upright). `handlesOf()` says which ones can be taken.
- **Angle alignment** (`lib/align.ts`, `align()` in the engine): while a drawing is made or an end is dragged, the pointer is held to steps of 45 degrees in pixels, seen from the anchor that stays. The result becomes a time and a price at once. Nothing recalculates it later, so the angle is that of the moment it was drawn. Which tools: `align` in `CAN`.
- **Text of a drawing** is painted with `fillText`, so it is never HTML. `labelPlace()` calculates its place from the anchors on the screen, each time.
- **Place on the screen** (`timeAxis`): calculated again for the candles that are loaded. A moment between two candles (10:15 on H4, a missing candle, a weekend) has a place between
  them. Before the oldest loaded candle the place is an estimate from the loaded candles; a measure then shows "≈". Saved moments and prices are never changed by this.
- `timeScale().logicalToCoordinate()` of Lightweight Charts 5.4.0 answers **0** for a place that is not a whole number. `across()` in the engine works around it. Do not call it directly for drawings.
- **Older candles:** when a drawing begins before the loaded candles and reaches into them, the chart asks for older pages by itself, 400 ms apart, up to the 6,000 that the server keeps.
  The view does not move. On M1 that is about four trading days; a line that begins earlier is drawn with the estimate.
- **Editing:** every step is a small change for one id (`Drawings.change`), applied to the newest saved record. So two tabs on different timeframes do not overwrite each other, and undo
  takes back only the own step. Undo, lock and hide of all drawings, magnet and the colour for new drawings live on when the timeframe changes, not after a reload. Lock and hide of one drawing are kept with it.
- **Drawings of earlier versions** (one record for each timeframe, `atc:<source>:<symbol>:<tf>`) are copied once when the symbol is opened. Each gets a fixed id, so nothing comes twice and
  nothing deleted comes back. Twins are not joined. The old records are not changed. They do not say who made them: the first person who opens a source keeps its old drawings, nobody else sees them.
  A record that cannot be read is left alone and counted in the browser console.
- Saved in this browser only, not in the member's account.

## Measured on this PC, FIXTURE, 2026-12-20

i7-12650H, 5 prices a second for 20 seconds, simulated viewers on the same computer, through the website (`node tests/market-load.mjs --site`).
Delay: from the invented price to the viewer's program. It contains no VPS, internet, phone or drawing time.

| Viewers | Messages lost | Median | 95 % | Slowest | Server CPU, RAM | Website CPU, RAM |
|---|---|---|---|---|---|---|
| 100 | 0 | 4 ms | 6 ms | 9 ms | 1.6 %, 83 MB | 2.0 %, 98 MB |
| 250 | 0 | 4 ms | 8 ms | 11 ms | 2.1 %, 87 MB | 2.7 %, 110 MB |
| 500 | 0 | 7 ms | 13 ms | 15 ms | 4.3 %, 93 MB | 6.2 %, 132 MB |
| 1,000 | 0 | 15 ms | 24 ms | 40 ms | 7.1 %, 96 MB | 11.4 %, 115 MB |

The same with guests: `TEST_REPORT.md`, first entry. CPU is in percent of one core. 1,000 viewers used 5.4 Mbit/s. **This is not a production capacity.**
Drawing in the browser (headless Chrome, M1, all six indicators, about 4 prices a second): 7.4 ms of work for a picture (95 %: 8.5 ms); with the
processor slowed four times 40.7 ms (95 %: 68.8 ms). A real phone was not measured.
Not measured: delay from Lirunex to the VPS, from the VPS to this PC, and a phone on a mobile network. The VPS's CPU and RAM for the
extra terminal: run `STATUS.cmd` there.
