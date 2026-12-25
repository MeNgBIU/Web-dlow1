# Sign-in and register pages (2026-12-23)

`/account/login` and `/account/register` after the owner's reference picture. **State: on 3010 since 2026-12-23 11:16 (owner asked), committed `ad080d4` on 2026-12-25.**

## What is where

| Part | File |
|---|---|
| Both pages: words, fields, look, script | `lib/server/authPages.ts` |
| The document around them, brand link, Content-Security-Policy | `lib/server/html.ts` (`respond`, `brandLink`) |
| Answers of the server | `app/account/[...view]/route.ts` |
| Rules for name, address and password, comparing the two passwords | `lib/server/accounts.ts` |
| Artwork | `public/art/auth-chart.svg` (6 KB), drawn by `node tools/auth-art.mjs` |
| Tests | `npm run test:auth-ui` (own free port, own temporary database), `tests/accounts.test.mjs` |
| Pictures before and after | `docs/screenshots/auth-redesign/` |

The artwork is redrawn as vectors from the positions measured in the reference, because the picture itself has the texts in it and is only 371 px wide there. It has no prices and no figures.

## What a person sees

- Desktop and tablet: navy part 44 %, form 56 %, card of at most 980 px, in the middle, whole form in view from 650 px height. Up to 760 px width: one column, brand and language above the form, no artwork.
- Register asks for the password twice. Messages stand below their field: after leaving a field, while correcting it, and for all fields when the button is pressed; then nothing is sent and the cursor goes to the first one.
- Each password has its own eye. Both are masked at first, and again just before the form leaves.
- After an answer of the server (address in use, password too easy, wrong password) the name and the address stay, the passwords do not.
- The language list changes the page in place, so typed text stays. The website keeps that choice too (before, it went back to its own).
- While the form is on its way: a turning ring and "Signing in…" or "Creating account…"; it cannot be sent twice.
- Light, Midnight Blue and Emerald follow the choice made on the website. The navy part is the same in all three.

## Sizes (px)

Brand 22; heading 28 (phone 26, Khmer 25 and 23); heading on the navy part 30 (tablet 26, Khmer 25 and 22); labels 14; fields 15 (phones and touch 16, or an iPhone zooms in); buttons 15 (phone 16); small text 13.
The blue of the button is the one these pages had (`#2563eb`); in Midnight Blue `#2f6df0`, in Emerald its green.

## Security

- Accounts, sessions, limits, roles, letters, access codes and MT5 connections work as before. No database change, no new package.
- The repeated password is compared on the server (`password-mismatch`) and then forgotten; it is not stored. A form without it is refused.
- These two pages now have one small script. The Content-Security-Policy allows exactly that text by its hash, nothing else; all other pages of this kind still allow no script. Without scripts both pages work and the server gives the messages.
- **An older fault was closed:** `return_to=/<tab>/other.site` passed the check, and after a correct sign-in the browser would have gone to the other site (tabs are dropped from addresses). `safeReturn` in `lib/server/auth.ts` now refuses control characters. Tested.
- A pasted password over 128 characters gets a message. Before, the field cut it off without a word, and the person could not sign in with it later.
- No Google sign-in at that time. Since 2026-12-25 there is one, on 3010 since 20:45: `GOOGLE_SIGN_IN.md`.

## Tests

On a copy without `data/` and `.env.local`, with invented people and temporary databases. No letter was sent, nobody real was registered.

| Command | Result |
|---|---|
| `next build` (copy), `npm run typecheck` (copy and project folder) | PASS |
| `npm test` (copy and project folder) | 279/279 |
| `npm run test:auth-ui` (new) | 11/11 |
| `npm run test:api` | 50/50 |
| `npm run test:ui` | 29/29 |
| `test:accounts-ui`, `test:account-ui`, `test:pnl-ui`, `test:brokers-ui` | 15/15, 20/20, 9/9, 12/12 |
| `test:academy-ui` | 11/11 (pictures skipped) |
| `npm run test:mt5` | 29 + 27/27 (SIMULATED) |
| `test:market-ui`, only the six tests around accounts | 6/6 (FIXTURE) |
| Pages that must stay the same (forgot, reset, access code, Admin sign-in, unknown page), pixel by pixel against 3010 | 10/10 identical |

NOT RUN: the other tests of `test:market-ui`, and `test:desk-ui`, `test:indicators-ui`, `test:chart`, `test:econ-ui`, `test:market` (nothing they cover was changed).

| Point of the brief | Result |
|---|---|
| Sign in, wrong password, return to the page before | PASS |
| Register, invalid address, address in use, password under 10, two passwords that differ (page and server) | PASS |
| Show and hide each password | PASS |
| Password reset and confirming the address, with the links of the letters | PASS (test letters in a folder; the website has no mail provider yet) |
| Earlier access code | PASS |
| English, Khmer; light, Midnight Blue, Emerald; 1920, 1440, 1366 x 650, 1024, 820, 768, 430, 390, 360, 320 px | PASS (Chrome) |
| Keyboard order, Enter, sent once, page without scripts | PASS |
| Physical phones, Safari, Firefox, a real password manager, a screen reader | NOT TESTED |

## On 3010

Checked there as a guest; no form was sent and nobody was registered. Seven views equal the tested pictures (0 px different); 360, 320 and 1366 x 650 px and Emerald without a page error; messages, eye and language change work; the eleven pages of the website
without a page error; a prepared `return_to` to another website becomes `/`. Signing in and registering with a real person there: NOT TESTED.

## Not changed

Forgot password, New password, Confirm email, the access code page and the Admin sign-in keep their look: the brief names only the two pages.
