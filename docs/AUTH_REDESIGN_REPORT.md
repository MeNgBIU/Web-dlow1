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

- Up to 760 px width: one row with the arrow back, brand and language (since 22:17, below; before, the way back was a line of words of its own), then a card of frosted glass with candles and a soft teal light behind it. Order inside: heading, fields, main button, "or", Google, other links. From 761 px the two parts beside each other stay as they were.
- Themes: the page reads the website's own choice (cookie `atc_theme`) on the server and writes it as `data-theme` on `<html>`, so the first picture is right already. The phone block in `authPages.ts` only gives other values to the variables that exist (`--panel`, `--text`, `--accent`, ...).
  Light and Midnight Blue have the colours of the brief, Emerald keeps its green in the same layout. The website has no choice "System"; without a choice it is light, as on the website.
- Google's button is white in every theme, also on desktop in the dark ones (before: black there). It is Google's own button: 40 px high, corners 4 px; that cannot be changed.
- Candles: `public/art/auth-candles.svg` (2 KB, made by `tools/auth-art.mjs`) is a mask, each theme gives it its colour.
- Phone sizes: brand 22 (20 up to 359 px), logo 36 (32), heading 26 (Khmer 24; 21 up to 345 px), text below it 14, labels 14, fields and buttons 16 and 48 high, small text 13, card 20 inside and round 20, page 16 at the sides. Screen edges and the notch are respected (`viewport-fit=cover` and `env(safe-area-inset-*)`).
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

## Phones: the arrow in the header (2026-12-25 22:17)

Owner's brief "Mobile Authentication Header Refinement". The reference picture named in it did not arrive; sizes and colours come from its text. **State: on 3010 since 2026-12-25 22:24 (owner asked), seen there as a guest; committed.**

- The line "Back to the website" is gone up to 760 px. In its place an arrow before the logo: [arrow] [logo] [Dlowfinancial] [language], all in one row and centred. The form begins 44 px higher.
- Circle 36 px, target for the thumb 44 x 44, icon 20. The circle begins at the edge of the form; the space from circle to logo is the same as from logo to name (10, narrow phones 8).
- It is a normal link to the same address as before (`return_to`, checked by the server), never a step back in the browser. Without scripts it works too. Its name for screen readers is "Back to the website" / "ត្រឡប់ទៅគេហទំព័រ".
- Colours from the variables of the theme: light `--accent` 14 % on the page with `--text` (11.3 to 1), Midnight Blue `--soft` with white (11.9 to 1), Emerald `--soft` (13.5 to 1).
- The link is written twice in the page, once for phones (`.home`) and once for wider screens (`.back`); only one is ever displayed. So the order for the keyboard and a screen reader is right in both.
- The row needs 382 px at full size. Below that the language button gives way, not the brand: up to 381 px it stands closer together with a globe of 16 px; up to 359 px the brand has its small size (20, logo 32; before: up to 345 px); up to 339 px the globe is left out, the word and the small arrow stay.
- "Connect your Google account" has the same frame, so it has the arrow too. From 761 px nothing changed. A phone on its side is wider than 760 px and keeps the words.

