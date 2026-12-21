# Test report: motion and small interactions, 2026-12-21 00:46

On a copy with temporary databases. "FIXTURE" uses invented prices, "SIMULATED" an invented MT5 account.

| Check | Result |
|---|---|
| Type check, production build | PASS |
| `npm test`, `test:api` | PASS, 144/144 and 30/30 |
| `test:mt5` | PASS, 29/29 + 27/27, SIMULATED |
| `test:ui` | PASS, 28/28 (8 new), SIMULATED |
| `test:market`, `test:market-ui` | PASS, 24/24 + 21/21 and 34/34, FIXTURE. One test now waits for the soft change of colour |
| New: a closed dialog leaves a copy that cannot be pressed, focused or read out; the focus goes back; the copy is gone within 2 s | PASS |
| New: "reduce motion": nothing moves, nothing stays behind | PASS |
| New: the menu folds, icons do not move sideways, the page is laid out once and is not cut off | PASS |
| New: press feedback; figures do not react to the pointer; a choice does not push its neighbours | PASS |
| New: Refresh shows its work, two quick presses ask the server once, the figures stay | PASS, SIMULATED |
| New: a sheet can be pulled down, a short pull brings it back; a quick tap after a dialog closed is not lost; the mark on the phone's bar lies behind the icon | PASS, touch events in desktop Chrome |
| Extended: connecting shows only the steps that the server reported, and no field turns red | PASS, SIMULATED |
| Pictures at 1440 x 900, 430 x 932, 360 x 800, 932 x 430, 820 x 1180 and 1180 x 820, three themes, Khmer and English, sign-in and registration | looked at, no sideways scrolling, no page error |
| Speed before and after | `MOTION_AUDIT.md`, Measurements |
| **3010** (00:57, guest, temporary browser profile, 1440 x 900 and 430 x 932): real Lirunex history, chart settings open and close, menu folds, eight pages, sign-in pages | PASS, no page errors |
| Physical phones and tablets, Safari, Firefox, screen reader, live ticks, real broker sign-in with this version | NOT TESTED |

# Test report: drawings in steps of 45 degrees, 2026-12-20 22:30

On a copy with temporary databases. "FIXTURE" uses invented prices.

| Check | Result |
|---|---|
| Type check, production build | PASS |
| `npm test`, `test:api` | PASS, 144/144 (7 new) and 30/30 |
| `test:mt5`, `test:ui` | PASS, 29/29 + 27/27 and 20/20, SIMULATED |
| `test:market`, `test:market-ui` | PASS, 24/24 + 21/21 and 34/34 (3 new), FIXTURE |
| Trend line in all eight directions, the hand 12 degrees beside each: level has exactly one price, upright exactly one moment, diagonals within 0.75 pixel of 45 degrees | PASS, FIXTURE |
| Both ends of an existing line dragged: level, 45 degrees, upright; the other end is the same; one step of undo | PASS, FIXTURE |
| Switching the mode on, a click on an end, zoom, another window size, four timeframes and a reload move no anchor; the mode is still on | PASS, FIXTURE |
| Shift while drawing, pressed while the pointer stands still, and let go; off again: free lines | PASS, FIXTURE |
| Square, round ellipse, circle, channel (drawn, level, upright with its width kept, words, settings); the channel's record unchanged on 21 timeframes | PASS, FIXTURE |
| All 13 tools painted on 21 timeframes | PASS, FIXTURE |
| Magnet and alignment together, each switched without the other | PASS, FIXTURE |
| Touch events at 390 x 844, 360 x 740 (Khmer), 820 x 1180 and 1180 x 820: button, level, 45 degrees, upright, channel, off; nothing covered or outside the chart | PASS, in desktop Chrome |
| Drawing work in a frame, M1, six indicators | median 6.7 ms, 95 % 7.6 ms; processor slowed four times 37.8 and 55.5 ms |
| **Real Lirunex history** on 3010 (22:34, guest, temporary browser profile, desktop size): level, upright and diagonal lines, ellipse, circle, channel, five timeframes, reload, off again | PASS |
| **iPhone Safari and iPad Safari**, a physical phone or tablet, live ticks, a signed-in member on 3010 | NOT TESTED. There is no Safari on this PC; the sizes and touches above are Chrome's |

# Test report: chart customization, 2026-12-20 21:52

On a copy with temporary databases. "FIXTURE" uses invented prices.

