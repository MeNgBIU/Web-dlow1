# Project status

Last checked: 2026-12-20 17:51, roles, admin dashboard and modes (`HANDOVER.md`, first entry; on 3010 since 2026-12-20 18:00). Before that: 2026-12-20 11:05, after the frontend redesign V2 (`FRONTEND_REDESIGN_V2.md`; on the pilot and the simulated site since 11:11) (one page: `PROJECT_HANDOVER.md`). Version `4.0.0-repro.1` with Phase 02 and the
self-hosted MT5 pilot (connector 1.3.1, also on the VPS). Results: `TEST_REPORT.md`.
The project is a git repository on this PC only (branch `main`, no remote). There is no public deployment. A private
pilot site for MT5 demo accounts runs on the owner's PC (port 3010, Tailscale only).

## Features

"Verified" means it was run during the audit, on a copy with a temporary database.

| Feature | Class | Evidence and limits |
|---|---|---|
| Eleven pages, Khmer and English, three themes (redesign V2) | COMPLETE AND VERIFIED | `npm run test:ui` 15/15 with simulated accounts; no sideways scrolling at six widths. Physical phones: NOT TESTED |
| Public chart (TradingView widget) | COMPLETE AND VERIFIED | Loads XAUUSD 1h |
| Lirunex account in the P&L calendar | PARTLY VERIFIED | 2026-12-20 17:16: one real demo account connected; balance, equity and the deposit PASS. Closed trades, report comparison and broker time zone PENDING |
| Native chart for guests | ON 3010, PRIVATE NETWORK | 2026-12-20 16:18: on 3010 since 2026-12-20 16:41, real history PASS. Live ticks PENDING. Public address: BLOCKED until Lirunex gives written permission |
| Native real-time chart | PARTLY VERIFIED | 2026-12-20: the whole way from the VPS program to the browser passed with invented prices. The same day real Lirunex demo history reached the website in nine timeframes. All 21 MT5 timeframes: real history PASS after the VPS update to bridge 1.1.0. Live ticks PENDING |
| Drawings on every timeframe | VERIFIED on a copy, FIXTURE; real history seen | 2026-12-20 20:37. On 3010 since 20:43. Live ticks and phones NOT TESTED |
| Settings of drawings, candles and chart look | VERIFIED on a copy, FIXTURE | 2026-12-20 21:52. On 3010 since 22:00, real history seen there. Physical phones and live ticks NOT TESTED |
| Drawings in steps of 45 degrees; ellipse, circle, channel | VERIFIED on a copy, FIXTURE | 2026-12-20 22:30. On 3010 since 22:34, real history seen there. Safari on iPhone and iPad NOT TESTED |
| Any number of each indicator on a chart | VERIFIED on a copy, FIXTURE; ON 3010 since 2026-12-23 08:13 (checked as a guest, real prices), committed, not pushed | 2026-12-23 03:21, `INDICATOR_INSTANCES.md`. `test:indicators-ui` 8/8, `test:chart` 42/42, `test:market-ui` 45/45. A signed-in person on 3010, physical phones, Safari and Firefox NOT TESTED |
| Smaller headings and figures | VERIFIED on a copy; ON 3010 since 2026-12-23 02:52 (measured as a guest), committed, not pushed | 2026-12-23 02:47, `TYPOGRAPHY.md`. `test:ui` 29/29 and six page suites. Physical phones, Safari, Firefox NOT TESTED |
| Official logo and two-coloured name | VERIFIED on a copy; ON 3010 since 2026-12-23 02:29 (seen as a guest), committed, not pushed | 2026-12-23 02:27, `BRANDING.md`. `test:ui` 29/29. A signed-in person on 3010, physical phones, Safari, Firefox NOT TESTED |
| Labels of Long and Short Positions shown and hidden by a click | VERIFIED on a copy, FIXTURE; ON 3010 since 2026-12-23 00:20 (seen as a guest, real prices), committed `b5e60e3`, not pushed | 2026-12-23 00:16. `test:chart` 27/27, `test:market-ui` 45/45. Physical phones, Safari, Firefox and real prices NOT TESTED. `CHART_DRAWING_ENGINE.md` Since 00:30 beside the right edge (owner's layout), on 3010, committed, not pushed; `test:chart` 30/30 |
| Bar Replay and several charts (1 to 6) | On 3010 since 2026-12-23 01:57, committed, not pushed | Suites PASS on a copy (FIXTURE). On 3010 as a guest with real prices: replayed candles equal the broker's. A signed-in member there, physical phones, Safari and Firefox NOT TESTED. `BAR_REPLAY_MULTI_CHART.md` |
| Motion and small interactions on all pages | VERIFIED on a copy, SIMULATED and FIXTURE | 2026-12-21. On 3010 since 00:57, seen there as a guest with real history. Physical phones, Safari and Firefox NOT TESTED. `MOTION_AUDIT.md` |
| ICT indicator "Dlow ICT Liquidity & FVG" (BSL, SSL, FVG) | ON 3010, committed, not pushed | 2026-12-21 15:10. Tests on a copy PASS (FIXTURE); seen on 3010 with real history as a guest. Hand comparison with real candles NOT TESTED. `ICT_INDICATOR_TEST_REPORT.md` |
| Demo chart | COMPLETE AND VERIFIED | Renders and is labelled "Demo · practice". Each drawing tool: NOT TESTED in the audit |
| Manual P&L calendar | COMPLETE AND VERIFIED | Record added in the browser, totals correct |
| Broker page and owner editing | REDESIGNED, VERIFIED on a copy, seen on 3010 as a guest (since 21:39); committed, not pushed | 2026-12-22: `BROKERS_REDESIGN_REPORT.md`, `test:brokers-ui` 12/12. Lirunex only; another broker is refused by the API. Physical phones NOT TESTED |
| Academy: library, lesson page, own progress, administration | REDESIGNED, VERIFIED on copies; ON 3010 since 2026-12-22 19:45, committed, not pushed | 2026-12-22: `ACADEMY_REDESIGN_REPORT.md`. `test:academy-ui` 12/12, upload through the browser included. One lesson exists ("How to read a candlestick"). Physical phones, real YouTube video: NOT TESTED |
| Market news | REDESIGNED, VERIFIED on a copy, committed `ae38f41`, ON 3010 since 2026-12-21 23:12 | 2026-12-21 23:20: two-column layout after the owner's picture (`NEWS_REDESIGN.md`), real Fed/ECB items, events and TradingView. Seen on 3010 as a guest. Physical phones NOT TESTED |
| Coloured cards for the P&L figures | VERIFIED on a copy, SIMULATED | 2026-12-20 19:42. In `main`, on 3010 since 2026-12-20 19:46. With the real account: NOT TESTED |
| P&L Calendar redesign (guest, member, connected) | VERIFIED on a copy, SIMULATED; ON 3010 since 2026-12-22 13:30, committed, not pushed | 2026-12-22: `PNL_REDESIGN_REPORT.md`. With a real MT5 account and on physical phones: NOT TESTED |
| MT5 accounts page redesign (guest, member, connecting, linked accounts) | VERIFIED on copies, SIMULATED; ON 3010 since 2026-12-22 17:33, committed, not pushed | 2026-12-22: `MT5_ACCOUNTS_REDESIGN_REPORT.md`. With a real MT5 account and on physical phones: NOT TESTED |
| Connected MT5 accounts page (after connecting) | VERIFIED on copies, SIMULATED; ON 3010 since 2026-12-22 18:55, committed, not pushed | 2026-12-22: `MT5_CONNECTED_PAGE_REPORT.md`. With a real MT5 account and on physical phones: NOT TESTED |
| P&L Calendar layout (account header, four figures, list view, day panel) | VERIFIED on the simulated site | 2026-12-19 23:42. With a real account: NOT TESTED |
| Economic calendar | REDESIGNED, ON 3010 since 2026-12-22 11:28, committed, not pushed | 2026-12-22: `CALENDAR_REDESIGN.md`. Fed, FOMC and BEA schedules live, USD only. CPI, PPI and NFP dates need the BLS schedule (a setting or an import). No forecast source. Physical phones NOT TESTED |
| My account page and profile pictures (`/account`) | VERIFIED on copies; ON 3010 since 2026-12-22 23:48 (seen as a guest), committed 2026-12-23 | 2026-12-22: `ACCOUNT_REDESIGN_REPORT.md`, `test:account-ui` 20/20. Migration 9. Physical phones, Safari, real camera photos: NOT TESTED |
| Sign-in and register pages (`/account/login`, `/account/register`) | VERIFIED on a copy; ON 3010 since 2026-12-23 11:16 (seen as a guest), committed `ad080d4` | 2026-12-23 11:15: `AUTH_REDESIGN_REPORT.md`, `test:auth-ui` 11/11. Signing in on 3010, physical phones, Safari, Firefox, a real password manager: NOT TESTED |
| Arrow back in the phone header of these pages | VERIFIED on a copy; ON 3010 since 2026-12-25 22:24 (seen as a guest), committed | 2026-12-25 22:17: `AUTH_REDESIGN_REPORT.md`, "Phones: the arrow in the header". `test:auth-ui` 15/15; 96 desktop and tablet pictures identical. Safari and physical phones NOT TESTED |
| Register card in the middle on phones | VERIFIED on a copy; NOT ON 3010, committed | 2026-12-25 23:31: `AUTH_REDESIGN_REPORT.md`, "Phones: the sign-in card in the middle". `test:auth-ui` 17/17; 96 desktop and tablet pictures identical. Safari and physical phones NOT TESTED |
| Sign-in card in the middle on phones | VERIFIED on a copy; NOT ON 3010, committed | 2026-12-25 23:20: `AUTH_REDESIGN_REPORT.md`, "Phones: the sign-in card in the middle". `test:auth-ui` 17/17; 96 desktop and tablet pictures identical. Safari and physical phones NOT TESTED |
| Space around Create an account on phones, 24 to 32 px (least space since 23:31) | VERIFIED on a copy; NOT ON 3010, committed | 2026-12-25 23:15: `AUTH_REDESIGN_REPORT.md`, "Phones: the space around Create an account". `test:auth-ui` 16/16; 144 pictures of desktop, tablet and the sign-in page identical. Safari and physical phones NOT TESTED |
| The same two pages on phones, "Style 03", light and dark | VERIFIED on a copy; ON 3010 since 2026-12-25 21:48 (seen as a guest), committed, not pushed | 2026-12-25 21:25: `AUTH_REDESIGN_REPORT.md`, "Phones". `test:auth-ui` 13/13, `test:google-ui` 9/9, Firefox 153 seen. Safari, physical phones and tablets, a real password manager: NOT TESTED |
| Website accounts (`/account/...`) | COMPLETE AND VERIFIED | Automated tests, off by default (`ATC_ACCOUNTS=1`). No mail provider: the owner confirms addresses with `scripts/account.mjs` |
| Sign in with Google | VERIFIED on a copy, SIMULATED Google; ON 3010 since 2026-12-25 20:45 (seen as a guest), committed `ad080d4` | 2026-12-25, `GOOGLE_SIGN_IN.md`. `test:google` 16/16, `test:google-ui` 8/8, all sign-in and account suites PASS. The real button and Google's window were seen with the real client ID. A real sign-in PENDING (owner). Tailscale address, phones, Safari, Firefox NOT TESTED |
| Admin sign-in and dashboard (`/admin/login`, `/admin`) | COMPLETE AND VERIFIED on a copy | Eight sections. Tests and browser, with simulated accounts. On 3010 too; the sign-in there waits for the owner's admin account |
| Pilot and production mode | FIXTURE-ONLY | Pilot is in use. Production is OFF and refused until a demo report matched and an admin exists |
| Controlled test of one real account | FIXTURE-ONLY | `real test` on the PC. No real account has connected |
| Hybrid sync, several MT5 accounts, analytics | PARTLY VERIFIED | First sync and Refresh worked with one real Exness demo account. Scheduled sync, backfill and several accounts: FIXTURE-ONLY |
| Self-hosted MT5 | PARTLY VERIFIED | One real Exness demo account signed in and synced on 2026-12-19. P&L against an MT5 report: NOT TESTED. Parts: table below |
| MetaApi connection | IMPLEMENTED BUT UNVERIFIED | Tested only with a fake service. Paid, off |
| Windows bridge chart | IMPLEMENTED, NOT OFFERED | Not offered for new connections since 2026-12-20: it reports no broker name, and the site takes Lirunex only. Never tested with a real account |
| Pilot sign-in | IMPLEMENTED BUT UNVERIFIED | Covered by tests, never used by real members |
| Lesson ordering | COMPLETE, by a number | The form has an order field; dragging is not made |
| Public launch of member accounts | NOT STARTED | Needs a domain, a mail provider, security headers and the owner's approval |
| Backup and restore | COMPLETE AND VERIFIED | Run by hand. Real data was backed up, restored to a temporary folder and compared: all 13 tables identical |
| Public deployment, scheduled backups, CI, linter | NOT IMPLEMENTED | |

## Self-hosted MT5: evidence per part

| Part | Label | What was run |
|---|---|---|
| Browser workflow | FIXTURE-ONLY | Two independent browser sessions at once (393x852 and desktop), simulated accounts |
| Windows connector | VERIFIED: the VPS connector reached the pilot site again at 21:38. The owner then updated the VPS to 1.3.1 (Setup PASS) and it came back online. FIXTURE-ONLY for sign-in and history | The pilot site reported a live connector with one free Exness slot. The slot lock, crash cleanup and `--clean` also passed with a separate copy of the real terminal, without an account |
| VPS scripts | Setup PASS on Windows Server 2022, reported by the owner | `Control` Stop and Remove, and the diagnostic, are UNTESTED on the VPS |
| Real Lirunex demo | PARTLY VERIFIED | One account connected on 2026-12-20 17:13: sign-in, balance, equity, deposit. Closed trades, report and scheduled sync PENDING |
| Real-money account, owner only | FIXTURE-ONLY | Off by default. Refusals, the owner-only gate and the Live labels passed with invented accounts |
| Other brokers (Exness demo and all others) | CLOSED by the owner on 2026-12-20 | Refused for new accounts and never synced; stored history is kept. Earlier evidence: one real Exness demo sign-in and sync on 2026-12-19 |
| Broker logos, Real/Demo selection, server search | VERIFIED on the simulated site and by tests, 2026-12-19 | Logo permission from the brokers NOT CONFIRMED |
| Real-money accounts | LOCKED; no real account has connected | The owner can open exactly one for a test (`real test`). For everyone: production mode and a matched real report |
| User isolation | FIXTURE-ONLY | Same login and tickets on two brokers, same login on one broker, late answers, disconnects |
| P&L reconciliation | FIXTURE-ONLY | The compare tool passed on a synthetic report, since 2026-12-20 also weeks, months, gross figures, costs, balance and currency. No real MT5 report has been compared |

## Checks on 2026-12-19, after the V3.0 work

Newer results (`npm test` 80/80) are in `PROJECT_HANDOVER.md`.

| Check | Result |
|---|---|
| `npx tsc --noEmit` | PASS |
| `npm test` | PASS 57/57 |
| `npm run build` | PASS |
| `npm run test:api` | PASS 26/26 |
| `npm run test:mt5` | PASS 29/29 connector, 19/19 website (simulated accounts) |
| `npm audit --omit=dev` | 0 vulnerabilities |
| Lint | NOT AVAILABLE, no linter configured |

## Bugs fixed in Phase 01

Each has a test that failed before the fix.

1. Economic events could disappear when a source page changed format. A page with no current events is now an error: the
   stored events stay and the source is marked stale. BEA's events for next year also stay when only that page fails.
2. An impossible date sent to `/api/entries` returned 500. It now returns 400.
3. A damaged session cookie returned 500. It now counts as signed out.
4. Sign-in with `Origin: null` returned 500. It now returns 403.

A source page that loses only some of its events is still accepted as a normal update.

## Risks found by reading the code (not reproduced)

- Expired MetaApi accounts are cleaned up only when someone starts a new connection, so a billable one could remain.
- `ATC_SESSION_SECRET` shorter than 32 characters is ignored without a warning.
- There is no general rate limit on `/api/entries`.
- The loading spinner ignores the reduced-motion setting.

Main pages send no Content-Security-Policy, HSTS or Permissions-Policy. `/account` and `/admin` have a CSP. More: `SECURITY_REPORT.md`.
