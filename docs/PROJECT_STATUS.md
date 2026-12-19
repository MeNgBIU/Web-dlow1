# Project status

Last audited: 2026-12-19 (Phase 00, read-only). Version `4.0.0-repro.1` with Phase 02 and the self-hosted MT5 pilot.
The project is **not a git repository**. There is no deployment of this build.

## Features

"Verified" means it was run during the audit, on a copy with a temporary database.

| Feature | Class | Evidence and limits |
|---|---|---|
| Five pages, Khmer and English, three themes | COMPLETE AND VERIFIED | Opened in a browser; no sideways scrolling at 375, 810 and 1440 px |
| Public chart (TradingView widget) | COMPLETE AND VERIFIED | Loads XAUUSD 1h |
| Demo chart | COMPLETE AND VERIFIED | Renders and is labelled "Demo · practice". Each drawing tool: NOT TESTED in the audit |
| Manual P&L calendar | COMPLETE AND VERIFIED | Record added in the browser, totals correct. See bug 2 |
| Broker page and owner editing | COMPLETE AND VERIFIED | Page opened; writes covered by API tests |
| Lessons: upload, drafts, playback, progress | COMPLETE AND VERIFIED | API tests. Upload through the browser: NOT TESTED in the audit. No lessons exist yet |
| Market news | COMPLETE AND VERIFIED | 12 live items |
| Economic calendar | PARTIALLY IMPLEMENTED | Fed, FOMC, BEA and BLS data live. BLS schedule needs a setting. See bug 1 |
| Self-hosted MT5 | IMPLEMENTED BUT UNVERIFIED | 15 + 15 tests with simulated accounts. No real broker account has been tested |
| MetaApi connection | IMPLEMENTED BUT UNVERIFIED | Tested only with a fake service. Paid, off |
| Windows bridge chart | IMPLEMENTED BUT UNVERIFIED | Never tested with a real account. The original bridge accepts only the reference site |
| Pilot sign-in | IMPLEMENTED BUT UNVERIFIED | Covered by tests, never used by real members |
| Lesson ordering | PARTIALLY IMPLEMENTED | The API exists; the UI uses a number field |
| Public member accounts and production sign-in | NOT IMPLEMENTED | Production refuses sign-in by default |
| Public deployment, backups, CI, linter | NOT IMPLEMENTED | |

## Checks on 2026-12-19

| Check | Result |
|---|---|
| `npx tsc --noEmit` | PASS |
| `npm test` | PASS 23/23 |
| `npm run build` | PASS |
| `npm run test:api` | PASS 14/14 |
| `npm run test:mt5` | PASS 15/15 connector, 15/15 website (simulated accounts) |
| `npm audit` | 0 vulnerabilities |
| Lint | NOT AVAILABLE, no linter configured |

## Confirmed bugs

1. **Economic events can disappear.** If a source page changes format and yields no events, `storeEvents` in
   `lib/server/econ.ts` deletes that source's stored events from the last 120 days onward and marks the sync as OK.
2. **An impossible date returns 500 instead of 400.** `POST /api/entries` with `2026-13-45`
   (`app/api/entries/route.ts`).
3. **A malformed session cookie returns 500.** `userFrom` in `lib/server/auth.ts`.
4. **Sign-in with `Origin: null` returns 500 instead of 403.** `app/signin-with-chatgpt/route.ts`. It is still refused.

## Risks found by reading the code (not reproduced)

- Expired MetaApi accounts are cleaned up only when someone starts a new connection, so a billable one could remain.
- `ATC_SESSION_SECRET` shorter than 32 characters is ignored without a warning.
- There is no general rate limit on `/api/entries`.
- "Today" in the economic calendar does not roll over at midnight on an open page.
- The loading spinner ignores the reduced-motion setting.

Confirmed in the response headers: no Content-Security-Policy, HSTS or Permissions-Policy.
