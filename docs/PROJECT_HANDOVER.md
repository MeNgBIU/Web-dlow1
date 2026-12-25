# Project handover: the whole project on one page

Public name since 2026-12-20: **Dlowfinancial** (`lib/brand.ts`), shown with the owner's round logo (`BRANDING.md`). Lirunex referral link: `LIRUNEX_URL` in `lib/brokers.ts`.

State on 2026-12-20 17:51 (Cambodia time). `HANDOVER.md` is the dated log, newest entry first. `NEXT_TASKS.md` is the open work.
Labels: **PASS** was run. **SIMULATED** passed with invented MT5 accounts only. **NOT TESTED** and **BLOCKED** mean what they say.

## Requirements

| Requirement | State | Evidence and limits |
|---|---|---|
| Registration and login | Complete. New look of both pages on 3010 since 2026-12-23 11:16, committed `ad080d4`, not pushed | `/account`, `ATC_ACCOUNTS=1`. API tests PASS. Pages: `AUTH_REDESIGN_REPORT.md`. No mail provider: the owner confirms addresses with `scripts/account.mjs` |
| Sign in with Google | On 3010 since 2026-12-25 20:45, committed `ad080d4`, not pushed. Tested with a SIMULATED Google | `GOOGLE_SIGN_IN.md`, 2026-12-25. Migration 10. A real sign-in: PENDING (owner) |
| One broker: Lirunex | Complete, on 3000 and 3010 | `OPEN_BROKERS` in `lib/mt5Brokers.ts`, enforced on the server. Other brokers stay known for old accounts. The P&L connector offers `LirunexLimited-Demo`. One real demo account connected on 2026-12-20: balance and deposit PASS, closed trades PENDING |
| Website roles and admin | Complete, on 3000 and 3010 | ADMIN and USER, `/admin/login`, eight admin sections, `OWNER_GUIDE-KH.md`. No admin account exists until the owner makes it |
| Pilot and production mode | Code complete, production OFF | `node scripts/mt5-pilot.mjs mode`. SIMULATED |
| Controlled test of one real account | Code ready, NOT TESTED with a real account | `real test`. The names of the Lirunex real servers are not known yet |
| Real and Demo kept apart | Complete | Type selector, badges, server-side check of the type MT5 reports. Real accounts are locked (`real-locked`) |
| Server filter by Real or Demo, logos | Complete, do not redo | `lib/mt5Brokers.ts`, `components/{SelfConnect,BrokerParts}.tsx`, `BROKER_LOGOS.md` |
| Several MT5 accounts for one member | Complete | 10 linked, 2 open at once. SIMULATED |
| Connection workflow | Complete | Investor password sealed in the browser. One real Exness demo sign-in PASS on 2026-12-19 (before the new selection page) |
| Windows VPS connector | Installed, online | Version 1.3.1, reported by the owner. Seen online from the pilot site on 2026-12-19 at 23:11 |
| Hybrid sync | Complete | First sync and Refresh PASS with the real demo account. Scheduled sync and backfill: SIMULATED |
| P&L calendar and analytics | Complete | Real demo: 165 deals add up to the MT5 balance. Against an MT5 report: NOT TESTED |
| Economic Calendar redesign | On 3010 since 2026-12-22 11:28, committed, not pushed | `CALENDAR_REDESIGN.md`, 2026-12-22. Real schedules seen; figures FIXTURE |
| Simple News, Economic Calendar, P&L screens | Complete, on all three sites | Browser checks on SIMULATED accounts. With a real account: NOT TESTED |
| Native real-time chart | Code complete, real history PASS | Real Lirunex demo history (`XAUUSD.std`) reaches 3010. All 21 timeframes: PASS with real history. Live ticks: PENDING. Guests may watch on 3010 (private network only). `NATIVE_CHART_ARCHITECTURE.md` |
| Indicators, any number of each | On 3010 since 2026-12-23 08:13, committed, not pushed | `INDICATOR_INSTANCES.md`. FIXTURE tests PASS |
| ICT indicator: BSL, SSL, FVG | On 3010, committed, not pushed | `ICT_INDICATOR_PROGRESS.md`. FIXTURE tests PASS; real history seen as a guest |
| Drawings on every timeframe | Complete, on 3000 and 3010 | `HANDOVER.md`, 2026-12-20 20:37. FIXTURE, and real history |
| Settings of drawings, candles and chart look | Complete, on 3000 and 3010 | `HANDOVER.md`, 2026-12-20 21:52. FIXTURE, and real history |
| Drawings in steps of 45 degrees; ellipse, circle, channel | Complete, on 3000 and 3010 | `HANDOVER.md`, 2026-12-20 22:30. FIXTURE, and real history |
| Labels of Long and Short Positions by click | On 3010 since 2026-12-23 00:20, committed `b5e60e3`, not pushed | `CHART_DRAWING_ENGINE.md`, `HANDOVER.md`, 2026-12-23 00:16. FIXTURE. Since 00:30 beside the right edge, on 3010, committed, not pushed |
| Smaller headings and figures | On 3010 since 2026-12-23 02:52, committed, not pushed | `TYPOGRAPHY.md`, 2026-12-23 |
| Official logo and two-coloured name | On 3010 since 2026-12-23 02:29, committed, not pushed | `BRANDING.md`, 2026-12-23. Tested on a copy, seen on 3010 as a guest |
| Bar Replay and several charts | On 3010, committed, not pushed | `BAR_REPLAY_MULTI_CHART.md`, 2026-12-23. FIXTURE tests, and a look with real prices |
| Motion and small interactions | Complete, on 3000 and 3010 | `MOTION_AUDIT.md`, `MOTION_SYSTEM.md`, 2026-12-21. SIMULATED and FIXTURE |
| Dashboard redesign V5 | Complete, on 3000, 3010 and 3105 | `HANDOVER.md`, 2026-12-20 12:15 |
| P&L Calendar redesign | On 3010 since 2026-12-22 13:30, committed, not pushed | `PNL_REDESIGN_REPORT.md`, 2026-12-22. SIMULATED accounts only |
| MT5 accounts page redesign | On 3010 since 2026-12-22 17:33, committed, not pushed | `MT5_ACCOUNTS_REDESIGN_REPORT.md`, 2026-12-22. SIMULATED accounts only |
| Connected MT5 accounts page | On 3010 since 2026-12-22 18:55, committed, not pushed | `MT5_CONNECTED_PAGE_REPORT.md`, 2026-12-22. SIMULATED accounts only |
| Brokers page redesign | On 3010 since 2026-12-22 21:39, committed, not pushed | `BROKERS_REDESIGN_REPORT.md`, 2026-12-22 |
| My account and profile pictures | On 3010 since 2026-12-22 23:48, committed 2026-12-23 | `ACCOUNT_REDESIGN_REPORT.md`, 2026-12-22. Migration 9 |
| Academy redesign | On 3010 since 2026-12-22 19:45, committed, not pushed | `ACADEMY_REDESIGN_REPORT.md`, 2026-12-22. Migration 8 |
| Coloured P&L cards | Complete, on 3000 and 3010 | `HANDOVER.md`, 2026-12-20 19:42. SIMULATED |
| Same Dashboard for everyone | Complete, on 3000 and 3010 | `HANDOVER.md`, 2026-12-20 18:50. SIMULATED |
| Frontend redesign V2 | Complete, on 3000, 3010 and 3105 | `FRONTEND_REDESIGN_V2.md`. Tested with SIMULATED accounts |
| Name Dlowfinancial and new Lirunex link | Complete, on all three sites | Browser checks on all pages. A credited registration: NOT TESTED |
| No paid MetaApi needed | Complete | MetaApi is off and optional |
| No trading | Complete | No trading call in the code; a connector test fails if one is added |