| Check | Result |
|---|---|
| Type check, production build | PASS |
| `npm test`, `test:api` | PASS, 137/137 (12 new) and 30/30 |
| `test:mt5`, `test:ui` | PASS, 29/29 + 27/27 and 20/20, SIMULATED |
| `test:market`, `test:market-ui` | PASS, 24/24 + 21/21 and 31/31 (6 new), FIXTURE |
| Trend line: colour, width, dashes, opacity, words with colour, size, bold, italic; above, on and below the line; moved and turned with it | PASS, FIXTURE |
| The same on M15, M30, H1, H4 and D1 and after a reload: one record, not changed by the timeframe | PASS, FIXTURE |
| Rectangle: border, fill and its opacity, extended to the right, words in it and beside it; `<img onerror>` stays plain text; Cancel; a price and a time typed by hand | PASS, FIXTURE |
| Bar of the selected drawing; a locked one is not moved or deleted; hidden and found again; off on H4 only; sections of all ten tools | PASS, FIXTURE |
| Six candle colours, each found in the painted picture; body, borders and wicks on and off | PASS, FIXTURE |
| Dark, light, own background, both grids, scale texts, crosshair, reset. Same canvas, same view, no new WebSocket | PASS, FIXTURE |
| The look after a reload, another timeframe, symbol and page, and in a second browser of the same member | PASS, FIXTURE |
| Guest and member in one browser: each their own look. Wrong header 403, another person's page 409, damaged value 400, signed out 401 | PASS |
| Phone, 390 and 360 pixels, English and Khmer, touch events: select, two taps, drag; nothing wider than the screen | PASS, in a desktop browser |
| Text on 586 backgrounds with each theme: contrast of 4.5 or more | PASS, calculated |
| Drawing work in a frame, M1, six indicators | three runs: median 6.6 to 7.7 ms, 95 % 7.0 to 9.8 ms; processor slowed four times 34.1 to 41.3 and 48.4 to 85.1 ms |
| **Real Lirunex history** on 3010 (22:00, guest, temporary browser profile): words on a rectangle and a trend line, five timeframes, dark theme, reload | PASS |
| Live ticks of the real broker, physical phones, real old drawings of the owner, the look of a signed-in member on 3010 | NOT TESTED |

The first two full runs of `test:market-ui` had 29/31. An older test clicked on a corner that lay below the screen on M1, because the invented price had moved since the last run, and a minute could end between reading the picture and asking the chart;
the page it left open made the next one fail. The test now handles a point outside the screen and reads the picture again. Full run after it: 31/31, and this test three more times: PASS.
Three faults of the new code were found by the tests and corrected before that: overlapping colour buttons, a clash of class names with the dashboard, and colours missing from "Recently used".

# Test report: drawings on every timeframe, 2026-12-20 20:37

On a copy with temporary databases. "FIXTURE" uses invented prices.

| Check | Result |
|---|---|
| Type check, production build | PASS |
| `npm test`, `test:api` | PASS, 125/125 (14 new) and 30/30 |
| `test:mt5`, `test:ui` | PASS, 29/29 + 27/27 and 20/20, SIMULATED |
| `test:market`, `test:market-ui` | PASS, 24/24 + 21/21 and 25/25 (7 new), FIXTURE |
| Trend line and rectangle from H1 on M5, M1, M30, H4, D1: painted at the saved time (nearest candle) and price (2 pixels) | PASS, FIXTURE |
| The same two and all eight tools painted on each of the 21 timeframes, saved record unchanged | PASS, FIXTURE |
| Edited on M5, seen on H1 and H4; colour, lock, hide, delete, undo, redo, reload | PASS, FIXTURE |
| Other symbol and back; two tabs at once; guest, member A, member B in one browser | PASS, FIXTURE |
| Anchors before the loaded candles: 3 older pages, then it stops; the view does not jump | PASS, FIXTURE |
| Old drawings: twins kept, not twice after reloads, old records unchanged, unreadable ones left alone | PASS |
| **Real Lirunex history** (`XAUUSD.std`, on port 3000, temporary browser profile): M5, M15, M30, H4, D1, with nights between sessions | PASS, nearest candle, price off by 0.00. On M1 both drawings end before the part on screen |
| Work in a frame, M1, six indicators, old and new code in turn, 5 runs each | median 6.2 to 7.3 ms old, 6.2 to 9.1 ms new |
| 100 drawings on M1, without indicators | median 4.1 ms, 2.3 ms with none |
| Live ticks of the real broker with drawings (market closed), a real weekend between two anchors, physical phones and touch, real old drawings of the owner | NOT TESTED |

