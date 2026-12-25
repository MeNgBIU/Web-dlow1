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

- Desktop and tablet: navy part 44 %, form 56 %, card of at most 980 px, in the middle, whole form in view from 650 px height. Up to 760 px width: one column, see "Phones" below.
- Register asks for the password twice. Messages stand below their field: after leaving a field, while correcting it, and for all fields when the button is pressed; then nothing is sent and the cursor goes to the first one.
- Each password has its own eye. Both are masked at first, and again just before the form leaves.
- After an answer of the server (address in use, password too easy, wrong password) the name and the address stay, the passwords do not.
- The language list changes the page in place, so typed text stays. The website keeps that choice too (before, it went back to its own).
- While the form is on its way: a turning ring and "Signing in…" or "Creating account…"; it cannot be sent twice.
- Light, Midnight Blue and Emerald follow the choice made on the website. The navy part is the same in all three.

## Phones: "Style 03" (2026-12-25)

After the owner's written brief. The reference pictures it names did not arrive with it, so colours and sizes come from its text. **State: on 3010 since 2026-12-25 21:48 (owner asked), seen there as a guest; committed, not pushed.**

- Up to 760 px width: brand and language, the way back, then a card of frosted glass with candles and a soft teal light behind it. Order inside: heading, fields, main button, "or", Google, other links. From 761 px the two parts beside each other stay as they were.
- Themes: the page reads the website's own choice (cookie `atc_theme`) on the server and writes it as `data-theme` on `<html>`, so the first picture is right already. The phone block in `authPages.ts` only gives other values to the variables that exist (`--panel`, `--text`, `--accent`, ...).
  Light and Midnight Blue have the colours of the brief, Emerald keeps its green in the same layout. The website has no choice "System"; without a choice it is light, as on the website.
- Google's button is white in every theme, also on desktop in the dark ones (before: black there). It is Google's own button: 40 px high, corners 4 px; that cannot be changed.
- Candles: `public/art/auth-candles.svg` (2 KB, made by `tools/auth-art.mjs`) is a mask, each theme gives it its colour.
- Phone sizes: brand 22 (20 up to 345 px), logo 36 (32), heading 26 (Khmer 24; 21 up to 345 px), text below it 14, labels 14, fields and buttons 16 and 48 high, small text 13, card 20 inside and round 20, page 16 at the sides. Screen edges and the notch are respected (`viewport-fit=cover` and `env(safe-area-inset-*)`).
- Contrast, measured from the pixels at 320, 390, 430 and 760 px: all texts at least 4.5 to 1; the green part of the name 3.5 to 1 in light (large bold text needs 3).
  The border of the fields has the colour of the brief: 1.4 to 1 in light, 2.3 to 1 in Midnight Blue, under the 3 to 1 of WCAG 1.4.11. With "more contrast" on the device it is stronger. Owner may choose a darker one.
- Movement: the card fades in within 180 ms; nothing with "reduce motion". A page transition of the browser (`@view-transition`) was tried and taken out: it left an error in the console on the way to the website, which does not take part in it.

| Check (production build of a copy; SIMULATED Google, invented people) | Result |
|---|---|
| `test:auth-ui` (two new tests: themes, keyboard; more widths) | 13/13 |
| `test:google-ui`, `test:google` | 9/9, 16/16 |
| `test:ui`, `test:api`, `test:account-ui`, `test:accounts-ui` | 29/29, 50/50, 20/20, 15/15 |
| `test:pnl-ui`, `test:brokers-ui`, `test:academy-ui`, `test:mt5` (build before the last change of two colours of the name) | 9/9, 12/12, 11 and 1 skipped, 29 + 27 |
| tsc and unit tests in the project folder | PASS, 288/288 |
| 320, 360, 375, 390, 393, 414, 430, 440, 768, 1024 px and more, English and Khmer | PASS (headless Chrome) |
| 72 desktop and tablet pictures before and after, pixel by pixel | only Google's button in the dark themes differs (and 11 pixels of the artwork in two pictures by 1 of 255) |
| Midnight Blue, a reload and the way to the other page, picture by picture | no light picture |
| Firefox 153, headless: five views, messages, eye, language | PASS |
| Safari, physical iPhone, Android and iPad, a real password manager, a screen reader | NOT TESTED |

Seen on the way, not changed: the **website itself** shows one light picture before a dark theme when it is loaded (`App.tsx` starts with "light"). One comes there after signing out.
Pictures: `docs/screenshots/auth-phone/` (Google's real button, nobody signed in).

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
