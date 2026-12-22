# My account redesign and profile pictures (2026-12-22)

The page `/account`, after the owner's picture (`docs/screenshots/account-redesign/reference.webp`; both side by side: `reference-and-result.webp`).
**State: on 3010 since 2026-12-22 23:48 (owner asked), committed 2026-12-23 (owner asked).** It changed the database (version 8 to 9, one new table).

## What the page has now

| Part | Now |
|---|---|
| Frame | The usual sidebar and header. Before, `/account` was a separate small page. No entry of the menu is marked, also not "MT5 accounts" |
| Overview | Picture 84 px with a camera button 32 px, "Change photo", name, real role, shortened address, whether the address is confirmed. "Admin dashboard" only for administrators |
| Profile picture | 16 ready ones, own photo, remove. A small window beside the picture; on a phone a sheet from below |
| Profile details | Name with "Save changes", the address read-only |
| Password & security | The website password with show and hide. It has nothing to do with the MT5 investor password, and says so |
| MT5 accounts | Every linked account: broker, server, masked number, REAL or DEMO, currency, state, last sync (UTC+7). Buttons to the MT5 accounts and the P&L calendar |
| Sessions | The real number of open sessions, "Sign out", and "Sign out everywhere" when there is more than one |

English and Khmer, all three themes. Everything the earlier page could do is still there, "Send verification link" included (only where mail is set up).

## Behaviour worth knowing

- **Nothing is stored before the person confirms.** A ready picture needs "Done", a photo needs "Save photo". Cancel, Escape and a press beside the window change nothing.
- The new picture is in the header, the "More" list, Settings and My account at once, without loading the page again. One part draws it everywhere: `components/Avatar.tsx`.
- The photo is cropped in the browser (drag, wheel, two fingers, arrow keys, slider); 512 px are sent and the server makes 256 x 256 WebP of it.
- A failed upload keeps the picture of before and says so. "Save photo" can be pressed again.
- My account and the other pages change without loading the website again; back and forward work.
- States of MT5 accounts: Synced green; Connecting and Synchronizing blue; Reconnect required and Sync failed red; Disconnected and Offline grey. Never green while the website does not answer.
- After changing the website password every other browser has to sign in again, as before.
- There is no separate profile menu in the header; the picture there opens My account, as before.

## Where a picture is stored

In the database, table `user_avatars` (migration 9, one new table, no other table touched): one row for each person who chose something, either the name of a ready picture or the
photo itself (some kilobytes). Nobody has a row at first; without one it is the first letter of the name. Reasons for the database and not a folder: a new photo replaces the old one
in a single step, no file is left behind, and every backup of the database has the pictures. No paid storage. The 12 drawn pictures are own drawings in `public/avatars/` (5.9 KB together,
made by `tools/avatars/make.mjs`); the other four are the person's letter in four colours.

## API

| Address | What |
|---|---|
| `GET /api/account` | Name, address, role, picture, address confirmed, number of sessions |
| `POST /api/account` | `{do: "name"}`, `{do: "password"}`, `{do: "verify-mail"}` |
| `GET /api/account/avatar?v=` | The own photo |
| `POST /api/account/avatar` | A new photo (the file itself) |
| `PUT /api/account/avatar` | A ready picture |
| `DELETE /api/account/avatar` | Back to the letter |

The forms `POST /account/profile`, `/account/password` and `/account/resend` are gone; these addresses replace them. Register, sign in, sign out, reset and confirm are unchanged.

## Protection

Details in `SECURITY_REPORT.md`, "Profile pictures". In short: only the person of the session, never an id from the request; same origin; JPG, PNG and WebP by content and not by name;
5 MB counted while it arrives; at most 50 megapixels; the file is decoded and written anew, so EXIF, GPS and anything hidden behind it are gone; 20 photos in 10 minutes; a photo opens only for its owner.
Found by the tests and fixed: after a refused upload of unknown length the next request on the same connection waited 5 seconds and broke. The server now closes that connection.

## Files