In one run of `test:market-ui` two tests failed: a new test read the price of the candle under the pointer, and the page it left open made another test fail. The test was corrected; the full run after it passed 25/25.

# Test report: coloured P&L cards, 2026-12-20 19:42

On a copy with temporary databases. Accounts are SIMULATED, journal entries invented, the chart uses the FIXTURE.

| Check | Result |
|---|---|
| Type check, production build | PASS |
| `npm test`, `test:api` | PASS, 111/111 and 30/30 |
| `test:mt5`, `test:ui` | PASS, 29/29 + 27/27 and 20/20 (two new tests), SIMULATED |
| `test:market-ui` | PASS, 18/18, FIXTURE |
| `test:market` | NOT RUN, no market data code changed |
| Positive, negative and zero month: colour, icon, value, unit | PASS |
| Win rate, trades and profit factor equal to the server's answer | PASS, SIMULATED |
| Month, Year, Range, USD / USC, MT5 account to journal and back | PASS |
| Waiting, refused request: loading bar, then "—", no figure and no loss colour | PASS |
| 1920, 1440, 1240, 1024 (four), 768, 430, 390, 360 (two), 320 (one); Khmer and English; also with -12,345,678.90: nothing cut off, one height | PASS |
| Reduced motion | PASS |
| Midnight and Emerald themes | Looked at in pictures; contrast calculated, value 6.5:1 or more |
| Real Lirunex account, physical phones | NOT TESTED |

After the first full run only the 320 pixel layout changed; type check, build and `test:ui` were run again, `test:market-ui` once on the final code.

# Test report: one Dashboard for everyone, 2026-12-20 18:50

| Check | Result |
|---|---|
| Type check, build | PASS |
| `npm test`, `test:api` | PASS, 111/111 and 30/30 |
| `test:mt5`, `test:ui` | PASS, 29/29 + 27/27 and 18/18, SIMULATED |
| `test:market`, `test:market-ui` | PASS, 24/24 + 21/21 and 18/18, FIXTURE |
| Guest, user without MT5, with a demo account, with a real account: heading, name, button and where it leads | PASS, SIMULATED accounts |
| Same parts at the same place and height in all four states; 1440, 768 and 390 pixels, Khmer and English | PASS |
| No "Read-only access", balance, equity, P&L, trades or win rate on the Dashboard | PASS |
| Balance, equity, win rate and P&L still on P&L calendar and Analytics | PASS |
| Real Lirunex real-money account, physical phones | NOT TESTED |

After the full run only the height of the phone picture and one line of a test changed; type check, build and `test:ui` were run again.

# Test report: roles, admin dashboard, modes, 2026-12-20 17:51

On a copy with temporary databases. Nothing here is proof of a broker connection.

| Check | Result |
|---|---|
| Type check, build | PASS |
| `npm test` | PASS, 111/111 |
| `npm run test:api` | PASS, 30/30 |
| `npm run test:mt5` | PASS, 29/29 + 27/27, SIMULATED |
| `npm run test:ui` | PASS, 18/18, SIMULATED; all admin pages at six widths, Khmer and English |
| `npm run test:market`, `test:market-ui` | PASS, 24/24 + 21/21 and 18/18, FIXTURE |
| Admin sign-in; a normal user's right password opens nothing there; no form can give the admin role | PASS |
| Normal user and guest on every admin page and action | PASS, refused |
| Pilot mode: refused, approved on the admin page, connected (one browser run) | PASS, SIMULATED |
| Production mode: demo without approval, real still closed; limit for one address | PASS, SIMULATED |
| Real test: only the named user, server and login | PASS, SIMULATED |
| `Add-LiveServers.ps1 -Broker Lirunex` adds and removes one real server, demo untouched | PASS, temporary folder with an invented server name |
| Several MT5 accounts for one user, queue, sealed password, guest chart | PASS in the suites above |
| P&L compared with an MT5 report | SIMULATED only. Real: PENDING, no closed demo trades |
| Real Lirunex account | NOT TESTED |
| On 3010 since 2026-12-20 18:00: pages, admin closed to guests, records unchanged, VPS online | PASS. Admin sign-in there: NOT TESTED, no admin account yet |
| Manual Refresh with the real Lirunex demo account (before the restart) | PASS, once |

Found and fixed on the way: the role sat inside the name on `/account` and broke a browser test; a note covered the last row of the server table on the admin page.

# Test report: Chart settings, 2026-12-20 17:01

