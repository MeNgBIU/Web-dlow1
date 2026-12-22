# Connected MT5 accounts page (2026-12-22)

What a member sees after connecting, after the owner's second picture (`docs/screenshots/mt5-connected-redesign/reference.webp`; its account, server and
times were not used). The form to connect the first account is as it was: `MT5_ACCOUNTS_REDESIGN_REPORT.md`.
**State: on 3010 since 2026-12-22 18:55 (owner asked). Committed 2026-12-22 on `ict-liquidity-fvg`, not pushed.** Every account in the tests and pictures is **SIMULATED**.

## What is better

| Part | Now |
|---|---|
| Heading | "MT5 accounts" once, with "Connect another account" on the right. The name in the top bar is hidden while this page is shown; on a phone the top bar shows Dlowfinancial there |
| Message | Green "MT5 account connected", only while the server says that the account is signed in and nothing failed. It can be closed, stays closed, and comes again only after a new sign-in |
| Layout | Accounts about 65 %, "Connection & sync" about 35 %. The large drawing is only on the page with the form. One column on tablets and phones |
| Account card | Logo, REAL (green) or DEMO (blue), masked number, currency, status, server, last successful and next sync with (UTC+7), "View P&L calendar", Refresh or Reconnect, "Manage account" |
| Several accounts | Filters All accounts, Real, Demo with their numbers, only when there is more than one. The chosen card has a blue edge; the panel shows that account |
| Connection & sync | Signed in to MT5, Investor access confirmed, Trade history read. A green check only for what is true now; otherwise waiting, failed, or "Stored history up to …" |
| Status | Connecting, Synchronizing, Synced, Stale data, Sync failed, Session expired, Reconnection required, Offline, Disconnected |
| Manage account | A dialog, on a phone a sheet from the bottom: all facts, and Refresh, Reconnect, Disconnect, Remove |
| Remove | Says that all imported trade history and P&L is deleted too and cannot be brought back, points to Disconnect as the way that keeps it, and needs a tick before "Yes, remove" |
| Help | "Investor access only", how the connection works, "Need help?" with the six questions that were there |

## Behaviour worth knowing

- **View P&L calendar** waits until the server has stored the choice, then opens the calendar with that account. If the server refuses, the page stays
  and says so on that card. A member who has gone to another page meanwhile is not pulled back.
- **Refresh** belongs to one account. Two presses in the same moment send one request (the first version sent two; the new test found it).
- **Reconnect** opens the same form as before, with the same account; the investor password is asked for only there.
- After a failed sync the card keeps the time of the last good one and says that its data is kept.
- When the website itself does not answer, every account says Offline and no step has a check mark; what was received last stays on the screen.
- The closed message is remembered in the browser by the account's internal id only. No number, name or password.

## Files

| File | What |
|---|---|
| `components/AccountParts.tsx` (new) | message, status, "Connection & sync", Manage dialog |
| `components/Accounts.tsx` | the cards and their actions; the old result panel and fold-out Manage are replaced |
| `components/AccountsPage.tsx` | chooses between form and connected page; heading, filters, chosen account |
| `components/ConnectParts.tsx` | the help can have another title |
| `components/Analytics.tsx` | `StatusPill`, no longer used, removed |
| `lib/status.ts` | `accountLook`, `linkSteps`: rules for the words and check marks, without a screen |
| `app/mt5.css` | looks of the connected page |
| `tests/accounts-ui.test.mjs`, `tests/views.unit.test.ts` | new and changed tests |
| `tests/ui.test.mjs`, `tests/pnl-ui.test.mjs` | the step after connecting (other buttons) |

## What did not change

No file under `lib/server/`, `app/api/`, `mt5-connector/` or `market-data/`: connector, worker, Hybrid Sync and its intervals, server list, passwords,
sign-in, roles, Real and Demo limits, ownership, P&L calculation, database. `components/SelfConnect.tsx` (the form) is unchanged. No new package.

## Tests

On copies without `data/` and `.env.local`, temporary databases, own `ATC_MARKET_PORT`. The project has no linter.

| Check | Result |
|---|---|
| `npm run typecheck`, production build | PASS |
| `npm test` | 216/216 |
| `npm run test:api` | 31/31 |
| `npm run test:mt5` | 29 Python + 27/27, SIMULATED |
| `npm run test:accounts-ui` | 15/15, SIMULATED |
| `npm run test:ui` | 28/28, SIMULATED |
| `npm run test:pnl-ui` | 9/9, SIMULATED. In the run before, one size check on the P&L page at 320 px failed once (tabs of just under 40 px, right after the page opened); not seen again |
| `npm run test:econ-ui` | 7/7, FIXTURE |
| `npm run test:market-ui` | 42/43 (FIXTURE) in four parts at the same time; "angle alignment with a finger" timed out there and then passed 3 of 3 alone |

`test:accounts-ui` covers for this page: one and two accounts, Real and Demo apart, filters, the chosen account, message, all ten states, Refresh,
View P&L with slow and refused answers, Manage, Disconnect, Reconnect, Remove with its tick, another member's account, five widths, three themes and two
languages with contrast (at least 4.5), size of controls and sideways scrolling, also inside the Manage dialog. Session expired, sync failed, stale, offline and
slow answers are put in place of the website's (**answer replaced**): they prove what the page shows, not the server. The server's own rules for them are
covered by `test:mt5` and `npm test`.

### Real MT5

**NOT TESTED**: no real demo or real-money account was used on this page.

## Pictures

`docs/screenshots/mt5-connected-redesign/`: one account, several, filters, Manage, Remove, synchronizing, failure, offline, help, phone, tablet, midnight, emerald, Khmer. All SIMULATED; `failure*`, `offline` and `synchronizing` have replaced answers.

## Limits

- NOT TESTED: a real MT5 account; physical iPhone, iPad and Android; Safari and Firefox.
- Two accounts are signed in at the same time only if they use different places on the connector. A new sign-in can end the older one; its card then says
  "Reconnection required". That is an existing rule of the server.
- Remove cannot be undone from the website. The history can be read again from the broker by connecting again, as far as the broker still has it.
- The green, red and grey of the brief are slightly darker as small text in the light theme, for a contrast of 4.5.