## Architecture in short

Browser → website (Next.js 16, one process, SQLite) ← signed HTTPS requests ← connector on the Windows VPS (Python) → MT5
terminal → broker. The VPS opens no port and the website cannot read MT5 passwords. More: `ARCHITECTURE.md`,
`HYBRID_SYNC_ARCHITECTURE.md`, `SECURITY_REPORT.md`. The native chart has its own way: second terminal and bridge on the VPS → market data
server (`npm run market`, 127.0.0.1:3020, `data/market/`) → WebSocket. Setup: `MARKET_DATA_SETUP.md`.

| Site | Port | Data | Use |
|---|---|---|---|
| Development | 3000 | `data/` | `npm run dev`. Self-hosted MT5 is off there |
| Private pilot | 3010 | `data/mt5-pilot/` | `npm run mt5:pilot`, real demo accounts, Tailscale only |
| Simulated | 3105 | `data/mt5-sim/` | `npm run mt5:sim`, invented accounts |

**The pilot and the simulated site run from `.next`.** Do not build in this folder while they run. Copy the project to a temporary
folder without `data/` and `.env.local`, and build and test there.

## Windows VPS without a public domain

- A domain is not needed for the private pilot: Tailscale Serve gives a private HTTPS name in front of port 3010. Checked
  2026-12-19: tailnet only, VPS online, connector answering. Setup and commands: `MT5_VPS_SETUP.md`.
- `mt5-connector/dist/angkor-mt5-vps.zip` (1.3.1) is identical to the source, file by file.
- A public launch needs a domain with HTTPS, a mail provider, security headers and the owner's approval.
- One slot serves one open account at a time. How many slots the VPS can carry: NOT MEASURED.

## Checks on 2026-12-20 (on a copy, temporary databases)

| Check | Result |
|---|---|
| Type check, build | PASS |
| `npm test` | PASS 111/111 |
| `npm run test:market` | PASS 21/21 server, 24/24 bridge, FIXTURE-ONLY |
| `npm run test:market-ui` | PASS 18/18, FIXTURE-ONLY, headless Chrome |
| `npm run test:api` | PASS 30/30 |
| `npm run test:mt5` | PASS 29/29 connector, 27/27 website and VPS scripts, SIMULATED |
| `npm audit --omit=dev` | 0 vulnerabilities |
| `npm run test:ui` | PASS 18/18, SIMULATED; six widths, Khmer and English |

## Known bugs and limits

1. `mt5-reconcile.mjs` counts deals made after the last Refresh as differences. Compare while no trade is being made.
2. No real account is authorized (`data/mt5-pilot/real-member` does not exist). Nobody can connect one until the owner runs `real test`.
3. Risks found by reading the code: end of `PROJECT_STATUS.md`. Security gaps: end of `SECURITY_REPORT.md`.
4. Forecast is always "—" (no licensed source). News feeds bring headlines only, without pictures.
5. The TradingView chart sometimes stays on its loading circle; the same happened with the earlier design.

Fixed on 2026-12-19: the report comparison stopped when a member had two MT5 accounts; one sign-in test failed now and then.

## Secrets: where they are, never what they are

`data/market/` (`bridge.secret`, `ticket.secret`) and on the VPS `C:\DlowMarketData\bridge.secret`; `.env.local`, `data/session-secret`, `data/*.account-key`, `data/mt5-pilot/` (`worker.secret`, `session-secret`, `pilots.json`), and on the VPS
`C:\AngkorMT5\worker.secret`. All are ignored by git.

## Git

No remote. Branch `main` holds the baseline (`222ace1`) and all work up to `7605493`. The work on roles and the admin dashboard is on branch `dlowfinancial-accounts`. Each further commit and a push need the owner's approval.