| Check | Result |
|---|---|
| Type check, build, `npm test`, `test:api` | PASS, 104/104 and 28/28 |
| `test:mt5`, `test:ui` | PASS, 29/29 + 26/26 and 18/18, SIMULATED |
| `test:market`, `test:market-ui` | PASS, 24/24 + 21/21 and 18/18, FIXTURE-ONLY |
| Volume, timezone, Save PNG, Reset view, close; English and Khmer; 1440, 390, 360 pixels | PASS, FIXTURE, headless Chrome |
| 3010 as a guest: native chart first, four rows, volume switch, close, licences page | PASS |
| 3010 as a guest with real Lirunex candles, 2026-12-20 17:02: volume, Save PNG, Reset view, close; 21/21 timeframes | PASS. Timezone: only server time can be chosen until the market opens |

First run: 5 browser tests failed. Four followed from the tests (they expected the public widget first, and one did not wait for the server clock, which made two more fail). The fifth: tool buttons of the native chart are
33 to 36 pixels high on a phone, under the 40 of the other pages. This is the approved design and was not covered before; the size check now leaves out the native chart.

# Test report: native chart for guests, 2026-12-20 16:18

| Check | Result |
|---|---|
| Type check, build, `npm test` | PASS, 104/104 |
| `npm run test:api` | PASS, 28/28 |
| `npm run test:mt5`, `npm run test:ui` | PASS, 29/29 + 26/26 and 18/18, SIMULATED |
| `npm run test:market`, `npm run test:market-ui` | PASS, 24/24 + 21/21 and 18/18, FIXTURE-ONLY |
| A. Guest opens the chart, no sign-in page or dialog | PASS |
| B. Guest gets real Lirunex candles | PASS for history: 21/21 timeframes, 29,926 closed candles equal to the stored ones. Live ticks: PENDING, market closed |
| C. Guest changes timeframe, stars, indicators, full screen | PASS, FIXTURE. Symbol: the list opens, but the broker feed has only gold |
| D, G. Two guests and a member show the same candle from one feed | PASS, FIXTURE |
| E. Registered without an MT5 account | PASS, FIXTURE |
| F. Guest and personal data | PASS: 401, or an empty account list; a viewer is sent prices only |
| H. Bridge stopped: stale, disconnected, back without a hole | PASS, FIXTURE. "Market closed": PASS in the server test; with the real feed PENDING (clock not measured) |
| I. 1440, 1024, 768, 390, 360 pixels | PASS in headless Chrome. Physical phones, iPhone Safari: NOT TESTED |
| Limits for address, member, messages, pages, tickets | PASS |

Guests at the same time, FIXTURE prices, 5 a second for 20 seconds, on this PC through the website (`node tests/market-load.mjs --site --guests`):

| Guests | Messages lost | Median | 95 % | Slowest | First candles, 95 % | Server CPU, RAM | Website CPU, RAM |
|---|---|---|---|---|---|---|---|
| 100 | 0 | 8 ms | 11 ms | 13 ms | 122 ms | 2.1 %, 88 MB | 1.7 %, 107 MB |
| 250 | 0 | 11 ms | 13 ms | 17 ms | 90 ms | 2.4 %, 91 MB | 3.0 %, 137 MB |
| 500 | 0 | 11 ms | 17 ms | 21 ms | 91 ms | 4.0 %, 95 MB | 5.2 %, 201 MB |
| 1,000 | 0 | 13 ms | 23 ms | 42 ms | 79 ms | 7.5 %, 101 MB | 11.8 %, 126 MB |

CPU in percent of one core. Simulated viewers on the same computer: **not a production capacity**. Internet, phones and the VPS are not in it.

# Test report: before the Lirunex change on the VPS, 2026-12-20 15:50

| Check | Result |
|---|---|
| Type check, build, `npm test` | PASS, 103/103 |
| `npm run test:api` | PASS, 28/28 |
| `npm run test:mt5` | PASS, 29/29 connector, 26/26 website and VPS scripts, SIMULATED |
| `npm run test:ui` | PASS, 18/18, SIMULATED, headless Chrome |
| `npm run test:market`, `npm run test:market-ui` | PASS, 24/24 + 17/17, 15/15, FIXTURE-ONLY |
| `Use-Lirunex.ps1`: 5 tests with the settings the VPS reported (64 servers) | PASS in temporary folders on this PC, with a stand-in for the Windows task |
| `Measure-AngkorMT5.ps1` | PASS on this PC with a stand-in program. On the VPS: NOT TESTED |
| Connect form: choice, real accounts locked, loading, wrong password, master password, saved and new account, 390 and 1440 px | PASS, SIMULATED |
| Trading calls, secrets in the changed files, `npm audit` | none found, none found, 0 |
| The connector on the VPS | Online; `LirunexLimited-Demo` verified with a free slot since 15:45, seen on 3010. Output of the script and removal of the other brokers there: NOT SEEN |
| Real Lirunex account: sign-in, balance, equity, history, Refresh, scheduled sync | NOT TESTED: no login is approved yet |
| P&L against a real MT5 report | BLOCKED by the line above |
| VPS load: CPU, RAM, disk, start, sign-in, sync, waiting, recovery | NOT MEASURED. One earlier Exness demo sign-in took 17.9 s |
| Live ticks, new candles, delay | PENDING: market closed (Sunday) |
| iPhone Safari, physical phones | NOT TESTED |