| Check (production build of a copy; SIMULATED Google, invented people) | Result |
|---|---|
| `test:auth-ui` (two new tests: every width from 320 to 440 in both languages; touch, keyboard and destination of the arrow) | 15/15 |
| `test:google-ui`, `test:google`, `test:ui`, `test:api`, `test:account-ui`, `test:mt5` | 9/9, 16/16, 29/29, 50/50, 20/20, 29 + 27 |
| tsc, unit tests | PASS, 288/288 |
| 156 phone views (both pages, both languages, three themes, 13 widths from 320 to 760) | one row, nothing cut off or too wide |
| 96 desktop and tablet pictures before and after (761 px and more), pixel by pixel | 96 identical |
| Fonts that never arrive, 320 to 440 px | nothing overlaps, no sideways movement |
| Firefox, headless, sign-in page at 500 px | header right (seen) |
| Safari on iPhone and iPad, Chrome on an Android phone, a screen reader | NOT TESTED (Android: only Chrome on the PC with a phone's size and touch) |
| accounts-ui, pnl-ui, brokers-ui, academy-ui, market-ui, desk-ui, indicators-ui, chart, econ-ui, test:market | NOT RUN (nothing they cover was changed) |

Pictures before and after: `docs/screenshots/auth-header/` (Google's button there is a labelled stand-in). The pictures in `auth-phone/` show the header before this change.

## Phones: the sign-in card in the middle (2026-12-25 23:20)

Owner's brief "Mobile Login Form, Responsive Vertical Alignment". The approved mockup named in it did not arrive; the position comes from its text. **State: committed, not on 3010.**

- Up to 760 px the card of the sign-in page stands in the middle of the space between the header and the bottom of the visible screen. "Connect your Google account" follows the same rule.
- How: the second row of the grid of `main` is `1fr` inside `min-height:100dvh`, and the card is centred in it. No place or height of a screen is written down. `--gap` (8 px) is the least space above and below; the parts of the screen that belong to the phone come on top.
- Without enough room the row grows with the card: it starts right below the header and the page scrolls. The space below the card at the end of the page is 8 px now (before 24), so signing in fits a window of 390 x 664 (an iPhone with the bars of Safari) without scrolling.
- **The register card stands in the middle too** (owner, 2026-12-25 23:22: "put it in the middle", from two pictures, `docs/screenshots/auth-centering/register-430-choice.jpg`; until then it stood at most 32 px below the header). Its least space above and below is the one of the section below, 24 to 32 px on ordinary phones,
  21 at 320 x 568, 16 with the phone on its side; there it starts below the header and the page scrolls. Above and below, English: 40 at 390 x 844, 44 at 393 x 852, 95 at 430 x 932; Khmer 42, 46, 86. **State of this step (23:31): committed, not on 3010.**
  Tests of this step on a copy of `5e64025` plus the two program files (SIMULATED): tsc, build PASS; unit 288/288, auth-ui 17/17, google-ui 9/9 (alone, three times; 8/9 once beside four other suites, because one test has only 900 ms to look at the page before it moves on), google 16/16, ui 29/29, api 50/50, account-ui 20/20, mt5 29 + 27; beside the other open work of the folder: unit 294/294, api 58/58 and the others with the same numbers. 96 desktop and tablet pictures identical, 144 phone views and 120 fields with a lower window without a fault. NOT TESTED: Safari, physical phones, a real phone keyboard.
- The candles behind the page cannot be taller than the page any more (`max-height:100%`): with a phone on its side they made it about 10 px longer than the form.

| Window | Above the card, before | Above and below, now (English; Khmer) |
|---|---|---|
| 320 x 568 | 8, scrolls 110 | 8, scrolls 94 (Khmer 155) |
| 375 x 667 | 8, scrolls 11 | 10.5; 12 |
| 390 x 844 | 8, below 190 | 99; 100.5 |
| 393 x 852 | 8, below 198 | 103; 104.5 |
| 430 x 932 | 8, below 299 | 153.5; 144.5 |

| Check (SIMULATED Google, invented people) | Result |
|---|---|
| `test:auth-ui` on a production build of a copy; new test: ten windows, English light, Khmer Midnight Blue, English Emerald, with messages, with a notch | 17/17 |
| `test:google-ui`, `test:ui`, `test:api`, `test:account-ui`, `test:mt5` | 9/9, 29/29, 58/58, 20/20, 29 + 27 |
| `test:google` | first run, beside three other suites: 15/16, one connection of the test was cut (`ECONNRESET`) in "an admin never comes in through Google"; then alone, twice: 16/16 |
| tsc, unit tests, copy and project folder | PASS, 294/294 |
| 96 pictures of both pages from 761 px (eight sizes, both languages, three themes), before and after | 96 identical |
| 144 phone views: header in its place, card and texts as big as before, nothing sideways | 144 of 144 |
| Every field with the window made lower by about a keyboard's height, the five phones, both pages and languages, light and Midnight Blue | 120 of 120 in view; every button and link can be reached; the card is back in the middle afterwards |
| Safari on an iPhone and iPad, a real keyboard on a phone, Chrome on an Android phone | NOT TESTED |
| accounts-ui, pnl-ui, brokers-ui, academy-ui, market-ui, desk-ui, indicators-ui, chart, econ-ui, test:market | NOT RUN (nothing they cover was changed) |

Pictures before and after: `docs/screenshots/auth-centering/` (Google's button there is a labelled stand-in; "Before" is what 3010 shows).

## Phones: the space around Create an account (2026-12-25 23:15)

**Since 23:31 these numbers are the least space: with more room the card stands in the middle (section above).**

Owner's brief "Mobile Create Account, Responsive Layout Refinement". The approved picture named in it did not arrive; the numbers come from its text. **State: committed, not on 3010.**

- Register page only, up to 760 px. Before, the card began 8 px below the header. Now `clamp(16px, 3.7svh, 32px)`: 24.7 at 375 x 667, 31.2 at 390 x 844, 31.5 at 393 x 852, 32 at 430 x 932 and 440 x 956, 21 at 320 x 568, 16 in a low window (phone on its side).
- Below the card there is never less than that, at least 24, and the line at the bottom of an iPhone comes on top. Until 23:31 the rest of the height of tall screens stayed below the card; now it is shared equally above and below. At the end of a page that scrolls, the space below is the same least space (21 at 320 x 568, 16 with the phone on its side).
- `svh` is the height with the bars of the browser in view, so nothing moves when they slide away. A browser without it gets 24.
- The header, the size of the card, fields, button and texts are as before. The sign-in page and "Connect your Google account" kept 8 px at that time (now centred, section above), so the card stands 13 to 24 px lower on the register page.
- `main` has the class `new` on the register page; it has rules only in the phone block.

| Check (SIMULATED Google, invented people) | Result |
|---|---|
| `test:auth-ui` on a production build of a copy (one new test: 12 windows, both languages, light and Midnight Blue, a notch) | 16/16 |
| `test:google-ui`, `test:google`, `test:ui`, `test:api`, `test:account-ui`, `test:mt5` | 9/9, 16/16, 29/29, 58/58, 20/20, 29 + 27 |
| tsc, unit tests, copy and project folder | PASS, 294/294 |
| 144 pictures before and after: both pages at ten sizes from 761 px, sign-in on four phone sizes; both languages, three themes | 144 identical |
| 140 windows from 320 to 760 px wide and 320 to 844 high | nothing sideways, the end can be reached |
| Every field with the window made lower by about a keyboard's height, six phones, both languages | name, field and message in view |
| Safari on an iPhone and iPad, a real keyboard on a phone, Chrome on an Android phone | NOT TESTED |
| accounts-ui, pnl-ui, brokers-ui, academy-ui, market-ui, desk-ui, indicators-ui, chart, econ-ui, test:market | NOT RUN (nothing they cover was changed) |

The 144 pictures, the 140 windows and the keyboard were checked with the page's code served by a small helper, not by the production build.
Pictures before and after: `docs/screenshots/auth-spacing/` (Google's button there is a labelled stand-in). The four sheets show the state of 23:15; on tall phones the card stands lower now, see `docs/screenshots/auth-centering/register-light.jpg` and `register-dark-khmer.jpg`.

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
