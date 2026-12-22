# P&L Calendar redesign (2026-12-22)

After the owner's two reference pictures. The account number, amounts, counts and times in them are examples and were not used.
**State: on 3010 since 2026-12-22 13:30 (owner: "push now"), committed 2026-12-22 (owner), not pushed.** Every connected account below is **SIMULATED**; no real MT5 account was used.

## What is better

| Part | Now |
|---|---|
| Guest | The page opens without a dialog in the way. A small banner offers Sign in and Connect MT5; it can be closed. Cards 0.00, —, 0, —. Add P&L leads to the usual sign-in dialog |
| Signed in, no MT5 | The banner says that the website sign-in and the MT5 connection are two things. No Sign in button. The journal works |
| Connected | Lirunex logo, masked number, currency, server, DEMO (blue) or REAL (green). Status with words: Connecting, Synchronizing, Synced, Connection failed, Offline, Stale data. Last and next sync, Refresh |
| Status | The check mark appears only when the server says `synced`. After a failure the last figures stay, marked as old |
| Changing account | Every answer is kept with its account and period, so figures of the account before are never shown. The month stays. The list shows each account's status |
| Calendar | Whole weeks from Monday, trades per day, soft green and red with + and −, break-even 0.00 in grey, days without trades empty, Today button, legend |
| Large amounts | Written smaller, then shortened (`+1.2M`), never cut off. The day shows the exact amount |
| Day | Panel beside the calendar from 1180 px, a sheet below that. At most 5 rows, then "View trade history" for that day |
| Add P&L | Date, symbol, amount, USD or USC, notes. A message at each wrong field, Cancel, busy state, "Saved" message. After a failure the typed text stays |
| Trade history | Symbol choice, one day, year and range, 50 rows a page. It says so when a month could not be read |
| Analytics | Says its period, account and currency |
| Phone | Account, status, parts, cards 2×2, period, calendar, legend. No sideways scrolling from 320 px |

## Files

| File | What |
|---|---|
| `components/Calendar.tsx` | the page: account, period, which answer belongs to what |
| `components/PnlParts.tsx` (new) | banner, sync status, month grid, legend, day details |
| `components/PnlForm.tsx` (new) | add and edit an entry |
| `components/History.tsx`, `components/Analytics.tsx` | symbol, one day, pages; the period's days |
| `components/Sections.tsx`, `components/App.tsx` | sign-in instead of a blocked page, "Saved" message, delete with Cancel |
| `lib/pnlView.ts`, `lib/status.ts` | rules without a screen: weeks, months, journal totals per day, look of a sync status |
| `app/pnl.css` (new) | all looks of the page, loaded in `app/layout.tsx` |
| `tests/pnl-ui.test.mjs` (new, port 3131) | `npm run test:pnl-ui`. Also changed: `tests/ui.test.mjs`, `tests/views.unit.test.ts`, `package.json` |

`tests/market-ui.test.mjs` (guest test) and `tests/ui.test.mjs` were changed on purpose. In the second, three places: a guest gets the dialog only on MT5 accounts, the journal's card is called
"Total Trades", and the journal is recognised by its USD/USC choice.

## What did not change

- No file under `lib/server/` or `app/api/`. The server still calculates net P&L, win rate, trades and profit factor for MT5.
- Sign-in, roles, Lirunex only, Demo and Real apart, read-only MT5, MetaApi off, referral link, chart, drawings, ICT, News, Academy.
- The journal's figures use the same formula as before (`journalStats`). Year and range for the journal are new sums of the same entries.
- Deposits and withdrawals are not profit. USD and USC are never added together.

## Behaviour that is new and worth knowing

- **A guest may open Calendar, Trade history and Analytics.** Before, a sign-in dialog covered them. The server still answers 401 for all
  private data, and MT5 accounts still asks for the sign-in.
- The banner, once closed, stays away until the site is loaded again.

## Tests

On copies without `data/` and `.env.local`, with temporary databases and `ATC_MARKET_PORT` of a test port. The project has no linter.

| Check | Result |
|---|---|
| `npm run typecheck`, production build | PASS |
| `npm test` | 213/213 |
| `npm run test:api` | 31/31 |
| `npm run test:mt5` | 29 Python + 27/27, SIMULATED; holds the P&L regression |
| `npm run test:ui` | 28/28 |
| `npm run test:pnl-ui` (new) | 9/9, SIMULATED |
| `npm run test:econ-ui` | 7/7, FIXTURE |
| `npm run test:market-ui` | 43 tests in three parts at the same time: 41 passed, 2 failed; see below |

`npm test`, `test:api` and `test:mt5` ran before the last style change (blue DEMO badge in Emerald); the browser suites and the build ran after it, except `test:market-ui`.

The two failures of `test:market-ui`:
- "a guest is asked to sign in for personal pages only": it expected the old dialog on the calendar. Changed to the new behaviour, then PASS alone.
- "Dlow ICT Liquidity & FVG: added from the menu": 0 gaps painted. **Still fails.** It fails in the same way at the same moment with all files of
  this work put back to `HEAD`, and passed in a whole run around 12:00. So it is not from this work and changes with the hour; cause NOT FOUND.

`test:pnl-ui` covers the three states, adding, changing and deleting, wrong input, a failed save, profit, loss, break-even and empty days,
leap February, the change of year, large amounts at six widths, month, year and range, pages and filters, a failed journal, Demo to Real to
USC with delayed answers (every frame is checked for another account's figures), Refresh, failure, stale data and recovery, another member's
account (404), and nine widths with Khmer and English in three themes.

## Pictures

`docs/screenshots/pnl-redesign/`: `before-*` and `after-*` have the same names. All with invented data.
Guest, member without MT5, `demo-*`, `real-simulated`, profit and loss day, Add P&L, history, analytics, phone, Khmer, midnight, emerald, journal.

## Limits

- NOT TESTED: a real MT5 account (demo or real) on the new page; physical iPhone, iPad and Android; Safari and Firefox.
- The time of a deal is not shown: the website gets the day only, and the broker's server time is not yet checked against a statement.
- "Closed trades" and "Trade history" of a day can differ: a separate commission posting is a deal, not a trade.
- A history lists at most 24 months at once, and says so.
- In Emerald the DEMO badge was green like REAL, also in the top bar. It is blue now in every theme.
- Next and last sync come from the server; the page does not guess them.
- No fault was found in the P&L calculation. It was not compared with an MT5 report in this work.