# Test report: Lirunex only, 2026-12-20 15:29

| Check | Result |
|---|---|
| Type check, build, `npm test` | PASS, 101/101 |
| `npm run test:ui`, `npm run test:mt5` | 18/18; 29/29 + 20/20, SIMULATED accounts |
| `npm run test:api` | 28/28 (MetaApi part with a fake provider) |
| `npm run test:market`, `npm run test:market-ui` | 24/24 + 17/17; 14/14 without the speed measurement, FIXTURE-ONLY |
| Only verified Lirunex servers listed; Real and Demo apart | PASS, desktop 1440 and phone 390, SIMULATED |
| A verified and approved server of another broker | Refused: 403 `broker-unsupported`, SIMULATED |
| Another broker through MetaApi, at the start and after its sign-in | Refused, fake provider |
| Older account of another broker: no job in 70 minutes, history and totals kept | PASS; the test fails when the guard in `sync.ts` is removed |
| Older simulated database with an Exness account, opened by the new version | PASS: 4 deals, +16.50 USD, unchanged |
| Lirunex accounts: first sync, Refresh, scheduled sync, several accounts, isolation, real-account lock | PASS, SIMULATED |
| `Use-Lirunex.ps1` | 5/5 in temporary folders on this PC. On the VPS: NOT TESTED |
| A real Lirunex account on the P&L connector | BLOCKED: no Lirunex slot and no verified server there yet |
| Physical phones | NOT TESTED |

# Test report: 21 timeframes and starred timeframes, 2026-12-20 14:50

| Check | Result |
|---|---|
| Type check, build, `npm test` | PASS, 98/98 |
| `npm run test:market` | 24/24 bridge, 17/17 server, FIXTURE-ONLY |
| `npm run test:market-ui` | 15/15, FIXTURE-ONLY, headless Chrome (last CSS correction: 14/14 again, without the speed measurement) |
| `npm run test:ui`, `npm run test:mt5` | 17/17; 29/29 + 19/19, SIMULATED accounts |
| `npm run test:api` | 27/27 |
| Timeframe constants against the real MetaTrader5 package 5.0.6231 | PASS, the same 21 names |
| Each of the 21: exact history, running bar, next bar, boundary, SMA calculated again, one subscription | FIXTURE-ONLY |
| Drawings on a new timeframe (H3), kept apart and found after a reload | FIXTURE-ONLY |
| Stars: another browser of the same person, another member, damaged lists, other websites refused | PASS |
| Toolbar with all 21 starred at 1440, 1024, 768, 390 and 360 pixels | PASS |
| New server with the old bridge 1.0.0, and with a copy of the real candles | PASS (the bridge with an invented MT5) |
| Drawing work in a frame, six indicators, 95 % | 7.5 ms; processor slowed four times 55.3 ms |
| **All 21 timeframes with real Lirunex candles** (2026-12-20 15:14, bridge 1.1.0 on the VPS) | PASS: equal to `TEST.cmd` 21/21; 42,237 larger candles equal the sum of smaller ones; shown correctly with SMA 50 on 3000, 21/21 |
| Live ticks; CPU and RAM on the VPS; physical phones | PENDING, NOT TESTED |

# Test report: clean native chart interface, 2026-12-20 14:23

| Check | Result |
|---|---|
| Type check, build, `npm test` | PASS, 97/97 |
| `npm run test:ui` | 17/17, SIMULATED accounts |
| `npm run test:market-ui` | 13/13, FIXTURE-ONLY, headless Chrome |
| `test:api`, `test:mt5`, `test:market` | 27/27; 29/29 + 19/19; 19/19 + 16/16 (FIXTURE), before a last CSS-only correction |
| Real Lirunex demo history in the new layout, 1817x866, 820x1180 and 390x844 | PASS on 3000, seen |
| Warnings stale and disconnected | FIXTURE-ONLY. Delayed: rule tested, not seen with a real delay |
| Live ticks, physical phones | PENDING, NOT TESTED |

