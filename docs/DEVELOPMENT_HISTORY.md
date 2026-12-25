# Development history

Oldest first. Times are Cambodia time (UTC+7). Git history starts with the Phase 01 baseline commit; earlier work is rebuilt from the owner's shared
handover log and file dates.

| When | Work |
|---|---|
| 2026-12-19 15:20 | V4: local rebuild of the reference site |
| 2026-12-19 15:35 | Original Windows bridge zip downloaded unchanged with the owner's approval |
| 2026-12-19 15:45 | Local test copy of the bridge in `tools/mt5-bridge-local/` |
| 2026-12-19 16:10 | Phase 02: chart sources, video lessons, economic calendar, MetaApi connection, P&L |
| 2026-12-19 18:15 | Self-hosted MT5 connector, relay, pilot sign-in, VPS scripts, Khmer runbook |
| 2026-12-19 18:25 | `.gitignore` and the connector zip changed. No handover entry explains this |
| 2026-12-19 18:30 onward | Phase 00 audit. No application code changed. These documents added after the owner approved taking over the project lock |
| 2026-12-19 18:45 | Phase 01: local git repository, the four confirmed bugs fixed with tests, backup and restore |
| 2026-12-19 19:03 | Self-hosted MT5, second pass (connector 1.1.0): balance and clock checks, crash cleanup, approval tool, report comparison, more isolation tests |
| 2026-12-19 19:51 | Private pilot site on port 3010 with Tailscale Serve, approved by the owner |
| 2026-12-19 20:44 | Connector 1.2.0: read-only real-money account for the owner's one member, off by default |
| 2026-12-19 21:40 | V3.0 hybrid sync: website accounts, admin page, several MT5 accounts, stored sync queue, analytics, connector 1.3.0, migration 5 |
| 2026-12-19 21:52 | Connector 1.3.1: `-LocalTest`, version display, earlier program kept on update; dev site limited to this PC |
| 2026-12-19 22:39 | Broker logos, Real/Demo selection, real accounts locked until the owner approves |
| 2026-12-19 23:12 | Takeover review: report comparison works with several accounts, sync queue tests, one unsteady test fixed |
| 2026-12-19 23:42 | Simpler News, Economic Calendar and P&L Calendar; backend unchanged |
| 2026-12-19 23:45 | Pilot and simulated site rebuilt and restarted with the new screens |
| 2026-12-20 09:16 | Public name changed to Dlowfinancial; new Lirunex referral link, also in stored listings |
| 2026-12-20 09:23 | Pilot and simulated site rebuilt and restarted as Dlowfinancial |
| 2026-12-20 09:58 | Old temple logo removed everywhere; text wordmark Dlowfinancial; lesson video relabelled |
| 2026-12-20 10:04 | Pilot and simulated site rebuilt and restarted without the old logo |
| 2026-12-20 11:05 | Frontend redesign V2: new frame, Dashboard, Trade history, Analytics, MT5 accounts, Settings; new look for every page; browser tests |
| 2026-12-20 12:15 | Dashboard redesign V5 after the owner's reference picture; own pictures in `public/art/`; light theme colours |
| 2026-12-20 13:11 | Native real-time chart: VPS bridge, market data server with WebSocket, chart mode, drawings, indicators, tests and load measurement. Invented prices only |
| 2026-12-20 14:23 | Native chart interface cleaned up after the owner's reference picture; native first for who may watch; Credits page |
| 2026-12-20 14:50 | All 21 MT5 timeframes in bridge 1.1.0, server and chart; grouped list, starred timeframes saved for each person (migration 6). New ones tested with invented prices only |
| 2026-12-20 14:50 | Pilot site and market data server rebuilt and restarted with it; database version 6 |
| 2026-12-20 15:14 | VPS updated to bridge 1.1.0 by the owner; all 21 timeframes verified with real Lirunex demo history |
| 2026-12-20 15:29 | Lirunex is the only broker for new accounts, on the server and the pages; accounts of others keep their history and are no longer synced; VPS script `Use-Lirunex.ps1` |
| 2026-12-20 15:32 | Pilot site rebuilt and restarted with Lirunex as the only broker |
| 2026-12-20 15:50 | VPS change to Lirunex made safer and tested; measuring tools; fuller P&L comparison; full audit |
| 2026-12-20 16:18 | Native chart for guests (off by default), limits for viewers, sign-in dialog for personal pages |
| 2026-12-20 16:41 | Pilot site and market data server restarted with the native chart open to guests in the private network |
| 2026-12-20 17:01 | Chart settings reduced to four controls; native chart first for everyone; About & Licenses; on 3010 |
| 2026-12-20 17:02 | Guest access on 3010 switched on again |
| 2026-12-20 17:16 | First real Lirunex demo account connected on the pilot site (read-only) |
| 2026-12-20 17:51 | Roles ADMIN and USER made clear, `/admin/login` and admin dashboard, pilot and production mode, controlled test of one real account, owner guide |
| 2026-12-20 18:00 | Pilot site restarted with it |
| 2026-12-20 18:50 | The same Dashboard for guests and members; banner greets by name; trading figures only on the P&L pages. On 3010 since 2026-12-20 19:13 |
| 2026-12-20 19:42 | Coloured cards for the four P&L figures (`MetricCard`), with loading and not-available states; calculations unchanged |
| 2026-12-20 19:46 | Pilot site rebuilt and restarted with the coloured P&L cards |
| 2026-12-20 20:37 | Drawings belong to the symbol and are on all 21 timeframes; apart for each person; old drawings copied over; exact place between candles |
| 2026-12-20 21:52 | Settings for each drawing (style, text, coordinates, visibility), Ray and Arrow, bar of the selected drawing, six candle colours, chart themes and own colours, kept for each person |
| 2026-12-20 22:30 | Angle alignment for drawings (button, Shift, eight directions), and the tools ellipse, circle and parallel channel |
| 2026-12-21 | Motion system (`motion.css`, `motion.ts`): things leave softly, sliding marks, press feedback everywhere, busy states, sheets that can be pulled down; no new library |
| 2026-12-21 11:45 | Chart upgrade (Task O): every test suite run on a copy; five fixes in `tests/market-ui.test.mjs` (34/34); not committed |
| 2026-12-21 23:20 | Market News redesign after the owner's picture: two columns, featured card, categories from real words only, events panel with countdown; not committed |
| 2026-12-22 11:35 | Economic Calendar redesign after the owner's picture: periods, time zones, filters, countdown, table, details; no new source; on 3010 since 11:28; committed 2026-12-22 |
| 2026-12-22 | Two chart tests repaired ("angle alignment"): the tests depended on the invented prices, drawing was right; committed 2026-12-22 |
| 2026-12-22 13:35 | ICT browser test repaired: it zoomed in at the wrong candles, so at many hours no gap was on screen; the indicator was right; committed 2026-12-22 |
| 2026-12-22 | P&L Calendar redesign after the owner's pictures: guest, member and connected in one layout; calculations unchanged; committed 2026-12-22 |
| 2026-12-22 14:14 | MT5 accounts page redesign after the owner's picture: open to guests, cards for Real and Demo, server list, result after connecting, account cards, help; connector and server unchanged; committed 2026-12-22 |
| 2026-12-22 17:33 | Pilot site rebuilt and restarted with the MT5 accounts page redesign |
| 2026-12-22 18:37 | Connected MT5 accounts page after the owner's second picture: message, cards, filters, Connection & sync, Manage dialog; form, server and sync unchanged; committed 2026-12-22 |
| 2026-12-22 18:55 | Pilot site rebuilt and restarted with the connected MT5 accounts page |
| 2026-12-22 19:45 | Academy redesign after the owner's picture: featured lesson, own progress, search and categories, a page for each lesson, administration; migration 8 |
| 2026-12-22 19:45 | Pilot site rebuilt and restarted with the Academy redesign; pilot database now version 8 |
| 2026-12-22 20:45 | Brokers page redesign after the owner's picture: large Lirunex card with a laptop picture made for it, three first steps, administration in a dialog; API and link unchanged; on 3010 since 21:39; committed 2026-12-22 |
| 2026-12-22 23:05 | My account redesign after the owner's picture, as a page of the app; profile pictures (16 ready ones, own photo with crop) stored in the database, migration 9; on 3010 since 23:48, committed 2026-12-23 |
| 2026-12-23 00:16 | Labels of Long and Short Positions shown and hidden by a click or tap, each position on its own, saved, also in the menu; look and calculations unchanged; on 3010 since 00:20, committed `b5e60e3`, not pushed |
| 2026-12-23 00:32 | Labels of Long and Short Positions moved beside the right edge as four small labels (TP, Entry, R/R, SL); on 3010 since 00:30; committed |
| 2026-12-23 01:50 | Bar Replay (candle by candle, no later candle on the chart) and up to six charts beside each other on one connection, workspace saved for each person; on 3010 since 01:57 |
| 2026-12-23 02:27 | Official round logo and two-coloured name Dlowfinancial (Outfit) in sidebar, phone header, sign-in and admin pages; browser icon; on 3010 since 02:29; committed |
| 2026-12-23 02:47 | Text that was too large made a little smaller on eight pages (`TYPOGRAPHY.md`); only font sizes; on 3010 since 02:52; committed |
| 2026-12-23 03:21 | Any number of each indicator on a chart, each with its own settings, look, pane and name; one list for all kinds, older records are taken over; on 3010 since 08:13; committed 2026-12-25 |
| 2026-12-23 11:15 | Sign-in and register pages after the owner's reference picture; password typed twice; a fault in the way back after sign-in closed; on 3010 since 11:16; not committed |
| 2026-12-25 20:25 | Sign in with Google on the sign-in and register pages (official button, popup); existing accounts are connected only after their password, administrators never; migration 10; tested on a copy with a simulated Google; committed `ad080d4`, on 3010 since 20:45 |
| 2026-12-25 21:25 | Phone design "Style 03" of the sign-in and register pages: glass card, candles, light and dark after the website's theme, Google's button white; desktop as before; tested on a copy; on 3010 since 21:48; committed |
| 2026-12-25 22:17 | Phone header of the sign-in and register pages: a round arrow before the logo in place of the line "Back to the website"; desktop as before; tested on a copy; on 3010 since 22:24; committed |
| 2026-12-25 23:15 | Create an account on phones: 24 to 32 px between header and card in place of 8, at least as much below; sign-in page and desktop as before; tested on a copy; not on 3010; committed |
| 2026-12-25 23:20 | Sign-in on phones: the card in the middle between header and bottom of the visible screen, scrolling where there is little room; register page and desktop as before; tested on a copy; not on 3010; committed |
| 2026-12-25 23:31 | Create an account on phones: the card in the middle like sign-in, 24 to 32 px as its least space; desktop as before; tested on a copy; not on 3010; committed |