| File | What |
|---|---|
| `components/{MyAccount,Avatar,AvatarPicker,AvatarCrop}.tsx` (new) | page, shared picture, list, crop |
| `app/account/page.tsx`, `app/account.css`, `app/api/account/{route.ts,avatar/route.ts}` (new) | page, looks (names start with `ac-`), API |
| `lib/avatars.ts`, `lib/server/avatars.ts`, `public/avatars/`, `tools/avatars/make.mjs` (new) | rules, storage, drawings |
| `app/account/[...view]/route.ts` | was `[[...view]]`; without the old profile page |
| `components/{App,Preferences}.tsx`, `app/layout.tsx`, `lib/{data,status}.ts`, `lib/server/{accounts,db}.ts` | the address `/account` in the app, the picture in header, menu and Settings, migration 9 |
| `tests/{avatars.unit.test.ts,account.test.mjs,account-ui.test.mjs}` (new) | tests; script `test:account-ui` |
| `tests/{accounts,ui}.test.mjs`, `tests/{academy,drawing-store}.unit.test.ts`, `package.json` | adapted to the new page and version 9 |

No new package: `sharp` comes with Next.js as its optional package. An installation without it refuses uploads and keeps the ready pictures.
Not touched: Dashboard, chart, market data, drawing, indicators, Bar Replay, news, calendars, P&L, Academy, Brokers, referral links, MT5 sign-in, sync, connector, VPS.

## Tests (on copies without `data/` and `.env.local`, invented accounts)

| Check | Result |
|---|---|
| Type check, production build | PASS |
| `npm test` | 232/232 (9 new: `avatars.unit.test.ts`) |
| `npm run test:api` | 50/50 (11 new: `account.test.mjs`) |
| `npm run test:account-ui` (new) | 20/20: administrator and user, ready pictures, keyboard, JPG, PNG, WebP, crop, dropped file, refused files, failed and slow upload, remove, other browser, sign out and in, name, password, MT5 and P&L links, back and forward, states, sessions, phone, reduced motion; seven widths in two languages and three themes (contrast, nothing outside, 44 px on phones) |
| `npm run test:ui` | 28/28 |
| `npm run test:mt5` | 29/29 connector, 27/27 website and VPS scripts, SIMULATED |
| `test:brokers-ui`, `test:accounts-ui`, `test:econ-ui`, `test:academy-ui` | 12/12, 15/15, 7/7, 11/11 (pictures skipped) |
| `test:pnl-ui` | 8/9 while other suites ran, then 9/9 twice alone. "The history of a day" reads a number before it has arrived; not caused by this work, not changed |
| `test:market-ui`, `test:chart`, `test:market` | 43/43, 18/18, 24/24 bridge and 21/21 server, FIXTURE |

`test:ui` and the suites in the row of `test:brokers-ui`, and `test:pnl-ui`, ran before one last change in the answer to a too large upload (`app/api/account/avatar/route.ts`); the others ran after it.
Before the commit all of these except the three chart suites ran again on exactly the files of `8d1c948` with this work: everything PASS, `test:ui` 28/28 and `test:pnl-ui` 9/9 included.
An account without an address (test sign-in) was tried by hand: the page and a ready picture work. The program of the last commit opens a database of version 9 without a problem.
No linter in the project. Website 3010 was asked every five seconds during most of these runs; every answer was 200, the slowest took 0.07 seconds.

## Pictures

`docs/screenshots/account-redesign/`: `admin-desktop`, `user-desktop`, `avatar-popover`, `crop-and-preview`, `saved-photo`, `refused-file`, `mt5-states`, `khmer-desktop`,
`dark-desktop`, `dark-khmer-list`, `phone`, `phone-sheet`, `phone-crop`. The people and accounts in them are invented; the "photo" is a drawing.

## Limits

- NOT TESTED: a physical phone, Safari, Firefox; a photo from a real camera; a real MT5 account on this page; a signed-in person on 3010 (seen there as a guest only).
- iPhone photos in HEIC are not accepted by the website. Whether Safari turns them into JPG by itself when choosing is NOT TESTED.
- An animated picture becomes a still one.
- The limits on how often are kept in memory; a restart clears them.
- "Sessions" is a number only. The website does not store which device or browser a session belongs to, so none is named.
- `/account` has the headers of the other app pages now; the earlier small page sent a Content-Security-Policy, the app pages send none (known gap, `SECURITY_REPORT.md`). Sign-in, register and reset still send it.
- For 3010: the first start with this build changes the database to version 9. Make the backup before. The program of before still works with it, without pictures.