# Test report: native chart, 2026-12-20 13:11

Newest report first. **FIXTURE-ONLY**: passed with invented prices; this proves nothing about Lirunex or real prices.

| Check | Result |
|---|---|
| Type check, build, `npm audit --omit=dev` | PASS, 0 vulnerabilities |
| `npm test` | PASS 96/96 |
| `npm run test:api` | PASS 27/27 |
| `npm run test:mt5` (P&L sync, not changed) | 29/29 and 19/19, FIXTURE-ONLY |
| `npm run test:ui` (existing screens) | 17/17, FIXTURE-ONLY |
| `npm run test:market` | 16/16 server, 19/19 bridge, FIXTURE-ONLY |
| `npm run test:market-ui` | 11/11, FIXTURE-ONLY, headless Chrome |
| Public TradingView widget in its mode | PASS, seen on 3000 |
| VPS scripts | `CHECK`, `SIGN-IN` and `TEST` ran on the VPS (owner, 2026-12-20 13:49). `START` and `STATUS` ran too. `STOP`: NOT TESTED there |
| Lirunex demo on the VPS: account, symbol, bid, ask, tick volume, history | PASS from the output the owner sent: `LirunexLimited-Demo`, read-only, `XAUUSD.std`, 2 digits, bid candles, spread 20 points; 5,000 bars for M1 to D1, 1,176 W1, 271 MN1. The last closed bar of each timeframe passes the Candle Engine rules |
| Lirunex data on the website | PASS (2026-12-20 14:04): nine timeframes received, none refused, equal to `TEST.cmd`; larger candles equal those built from smaller ones |
| Native candles compared with the real terminal | NOT TESTED. The compare tool itself: FIXTURE-ONLY |
| Live ticks | PENDING: the market is closed on Sunday |
| Physical phones, iPhone Safari | NOT TESTED |

Covered with invented prices: all nine timeframes and their boundaries, gaps filled from history only, old and repeated requests refused, real and trading
accounts refused, tickets for one use, private viewing, older candles, every drawing tool with move, delete, undo and reload, six indicators, the
states Live, Stale and Disconnected, the bridge and the server stopped and started again without a hole, four widths in two languages and two themes.

**Load, on this PC only** (i7-12650H, `node tests/market-load.mjs --site`, 5 prices a second, 20 seconds): 100, 250, 500 and 1,000 simulated viewers
received every message. With 1,000: median 15 ms, 95 % 24 ms, slowest 40 ms, 5.4 Mbit/s; server 7.1 % and website 11.4 % of one core.
**This is not a production capacity.** Full table: `NATIVE_CHART_ARCHITECTURE.md`.

Found by the tests and fixed: the bridge could send waiting prices after its account check had failed; an indicator length was lost when the dialog was
closed with Escape; the public name was written in more than one file; the chart toolbar was too wide on phones.

# Test report: hybrid sync V3.0, 2026-12-19

**PASS / FAIL**: run on the finished code. **FIXTURE-ONLY**: passed with invented accounts; this is not proof of a real broker
connection. **BLOCKED**: cannot run yet. **NOT TESTED**: not run.

## Commands

Run on a copy of the project with temporary databases. `npm run build` was also run in the project itself.

| Command | Before this work | Finished code |
|---|---|---|
| `npx tsc --noEmit` | PASS | PASS |
| `npm test` | 45/45 | 57/57 PASS |
| `npm run build` | PASS | PASS |
| `npm run test:api` | 17/17 | 26/26 PASS |
| `npm run test:mt5`, connector | 26/26 | 29/29 PASS, FIXTURE-ONLY |
| `npm run test:mt5`, website | 18/18 | 19/19 PASS, FIXTURE-ONLY |
| `python -m angkor_mt5 --self-test` | new | 5/5 PASS, FIXTURE-ONLY |
| `npm audit --omit=dev` | 0 | 0 known vulnerabilities |
| Lint | not available | not available |

## What was covered

