# Project status

Last checked: 2026-12-20 11:05, after the frontend redesign V2 (`FRONTEND_REDESIGN_V2.md`; on the pilot and the simulated site since 11:11) (one page: `PROJECT_HANDOVER.md`). Version `4.0.0-repro.1` with Phase 02 and the
self-hosted MT5 pilot (connector 1.3.1, also on the VPS). Results: `TEST_REPORT.md`.
The project is a git repository on this PC only (branch `main`, no remote). There is no public deployment. A private
pilot site for MT5 demo accounts runs on the owner's PC (port 3010, Tailscale only).

## Features

"Verified" means it was run during the audit, on a copy with a temporary database.

| Feature | Class | Evidence and limits |
|---|---|---|
| Eleven pages, Khmer and English, three themes (redesign V2) | COMPLETE AND VERIFIED | `npm run test:ui` 15/15 with simulated accounts; no sideways scrolling at six widths. Physical phones: NOT TESTED |
| Public chart (TradingView widget) | COMPLETE AND VERIFIED | Loads XAUUSD 1h |
| Demo chart | COMPLETE AND VERIFIED | Renders and is labelled "Demo · practice". Each drawing tool: NOT TESTED in the audit |
| Manual P&L calendar | COMPLETE AND VERIFIED | Record added in the browser, totals correct |
| Broker page and owner editing | COMPLETE AND VERIFIED | Page opened; writes covered by API tests |
| Lessons: upload, drafts, playback, progress | COMPLETE AND VERIFIED | API tests. Upload through the browser: NOT TESTED in the audit. No lessons exist yet |
| Market news | COMPLETE AND VERIFIED | 12 live items. New layout checked in a browser, 2026-12-19 23:42 |
| P&L Calendar layout (account header, four figures, list view, day panel) | VERIFIED on the simulated site | 2026-12-19 23:42. With a real account: NOT TESTED |
| Economic calendar | PARTIALLY IMPLEMENTED | Fed, FOMC, BEA and BLS data live. BLS schedule needs a setting |
| Website accounts (`/account`) | COMPLETE AND VERIFIED | Automated tests, off by default (`ATC_ACCOUNTS=1`). No mail provider: the owner confirms addresses with `scripts/account.mjs`. Google login NOT IMPLEMENTED |
| Admin page (`/admin`) | COMPLETE AND VERIFIED | Tests and browser, with simulated accounts |
| Hybrid sync, several MT5 accounts, analytics | PARTLY VERIFIED | First sync and Refresh worked with one real Exness demo account. Scheduled sync, backfill and several accounts: FIXTURE-ONLY |
| Self-hosted MT5 | PARTLY VERIFIED | One real Exness demo account signed in and synced on 2026-12-19. P&L against an MT5 report: NOT TESTED. Parts: table below |
| MetaApi connection | IMPLEMENTED BUT UNVERIFIED | Tested only with a fake service. Paid, off |
| Windows bridge chart | IMPLEMENTED BUT UNVERIFIED | Never tested with a real account. The original bridge accepts only the reference site |
| Pilot sign-in | IMPLEMENTED BUT UNVERIFIED | Covered by tests, never used by real members |
| Lesson ordering | PARTIALLY IMPLEMENTED | The API exists; the UI uses a number field |
| Public launch of member accounts | NOT STARTED | Needs a domain, a mail provider, security headers and the owner's approval |
| Backup and restore | COMPLETE AND VERIFIED | Run by hand. Real data was backed up, restored to a temporary folder and compared: all 13 tables identical |
| Public deployment, scheduled backups, CI, linter | NOT IMPLEMENTED | |

## Self-hosted MT5: evidence per part

| Part | Label | What was run |
|---|---|---|
| Browser workflow | FIXTURE-ONLY | Two independent browser sessions at once (393x852 and desktop), simulated accounts |
| Windows connector | VERIFIED: the VPS connector reached the pilot site again at 21:38. The owner then updated the VPS to 1.3.1 (Setup PASS) and it came back online. FIXTURE-ONLY for sign-in and history | The pilot site reported a live connector with one free Exness slot. The slot lock, crash cleanup and `--clean` also passed with a separate copy of the real terminal, without an account |
| VPS scripts | Setup PASS on Windows Server 2022, reported by the owner | `Control` Stop and Remove, and the diagnostic, are UNTESTED on the VPS |
| Real Lirunex demo | BLOCKED | No Lirunex demo account yet; the server stays unverified in `config.json` |
| Real-money account, owner only | FIXTURE-ONLY | Off by default. Refusals, the owner-only gate and the Live labels passed with invented accounts |
| Second broker (Exness demo) | VERIFIED for sign-in, sync and balance with one real demo account on 2026-12-19 (`TEST_REPORT.md`); comparison with a report NOT TESTED | One slot, so one open Exness account at a time |
| Broker logos, Real/Demo selection, server search | VERIFIED on the simulated site and by tests, 2026-12-19 | Logo permission from the brokers NOT CONFIRMED |
| Real-money accounts | LOCKED until the owner approves; no real account has connected | Needs a demo report that matches first |
| User isolation | FIXTURE-ONLY | Same login and tickets on two brokers, same login on one broker, late answers, disconnects |
| P&L reconciliation | FIXTURE-ONLY | The compare tool passed on a synthetic report. No real MT5 report has been compared |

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
- "Today" in the economic calendar does not roll over at midnight on an open page.
- The loading spinner ignores the reduced-motion setting.

Main pages send no Content-Security-Policy, HSTS or Permissions-Policy. `/account` and `/admin` have a CSP. More: `SECURITY_REPORT.md`.
