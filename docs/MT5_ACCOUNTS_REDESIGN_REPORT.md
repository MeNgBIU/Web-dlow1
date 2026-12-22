# MT5 accounts page redesign (2026-12-22)

After the owner's reference picture (`docs/screenshots/mt5-accounts-redesign/reference.webp`). Its example login, password and server names were not used.
**State: on 3010 since 2026-12-22 17:33 (owner asked). Committed 2026-12-22 on `ict-liquidity-fvg`, not pushed.** Every connected account below is **SIMULATED**; no real MT5 account was used.

The page after connecting ("After connecting" and "Linked accounts" below) was built again the same evening: `MT5_CONNECTED_PAGE_REPORT.md`.

## What is better

| Part | Now |
|---|---|
| Layout | Heading "Connect your MT5 account", form about 60 %, picture, benefits and help about 40 %. One column on tablets and phones: form, help, picture last |
| Guest | The page opens without a dialog in the way. Fields are switched off and one button leads to the website sign-in and back to this page. Nothing can be sent before |
| Broker | Lirunex only, its existing logo, "MetaTrader 5" as text (no approved MetaTrader logo exists in the project) |
| Account type | Two whole cards, REAL (green) and DEMO (blue), mouse, touch and arrow keys. Changing the type empties the server and the password |
| Trading server | A drop-down of the servers the connector reports for that type. The only one is chosen by itself. Confirmed, Not tested yet, Unavailable |
| MT5 Login | Kept exactly as typed. A wrong number is refused with a message, never shortened |
| Investor Password | Hidden, with a show and hide button. Only in its own field, encrypted in the browser as before, emptied after every try |
| Safety card | "Use only your investor password…", how to find it, and what the connection reads, cannot do, how long it lasts, how it syncs and ends |
| Pilot notice | Only when the server says that the pilot is on |
| Button | Validating, Waiting for the MT5 server, Connecting, Connected. Three step bars, no invented percentage. Two quick presses send once |
| Errors | A sentence for each code of the server, also for: no network, sign-in to the website ended, MT5 not answering |
| After connecting | A result on the page: signed in, investor access confirmed, history read (each only when the server says so), View P&L Calendar, Manage Account, Connect Another Account |
| Linked accounts | Cards: logo, masked number, currency, REAL or DEMO, server, status, last and next sync. View P&L, Refresh or Reconnect, Manage. Disconnect and Remove ask a second time |
| Help | "Need help connecting?" with six questions, Khmer and English, and: never send a password to anybody, also not to support |

Two faults that were there before and are fixed:
- **Cancel** during a sign-in showed "That took too long". It says "Cancelled." now, and not in red.
- A password that was **shown** could stay in the fading copy of a closing dialog for a moment. The copy is emptied now (`components/motion.ts`).

## Behaviour that is new and worth knowing

- **A guest may open MT5 accounts.** Before, a sign-in dialog covered it. The server gives a guest an empty list and answers 401 to connect, refresh and remove.
- After connecting on this page the member stays on it and sees the result. In a dialog (P&L page) the calendar still opens at once.
- A member who opens another page during the sign-in is not moved; the account appears when the server has finished.
- Real servers are listed only for the member the server names. Nobody else sees one, and connecting stays locked until the owner opens it.

## Files

| File | What |
|---|---|
| `components/SelfConnect.tsx` | the form, its steps and messages |
| `components/Accounts.tsx` | account cards, confirmations, the result after connecting |
| `components/AccountsPage.tsx` | the page: form, result or list |
| `components/ConnectParts.tsx` (new) | drawing, benefits, how it works, help |
| `components/Connect.tsx`, `components/App.tsx`, `components/BrokerParts.tsx` | sign-in and result passed on; the drop-down can be empty, switched off or marked wrong |
| `components/motion.ts` | the fading copy of a dialog holds no password |
| `lib/mt5Brokers.ts` | `serverState`, `loginOf`, `loginOk` (rules without a screen) |
| `app/mt5.css` (new) | all looks of the page, loaded in `app/layout.tsx` |
| `tests/accounts-ui.test.mjs` (new, port 3132) | `npm run test:accounts-ui`. Also `tests/mt5-brokers.unit.test.ts`, `package.json` |

Changed on purpose, because the behaviour above changed: `tests/ui.test.mjs`, `tests/pnl-ui.test.mjs` (open the server list first, result before the
calendar) and `tests/market-ui.test.mjs` (guest and MT5 accounts).

## What did not change

- No file under `lib/server/`, `app/api/`, `mt5-connector/` or `market-data/`: connector, worker, Hybrid Sync, endpoints, server list, handling of
  passwords, ownership, database, P&L calculation.
- The sign-in goes the same way: reserve a place, encrypt in the browser for that one place, connect, ask for the state, read the history.
- Website sign-in, roles, Lirunex only, real accounts locked, read-only MT5, MetaApi off, referral link. No new package, no paid service.

## Tests

On copies without `data/` and `.env.local`, with temporary databases and `ATC_MARKET_PORT=3121`. The project has no linter.

| Check | Result |
|---|---|
| `npm run typecheck`, production build | PASS |
| `npm test` | 215/215 |
| `npm run test:api` | 31/31 |
| `npm run test:mt5` | 29 Python + 27/27, SIMULATED |
| `npm run test:accounts-ui` (new) | 12/12, SIMULATED |
| `npm run test:ui` | 28/28, SIMULATED |
| `npm run test:pnl-ui` | 9/9, SIMULATED |
| `npm run test:econ-ui` | 7/7, FIXTURE |
| `npm run test:market-ui` | 43/43, FIXTURE. The first 9 in one run that was then stopped because it was slow, the other 34 in four parts at the same time |

All of them ran on the final program files.

`test:accounts-ui` covers: guest; member without MT5; real and demo servers apart; keyboard; one server; wrong input; show and hide; wrong password;
account not approved; email not confirmed; Cancel; a double press; success and history; several accounts; Refresh; Disconnect; Reconnect; Remove; another
member's account; leaving the page during the sign-in; five widths, two languages, three themes with contrast (at least 4.5), size of controls and
sideways scrolling. It also looks for the typed passwords in the address, storage, cookies, console, requests, page, server output and database: none found.

Server away, all places taken, timeout, no network, MT5 not answering and the pilot switched off cannot be made with the simulator. There the test puts
the answer in place of the website's (**answer replaced**): it proves the words on the page, not the server.

### Real MT5

Seen on 3010 as a guest: the connector is online and offers `LirunexLimited-Demo` ("Not tested yet", because no linked account with a finished sync exists now).

**NOT TESTED** in this work: no real demo or real-money account was connected through the new page. The way it uses is the one that connected the
owner's Lirunex demo account on 2026-12-20 and 2026-12-22, and its server files are unchanged.

## Pictures

`docs/screenshots/mt5-accounts-redesign/`: `before-*` and `after-*`, all with invented accounts and no password visible.

## Limits

- NOT TESTED: a real MT5 account; physical iPhone, iPad and Android; Safari and Firefox.
- "Available" is not used for a server: the backend reports only confirmed, not tested, and whether a place is free.
- The page cannot say how long a sign-in will take; the broker decides.
- Five colours of the brief are slightly darker as small text in the light theme (grey, red, green, orange, and the blue of the DEMO badge), because
  they would be hard to read there. The contrast needed is 4.5.
- The steps for finding the investor password follow the MetaTrader 5 menus on a computer. They were not checked in the owner's Lirunex terminal.