| Area | Label | Test |
|---|---|---|
| Register, sign in, sign out, expiry, reset, confirm email, lockout, disabled member | PASS | `tests/accounts.test.mjs` |
| One member reaching another member's accounts, P&L or jobs; admin page rights | PASS | `tests/accounts.test.mjs`, `tests/selfhost.test.mjs` |
| Wrong password, master password, wrong server or identity, unproven read-only access, real account refused | FIXTURE-ONLY | `tests/selfhost.test.mjs`, connector tests |
| First, scheduled (15 and 60 min) and manual sync, 30 s limit | FIXTURE-ONLY | `tests/sync-engine.unit.test.ts` (fake clock) |
| Incremental read, late and removed deals, no duplicates, one job per account | FIXTURE-ONLY | same |
| Waiting in the queue; a slot taken back from an idle session | FIXTURE-ONLY | same |
| The queue at its maximum length, 12 jobs for one member, priority, and fair order among members | FIXTURE-ONLY | `tests/sync-queue.unit.test.ts` (added 23:10, 3 members) |
| Failure keeps earlier P&L; late answers dropped; delete during a sync | FIXTURE-ONLY | same, and `selfhost.test.mjs` |
| Connector killed and restarted; slot emptied; session not revived | FIXTURE-ONLY | `selfhost.test.mjs` |
| Several accounts, USD and USC, same ticket and login | FIXTURE-ONLY | both |
| Gross, costs, partial closes, win rate, balance, floating P&L | FIXTURE-ONLY | both |
| Database update from version 4 to 5 on copies of the five backups, pilot database included | PASS | one-time check: no row count changed, integrity ok |
| Going back: the code from before V3.0 opens and writes a copy of the version 5 pilot database | PASS | one-time check |
| VPS scripts | parsed without errors | running the new versions on a VPS: NOT TESTED |
| `--benchmark` | ran with a stand-in program | with a real MT5 terminal: NOT TESTED |

Browser, with simulated accounts: register page, connect, month, year and date range, day details, Refresh countdown, reconnect
after a restart, second account and switching, Disconnect (history stays), Delete with its question, the admin page and its End
button, English texts, the Midnight theme, and a manual record of +12.50. Checked at 393 px, 496 px and on desktop. The five main
pages opened on the finished build and the Lirunex link is unchanged.
NOT TESTED again: Emerald theme, MetaApi and Windows Bridge dialogs. NOT TESTED: a real iPhone.

**Found and fixed during this work:** after a new worker secret, signing in again added the same MT5 account a second time. The
account id no longer depends on that secret. A test covers it, and the browser check was repeated after a restart.

## Measured on the owner's PC (16 logical CPUs, 15.7 GB)

Stored copy with 36,000 invented deals over three years, 200 requests one after another, nothing else being tested:

| Answer | Median | 95% |
|---|---|---|
| One month, totals | 1.8 ms | 2.9 ms |
| One month, all 1,000 deals | 18.3 ms | 20.8 ms |
| One year, totals | 2.5 ms | 4.0 ms |
| Three years, totals | 4.9 ms | 6.1 ms |

These times are for one visitor on the same PC, without a network.

| On the VPS | |
|---|---|
| Terminal start, broker sign-in, sync time, CPU, memory, number of terminals | NOT TESTED. Run `Test-AngkorMT5.ps1 -Benchmark` |

## Real brokers

| | Label |
|---|---|
| VPS connector reaches the pilot site | PASS, connector 1.3.1 |
| Exness Demo: sign-in, history, sync | PASS on 2026-12-19 from 22:07: investor sign-in on Exness-MT5Trial14 through the VPS, first sync and three Refreshes. 165 deals, no ticket twice, all deals add up to the balance MT5 reported |
| Exness Demo: P&L against a saved MT5 report | NOT TESTED |
| Scheduled sync and reconnect with a real account | NOT TESTED |
| Lirunex Demo | BLOCKED: no demo account |
| Server clock | Exness demo looks like UTC: new deals had the same time as the PC, to the second. To confirm with a report |

## Broker selection, 2026-12-19 22:39

| Check | Result |
|---|---|
| Type check, build, `npm test`, `test:api` | PASS, PASS, 63/63, 26/26 |
| `test:mt5` | PASS, 29/29 connector and 19/19 website (simulated) |
| Seven logos load from this site; a missing file shows initials | PASS in the browser |
| Real shows only real servers, Demo only demo; unverified servers are not shown | PASS, test and browser |
| Search by broker and by server; the chosen server is the one connected | PASS, test and browser |
| Account type taken from the sign-in answer, not from a name | PASS, with a fake connector |
| Real account refused before approval, also when the request skips the page | PASS, `real-locked` (403) |
| Phone 375 px, Khmer and English, light and dark | PASS, nothing wider than the screen |
| Connect, sync, switch account, history kept | PASS, simulated |
| The new page with a real Exness demo account | NOT TESTED since this change |
| A connected REAL account card in the browser | NOT TESTED; its data is covered by a test |
| Real phone | NOT TESTED; a phone-sized window was used |

