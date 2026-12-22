# Brokers page redesign (2026-12-22)

The page `#brokers`, after the owner's picture (`docs/screenshots/brokers-redesign/reference.webp`; both side by side: `reference-and-result.webp`).
**State: on 3010 since 2026-12-22 21:39 (owner asked). Committed 2026-12-22 (owner asked), not pushed.**

## What the page has now

| Part | Now |
|---|---|
| Top right | "Manage broker" and "View as visitor", only for administrators |
| Large card | Lirunex logo, name, "Supported broker · MetaTrader 5", text, "Create account", "Connect MT5", laptop on teal shapes, commission line |
| Getting started | Three equal cards: Open an account, Connect MT5 (`#accounts`), Track your P&L (`#calendar`) |
| Bar below | Terms, fees and risks; "Visit broker website" |
| Manage broker | A dialog with the listing: edit, copy the link, unpublish, delete (asks first), add when there is none. The editor and its preview as before |

## Behaviour worth knowing

- **Referral link:** both "Create account" and "Open an account" use the published listing. Its link comes from `LIRUNEX_URL` in `lib/brokers.ts` and is
  exactly `https://client.lirunextrd.com/auth/signup?partnerId=376601&affiliateId=82020`, in a new tab with `noopener noreferrer nofollow sponsored`.
- **"Visit broker website"** opens the website of the saved link, without path and referral code: `https://client.lirunextrd.com/`, the broker's client portal
  (it answers with its sign-in page). `lirunex.com` could not be reached from this network on 2026-12-22 (timed out), so it was not used.
- One listing is shown: the newest published one. Before, several Lirunex listings were shown beside each other. The dialog says when a published one is not shown.
- An administrator's description replaces the approved sentence, in both languages. Empty means the approved text.
- The colour of a listing is seen only when its link is not the Lirunex website, because then there are initials instead of the logo.
- "Owner sign-in" at the bottom, which every guest saw, is gone: guests see nothing of the administration. Sign in with the account button at the top.
- Nothing published: no register button, "The registration link will be available here soon." Website away: a message with Retry; Connect MT5 still works.
- The permission is checked by the server for every change, as before (`isAdmin` in `app/api/brokers/route.ts`, not changed).

## The laptop

`public/art/broker-laptop.webp` (1096 × 593, 57 KB) and `broker-laptop-small.webp` (640 px, 27 KB), with a transparent background for all themes.
Drawn by the project's own small path tracer (`tools/broker-laptop/`), not cut from the reference. The candles are invented decoration, not market data.

## Files

| File | What |
|---|---|
| `components/Brokers.tsx`, `app/brokers.css` | the page, its dialogs and looks (names start with `br-`) |
| `lib/brokers.ts` | `brokerSite()` |
| `public/art/broker-laptop*.webp`, `tools/broker-laptop/` | picture and its source |
| `tests/brokers-ui.test.mjs` (new), `tests/{unit.test.ts,ui.test.mjs}`, `package.json` | tests; script `test:brokers-ui` |

`components/BrokerArt.tsx` (the earlier picture) is no longer used; it was kept, because files are not deleted without the owner.
Not touched: Dashboard, chart, market data, news, calendars, P&L, Academy, MT5, sign-in, VPS, API, database. No new package.

## Tests (on a copy without `data/` and `.env.local`)

| Check | Result |
|---|---|
| Type check, production build | PASS |
| `npm test` | 223/223 (one new) |
| `npm run test:brokers-ui` (new) | 12/12: guest, member, administrator, server permission, exact link, navigation, View as visitor, loading and failure, eight sizes in five combinations of language and theme, movement and focus |
| `npm run test:api` | 39/39 |
| `npm run test:ui` | 28/28. One test took the first Lirunex link of the page, which can now be the broker's website; it reads the register button instead, same exact address |
| `npm run test:mt5` | 29/29 connector, 27/27 website and VPS scripts, SIMULATED |
| `test:academy-ui`, `test:econ-ui`, `test:pnl-ui`, `test:accounts-ui` | 11/11 (pictures skipped), 7/7, 9/9, 15/15 |
| `npm run test:market-ui` | FIXTURE. In three parts at once: 41/43. The two left need tests that ran in another part before them; in the original order both pass. A first run at low priority did not start (history not loaded in 60 s) |

The four suites in one row ran before a last change of 3 px in `app/brokers.css`. No linter in the project.
A click on "Create account" is read in the tests and not followed. The address itself answered 200 on 2026-12-22.

NOT TESTED: physical phones and tablets, Safari, Firefox; a registration that Lirunex credits; an administrator signed in on 3010.
