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