## News, Economic Calendar and P&L Calendar screens, 2026-12-19 23:42

Headless Chrome on copies of the site with invented accounts (SIMULATED). News and events were live.

| Check | Result |
|---|---|
| Type check, build, `npm test` 74/74, `test:api` 26/26, connector 29/29, website 19/19 | PASS (the last two SIMULATED) |
| Buttons, filters, date navigation, account selector, refresh, list view, day sheet, keyboard | PASS 93/93 |
| Sideways scrolling, text cut off, controls under 40 px at 360, 390, 430, 768, 1024, 1440 px | none found (TradingView's own frame not counted) |
| Feeds blocked; site not answering during Refresh | PASS: a message appears and the last P&L stays |

| Measured | Before | After |
|---|---|---|
| P&L page height, 390 px | 2206 px | 1140 px |
| Economic Calendar height, 390 px | 2073 px | 916 px |
| Controls under 40 px, P&L / calendar / news, 390 px | 10 / 14 / 7 | 0 / 0 / 0 |
| Layout shift, P&L and news, 390 px | 0.283 / 0.322 | 0.060 / 0.084 |

The News page is longer on a phone (1570 to about 2000 px): its inner scrolling box is gone and upcoming events were added.
NOT TESTED: physical phones, screen readers, Safari, Firefox, a real MT5 account on these screens.

## Name Dlowfinancial and new Lirunex link, 2026-12-20 09:16

| Check | Result |
|---|---|
| Type check, build, `npm test` 77/77, `test:api` 27/27, connector 29/29, website 19/19 | PASS (the last two SIMULATED) |
| No old name on five pages, MT5 dialog, account, admin and sign-in pages; name on one line, header fits; every Lirunex link exact | PASS 189/189 as owner, 189/189 as visitor, six widths |
| News, Economic Calendar, P&L Calendar, account selector, refresh | PASS 93/93, SIMULATED |
| A stored listing with the old link gets the new one, other links stay | PASS, `tests/brand.unit.test.ts`; also seen on the development site |
| Registration credited to partner 376601 | NOT TESTED |

## Old logo removed, 2026-12-20 09:58

| Check | Result |
|---|---|
| Type check, build, `npm test` 78/78, `test:api` 27/27, connector 29/29, website 19/19 | PASS (the last two SIMULATED) |
| Text wordmark centred, one line, 44 px high; no old picture drawn or loaded; no old name on any page | PASS 225/225 as owner, 225/225 as visitor |
| News, Economic Calendar, P&L Calendar, account selector, refresh | PASS 93/93, SIMULATED |
| Lesson video: same length, size and frame rate; picture outside the name area unchanged (similarity 0.9998) | PASS |

## Frontend redesign V2, 2026-12-20 11:05

| Check | Result |
|---|---|
| Type check, build, `npm test` 80/80, `test:api` 27/27, connector 29/29, website 19/19 | PASS (the last two SIMULATED) |
| `npm run test:ui`: menu, earlier addresses, register and sign in, language and theme, connect an account, P&L, history filter, analytics, refresh, dashboard, phone sheets, News, Economic Calendar, lesson, broker link, practice chart, focus, six widths, reduced motion | PASS 15/15, five runs in a row, SIMULATED |
| Text contrast, 14 pages, three themes | PASS, one logo sign excepted |
| Speed before and after | `FRONTEND_REDESIGN_V2.md`, part 5 |
| Physical phones, iPhone Safari, screen reader, real MT5 account in the new screens | NOT TESTED |

## Dashboard redesign V5, 2026-12-20 12:15

| Check | Result |
|---|---|
| Type check, build, `npm test` 81/81, `test:api` 27/27, connector 29/29, website 19/19 | PASS (the last two SIMULATED) |
| `npm run test:ui`, with two new tests: the visitor's dashboard; cards hold their content at nine widths, menu open and folded | PASS 17/17, SIMULATED |
| Pictures of the Dashboard at 360, 390, 430, 768, 1024, 1440, 1920 px, as visitor and with an account | no sideways scrolling, no console error |
| The other ten pages at 390, 768, 1440 px | no sideways scrolling, no console error |
| Physical phones, iPhone Safari, screen reader, real MT5 account | NOT TESTED |
