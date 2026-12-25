# Handover

Start here. Newest entry first. Keep entries short; details belong in the other documents.
The whole project on one page: `PROJECT_HANDOVER.md`. Open work: `NEXT_TASKS.md`.

## 2026-12-25 23:31: The register card in the middle too (owner: "put it in the middle")

**Committed with this entry, not on 3010.** On top of `5e64025`. Run once more on exactly these files before the push: tsc, build PASS; unit 288/288, auth-ui 17/17, google-ui 9/9, google 16/16. Details: `AUTH_REDESIGN_REPORT.md`, "Phones: the sign-in card in the middle".
- Up to 760 px the card of Create an account stands in the middle like the sign-in card; 24 to 32 px (less on low windows) is now its least space above and below. Desktop and tablet: 96 of 96 pictures identical.
- Files: `lib/server/authPages.ts` (one CSS rule shorter, its comment), `tests/auth-ui.test.mjs` (limits of the register test; the test of the middle covers both pages), pictures in `docs/screenshots/auth-centering/`, notes.
- Tests on a copy of `5e64025` plus these two files (SIMULATED): tsc, build PASS; unit 288/288, auth-ui 17/17, google-ui 9/9 (alone, three times; 8/9 once beside four other suites, because one test has only 900 ms to look at the page before it moves on), google 16/16, ui 29/29, api 50/50, account-ui 20/20, mt5 29 + 27. Beside the other open work: unit 294/294, api 58/58 and the others with the same numbers. In the folder: tsc PASS, unit 294/294. NOT RUN: accounts-ui, pnl-ui, brokers-ui, academy-ui, market-ui, desk-ui, indicators-ui, chart, econ-ui, test:market. NOT TESTED: Safari, physical phones, a real phone keyboard.
- Codex review prompt: review this step (the two files against `5e64025`) with `AGENTS.md`. Look for: a phone window up to 760 px where a card is under the header, the spaces differ although there is room, or the end cannot be reached; any change from 761 px. Report findings with file and line; do not edit.

## 2026-12-25 23:25: Arrow, sign-in card and space around Create an account committed, branch pushed (owner asked)

- One commit (`5e64025`) for the three parts below (22:17, 23:15, 23:20), because they are the same lines of `lib/server/authPages.ts`. The branch `ict-liquidity-fvg` goes to GitHub together with the entry above, so "not pushed" in older lines about this branch is out of date.
- Tested without other open work, on a copy of `fd624a2` plus the two program files (SIMULATED): tsc, build PASS; unit 288/288, auth-ui 17/17, google-ui 9/9, google 16/16, ui 29/29, api 50/50, account-ui 20/20, mt5 29 + 27. The numbers 294 and 58 below were counted with other open work in the copy.
- On 3010 is only the arrow. The two others wait for the owner.

## 2026-12-25 23:20: Sign-in card in the middle on phones (owner's brief, "Start implementation now")

**Not on 3010. Committed (above).** On top of the arrow and the space around Create an account. What, why, numbers and all results: `AUTH_REDESIGN_REPORT.md`, "Phones: the sign-in card in the middle".
- Up to 760 px the sign-in card stands in the middle between header and bottom of the visible screen; with little room it starts below the header and the page scrolls. Register page: numbers of 23:15 kept. Desktop and tablet: 96 of 96 pictures identical.
- Files: `lib/server/authPages.ts` (CSS of the phone block only), `tests/auth-ui.test.mjs` (one new test, one changed line), `docs/screenshots/auth-centering/`, notes. Accounts, Google, sessions, database, API and MT5: no line changed.
- Tests on a copy (SIMULATED): tsc, build PASS; unit 294/294, auth-ui 17/17 (one new), google-ui 9/9, google 16/16 (see the note), ui 29/29, api 58/58, account-ui 20/20, mt5 29 + 27. Note: `test:google` lost one connection (`ECONNRESET`) in its first run beside three other suites; alone it passed twice. In the folder: tsc PASS, unit 294/294. NOT RUN: accounts-ui, pnl-ui, brokers-ui, academy-ui, market-ui, desk-ui, indicators-ui, chart, econ-ui, test:market.
- NOT TESTED: Safari, physical phones, a real phone keyboard. The mockup named in the brief did not arrive.
- Decided by the owner: the register card in the middle too (entry of 23:31).
- For 3010: build from the commit, not from the folder, as long as the folder has other open work.
- Codex review prompt: review the centring of the sign-in card (the files above) against `AGENTS.md` and `AUTH_REDESIGN_REPORT.md`, "Phones: the sign-in card in the middle". Look for: a phone window where the card is under the header, the spaces differ although there is room,
  or the end of the page cannot be reached; a jump of the card while the bars of the browser come and go; any change on the register page's 24 to 32 px or from 761 px. Report findings with file and line; do not edit.

## 2026-12-25 23:15: Space around Create an account on phones (owner's brief, "Start implementation now")

**Not on 3010. Committed (above).** On top of the arrow below. What, why, numbers and all results: `AUTH_REDESIGN_REPORT.md`, "Phones: the space around Create an account".
- Register page up to 760 px: 24 to 32 px between header and card on ordinary phones (before: 8), less on low windows, at least as much below the card. Sign-in page, desktop and tablet: 144 of 144 pictures identical.
- Files: `lib/server/authPages.ts` (a class on `main`, one CSS rule), `tests/auth-ui.test.mjs` (one new test, one changed line), `docs/screenshots/auth-spacing/`, notes. Accounts, Google, API, database and MT5: no line changed.
- Tests on a copy (SIMULATED): build, tsc PASS; unit 294/294, auth-ui 16/16, google-ui 9/9, google 16/16, ui 29/29, api 58/58, account-ui 20/20, mt5 29 + 27. In the folder: tsc PASS, unit 294/294. NOT RUN: accounts-ui, pnl-ui, brokers-ui, academy-ui, market-ui, desk-ui, indicators-ui, chart, econ-ui, test:market.
- NOT TESTED: Safari, physical phones, a real phone keyboard. The approved picture named in the brief did not arrive.
- The sign-in card is in the middle since 23:20, this card since 23:31 (above); the 24 to 32 px are its least space now.
- Codex review prompt: review the space around the card of the register page (the files above) against `AGENTS.md` and `AUTH_REDESIGN_REPORT.md`, "Phones: the space around Create an account". Look for: a phone size where the space is less than 24 px (21 at 320 x 568, 16 on its side) or the end of the page cannot be reached; any change on the sign-in page, on "Connect your Google account" or from 761 px.

## 2026-12-25 22:24: The arrow in the phone header is on 3010 (owner asked)

- Build `Mwf_aNsfuvc1MNuYrYt_Y`, made outside the folder from the files of the folder, market data port 3020; `test:auth-ui` 15/15 on exactly this build. Browser files of all other pages are those of the build before.
- Only 3010 restarted (away 6.7 s), 3020 kept running (same process), no MT5 session was open. Backup `backups/angkor-backup-2026-12-25_222405-732` checked, undamaged; counts of the 30 tables unchanged, database 10, PILOT.
- Seen on 3010 as a guest, no form was sent: 72 pictures of both pages (320 to 1440 px, both languages, three themes) equal the tested build. Two of them first differed by at most 2 of 255 from the older reference pictures; against fresh pictures of the tested build they are equal too.
  Google's real button below the main button in four views; the arrow by touch goes to the page the person came from; nine other pages without an error; chart with candles; the private phone address answers with the arrow in the page (200).
- Way back: stop the 3010 window, put `backups/build-before-header-arrow-cXOo3III50-nDVqVWI47u` in place of `.next` (its `sharp` link already leads to this folder), run the task "Dlowfinancial pilot". The data needs no change. NOT TESTED.
- Against the rule in `CLAUDE.md`: the test copies of 22:17 were built for port 3020, not `ATC_MARKET_PORT=3121`, so their pages could have read from the real price server. No sign of harm: same process, health ok. Next time build test copies with 3121.
- NOT TESTED: signing in or registering on 3010 with this build, Safari, physical phones and tablets.

## 2026-12-25 22:17: Arrow in the phone header of the sign-in and register pages (owner's brief, "Start implementation now")

**On 3010 since 22:24 (above), committed (above).** On top of `fd624a2`. What, why, sizes and all results: `AUTH_REDESIGN_REPORT.md`, "Phones: the arrow in the header".
- Up to 760 px the line "Back to the website" is replaced by a round arrow before the logo; same destination. The form begins 44 px higher. Desktop and tablet: 96 of 96 pictures identical. Accounts, sessions, words, script of the page and database: no line changed.
- Files: `lib/server/authPages.ts`, `tests/auth-ui.test.mjs`, `docs/screenshots/auth-header/`, notes.
- Tests on a copy (SIMULATED, FIXTURE): build, tsc PASS; unit 288/288, auth-ui 15/15, google-ui 9/9, google 16/16, ui 29/29, api 50/50, account-ui 20/20, mt5 29 + 27. NOT RUN: accounts-ui, pnl-ui, brokers-ui, academy-ui, market-ui, desk-ui, indicators-ui, chart, econ-ui, test:market.
- NOT TESTED: Safari, physical phones and tablets, a screen reader. The reference picture named in the brief did not arrive.
- For a copy of the project: leave out only the top folder `data`; some packages in `node_modules` have a folder of that name too, and the build stops without it.
- Codex review prompt: review the arrow in the phone header (the files above) against `AGENTS.md` and `AUTH_REDESIGN_REPORT.md`, "Phones: the arrow in the header". Look for: a width up to 760 px where arrow, name and language touch or wrap; a width where both ways back or none are displayed;
  a destination that differs from the link before or can leave this website; anything from 761 px that changed.

## 2026-12-25 21:48: The phone design is on 3010 (owner asked: "Put it on 3010")

- Committed afterwards, when the owner asked for it: the button language `df2bf80`, then the phone design on its own, with this entry. Not pushed. In the folder after both: tsc PASS, unit 288/288.
- Build `cXOo3III50-nDVqVWI47u`, made outside the folder from the files of the folder, for the market data port 3020. Its code equals the tested build; only the build ID, the keys Next makes for itself and that port differ. Browser files of all other pages are those of the build before.
- Only 3010 restarted (21:48, away 4.2 s), 3020 kept running, no MT5 session was open. Backup `backups/angkor-backup-2026-12-25_214807-516` undamaged; counts of the 30 tables unchanged, database 10, PILOT.
- Seen on 3010 as a guest, no form was sent: 72 phone pictures equal the tested ones (0 px different); Google's real button below the main button in both languages, light and dark, without an error; messages and eyes; the theme chosen on the website reaches the page and stays after a refresh;
  nine other pages without an error; chart with its candles; the private phone address answers with the new page (200).
- Found and put right: `.next/node_modules/sharp-...` of the build before was a link into the temporary folder of another session. New profile photos would have failed once that folder was cleaned. The link of the live build now leads to `node_modules/sharp` of this folder. After every build made elsewhere: copy `.next` without its links and make this one again.
- Way back: stop the 3010 window, put `backups/build-before-phone-design-LjoX5bKEVZ3VUqCU8s4gw` in place of `.next`, make its `sharp` link again (it still leads to the temporary folder), run the task "Dlowfinancial pilot". The data needs no change. NOT TESTED.
- NOT TESTED: signing in or registering on 3010 with this build, uploading a photo there (the photo tool itself was started through the link: works), Safari, physical phones and tablets.

## 2026-12-25 21:25: Phone design "Style 03" of the sign-in and register pages (owner's brief, "Start implementation now")

**On 3010 since 21:48, committed (above), not pushed.** On top of the button language of 21:09 below (`df2bf80`), in the same two files. What, why, sizes, contrast and all results: `AUTH_REDESIGN_REPORT.md`, "Phones".
- Up to 760 px: glass card, candles and teal light, in the colours of the website's theme from the first picture on. Google's button white in every theme. Desktop and tablet as before. Accounts, sessions, roles, letters, access codes, MT5 and database: no line changed.
- Files: `lib/server/authPages.ts`, `lib/server/html.ts` (`data-theme`, colour of the browser's bar, safe areas), `tools/auth-art.mjs`, new `public/art/auth-candles.svg`, `tests/auth-ui.test.mjs`, `tests/google-ui.test.mjs`, `docs/screenshots/auth-phone/`, notes.
- Tests on a copy (SIMULATED, FIXTURE): build, tsc PASS; unit 288/288, auth-ui 13/13, google-ui 9/9, google 16/16, ui 29/29, api 50/50, account-ui 20/20, accounts-ui 15/15, pnl-ui 9/9, brokers-ui 12/12, academy-ui 11 and 1 skipped, mt5 29 + 27. NOT RUN: market-ui, desk-ui, indicators-ui, chart, econ-ui, test:market.
- NOT TESTED: Safari, physical phones and tablets, a password manager, a screen reader.
- For the owner to decide: the pictures named in the brief did not arrive; the border of the fields in the brief's colour is faint (1.4 to 1); the website itself shows one light picture before a dark theme.
- Codex review prompt: review the phone design (the files above) against `AGENTS.md` and `AUTH_REDESIGN_REPORT.md`, "Phones". Look for: a size or place that differs between the themes; anything above 760 px that changed besides Google's button;
  a theme that is wrong in the first picture; a field, message or button that a phone's keyboard, notch or narrow Khmer text hides; a value of the cookie `atc_theme` that gets into the page.

## 2026-12-25 21:09: Google's button in the language of the page (owner: "Yes, fix it"), on 3010

**On 3010 since 21:09, committed `df2bf80`, not pushed.** On top of `ad080d4`.
- Cause: Google takes the words of the button from the address of its script (`hl`), and the page did not give it. Now it does, and loads the script again when the language is changed on the page. Typed text stays. `GOOGLE_SIGN_IN.md`, "Language of the button".
- Files: `lib/server/authPages.ts`, `tests/google-ui.test.mjs` (the stand-in for Google now behaves like the real one here; one new test). Browser files of all other pages are byte for byte the same as before.
- Tests on a copy (SIMULATED, FIXTURE): tsc, build PASS; unit 288/288, google 16/16, google-ui 9/9, auth-ui 11/11, api 50/50, ui 29/29, account-ui 20/20, accounts-ui 15/15, brokers-ui 12/12, academy-ui 11 and 1 skipped, mt5 29 + 27.
  pnl-ui: 8/9 twice, then 9/9 twice with the same code, and 9/9 twice with the code before it: "every width" is unsteady (tabs of exactly 40 px against a limit of 40).
- 3010: build `LjoX5bKEVZ3VUqCU8s4gw`, away 20.1 s, 3020 kept running, no MT5 session was open. Backup `backups/angkor-backup-2026-12-25_210832-091` undamaged, counts unchanged by the restart, database 10, PILOT.
- Seen on 3010 with Google's real button: English and Khmer right, also after five changes and two quick ones. At 20:50 somebody registered there with a real Google account: normal user, address confirmed, picture taken over.
- Way back: `backups/build-before-google-language-rXHc-lvRs9zteWGTZGbab` in place of `.next`. NOT TESTED.
- NOT TESTED: a real Google sign-in after the language was changed on the page, coming back with the same real account, physical phones, Safari, Firefox.

## 2026-12-25 20:45: Sign in with Google is on 3010 (owner asked: "put Google login on 3010")

- Build `rXHc-lvRs9zteWGTZGbab`, made outside the folder from the program files of `ad080d4`. Only 3010 restarted (away 9.2 s), 3020 kept running, no MT5 session was open. Backup `backups/angkor-backup-2026-12-25_204453-879` undamaged.
- Database 9 to 10: two new empty tables, the counts of the 28 others unchanged. PILOT, private network only.
- Before it, on a copy of the same files (SIMULATED, FIXTURE): build PASS; unit 288/288, google 16/16, google-ui 8/8, auth-ui 11/11, api 50/50, ui 29/29, account-ui 20/20, accounts-ui 15/15, pnl-ui 9/9, brokers-ui 12/12, academy-ui 11 and 1 skipped, mt5 29 + 27.
- Seen on 3010 as a guest: the real button on both pages without an error in the console, none on the admin page, the chart with its prices, the private phone address answers with the button in the page.
- On the English pages Google's button had Khmer words: corrected at 21:09 (above).
- Way back: stop the 3010 window, put `backups/build-before-google-OZNQ0Zkv_6kg6Avp6fye6` in place of `.next`, run the task "Dlowfinancial pilot". The database can stay at 10. NOT TESTED. Only the button off: `node scripts/mt5-pilot.mjs google off`, then restart 3010.
- PENDING (owner): a sign-in with a real Google account. NOT TESTED: signing in on 3010, physical phones, Safari, Firefox.

## 2026-12-25 20:25: Sign in with Google (owner's brief, "Start implementation now")

**Committed `ad080d4`, on 3010 since 20:45 (above).** On top of `0289a85` and of the uncommitted sign-in pages of 2026-12-23 11:15 below, which it extends. Rules, dangers and the owner's steps in Google Cloud: `GOOGLE_SIGN_IN.md`; in Khmer: `OWNER_GUIDE-KH.md`, part 6.
- The official button "Continue with Google" (popup) on `/account/login` and `/account/register`. New person: new account, always a normal user. Known person: the same account, by Google's `sub`. An existing account with that address: its password is asked for once, then both ways work.
  Administrators are never signed in or connected this way. Google away: a message, the form works as before.
- The token is checked on the server (signature, issuer, client ID, times, a value bound to one browser, once only). No client secret, no Firebase, no new package. Off without `ATC_GOOGLE_CLIENT_ID`; `node scripts/mt5-pilot.mjs google on | off` for 3010.
- Files: new `lib/server/google.ts`, `tests/{google-fixture.ts,google.unit.test.ts,google.test.mjs,google-ui.test.mjs}`, `docs/GOOGLE_SIGN_IN.md`; changed `lib/server/{accounts,auth,authPages,html,db,admin}.ts`, `app/account/[...view]/route.ts`, `app/api/account/route.ts`,
  `components/MyAccount.tsx`, `scripts/{account,mt5-pilot}.mjs`, `.env.example`, `package.json` (scripts), `tests/{browser,pilot-tool.test}.mjs`, `tests/{academy,avatars,drawing-store}.unit.test.ts` (version 10). Database: migration 10, two new tables, nothing else touched.
- Found while reviewing and closed before anything was put anywhere: somebody who had a company address before could still have come in through Google after its new owner had set a new password. A new password through a letter now ends the Google connection of every address that is not `@gmail.com`. The test for it fails on the build without this.
- Tests on a copy (SIMULATED Google, invented people, no letter sent): tsc (also in the folder) and build PASS; unit 288/288, google 16/16, google-ui 8/8, auth-ui 11/11, api 50/50, ui 29/29, account-ui 20/20, accounts-ui 15/15, pnl-ui 9/9, brokers-ui 12/12, academy-ui 11 and 1 skipped (pictures),
  mt5 29 + 27, seven account and guest tests of market-ui 7/7. All of them were run on the final code.
- With the real script and client ID, nobody signed in: the button in English and Khmer and three themes without an error of the page rules; Google's window accepts `http://localhost:3010` and `http://127.0.0.1:3010` and refuses an address that is not entered.
- PENDING (owner): a sign-in with a real Google account; the Tailscale address in Google Cloud; removing the client secret that was seen. NOT TESTED: physical phones, Safari, Firefox, browsers inside Telegram and Facebook. NOT RUN: the rest of market-ui, desk-ui, indicators-ui, chart, econ-ui, market.
- Pictures: `docs/screenshots/google-sign-in/` (12; invented people, nobody signed in). The other project notes were updated after the owner's yes.
- Codex review prompt: review the uncommitted Google sign-in (the files above) against `AGENTS.md` and `GOOGLE_SIGN_IN.md`. Look for: a token accepted with a wrong signature, method, issuer, client ID, time or nonce, or a second time; anything taken from the browser instead of the token;
  an existing account opened or connected without its password; two accounts for one `sub`; an administrator who comes in through Google, or a Google session that becomes one; a limit that can be gone around at `/account/google/connect`; a token, key or `sub` in a log, letter, message or address;
  a page other than these two that may load something from Google; a sign-in with email and password that works differently from before.

## 2026-12-23 11:15: sign-in and register pages after the owner's reference picture (owner's brief)

**On 3010 since 2026-12-23 11:16 (owner asked). NOT committed.** On top of `bd8477b`, beside the uncommitted indicator work of 03:21, which was not touched. Everything in one document: `AUTH_REDESIGN_REPORT.md`.
- `/account/login` and `/account/register`: navy part with candles and form beside it, one column on phones; password typed twice; an eye for each password; messages below the fields; language changed in place; sent once with a turning ring.
- Files: new `lib/server/authPages.ts`, `public/art/auth-chart.svg`, `tools/auth-art.mjs`, `tests/auth-ui.test.mjs`, `docs/AUTH_REDESIGN_REPORT.md`, `docs/screenshots/auth-redesign/`; changed `lib/server/{html,accounts,auth}.ts`,
  `app/account/[...view]/route.ts`, `package.json` (one script), ten tests (the repeated password; `ui` also the new layout). No new package, no database change, no change of sessions, roles, letters, access codes or MT5.
- `POST /account/register` now needs `confirm`. It is compared on the server and not stored.
- These two pages have one small script, allowed only by its hash in the Content-Security-Policy. They work without it too.
- **Older fault closed (also on 3010 since 11:16):** `return_to` with a tab in it (`/<tab>/other.site`) passed `safeReturn`, and a correct sign-in then led to the other site.
- Tests on a copy (SIMULATED, FIXTURE, invented people, no letter sent): tsc and build PASS; unit 279/279, api 50/50, auth-ui 11/11, test:ui 29/29, accounts-ui 15/15, account-ui 20/20, pnl-ui 9/9, brokers-ui 12/12, academy-ui 11/11 (pictures skipped),
  mt5 29 + 27/27, six account tests of market-ui 6/6. In the project folder: tsc PASS, unit 279/279. Five neighbouring pages are the same as on 3010, pixel by pixel.
- 3010: build `OZNQ0Zkv_6kg6Avp6fye6`, made outside the folder from the files of the folder (indicator work included, as before). Only 3010 restarted (away 5.8 s), 3020 kept running, no MT5 session was open. Backup
  `backups/angkor-backup-2026-12-23_111508-772` undamaged; all 28 table counts unchanged, database 9, PILOT, tailnet only. Seen there as a guest: seven views equal the tested pictures, no page error on these and the eleven other pages.
- Way back: stop the 3010 window, put `backups/build-before-auth-Cuhkg-z_RjxOvEc0zSTXb` in place of `.next`, run the task "Dlowfinancial pilot". The data needs no change; the `return_to` fault is then open again. NOT TESTED.
- For the next build outside the folder: `node_modules` must be a real copy, Turbopack refuses a link that leaves the folder. And `node scripts/mt5-pilot.mjs` without a word behind it starts 3010, it is not a help text
  (run once by mistake while 3010 was running: it stopped at the used port, nothing changed).
- NOT TESTED: signing in and registering on 3010, physical phones, Safari, Firefox, a real password manager, a screen reader. NOT RUN: the rest of market-ui, desk-ui, indicators-ui, chart, econ-ui, market.
- Codex review prompt: review the uncommitted sign-in work (the files above, not the indicator files) against `AGENTS.md` and `AUTH_REDESIGN_REPORT.md`. Look for: a `return_to` that still leads to another site; a typed name, address or
  `return_to` that reaches the page as HTML or script; a password in an answer, a log, storage or an address; a message that tells more about existing accounts than before; a script or style the Content-Security-Policy should refuse;
  a form that stays blocked after "back" in the browser; an account made although the two passwords differ; a page of `lib/server/html.ts` other than these two that changed.

## 2026-12-23 03:21: any number of each indicator on a chart (owner's brief, plan approved)

**On 3010 since 2026-12-23 08:13, committed 2026-12-25 (owner asked). NOT pushed.** On top of `bd8477b`. 3010 also has the sign-in pages of 11:15, which are work of their own and not in this commit. Everything in one document: `INDICATOR_INSTANCES.md`.
- Every indicator, those there are and those to come: adding makes a new one each time. Each has its own settings, colours, opacity, eye, timeframes, name, pane, and Duplicate, Reset, Remove. At most 20 on a chart.
- New: lengths and signal of MACD, deviation of Bollinger Bands, levels of RSI, price used. RSI, MACD and ATR open a pane of their own; two with the same scale can share one.
- Files: new `lib/{instances,studyLayer}.ts`, `components/Indicators.tsx`, tests `instances.unit`, `chart-indicators`, `indicators-ui`, `chart-engine/indicators-bench`; changed `lib/{indicators,ictPaint,chartEngine,desk}.ts`,
  `components/{Chart,Charts,DrawTools,IctSettings,useKept}.tsx/.ts`, `app/native.css`, `package.json` (scripts only), seven tests. No new package, no database change, no server, sign-in or MT5 change.
- What was saved before is read as a list and only written when something is changed. The older fields are still written, so the older build can come back; it does not know second instances and loses them when it saves.
- Tests on a copy (FIXTURE, SIMULATED): tsc and build PASS; unit 279/279, chart 42/42, indicators-ui 8/8, market-ui 45/45, desk-ui 16/16, test:ui 29/29, mt5 56/56, market 54/54, **api 49/50**. The one that fails
  ("public pages carry the website name") looks for the name in one colour: it belongs to the logo work (3010, which has the logo but not this change, sends the same page). NOT corrected here.
- Tested again before the commit, on `bd8477b` and without the sign-in work (FIXTURE, SIMULATED): tsc and build PASS; unit 279/279, chart 42/42, indicators-ui 8/8, whole market-ui 45/45 (in four parts), desk-ui 16/16, test:ui 29/29, api 50/50, mt5 29 + 27. NOT RUN: test:market and the page suites.
- Speed: not slower than before; a changed length takes 3 ms instead of 23 ms. 20 indicators with 13 panes: 36 ms for a picture when each one has a new price.
- On phones and in charts beside each other a legend entry has only the name, the values and `⋯` with everything in it, because of the room.
- 3010: build `Cuhkg-z_RjxOvEc0zSTXb`, made outside the folder from the tested files (for the market data port 3020). Only 3010 restarted (away 5.2 s), 3020 kept running, no MT5 session was open. Backup `backups/angkor-backup-2026-12-23_081122-866` undamaged;
  all 28 table counts unchanged, database 9, PILOT, tailnet only. The stored workspace in that backup was read with the new code: the ICT of three charts is taken over.
- Seen there as a guest with real prices: three EMA with their own length, colour and eye; duplicate, remove, a new visit; two of each of the eight kinds at once while prices moved; two charts with a replay, where EMA 9, 20 and 100, RSI 14 and SMA 50
  on H1 and M15 (8 values) equal the ones worked out from the candles closed at the clock; 390 and 360 px, Khmer, Midnight; a browser with an older record; 13 page visits without a page error.
- Way back: stop the 3010 window, put `backups/build-before-indicators-GnJm76j_F9fNidDvyDnTe` in place of `.next`, run the task "Dlowfinancial pilot". The data needs no change, but that build loses second instances when it saves. NOT TESTED.
- NOT TESTED: a signed-in person on 3010, physical phones, Safari, Firefox; BB, MACD, ATR and ICT not compared by number with real candles. NOT RUN: econ-ui, pnl-ui, accounts-ui, account-ui, academy-ui, brokers-ui (their pages are not touched).
- Codex review prompt: review the commit "Any number of each indicator on a chart" against `AGENTS.md` and `INDICATOR_INSTANCES.md`. Look for: a change to one instance that works out, paints or removes another; an old record (switches, lengths,
  ICT in `Prefs.ict` or `chart.ict`) that loses something or is written without a change by the person; a new record that the older build cannot read; ids that differ between two readings of the same record; two devices
  that overwrite each other for ever; a later candle that reaches an indicator in a replay; lines, panes or price lines left behind after many changes; a pane that jumps to another place or height; ICT that is no longer
  below the drawings; code that names one kind outside of its entry in `STUDIES`.

## 2026-12-23 02:47: text that was too large is a little smaller (owner's brief)

**On 3010 since 2026-12-23 02:52 and committed after it (owner asked). NOT pushed.** On top of `cd56d5f`. 3010 also has the logo of 02:27 and the label layout of 00:32, which are work of their own and not in this commit. Every old and new size: `TYPOGRAPHY.md`.
- Only `font-size` lines in `app/{globals,sections,econ,clean,mt5,academy,brokers,account}.css` and two new tokens (`--t20`, `--t26`). Smaller-screen rules that had become equal to the general one are gone.
  No component, server, data, chart, sign-in or MT5 change. No global size, zoom or scale.
- Tests on a copy (SIMULATED, FIXTURE): tsc and build PASS; brokers-ui 12/12, academy-ui 11/11, econ-ui 7/7, pnl-ui 9/9, accounts-ui 15/15, account-ui 20/20, test:ui 29/29. NOT RUN: unit, api, mt5, market and chart suites (owner: targeted only).
- The committed version was built and tested on its own, without the logo and label work (SIMULATED, FIXTURE): tsc and build PASS; test:ui 28/28 (the logo test belongs to the logo work), accounts-ui 15/15, account-ui 20/20, pnl-ui 9/9, academy-ui 11/11, brokers-ui 12/12, econ-ui 7/7.
- Measured before and after: 13 pages of 3010 as a guest, 32 views of the copy; 1920, 1440, 820, 390 px, Khmer, Midnight. Only the intended text changed, none larger, nothing newly cut off or too wide, no button lower.
- 3010: build `GnJm76j_F9fNidDvyDnTe`, the tested one, made outside the folder. Only 3010 restarted (away 5.5 s), 3020 kept running, no MT5 session was open. Backup `backups/angkor-backup-2026-12-23_025154-015`
  undamaged; all 28 table counts unchanged, database 9, PILOT. Measured there as a guest at 1920, 1440, 820 and 390 px and in Khmer with Midnight: every size equals the tested copy; 13 page visits without a page error.
- Way back: stop the 3010 window, put `backups/build-before-typography-4vV-baLL2AH3_cJqkqiTL` in place of `.next`, run the task "Dlowfinancial pilot". The data needs no change. NOT TESTED.
- The "after" pictures of 3010 were made before that, with the new stylesheets put in by the test browser; the sizes are the same.
- Pictures: `screenshots/typography/`.
- NOT TESTED: physical phones, Safari, Firefox, a signed-in person on 3010, the Emerald theme.
- Codex review prompt: review the commit "Smaller headings and figures" against `AGENTS.md` and `TYPOGRAPHY.md`. Look for: a rule for small screens that is now larger than the one for desktop; an amount that is cut off with
  very large numbers; Khmer headings that touch or lose their marks; a text on the "leave alone" list of `TYPOGRAPHY.md` that changed; anything other than a font size in the difference.

## 2026-12-23 02:27: official logo and two-coloured name (owner's brief)

**On 3010 since 2026-12-23 02:29 and committed later that day (owner asked). NOT pushed.** On top of the commit of the label layout of 00:32. Everything in one document: `BRANDING.md`.
- The owner's round logo and the name in two colours in the sidebar, on the phone start page, the connected MT5 accounts page, sign-in, register, password and admin pages; new browser icon.
- Files: new `components/Brand.tsx`, `public/brand/`, `public/fonts/outfit-latin-700.woff2` with licence, `docs/brand/`, `docs/BRANDING.md`, `docs/screenshots/branding/`; changed `lib/brand.ts`, `lib/server/html.ts`,
  `components/App.tsx` (the link only), `app/{layout.tsx,shell.css,motion.css,mt5.css}`, tests `brand.unit`, `ui`. No new package, no change of data, API, sign-in or MT5.
- Tests on a copy (SIMULATED, FIXTURE): tsc and build PASS; `test:ui` 29/29 (one new); `test:accounts-ui` 15/15; `test:account-ui` 20/20; `accounts` and `account` API tests 23/23; `brand.unit` and `avatars.unit` 14/14.
  A first run found the account pushed out of the bar at 360 px on the MT5 accounts page; corrected, then all of them again. NOT RUN: the other suites (owner: targeted tests only).
- Tested again before the commit, with the labels and without the indicator work (SIMULATED, FIXTURE): tsc and build PASS; unit 266/266, `test:ui` 29/29, `test:accounts-ui` 15/15, `test:account-ui` 20/20, `test:api` 50/50, `test:mt5` 29 + 27. `tests/api.test.mjs` still looked for the name in one colour and for no icon; corrected.
- 3010: build `4vV-baLL2AH3_cJqkqiTL`, made outside the folder from the tested files. Only 3010 restarted (away 6.6 s), 3020 kept running, no MT5 session was open. Backup `backups/angkor-backup-2026-12-23_022814-359`
  undamaged and equal to the live tables; all 28 table counts unchanged, database 9, PILOT. Seen as a guest: menu open and folded, tablet, phones 390, 360 and 320, light and both dark themes, Khmer, sign-in, register,
  admin sign-in, browser icon files, 11 pages without a page error.
- Way back: stop the 3010 window, put `backups/build-before-branding-m7BROGLL9MAn-v1kzpTMW` in place of `.next`, run the task "Dlowfinancial pilot". The data needs no change. NOT TESTED.
- NOT TESTED: a signed-in person on 3010 (own photo beside the logo: tested on the copy), physical phones, Safari, Firefox.
- Codex review prompt: review the commit "Official logo and two-coloured name" against `AGENTS.md` and `docs/BRANDING.md`. Look for: a header that is cut off or moves at any width, language or theme; the name missing for screen readers
  when only the logo shows; a button beside the name that got smaller; another text that changed its font; the logo used as a person's picture; a page without the browser icon; anything the wider Content-Security-Policy allows beyond own pictures.

## 2026-12-23 01:57: Bar Replay and several charts (owner's brief)

**On 3010 since 01:57 and committed after it (owner asked). NOT pushed.** On top of `3013eb5`. 3010 also has the label layout of 00:32, which is work of its own and not in this commit. Everything in one document: `BAR_REPLAY_MULTI_CHART.md`.
- Replay on the native chart: start by click or date, play, pause, next, previous, restart, jump, 0.5x to 20x, Exit, Live. Only candles that had closed at the clock; no made-up ticks.
- One, two, three, four or six charts, each independent; symbol, timeframe, crosshair, time, drawings and replay clock can go together. One WebSocket for all of them.
- The workspace is kept for a member (`user_settings`, key `chart-desk`, no migration) or in a guest's browser. **Symbol, timeframe and indicators of the native chart now follow the account.**
- Files: new `lib/{replay,desk}.ts`, `components/{Charts,LayoutMenu,ReplayBar,useBoards,useReplay}`, `app/desk.css`, `app/api/market/desk/`; changed `components/{Chart,App,Timeframes,useKept}`,
  `lib/{marketFeed,chartEngine,drawings,drawingSync}.ts`, `lib/draw/{hands,place}.ts`, `lib/market/protocol.ts`, `lib/server/market/hub.ts`, `app/layout.tsx`. No new package.
- Tests on a copy (FIXTURE, SIMULATED): every suite passes, numbers in the report. 144 frames a second with 1, 2, 4 and 6 charts on this PC (headless Chrome).
- 3010: build `m7BROGLL9MAn-v1kzpTMW`. 3010 and 3020 restarted at 01:52 (away 6 s), 3010 again at 01:57 (away 5 s) after a correction of the replay bar on phones. Backups `_015233-619` and
  `_015656-302` undamaged and equal to the live tables; all 28 table counts unchanged, database 9, PILOT, tailnet only. Real prices, as a guest: four charts in a replay equal the broker's candles.
- Way back: stop the 3010 window, put `backups/build-before-bar-replay-LBwDMJpJfWByngGBmcxF0` in place of `.next`, run the task "Dlowfinancial pilot". The data needs no change. NOT TESTED.
- NOT TESTED: a signed-in member on 3010, physical phones, Safari, Firefox. PENDING OWNER: written permission of Lirunex before prices are public.
- Seen, not changed: "Sign in" on the chart notice is red on blue (rule `.notice a`), older than this work.
- Codex review prompt: review the commit "Bar Replay and up to six charts beside each other" against `AGENTS.md` and `BAR_REPLAY_MULTI_CHART.md`. Look for: any way a later candle, a running candle or a live price reaches a
  chart in a replay (legend, indicators, price line, magnet, volume); a part of a larger candle made from too few small ones; a replay drawing that reaches the account without "Save"; a drawing that
  appears on another symbol; a workspace read or written for another person; an endless loop between the symbol of the website and of the chart; streams, timers or canvases left behind; an old
  browser with the new market server, and the other way round; more than 8 streams or too many messages from one viewer.

## 2026-12-23 00:32: labels of Long and Short Positions beside the right edge (owner's layout)

**On 3010 since 2026-12-23 00:30 (owner asked to see it there) and committed later that day (owner asked). NOT pushed.** On top of `4362972`.
- TP, Entry, R/R (below Entry) and SL are four small white labels 8 px to the right of the position, at their lines; the large boxes in the middle are gone. Click to show or hide
  is as before. Rules: `CHART_DRAWING_ENGINE.md`, "Labels of a Long or Short Position". Prices, R/R, coordinates and saving unchanged.
- **Percent and points are no longer written on the chart**: the owner's layout names only the four labels. Without room on the right (phones) the labels go inside the edge.
- Built from the owner's written layout; no picture of the AFTER design was in the project.
- Files: `lib/draw/{parts,canvas}.ts` (one comment in `hands.ts`); tests `draw.unit`, `chart-engine`, `market-ui`; two chart documents; pictures `screenshots/position-labels/`.
- Tests on a copy (FIXTURE): build with its type check PASS; `npm test` 239/239 before the last placement fix, `draw.unit` 22/22 after it; `test:chart` 30/30; the two position tests of `test:market-ui` 2/2.
  The whole `test:market-ui`, `test:ui`, api, mt5 and the other suites were NOT run again (owner: no repeated full tests).
- Tested again before the commit, without the logo and the indicator work (FIXTURE): tsc and build PASS; unit 265/265, `test:chart` 32/32, whole `test:market-ui` 45/45 (in three parts), `test:desk-ui` 16/16. NOT RUN on it: ui, api, mt5 and the page suites.
- 3010: build `LBwDMJpJfWByngGBmcxF0`, away 5 s, 3020 kept running. Backup `backups/angkor-backup-2026-12-23_003026-624` undamaged and equal to the live tables; counts unchanged, database 9, PILOT.
  Seen as a guest with real prices: desktop light and dark, phone 390 px; click, reload, moving and zooming; no page error.
- NOT TESTED: physical phones, Safari, Firefox, a signed-in member on 3010.
- Codex review prompt: review the commit "Labels of a position beside its right edge" (`lib/draw/parts.ts`, `canvas.ts`). Look for: labels over each other or cut off for thin, narrow or half visible positions; a
  handle under a label; a click on a label that misses; another drawing whose words changed (`wordBox`); a label at another price than its line; colours on dark themes.

## 2026-12-23 00:20: Long and Short Position labels on 3010 (owner asked)

3010 has the whole folder now: this change, My account, P&L, ICT, Brokers. Build `AuYue_N7E8dXTvjxOwpz1`, made outside the folder from the same files, then put in place of `.next`.
Only 3010 restarted (00:20, away about 10 s); 3020 kept running. Backup `backups/angkor-backup-2026-12-23_001930-684` checked: undamaged, all 28 table counts equal, also after the restart. Database 9, mode PILOT.
- Seen on 3010 as a guest with real prices: Long and Short drawn, 6 labels; a click hides only the Long's 3; kept after a reload; the next click shows them. 11 pages on desktop and phone size: no page error, nothing sideways.
- Tests on a copy of these files: tsc, build PASS; unit 237/237; `test:chart` 27/27; 11 chart tests of `test:market-ui` 11/11; account-ui 20/20; pnl-ui 8/9, then 9/9 (button height at 320 px, once, cause NOT PROVEN);
  ui 27/28 (the sign-out test: fault of the test, see below).
- NOT TESTED on 3010: a signed-in member, the labels saved to an account, physical phones. NOT RUN on these files here: api, mt5, econ-ui, accounts-ui, academy-ui, brokers-ui.
- Commits of today, not pushed: ICT `b7dc506`, P&L `8d1c948`. Labels: `b5e60e3`. My account: the commit after it.

## 2026-12-23 00:16: labels of a Long or Short Position shown and hidden by a click

**On 3010 since 2026-12-23 00:20 (entry above). Committed as `b5e60e3` (owner asked), NOT pushed.** Branch `ict-liquidity-fvg`.
- The commit alone (without My account): tsc PASS, `npm test` 228/228, `test:chart` 27/27; build and browser suites NOT RUN on it alone. The database version line (9) in
  `tests/drawing-store.unit.test.ts` belongs to My account and is left for that commit, as are these notes.
- A click or tap on a Long or Short Position hides its three labels (target, entry with R/R, stop); the next one shows them. Zones, lines and handles stay. Each position has
  its own state (`tags: false` on the drawing). Menu: "Show labels" / "Hide labels", Khmer too. Rules in full: `CHART_DRAWING_ENGINE.md`, "Labels of a Long or Short Position".
- Decided here, the owner may change it: older positions start with labels; the first click that selects also counts; two quick clicks open the settings and leave the labels;
  long press and right click open the menu only; the state is saved but is no step of Undo/Redo.
- **The look of the labels is unchanged.** No separate picture of an "AFTER" design was found in the project, so the look already in this folder was taken as the approved one.
  There was no hover rule before: the labels were always shown. **Owner:** confirm.
- Files: `lib/draw/{tools,parts,hands}.ts`, `lib/drawings.ts`, `lib/drawingStyle.ts`, `components/DrawTools.tsx`; tests `draw.unit`, `drawing-store.unit`, `chart-engine`, `market-ui`;
  `CHART_DRAWING_ENGINE.md`, `CHART_MOBILE_USER_GUIDE.md`; pictures `screenshots/position-labels/`. `market-ui.test.mjs` also holds earlier uncommitted work.
- Tests (copy, FIXTURE and SIMULATED): table in `CHART_TEST_REPORT.md`, "Labels of a position". **`test:ui` 27/28**: "register, see the profile, sign out" is unsteady. After "Sign out" it waits
  for something already on `/account` since the My account redesign. With a real wait 12 of 12, unchanged 9 of 12. Test not changed here; it belongs to the My account work.
- NOT TESTED: physical phones, Safari, Firefox, real Lirunex prices, 3010. NOT RUN: `test:market`, `test:pnl-ui`, `econ-ui`, `accounts-ui`, `account-ui`, `academy-ui`, `brokers-ui`. No linter.
- 3010 was restarted at 23:48, not by this session, with the build of 23:15. That build has the My account page (its API answers) but not this change (its text was looked for, with a build
  that has it as control). A backup of 23:48 is in `backups/`; not checked here.
- Codex review prompt: review the label work (commit `b5e60e3`) against `AGENTS.md` and `CHART_DRAWING_ENGINE.md`. Look for: a drag, resize, long press, second finger or press on a handle that
  changes the labels; a double click that leaves them changed; undo, redo, delete and restore, copy, group or a template that loses or spreads the state; a label state of one drawing
  reaching another; a change that never reaches the account or comes back old from it; a price, R/R or percentage that differs from before; a locked position that moves; missing Khmer.

## 2026-12-22 23:05: My account redesign and profile pictures (owner's reference picture)

**On 3010 since 2026-12-22 23:48 (owner asked): away 12 seconds, 3020 kept running, pilot database now version 9.** Backup before it `backups/angkor-backup-2026-12-22_234800-819`, checked;
after it all table counts equal, one new empty table `user_avatars`. **Committed 2026-12-23 after `b5e60e3` (owner asked); the owner also asked to push the branch after this commit.** Details: `ACCOUNT_REDESIGN_REPORT.md`.
- `/account` is now a page of the app with the usual sidebar and header: overview, name, website password, MT5 accounts, sessions. Profile picture: 16 ready ones or an own photo
  with a crop. Shown at once in header, "More" list and Settings (`components/Avatar.tsx`).
- The photo is a 256 x 256 WebP inside the database, not a file. No new package (`sharp` comes with Next.js).
- `app/account/[[...view]]` became `[...view]` without the profile page; its three forms are replaced by `/api/account`.
- Files: table in the report. This commit needs the P&L commit `8d1c948` before it: without that one the old sign-in question of the P&L page closes by itself.
- The sign-out test of `test:ui` was at fault, not the button: 90 of 90 sign-outs ended the session on the server; the test did not wait for the answer. Fixed, then 16 of 16.
- A build made in another folder: `.next/node_modules/sharp-...` is a link to that folder. Make it again to this folder, or photos fail once the other folder is gone.
- Tests: table in the report. No linter. NOT TESTED: physical phones, Safari, Firefox, a real camera photo, a real MT5 account on this page, a signed-in person on 3010.
- Seen on the way, not changed: `test:pnl-ui` "the history of a day" reads "Closed trades" before its number has arrived and can fail on a busy PC (8/9 once, 9/9 twice alone).
- Codex review prompt: review the commit "My account redesign and profile pictures" against `AGENTS.md` and `docs/ACCOUNT_REDESIGN_REPORT.md`. Look for: a picture or name of one person shown to or
  changed by another, also after another sign-in in the same browser; an upload that is stored without being decoded and written anew; a limit that can be passed by; a failed upload
  that replaces the old picture; a password in the page, an answer or a log; an administrator's button for a user; migration 9 touching another table; back and forward between
  `/account` and the other pages; CSS that reaches other pages; missing Khmer; contrast.

## 2026-12-22 20:45: Brokers page redesign (owner's reference picture)

**ON 3010 since 2026-12-22 21:39 (owner: "ដាក់លើ 3010"). Committed 2026-12-22 (owner asked), not pushed.** Branch `ict-liquidity-fvg` on top of `2ce5102`; the uncommitted ICT and P&L work was kept.
Backup `backups/angkor-backup-2026-12-22_213731-181` of the PILOT database checked undamaged, equal to the live tables; only the 3010 window stopped (24 seconds away, 3020 kept running, no MT5 session was open);
build PASS from the same files as the tested copy; mode PILOT; database version 8 and all table counts unchanged. Seen there as a guest: Brokers on desktop, Khmer midnight, tablet and phone size, exact referral
link, writing as a guest refused (401); nine other pages without page errors. The build also holds the Academy class rename of `77e632f`.
Details: `BROKERS_REDESIGN_REPORT.md`.
- New: one large Lirunex card with a laptop picture, three cards "Getting started", bar with the broker's website; "Manage broker" (now a dialog) and "View as visitor"
  only for administrators. API, permission, database and referral link unchanged. "Owner sign-in" at the bottom of the page is gone for guests.
- "Visit broker website" opens `https://client.lirunextrd.com/` (from the saved link). `lirunex.com` did not answer from this network. The owner may name another address.
- Files: `components/Brokers.tsx`, `app/brokers.css`, `lib/brokers.ts`, `public/art/broker-laptop*.webp`, `tools/broker-laptop/`, `tests/brokers-ui.test.mjs` (new),
  `tests/{unit.test.ts,ui.test.mjs}`, `package.json`, docs, `docs/screenshots/brokers-redesign/`. `ui.test.mjs` and `package.json` also hold earlier uncommitted work.
- Tests: table in the report. No linter. NOT TESTED: physical phones, Safari, Firefox, a credited registration, signed in on 3010.
- Codex review prompt: review the commit "Brokers page redesign" against `AGENTS.md` and `docs/BROKERS_REDESIGN_REPORT.md`. Look for: an administrator's control or a draft
  shown to a visitor; a referral link that differs from `LIRUNEX_URL` or opens without `noopener`; a dialog that loses an edit; focus lost after closing;
  CSS that reaches other pages; missing Khmer; contrast.

## 2026-12-22 22:46: 3010 and 3020 run with normal priority (owner approved)

The Windows task "Dlowfinancial pilot" has priority 5 instead of 7 (nothing else in it changed); 3010 and 3020 restarted through it, away 14 s, same build of 21:38. Processes: CPU normal, disk normal,
memory priority 4 (before: below normal, low, 2). Under one fixed load the slowest answer of 3010 went from 609 to 33 ms, of 3020 from 257 to 10 ms (the stalls of seconds did not appear in that run before
the change either). Beside real test suites with about 1 GB of memory free: 412 requests to each in 45 s, slowest 13 and 30 ms; a similar moment at 20:04 had stalls up to 10 s.
Seen as a guest: Academy, nine other pages, chart with real history, no page errors; all 27 table counts equal the backup `backups/angkor-backup-2026-12-22_224605-246` (checked undamaged); mode PILOT.
NOT TESTED: a signed-in member; the task at a real Windows sign-in. Undo: priority 7 and restart both.

## 2026-12-22 20:10: 3010 stalls while tests run on the PC (measured; fixed at 22:46, entry above)

While other sessions ran browser tests, requests to 3010 and 3020 stalled for 1 to 14 seconds at the same moments; some visits stayed on the loading shape for over 5 seconds.
Minutes later, with fewer tests running, 245 requests to 3010 in 30 seconds: worst 265 ms. An older copy stalled too when run under heavy load, so the Academy is not shown to be the cause.
Likely cause: 3010 and 3020 are started by the Windows task "Dlowfinancial pilot" with task priority 7, which gives CPU below normal, disk priority low and memory priority 2 (normal is 5). Not proven by a fix. Proposal, needs the owner's approval: task priority 5, then restart 3010 and 3020 and measure under load.
Academy seen again on 3010 as a guest (desktop, phone, midnight; nine other pages; no page errors). Extra pilot backup `backups/angkor-backup-2026-12-22_195150-115` (database version 8), checked undamaged.

## 2026-12-22 19:45: Academy redesign (owner's reference picture)

**ON 3010 since 2026-12-22 19:45 (owner: "ដាក់លើ 3010"), committed on `ict-liquidity-fvg` (owner: "commit Academy ថ្មី"), not pushed.** Backup `backups/angkor-backup-2026-12-22_194339-339` of the PILOT database checked undamaged, equal to the live
tables; only the 3010 window stopped (28 seconds away, 3020 kept running); build PASS from the same files as the tested copies; started by the task "Dlowfinancial pilot"; mode PILOT.
Database 7 to 8: one lesson and six categories more, every other table count unchanged. Seen as a guest: Academy (desktop, phone in Khmer, midnight), the lesson plays, eight
other pages, no page errors; a guest's change is refused (401); the sign-in link keeps the way back. NOT seen there: a signed-in member or administrator.
The demo account was not reconnected since the restart at 18:55 (last sync 18:26); it still needs the investor password.
 Branch `ict-liquidity-fvg`; the uncommitted ICT, P&L and MT5 work was kept.
Details: `ACADEMY_REDESIGN_REPORT.md`.
- New: library with featured lesson, own progress, search with categories; a page for each lesson; My learning; form, preview, publishing, featuring and
  categories for administrators. Guests watch without an account; progress needs a website account, never MT5.
- **Migration 8** (additions only): five columns, table `lesson_categories`, and "How to read a candlestick" as a real record (it was written into the page).
  `data/angkor.db` (port 3000) keeps its old version until a new build starts on it.
- YouTube is allowed again for administrators (one checked field, only the video id is stored); this replaces the Phase 02 rule.
- Files: `lib/academy.ts`, `lib/server/{db,lessons}.ts`, `app/api/lessons/**`, `app/api/uploads/[id]/route.ts`, `components/{Lessons,LessonParts,LessonWatch,LessonEditor,Sections}.tsx`,
  `app/{academy,phase2,sections}.css`, `app/layout.tsx`, `package.json`, `tests/{academy*,phase2,ui,drawing-store.unit}`, docs, `docs/screenshots/academy-redesign/`.
  `Sections.tsx`, `layout.tsx`, `package.json` and `ui.test.mjs` also hold the earlier uncommitted work.
- Tests on copies: tsc, build PASS; `npm test` 222/222; `test:api` 39/39; `test:mt5` 29 + 27/27 (SIMULATED); `test:academy-ui` 12/12; `test:ui` 28/28;
  `test:accounts-ui` 15/15; `test:pnl-ui` 9/9; `test:econ-ui` 7/7; `test:market-ui` 41/43 (FIXTURE) in four parts. Of the two left, the ICT test passed 2 of 2 alone, and
  "a rectangle" passes or fails with the minute, on `aa605dc` too (run at the same moment). No linter.
- The commit holds the Academy only; the ICT, P&L and MT5 work stays uncommitted. The committed files were built and tested by themselves: `npm test` 206/206
  (16 tests belong to the uncommitted work), `test:api` 39/39, `test:academy-ui` 11/11 (without the pictures), `test:ui` 28/28. For that the row of buttons in the
  delete question got its own class `lnacts` (it used one of `pnl.css`); it looks the same, and 3010 has the earlier name.
- NOT TESTED: physical phones, Safari, Firefox; a real YouTube video; signed in on 3010.
- Codex review prompt: review the uncommitted Academy against `AGENTS.md` and `docs/ACADEMY_REDESIGN_REPORT.md`. Look for: a draft, its file or its picture
  reaching a visitor; an administrator action accepted from a member; progress of one account shown to or changed by another, also after signing out in the same
  tab; a link other than a YouTube video accepted; migration 8 losing or changing a lesson; "completed" shown when saving failed; CSS that reaches other
  pages; missing Khmer; contrast.

## 2026-12-22 18:37: connected MT5 accounts page (owner's second reference picture)

**ON 3010 since 2026-12-22 18:55 (owner: "ដាក់លើ 3010"), committed 2026-12-22 (owner: "commit ទំព័រគណនី MT5"), not pushed.** Backup `backups/angkor-backup-2026-12-22_185415-730` of the PILOT database checked undamaged; only the
3010 window stopped (3020 kept running); build PASS from the same files as the tested copies; started by the task "Dlowfinancial pilot"; mode PILOT; all table counts
unchanged; connector online with a free place. Seen as a guest: 11 views, no page errors. NOT seen there: a signed-in member on the connected page.
Restarting ended the open MT5 session of the real Lirunex demo account (last sync 18:26, 121 trades kept): the owner has to reconnect with the investor password.
 Branch `ict-liquidity-fvg`; the uncommitted ICT and P&L work was kept.
Details: `MT5_CONNECTED_PAGE_REPORT.md`.
- After connecting: one heading, green message that can be closed, account cards with filters All / Real / Demo, panel "Connection & sync" for the chosen account,
  Manage account as a dialog (sheet on a phone). Remove says that the history is deleted too and needs a tick.
- View P&L calendar opens the calendar only after the server has stored the choice. Two Refresh presses in one moment send one request.
- The form for the first connection, server, API, connector, sync and database: no file changed. No new package.
- Files: `components/{AccountParts,Accounts,AccountsPage,ConnectParts,Analytics}.tsx`, `lib/status.ts`, `app/mt5.css`,
  `tests/{accounts-ui,ui,pnl-ui}.test.mjs`, `tests/views.unit.test.ts`, docs, `docs/screenshots/mt5-connected-redesign/`.
- Tests on copies: tsc, build PASS; `npm test` 216/216; `test:api` 31/31; `test:mt5` 29 + 27/27; `test:accounts-ui` 15/15; `test:ui` 28/28;
  `test:pnl-ui` 9/9 (one size check failed once in the run before); `test:econ-ui` 7/7; `test:market-ui` 42/43 (FIXTURE) in four parts at the same time; "angle alignment with a finger" timed out there and then passed 3 of 3 alone. MT5 parts SIMULATED. No linter.
- NOT TESTED: a real MT5 account; physical phones; Safari and Firefox.
- One commit holds this page and the page of 14:14, without the P&L, ICT and Academy work that was in the same files. That state was built and tested alone:
  on top of the Academy commit `77e632f`: tsc, build PASS; `npm test` 210/210; `test:api` 39/39; `test:mt5` 29 + 27/27 and `test:accounts-ui` 15/15 (SIMULATED);
  `test:academy-ui` 11/11; `test:ui` 28/28; `test:econ-ui` 7/7; `test:market-ui` 42/42 (FIXTURE), in two parts.
  `StatusPill` in `Analytics.tsx` and the tests of `pnl-ui` stay with the P&L work: the committed P&L page still uses the first.
- Codex review prompt: review the connected page against `AGENTS.md` and `docs/MT5_CONNECTED_PAGE_REPORT.md`. Look for: a check mark or "connected"
  that the server did not report; figures, buttons or waiting of one account shown on another; the calendar opening with the wrong account; Remove possible
  without the tick; a second request from one press; the old session kept after Remove; CSS that reaches other pages; missing Khmer; contrast.

## 2026-12-22 14:14: MT5 accounts page redesign (owner's reference picture)

**ON 3010 since 2026-12-22 17:33 (owner: "Put it on 3010"), committed 2026-12-22, not pushed.** Backup `backups/angkor-backup-2026-12-22_173226-154` of the PILOT database checked undamaged; only the 3010 window
stopped (3020 kept running); build PASS in the project folder from the same files as the tested copies; started by the task "Dlowfinancial pilot"; mode PILOT;
all table counts unchanged; connector online again. Seen there as a guest: the new page (desktop, phone in Khmer, midnight), eight other pages, live chart, no page errors.
NOT seen there: a signed-in member or a real account.
- Found while backing up: `backups/angkor-backup-2026-12-22_132911-549` (P&L deploy, 13:29) holds `data/angkor.db`, NOT the pilot's data. For the pilot set
  `ATC_DB_FILE=data/mt5-pilot/site.db` and `ATC_MT5_PILOTS_FILE=data/mt5-pilot/pilots.json` before `npm run backup`, then look at the counts.
- The linked demo account was removed on 3010 by a signed-in member at 13:33 (audit log), so its 121 trades are gone there; the 11:27 backup has them.
 Branch `ict-liquidity-fvg`; the uncommitted ICT and P&L work was kept. Details: `MT5_ACCOUNTS_REDESIGN_REPORT.md`.
- New layout (form about 60 %, picture and help 40 %), Real and Demo as cards, server list, clear states and errors, result after connecting, cards of the
  linked accounts with confirmations, help in Khmer and English. A guest may open the page; a dialog covered it before. The server still refuses every guest.
- Fixed: Cancel said "took too long"; a shown password could stay in the fading copy of a dialog.
- No file of the server, the API, the connector or the market data changed. No new package.
- Files: `components/{SelfConnect,Accounts,AccountsPage,ConnectParts,Connect,BrokerParts,App}.tsx`, `components/motion.ts`, `lib/mt5Brokers.ts`,
  `app/{mt5.css,layout.tsx}`, `package.json` (`test:accounts-ui`), `tests/{accounts-ui,ui,pnl-ui,market-ui}.test.mjs`, `tests/mt5-brokers.unit.test.ts`, docs,
  `docs/screenshots/mt5-accounts-redesign/`. `App.tsx`, `layout.tsx`, `package.json`, `ui`, `pnl-ui` and `market-ui` tests also hold the uncommitted P&L or ICT work.
- Tests on copies: tsc, build PASS; `npm test` 215/215; `test:api` 31/31; `test:mt5` 29 + 27/27; `test:accounts-ui` 12/12; `test:ui` 28/28;
  `test:pnl-ui` 9/9; `test:econ-ui` 7/7; `test:market-ui` 43/43 (FIXTURE; 9 in one run, the other 34 in four parts at the same time). MT5 parts SIMULATED. No linter.
- NOT TESTED: a real MT5 account on the new page; physical phones; Safari and Firefox.
- Codex review prompt: review the MT5 accounts page against `AGENTS.md` and `docs/MT5_ACCOUNTS_REDESIGN_REPORT.md`. Look for: a password in state,
  storage, a log, an address or a request that is not encrypted; a real server shown to somebody who may not use it; a state or check mark the
  server did not report; two sign-ins from one press; a guest or another member getting data; Remove or Disconnect without a second yes; an
  explanation that the connector does not keep; CSS that reaches other pages; missing Khmer; contrast in midnight and emerald.

## 2026-12-22 13:35: ICT browser test that failed at some hours: fault of the test

Committed 2026-12-22 (owner) with the ICT work, not pushed. Prepared commit tested alone: tsc and build PASS, unit 220/220, the ICT, angle and guest tests of `test:market-ui` 12/12 (FIXTURE).
Only `tests/market-ui.test.mjs` (the zoomed-in step of "Dlow ICT … added from the menu") and notes changed; the indicator was not.
- Cause: the test zoomed in about 25 candles before the newest one, so gaps formed later were off the screen. Evidence and numbers:
  `ICT_INDICATOR_TEST_REPORT.md`, "0 gaps painted".
- Tests on copies (FIXTURE): that test 3/3 now, 3/3 with the candles of 12:44 (a failing hour), 4 other hours once each; tsc PASS; `npm test`
  213/213. NOT run: build in the project folder, the whole `test:market-ui`, `test:api`, `test:mt5`, `test:ui` (no product file changed).
- Codex review prompt: review the zoomed-in step of that test. Look for: a way it could pass although gaps are lost or painted wrongly.

## 2026-12-22 12:53: P&L Calendar redesign (owner's reference pictures), and two chart tests repaired

**On 3010 since 2026-12-22 13:30 (owner: "push now"), committed 2026-12-22 (owner), not pushed.** Prepared commit tested alone: tsc and build PASS, unit 223/223, api 39/39, mt5 29 + 27/27, pnl-ui 9/9, ui 28/28, brokers-ui 12/12, accounts-ui 15/15, econ-ui 7/7, academy-ui 11 and 1 skipped (pictures), market-ui 42/43 (FIXTURE, SIMULATED; mt5, accounts, econ, academy and the whole market-ui ran without the Brokers commit under it). The one failure: "Dlow ICT ... added from the menu", its Remove click had no effect once; the same test passed in every other normal run (4 of 4); cause NOT PROVEN. Also seen: the "reload" just before that click seems to be no real reload. **Correction (18:15): the backup of 13:29 (`132911-549`) holds the wrong database (`data/angkor.db`), and the "unchanged counts" were of that file too; the pilot's data was NOT backed up or counted at this deploy.** Pilot data against the 11:27 backup: every difference is explained by the audit log after 13:32. only the 3010 window stopped (3020 kept running); build PASS in the
project folder from the same files as the tested copy (with the ICT files already on 3010); started by the task "Dlowfinancial pilot"; mode PILOT.
Seen there as a guest: P&L page in Khmer at 1440 and 390 px and in midnight, all pages open, chart with real history, no page errors. NOT seen there: a signed-in member or the real demo account.
Branch `ict-liquidity-fvg`; the ICT session's uncommitted files were not touched. Details: `PNL_REDESIGN_REPORT.md`.
- One layout for a guest, a member without MT5 and a connected account. Guests may now open Calendar, Trade history and Analytics (empty);
  before, a dialog covered them. No server file, API, package or calculation changed.
- Files: `components/{Calendar,History,Analytics,Sections,App,PnlParts,PnlForm}.tsx`, `lib/{pnlView,status}.ts`, `app/{pnl.css,layout.tsx}`,
  `package.json` (`test:pnl-ui`), `tests/{pnl-ui,ui,market-ui}.test.mjs`, `tests/views.unit.test.ts`, docs, `docs/screenshots/pnl-redesign/`.
  `package.json` and `tests/market-ui.test.mjs` also hold uncommitted ICT changes: pick lines when committing.
- Chart tests: both "angle alignment" failures were faults of the tests (`CHART_TEST_REPORT.md`, Watch). Drawing code unchanged.
- Tests on copies: tsc and build PASS; `npm test` 213/213; `test:api` 31/31; `test:mt5` 29 + 27/27; `test:ui` 28/28; `test:pnl-ui` 9/9;
  `test:econ-ui` 7/7; `test:market-ui` 41/43: the guest test was updated and then passed; "Dlow ICT ... added from the menu" still fails, also without this work. No linter.
- NOT TESTED: a real MT5 account on the new page; physical phones; Safari and Firefox.
- Codex review prompt: review the uncommitted P&L changes against `AGENTS.md` and `docs/PNL_REDESIGN_REPORT.md`. Look for: a figure of one account
  or period shown under another; unknown shown as zero; USD mixed with USC or Demo with Real; a check mark while not synced; a guest or another
  member getting private data; a journal entry touching MT5 history; CSS that reaches other pages; missing Khmer; contrast in midnight and emerald.

## 2026-12-22 11:35: Economic Calendar redesign (owner's reference picture)

**On 3010 since 11:28** (owner: "Put it on 3010"). **Committed 2026-12-22 (owner asked), not pushed.** Backup `backups/angkor-backup-2026-12-22_112727-667` checked undamaged; only the
3010 window stopped (3020 kept running); build PASS in the project folder (working tree on `ae38f41`, with the ICT files already on 3010 since
2026-12-21 16:42); started by the task "Dlowfinancial pilot"; mode PILOT; site, `/api/econ`, `/api/market-news` and 3020 health 200; all 26 table counts
unchanged. Seen there as a guest: calendar in Khmer and at 390 px, countdown running, every page opens, no page errors. Branch `ict-liquidity-fvg` (the ICT session's uncommitted files were not touched). Details: `CALENDAR_REDESIGN.md`.
- New page: period tabs (This week first), arrows, date field, custom range, time zone (six), search with usual names (CPI, NFP, interest
  rate), currency and impact chips, next event with a live countdown, table by day with a sticky head, high-impact list, details dialog, filter sheet
  and cards on a phone. Khmer and English, three themes.
- News and the Dashboard show events in the zone chosen here (Cambodia unless changed). "Today" now rolls over at midnight on an open page.
- API: only additions (`metric`, `seen`, `history`). No new source, package or paid service.
- Files: `components/{EconCalendar,EconDetails,EconParts,Parts,Upcoming,Dashboard}.tsx`, `lib/{econView,newsView,time}.ts`, `lib/server/econ.ts`,
  `app/{econ,clean,sections,motion}.css`, `app/layout.tsx`, `package.json` (`test:econ-ui`), tests, docs, screenshots.
- Tests on a copy without `data/` and `.env.local`: tsc PASS; `npm test` 209/209; build PASS; `test:api` 31/31; `test:mt5` 29 + 27/27;
  `test:ui` 28/28; new `test:econ-ui` 7/7 (FIXTURE); `test:market-ui` 40/43: both "angle alignment" tests (shapes with the magnet; finger) fail with the same numbers when the calendar files are put back to `HEAD`, so not from this work, cause NOT FOUND; "guests and members watch one shared feed" passes alone (it fails only after them). Lint: the project has no linter.
- Seen with the real sources: next event GDP 23 Dec 20:30 (08:30 New York). Actual, Previous and history were seen with FIXTURE data only,
  because no real BLS event is in the calendar until its schedule is connected.
- NOT TESTED: physical iPhone, iPad, Android; Safari and Firefox.
- Codex review prompt: review the commit "Economic Calendar redesign" against `AGENTS.md` and `docs/CALENDAR_REDESIGN.md`. Look for: an invented
  or wrongly labelled value; wrong day or time near midnight and clock changes; a countdown to a wrong event; a filter that hides events without
  saying so; CSS that reaches other pages; missing Khmer; anything that changes Dashboard or News when the zone is Cambodia.

## 2026-12-21 23:20: Market News redesign (owner's reference picture)

**Committed as `ae38f41` (owner approved, 2026-12-21), not pushed.**
**On 3010 since 23:12** (owner: "Put it on 3010"): backup `backups/angkor-backup-2026-12-21_231120-348` checked complete and undamaged, counts equal to the 16:42 backup; only the 3010 window stopped (3020 kept running); build PASS in the project folder (working tree: this commit plus the other session's uncommitted ICT work, which was already on 3010); started by the task "Dlowfinancial pilot"; mode PILOT; site, news API and market health (3020) 200; all 26 tables unchanged. Seen there as a guest: new News page with real items and events (no sideways scrolling), chart with real XAUUSD.std.
 Branch `ict-liquidity-fvg` (the other session's ICT files were not touched). Details: `NEWS_REDESIGN.md`.
- Two columns (about 65/35, one column under 1101 px): search, category chips (only those with real stories), source list, Clear filters,
  "Updated … (Cambodia time, UTC+7)", featured card (drawing left, category, headline, source, date, "Read article"), Latest news cards
  with a picture of one size and "Load more"; right: Upcoming economic events (date/time UTC+7, flag, currency, impact badge, countdown,
  "View calendar") and TradingView's Top stories with its attribution. English and Khmer, all three themes, phone order kept.
- Same data as before: `/api/market-news` (Fed, ECB; headlines only), `/api/econ`, TradingView widget. No API changed, no summary or
  picture invented: pictures are our own drawings (`artOf`) labelled "Illustration"; categories from the source and the publisher's own words.
- Found and fixed before the end: the first CSS reused `.eventline`, `.badge`, `.events` and `.thumb`, which belong to the Dashboard, the
  Economic calendar and the Academy. All new names now start with `news`/`nevent`/`nbadge`. Dashboard rows and badges measured identical to 3010.
- Files: `components/News.tsx`, `components/Upcoming.tsx` (only News uses its panel; Dashboard uses only `useUpcoming`/`impactName`, unchanged),
  `app/clean.css` (news block), `lib/newsView.ts` (`CATEGORIES`, `categoriesOf`), `tests/views.unit.test.ts`, `docs/NEWS_REDESIGN.md`,
  `docs/screenshots/news-redesign/` (reference, 2 before, 12 after).
- Tests on a copy without `data/` and `.env.local` (built with `ATC_MARKET_PORT=3121`): tsc PASS; `npm test` 197/197; build PASS;
  `test:api` 31/31; `test:mt5` 29 + 27/27; `test:ui` 27/28; `test:market-ui` 41/43.
  - `test:ui` failure "a quick tap right after a dialog closed is not lost" (Settings page, before News opens): also fails 3/3 with my five
    files put back to `HEAD`. Pre-existing, not caused by this work.
  - `test:market-ui` failure "Dlow ICT Liquidity & FVG: added from the menu…" (0 gaps painted): also fails with my files back at `HEAD`, so
    it comes from the uncommitted ICT work; "guests and members watch one shared feed" fails because the test before it left no page.
  - News tests in `ui.test.mjs` ("say when a feed is missing", "no page is wider than the screen at six widths") PASS.
- Browser checks (copy, real feeds, 375/768/1440 px): search, chips, source, Clear filters, Load more, details sheet, Read article link
  (publisher, new tab), loading skeleton, feed error, empty feed, countdown (GDP 23 Dec 20:30 UTC+7 matched), no sideways scrolling.
- NOT TESTED: physical iPhone, iPad, Android; Safari and Firefox. The TradingView widget still scrolls inside its frame and is in English.
- Codex review prompt: review the uncommitted News page changes (`components/News.tsx`, `components/Upcoming.tsx`, the news block of
  `app/clean.css`, `lib/newsView.ts`) against `AGENTS.md` and `docs/NEWS_REDESIGN.md`. Look for: any invented headline, summary, picture or
  event; a category that could be wrong or empty; CSS that reaches other pages; a filter or Load more state that hides stories; missing
  Khmer labels; contrast in midnight and emerald; anything that changes `/api/market-news` or `/api/econ`.

## 2026-12-21 16:39: ICT clean chart (owner's request "remove excessive visual clutter")

**On 3010 since 16:42** (owner: "Put it on 3010"). Committed 2026-12-22. Branch `ict-liquidity-fvg`. Backup before:
`backups/angkor-backup-2026-12-21_164213-160` (checked undamaged). After: PILOT, site and health 200, record counts unchanged. Seen on
real XAUUSD.std H1: 3 Buyside, 2 Sell Side, 1 bullish gap, no history. **VPS bridge disconnected since 16:29:23** (13 min before the
restart; `npm run market -- status`): the chart shows the last prices; the owner checks the VPS (`C:\DlowMarketData\STATUS.cmd`).
- Cause: the defaults painted all history (40 taken levels, 40 filled gaps) plus up to 30 lines and 20 gaps: 102-110 objects on real
  candles. No duplicates, overlaps or stale layers found.
- New `ictVisible` (lib/ict.ts): a filter of the picture only, before painting, chosen again when the result, settings or latest price
  change (`ictShown` in lib/chartEngine.ts). Nearest the price: 3 Buyside, 3 Sell Side, 2 bullish, 2 bearish; touched gaps hidden
  (`touched` recorded beside `mitigated`, never changes it); gaps under 0.15 × the ATR at confirmation (`atr` recorded) hidden, or ticks,
  or off; history off; no border. Settings version 4; v3 saves still at the old defaults take the new ones.
- Painter paints what it is given (no own history filter); unused `countShown` removed.
- Files: lib/ict.ts, lib/ictPaint.ts, lib/chartEngine.ts, components/IctSettings.tsx (General → Clean chart), tests/ict.unit.test.ts,
  tests/ict-paint.unit.test.ts, tests/market-ui.test.mjs (new clean-chart test with same-minute before/after), ICT docs, screenshots f10, f11.
- Tests: `npm test` 196/196; tsc PASS; ICT browser tests 3/3 PASS on a copy (FIXTURE); whole market-ui 40/43 (two drawing tests fail also
  on commit `2a83b9c`, see the ICT test report; the third follows from them).
- Real candles (3010, read as a guest, nothing written): 8-9 objects shown instead of 102-110.

## 2026-12-21 15:53: new look of the ICT fair value gaps (owner's request)

**On 3010 since 15:58** (owner: "Put it on 3010"). Committed 2026-12-22. Branch `ict-liquidity-fvg`. Backup before:
`backups/angkor-backup-2026-12-21_155822-025` (checked undamaged). After: PILOT, site and health 200, all record counts unchanged
(chart_drawings=3, user_settings=3, sync_history=67). Seen in the browser pane with real XAUUSD.std H1 prices: open gaps end with the lines,
"FVG" inside a red gap.
- Open gaps end where the open liquidity lines end (`extendBars`, 5, past the latest candle), never at the chart's edge; filled ones at
  the filling candle. Bullish `#16a34a`, bearish `#dc2626`, 12%, 1 px solid border. "FVG" 500 11 px (setting), the gap's colour,
  right-aligned 5 px inside, centred, hidden when the box is too small or the word would touch a liquidity label. Rules unchanged.
- Saved looks of versions 1 and 2 still at the old gap defaults take the new ones; chosen values stay (`cleanIct`, version 3).
- Word margin 3 px → 1 px: the wider margin hid every "FVG" next to a Sell Side label once both ended at the same point.
- Files: `lib/ict.ts`, `lib/ictPaint.ts` (also `.ts` import endings), `components/IctSettings.tsx`, `tests/ict.unit.test.ts`,
  new `tests/ict-paint.unit.test.ts`, `tests/market-ui.test.mjs`, `package.json`, ICT docs, screenshots.
- Tests: `npm test` 192/192; tsc PASS; on a copy (FIXTURE) both ICT browser tests PASS. Whole market-ui suite: see below when it ends.
- 3010 window closing (15:30–15:32): no crash record, owner did not close it. Likeliest cause (NOT PROVEN): the start-up script ends, Windows
  reuses its process number, and a tree stop of an unrelated process with that number also closes the 3010 window. Not fixed yet.

## 2026-12-21 15:28: new look of the ICT liquidity lines (owner's request)

**On 3010 since 15:32 (owner: "Put it on 3010"). Committed 2026-12-22** (branch `ict-liquidity-fvg`).
- 3010: backups `angkor-backup-2026-12-21_152921-119` and `_153202-828` checked complete; build PASS (feed 3020); only 3010 restarted;
  PILOT; site and market health 200; record counts unchanged. Seen with real prices (H1): new colours, labels and 5-bar ends; a guest's
  saved old look was updated automatically.
- Fixed after the first look on 3010 (15:29): a Buyside label lay over an FVG label (the overlap check compared only where words start);
  now whole label boxes are compared. Both ICT browser tests PASS again on the copy.
- **3010 went down between 15:30:07 and 15:32:05** while only the test copy was being worked on: its whole window was gone, no crash
  record (the window stays open after an error). Cause NOT PROVEN (possibly closed by hand). Started again at 15:32 by the scheduled task.
- Buyside green `#16a34a`, Sell Side red `#dc2626`, solid 1 px; labels "Buyside" above / "Sell Side" below the right end of the line,
  600 12 px, 5 px offset, the line's colour, no background, right-aligned at the line's end. Active lines end 5 bars past the latest
  candle; new setting "Bars past the latest candle" (General, 0–500). FVG look and all rules unchanged ("FVG" word pinned at 9 px).
- Saved settings of version 1 still at the old look take the new one; chosen colours, line style and size stay (`cleanIct`, unit test).
- Files: `lib/ict.ts`, `lib/ictPaint.ts`, `lib/chartEngine.ts` (bar step), `components/IctSettings.tsx`, `tests/ict.unit.test.ts`,
  `tests/market-ui.test.mjs`, ICT docs, screenshots.
- Tests: `npm test` 188/188, tsc PASS; on a copy (FIXTURE) both ICT browser tests PASS with checks of colour, width, font, offset, alignment
  and extension. Whole market-ui suite NOT run again.

## 2026-12-21 15:15: ICT indicator "Dlow ICT Liquidity & FVG" on 3010

**On 3010 since 15:10 (owner asked "Put the ICT indicator on 3010"). Not committed:** 3010 runs the working tree on top of `22b00f2`.
Owner's brief: BSL, SSL and FVG only (no order blocks, BOS, CHoCH, MSS, IFVG, premium/discount, signals or trading).

- New: `lib/ict.ts` (rules), `lib/ictPaint.ts` (painting), `components/IctSettings.tsx` (Inputs, Style, Visibility, General, presets),
  `tests/ict.unit.test.ts`, `tests/chart-engine/ict-bench.mjs`, `docs/ICT_INDICATOR_{PROGRESS,GUIDE,ALGORITHM,TEST_REPORT}.md`,
  `docs/screenshots/ict-indicator/` (10 pictures, 34 s video).
- Changed: `lib/chartEngine.ts` (`ict()`, `ictResult()`: closed candles only, one candle per close, settings without a new chart),
  `lib/toolPrefs.ts` (`Prefs.ict`: follows the account, local for guests), `components/Chart.tsx` (menu group "ICT / Smart Money
  Concepts", legend chip), `app/native.css`, `tests/market-ui.test.mjs` (2 tests, video helper), `tests/browser.mjs` (opt-in recorder),
  `tests/chart-engine/serve.mjs`, `package.json` (unit test), `CLAUDE.md` (pointer).
- Tests: unit 187/187 (19 new); tsc PASS; on a copy (FIXTURE) market-ui 42/42, api 31/31; speed: no measurable cost at 1k/5k/10k candles.
- 3010: backup `backups/angkor-backup-2026-12-21_150340-146` checked; build PASS (feed 3020); only 3010 restarted (scheduled task);
  PILOT; record counts unchanged (sync history +1); seen as a guest with real prices on H1.
- Not tested: hand comparison with real candles, signed-in member on 3010, physical phones, Safari/Firefox. Not built: HTF overlay,
  replay, multi-chart (API only).
- Owner: look at it, approve a commit (suggested: a new branch on top of `chart-upgrade-task-o`).

## 2026-12-21 13:47: chart upgrade (Task O) on 3010

**On 3010 since 2026-12-21 13:46** (owner approved "Yes, rebuild 3010"): pilot backup `backups/angkor-backup-2026-12-21_134544-436` checked (complete), build PASS from commit `22b00f2` (branch `chart-upgrade-task-o`, pull request MeNgBIU/Web-dlow1#1), feed port 3020 in the build, only 3010 restarted (by the Windows task "Dlowfinancial pilot"; 3020 kept running), mode PILOT, all record counts the same; new empty table `chart_drawings` (migration 7). Seen there as a guest: live XAUUSD.std, the new toolbar (seven groups, object list), no Disconnected. The pull request is not merged: 3010 runs the branch, not `main`.
Owner: sign in to the website and the MT5 demo account again if the session ended.

## 2026-12-21 14:10: chart upgrade (Task O), new tests and speed report (work in progress)

**Not committed, not on 3010. No app code changed in this part.** The owner sent the Task O brief again; it was continued, not started over.

- Six new browser tests in `tests/market-ui.test.mjs` (object manager, tool library and favorites, templates, Fibonacci levels, several drawings with mouse and finger, dark theme at 390/360 px). Whole `test:market-ui` on the copy (port 3121, FIXTURE): 40/40.
- One older test fixed: the magnet check assumed the snapped anchor stays near the press (it depends on the invented prices). Cause found, not a chart fault.
- New: `CHART_TEST_REPORT.md`, `CHART_PERFORMANCE_REPORT.md` (old 1b543f3 against new: faster everywhere; panning with 250 drawings not better; single slow frames on prices with 250 drawings, cause NOT PROVEN). `CHART_FEATURE_MATRIX.md` and `CHART_UPGRADE_PROGRESS.md` updated.
- Not tested: physical phones; real prices in these tests (by design). No videos made.

## 2026-12-21 11:45: chart upgrade (Task O), all test suites run (work in progress)

**Not committed, not on 3010.** Details, results and what is left: `CHART_UPGRADE_PROGRESS.md`.

- All suites ran on a copy built with `ATC_MARKET_PORT=3121`, FIXTURE prices: unit 168/168, mt5 29 + 27, api 31/31, ui 28/28, market 24 + 21, chart 18/18, market-ui 34/34 after five fixes.
- The five fixes are in `tests/market-ui.test.mjs` only: the test's price, a wait for a whole picture, the larger handles for fingers, drags inside a short plot, and the account's tool settings cleared between tests. No product code changed in this step.
- Two small design points on the phone screenshots wait for the owner (in the progress file).
- 2026-12-21 (owner approved "fix both"): the FIXTURE label is no longer covered on phones (`app/drawing.css`, new checks in `tests/market-ui.test.mjs`).
  The second point was a misreading: the Khmer tab is whole, so nothing was changed there.

## 2026-12-21 00:46: motion and small interactions on all pages (owner's request)

**In the project folder since 2026-12-21 00:46 (owner approved), committed as `f754101` on `main` (local, owner approved), not pushed.**
**On 3010 since 2026-12-21 00:57** (owner approved): pilot backup of 00:55 checked, build PASS, only 3010 restarted, tailnet only, PILOT, real closed, all counts the same, VPS connector back with a free slot. Seen there as a guest in a temporary browser profile, computer and phone size: real Lirunex history, dialogs, menu, all pages, sign-in pages; no page errors. An MT5 sign-in after the restart was NOT seen. Made and tested on a copy; the files here are the tested ones. Type check and unit tests ran here again, and 3000 (development) shows it without page errors. No layout, colour, figure, server rule or translation was redesigned. No new library.

- **Audit** with 20 points, what the request names but the website does not have, before and after numbers, and limits: `MOTION_AUDIT.md`. **Rules and parts** for later work: `MOTION_SYSTEM.md`.
- **New:** `components/motion.ts`, `app/motion.css`. Five durations and three curves in `app/globals.css`, used by every style sheet.
- **Things leave softly:** dialogs, sheets, lists and the drawing bar. A copy without function fades; the real one is gone at once, so nobody waits.
- **The mark of the chosen item slides:** tabs, periods, account type, timeframes, side menu, phone bar. The side menu folds in 280 ms.
- **A press shows** on every button and row. Hover is only for devices with a pointer. The four figures no longer react to it.
- **Work in progress shows** on Connect, Refresh, Choose, Disconnect, Delete, Save and Publish, and they cannot be pressed twice. Connecting has one bar for each of the three steps the server reports, no percentage.
- **Phone:** a sheet can be pulled down by its head.
- **Sign-in and Admin pages:** CSS only, because their security policy allows no script. So no spinner there.
- Changed: `app/*.css`, `app/layout.tsx`, `components/{Accounts,App,BrokerParts,Brokers,Calendar,Chart,ChartStyle,Lessons,Parts,Sections,SelfConnect,ui}.tsx`, `lib/server/html.ts` (styles only), `tests/{ui,market-ui}.test.mjs`.
- Films and pictures, SIMULATED and FIXTURE: `docs/screenshots/motion/`. Tests: `TEST_REPORT.md`.

### Codex review prompt

> Review the commit "Motion and small interactions on all pages" against `AGENTS.md`, `docs/MOTION_SYSTEM.md` and `docs/MOTION_AUDIT.md`. Files: see the list above.
> Look for: a copy (`.leaving`) that stays, can be pressed, focused or read out, holds a password or id, or swallows a tap on the chart; a button that stays busy after an error or a lost connection; a step bar that says more than
> the server reported; movement with "reduce motion" on; a hover rule outside `@media (hover: hover)`; a chart that is built again, loses its view or shows a price later; a sheet that closes while its content is scrolled; text that
> jumps in Khmer. Report file, line and a way to reproduce. Do not edit code.

## 2026-12-20 22:30: drawings in steps of 45 degrees (owner's request)

Committed as `280130c` on `main` (local, owner approved), not pushed.
**On 3010 since 2026-12-20 22:34** (owner approved): pilot backup of 22:33 checked, build PASS, only 3010 restarted, tailnet only, PILOT, real closed, all counts the same, VPS connector back with a free slot. Seen there as a guest in a temporary browser profile with real Lirunex history: free line, button on (the line stayed), level, upright, diagonal, ellipse, circle, channel; the same record on M15, M30, H1, H4, D1 and after a reload, the mode still on, then off and free again; no page errors. The last MT5 session had already ended before the restart; a sign-in after it was NOT seen.

Reference: TradingView's post of 2024-08-08 about 45-degree alignment on mobile. The screenshot named in the request did not arrive in the session, only its text.

- **The angle button** is in the bar of the selected drawing, and alone on the chart while a tool is chosen that can use it. It is filled with blue while it is on. It stays on for new drawings, other symbols and timeframes, and after a reload, until it is pressed again (`atc:align` in this browser). On a computer Shift does the same for as long as it is down.
- **It works** when a line is drawn and when an end is dragged: 0, 45, 90 ... 315 degrees as seen on the screen. Level: both ends get the same price, the same number. Upright: the same moment. Diagonal: the end stands on a candle and its price is calculated there.
- **It never moves a saved drawing by itself.** Moving a whole drawing is free. On another timeframe or zoom a 45-degree line has another slope on the screen, because time and price are what is kept.
- **Shapes:** rectangle with equal sides, round ellipse, circle (its second anchor in one of the eight directions), channel (its first line in one of the eight directions).
- **Three new tools: Ellipse, Circle, Parallel Channel.** They did not exist; the request named them among the tools. With the rectangle they share one button of the toolbar (it shows the last one; a small list opens beside it), so the toolbar still fits. A channel needs a third press or tap for its width.
- **Magnet and alignment are two modes.** With both on, a level line keeps the price of its first anchor, an upright one ends at a price of its candle, and on a diagonal the angle wins.
- **Different from TradingView:** there, the post says, the drawing that is already selected is turned when the mode is switched on. Here it is not (point 5 of the request).
- **Found and fixed on the way:** a click on a drawing, then drawing something else quickly, then a click on the first one opened its settings, as if it was a double click.
- Files: new `lib/align.ts`, `tests/align.unit.test.ts`; changed `lib/{chartEngine,drawings,drawingStyle}.ts`, `components/{Chart,ChartStyle,ui}.tsx`, `app/native.css`, `package.json` (test list), `tests/{market-ui.test.mjs,chart-look.unit.test.ts}`. No new dependency.
- Films and pictures (FIXTURE): `docs/screenshots/angle-alignment/`. Tests: `TEST_REPORT.md`.

### Codex review prompt

> Review the commit "Drawings in steps of 45 degrees, and three new shapes" against `AGENTS.md` and `docs/NATIVE_CHART_ARCHITECTURE.md` (Drawings). Files: see the list above.
> Look for: a saved anchor that changes without the person dragging it (switching the mode, zoom, size, timeframe, reload, a click on an end); a level line whose two prices differ, an upright one whose moments differ; a diagonal that is not at 45
> degrees on the screen when it is let go; Shift that stays on; the magnet switched by the alignment or the other way round; a channel without width or with an anchor lost; an ellipse or circle far bigger than the screen that makes the chart slow; a
> drawing that a finger cannot finish. Report file, line and a way to reproduce. Do not edit code.

## 2026-12-20 21:52: settings for drawings, candles and the look of the chart (owner's request)

Committed as `d66c9ab` on `main` (local, owner approved), not pushed.
**On 3010 since 2026-12-20 22:00** (owner approved): pilot backup of 22:00 checked, build PASS, only 3010 restarted, tailnet only, PILOT, real closed, all counts the same. Seen there as a guest in a temporary browser profile with real Lirunex history: a rectangle and a trend line with words kept the same record on M15, M30, H1, H4, D1 and after a reload, the dark theme stayed, no page errors.
**MT5:** the timeout of 20:46 did not stay: the member signed in at 21:01:12 and the scheduled sync of 21:16 passed. The restart of 22:00 ended that session; a sign-in after it was NOT seen.

- **A drawing** is opened with two clicks or taps, or with Settings in the new small bar of the selected drawing (colour, line style, line width, settings, lock, hide, delete). Sections: Style, Text, Coordinates, Visibility; each tool has only what fits it (`CAN` in `lib/drawingStyle.ts`). Every change is on the chart at once. Done, the cross and a click beside the dialog keep it as one step of undo; Cancel leaves the drawing as it was.
- **Words on a drawing:** trend line, ray, arrow, horizontal and vertical line, rectangle, text. Painted on the canvas as plain text, never read as HTML. The place is calculated from the anchors for each picture, so the anchors never change.
- **Chart settings** has three sections now: General (what was there), Symbol (body, borders and wicks: on or off, and six colours), Appearance (website, light, dark or custom; background, both grids, texts of both scales, crosshair). Each of the last two has Reset to default. No price, quote or source control came back.
- **Two new tools, Ray and Arrow.** They did not exist; the owner's request named them among the tools.
- **Kept:** the settings of a drawing are in the drawing, so on all 21 timeframes. The record is version 3; version 2 is read as it is and written as 3 with the next change. The look of the chart: `atc:look:<workspace>` in the browser and, for a member, `chart-look` in `user_settings` (`/api/market/look`; no migration of the database). A guest's stays in the browser.
- New colours are set on the same chart (`recolor`): not made again, the view stays, the price stream is not opened again. Tested.
- **To know:** lock and hide of one drawing are kept after a reload. Lock and hide of all drawings (left bar) are as before. A hidden drawing comes back with the button "1 hidden" on the chart. A drawing switched off on every timeframe becomes hidden, so it can be found again.
- **To know:** drawings are still kept in the browser only, not in the account.
- **Found and fixed on the way:** a line of our own table style went through the native chart above the time scale; it was nearly invisible on a light chart (`.plot td` in `app/native.css`).
- Files: new `lib/{color,drawingStyle,chartLook}.ts`, `components/{ChartStyle.tsx,useLook.ts}`, `app/api/market/look/route.ts`, `tests/chart-look.unit.test.ts`; changed `lib/{chartEngine,drawings}.ts`, `components/{Chart,ui}.tsx`, `app/native.css`, `package.json` (test list), `tests/{market-ui.test,browser}.mjs`. No new dependency.
- Pictures (FIXTURE): `docs/screenshots/chart-customization/`. Tests: `TEST_REPORT.md`.

### Codex review prompt

> Review the commit "Settings for drawings, candles and the look of the chart" against `AGENTS.md` and `docs/NATIVE_CHART_ARCHITECTURE.md` (Chart, Drawings). Files: see the list above.
> Look for: a drawing whose time, price or id is changed by a style, by text, by the dialog or by reading an old record; a wrong saved value that breaks the chart; text that could be read as HTML; a guest's or another member's look that is shown or
> written for someone else (`/api/market/look`, `components/useLook.ts`); a colour change that makes the chart again, moves the view or opens the price stream again; work for every price that grows with the number of drawings; a locked drawing that can
> be moved or deleted. Report file, line and a way to reproduce. Do not edit code.

## 2026-12-20 20:37: drawings stay on every timeframe (owner's request, bug fix)

**Root cause, two faults:**

1. `components/Chart.tsx` gave the engine a storage key that ended with the timeframe (`Native:<server>:<symbol>:H1`), and `lib/chartEngine.ts` loaded and saved the drawings under it. Every timeframe had its own list.
2. Hidden behind it: `logicalToCoordinate()` of Lightweight Charts 5.4.0 answers 0 for a place between two candles. Saved anchors were always time and price, but an H1 anchor on H4 is mostly between two
   candles, so it would have been painted at the left edge. Changing the key alone was not enough.

- **Now:** one list for each person (or guest), price source and exact symbol, on all 21 timeframes. Move, resize, colour, delete, undo and redo work on the one object. Lock, hide and magnet stay when the timeframe changes. Two tabs do not overwrite each other.
- A member's drawings are no longer shown to another member or a guest of the same browser. `/api/broker/connection` sends an opaque `workspace` name for it. No database change: drawings are still in the browser.
- Drawings of earlier versions are copied once, the old records stay. How it works: `NATIVE_CHART_ARCHITECTURE.md`, section Drawings.
- **To know:** old records do not say who made them. The first person (guest or member) who opens the chart after the update keeps them. **Sign in first on 3010**, or the guest gets them.
- **To know:** Remove drawings without a selection now clears the symbol on all timeframes; the question says so (the only text that changed). Undo brings them back.
- On M1 the server keeps about four trading days. A line that begins earlier is drawn with an estimated start; its saved time does not change.
- Not added: line width, fill and a choice of timeframes for one drawing. There is no settings dialog for drawings, and line width and fill were never settings. Undo, lock and hide are not kept after a reload, as before.
- **Found, not changed:** after about ten quick reloads the chart can say "Too many charts are open right now" for some seconds: the market data server counts reloaded pages for a while. Seen once in the tests.
- Files: `lib/{drawings,chartTime}.ts` (new), `lib/chartEngine.ts`, `components/{Chart,App}.tsx`, `lib/server/auth.ts`, `app/api/broker/[action]/route.ts`, `package.json` (test list), `tests/drawings.unit.test.ts` (new), `tests/{market-ui.test,browser}.mjs`.
- Pictures and film (FIXTURE): `docs/screenshots/drawing-sync/`. Tests: `TEST_REPORT.md`. Committed as `4db5505` on `main` (local, not pushed).
- **On 3010 since 2026-12-20 20:43** (owner approved): pilot backup of 20:42 checked, build PASS, only 3010 restarted, tailnet only, PILOT, real closed. Seen there as a guest in a temporary browser profile with real history: a rectangle and a trend line kept the same record on 21 of 21 timeframes, an old H1 record was copied once and stayed as it was, no page errors. Counts after the restart are the same, except one more audit event (next line).
- **MT5 after the restart:** the restart ended the open session. Two new sign-ins of the member were refused: 20:43:59 `identity-mismatch` (also seen after the two restarts before) and 20:46:30 `timeout`. The connector is back and its slot was free at 20:46:41. Cause not examined; this change does not touch the MT5 code. A successful sign-in after the restart was NOT seen.

### Codex review prompt

> Review the commit "Drawings stay on every timeframe" against `AGENTS.md` and `docs/NATIVE_CHART_ARCHITECTURE.md` (Drawings). Files: `lib/drawings.ts`, `lib/chartTime.ts`, `lib/chartEngine.ts`, `components/Chart.tsx`, `components/App.tsx`, `lib/server/auth.ts`.
> Look for: a drawing lost, doubled, rounded or moved by changing the timeframe, by loading older candles, by a second tab or by undo; an old record that is changed, imported twice or given to two people; a drawing of one
> person, source or symbol shown to another; a personal detail or MT5 number in the browser's storage; a request for older candles that never stops; work for every price that grows with the number of drawings. Report file, line and a way to reproduce. Do not edit code.

## 2026-12-20 19:42: coloured cards for the four P&L figures (owner's request and reference picture)

- The four figures of the P&L page (Calendar, Trade history and Analytics share them) are now cards with an icon, a soft colour and a large value. Frontend only: the calculations, server, database, sync and connector were not touched.
- `components/MetricCard.tsx` (new): icon, label, value, unit, colour, positive / negative / neutral, loading, not available. `null` is shown as "—", never as zero, and a missing result is grey, not red.
- Net P&L takes its colour and icon from the result itself: above zero green, below zero red, zero grey. Win Rate purple, trades blue, Profit Factor amber. Teal, cyan, indigo, orange, emerald, rose and slate are ready and not used yet.
- **New:** a loading bar while figures are on their way. After a failure, or when no MT5 session is open, a dash as before.
- Colours are the ones in the owner's text. They differ a little from the picture (the red there is darker). The two dark themes make their own tones from one colour each; the owner's text did not name any.
- The layout follows the room beside the menu: four, two (tablet and phone) or one (320 pixels) beside each other, always one height.
- **To know:** contrast of the amber icon on its square is 2.86:1 with the given colours, a little under the 3:1 advised for icons. The label beside it says the same, so it was kept.
- Files: `components/{MetricCard,Calendar}.tsx`, `app/sections.css`, `tests/ui.test.mjs` (two new tests). Pictures: `docs/screenshots/pnl-cards/` (invented journal entries and SIMULATED accounts; with the reference: `reference-and-result.jpg`).
- Tests: `TEST_REPORT.md`. Not seen with the real Lirunex account or on a physical phone. Committed as `d203614`, in `main`, not pushed.
- **On 3010 since 2026-12-20 19:46** (owner approved): pilot backup of 19:45 checked, build PASS, only 3010 restarted, records identical, VPS connector back with a free slot, tailnet only, PILOT, real closed. Cards seen there as a guest, not with the real account. The restart ended the MT5 session that was opened at 19:44.
- **`npm run backup` alone copies the main site's data, not the pilot's.** For 3010 set `ATC_DB_FILE`, `ATC_MT5_PILOTS_FILE` and `ATC_MEDIA_DIR` to `data/mt5-pilot/` (`site.db`, `pilots.json`, `media`) first.
- The server clock on the VPS is still wrong: at 19:46 the newest stored trade was shown at 21:27. Until it is set, a trade after 22:00 Cambodia time is put on the next day.
- **Codex review prompt:** review the commit "Coloured cards for the P&L figures" on branch `dlowfinancial-pnl-cards` against `AGENTS.md`. Look for: a figure that differs from before for the same data; a missing or failed result shown as zero, as a loss or as loading for ever;
  a wrong colour, icon or currency after changing the account, month, year, range or currency; a value or unit cut off; a style another page used. Report file, line and a way to reproduce. Do not edit code.

## 2026-12-20 18:52: first closed trades of the real Lirunex demo account, and its server clock

- Signed in again at 18:32 (the refusal of 18:23, `terminal-unavailable`, did not come back). 41 deals: the deposit and 20 closed `BTCUSD.std` trades, all losses, net -9,586.00 USD, no commission or swap reported.
- **PASS, real broker data:** 100,000.00 - 9,586.00 = 90,414.00, equal to the balance MT5 reports. Still not compared with an MT5 HTML report.
- **Found: trade times are 2 hours too late on the website.** The last trade is shown at 20:21, but it was read at 18:32. The server clock is therefore UTC+2 today, while `server_timezone` on the VPS is empty (UTC).
  A trade between 22:00 and 24:00 Cambodia time would land on the next day. Today's total is not affected. Whether the clock follows New York (`NY+7`) or Europe (`Europe/Athens`) in summer is unknown.
- **Do not run `reconcile --zone UTC` now:** both sides would have the same wrong clock and could be called a match. First set the zone on the VPS (RUNBOOK part E), sign in again, then use the same zone in the command.
- A scheduled sync has not run yet: an open Dashboard (old version), calendar or analytics page starts its own sync first. The owner chose not to wait for it before the restart of 19:13.

## 2026-12-20 18:50: one Dashboard for everyone (owner's request)

- The approved Dashboard V5 (banner, watchlist, events, news, Academy) no longer gives way to trading figures after a sign-in or an MT5 connection. Only the banner's heading and button change:
  guest "Connect your MT5 account" / Connect MT5; signed in "Welcome, <name>" / Connect MT5; with a linked MT5 account "Welcome, <name>" / View P&L Calendar. The name comes from the account.
- Gone from the Dashboard: the "Read-only access" label with shield and line, the account card, the five figures and the P&L graph. They stay on P&L calendar, Analytics and MT5 accounts. No calculation, stored data,
  server, Hybrid Sync or connector code was changed. The connection itself stays read-only.
- **To know:** the Dashboard no longer asks for account data, so opening it does not start a sync any more. Opening the P&L calendar does, and the scheduled sync is as before.
- "Linked" also covers an account whose MT5 session has ended: its history is still in the calendar, which shows that a new sign-in is needed.
- Phone: the picture in the banner is 88 instead of 122 pixels high, because the banner lost a line and the candles would have touched the text.
- Files: `components/{Dashboard,Sections,App}.tsx`, `app/sections.css`, `tests/ui.test.mjs`. Pictures before and after: `docs/screenshots/dashboard-same-for-all/` (SIMULATED).
- **On 3010 since 2026-12-20 19:13** (owner approved): backup 19:12 checked, build PASS, only 3010 restarted, records unchanged, VPS connector online, tailnet only, PILOT, real closed. Guest Dashboard seen there. The restart ended the MT5 session. Committed on branch `dlowfinancial-dashboard`, not pushed.
- **Codex review prompt:** review the commit "One Dashboard for everyone" on branch `dlowfinancial-dashboard` against `AGENTS.md`. Look for: an account figure or "Read-only access" left on the Dashboard; a figure that can no longer
  be found on the P&L pages; a wrong heading or button for a guest, a user without MT5 or a linked account; a name shown as HTML; a style removed that another page uses. Report file, line and a way to reproduce. Do not edit code.

## 2026-12-20 17:51: clear roles, admin dashboard, pilot and production mode (owner's request)

**What was unclear (audit):** four different things looked like one. A website role (admin or member), an earlier "pilot member" with an access code, the approval of one MT5 number, and the lock on
real accounts were all called "pilot" or "owner". There was no admin account and no admin sign-in page, and each approval needed a command.

| Now | Meaning |
|---|---|
| Guest | Not signed in. Not a role in the database |
| USER (`member`) and ADMIN (`admin`) | Website roles in `users.role`. Nothing to do with MT5 demo or real |
| Pilot mode (default, in use) | Each MT5 number is approved by an admin, for demo on the admin page |
| Production mode | A verified Lirunex demo server is enough. The command refuses until a demo report matched and an admin exists |
| Real accounts | Closed. `real test <account id> <server key> <login>` opens exactly one. `real everyone` needs production and a matched real report |

- **Admin:** `/admin/login` and eight sections (`app/admin/[[...view]]/route.ts`, `lib/server/admin.ts`). Only stored facts are shown; what is unknown is "—". The mode is on every page.
  An admin can disable, enable and sign out users, approve and remove demo numbers, end sessions and fetch the news. The admin role, the mode and real accounts are changed only on the PC.
- **Users:** name, email, role, profile and Sign out are in Settings and on `/account`. The connect form is the approved one, with three named steps and clearer messages.
- **Rule changed, for the owner to know:** a matched demo report was needed before any real account. It is now needed for production mode. One real test account can be opened before that, by the owner only, because that test is itself the check.
- **Kept:** access codes of earlier pilot members still work (link at the end of the sign-in page). No data was changed, no migration. The VPS needs no update for this.
- **PENDING, owner:** make the admin account (`account admin <id>`); exact names of the Lirunex real servers; the real test. **Real account: NOT TESTED.** Production mode: OFF.
- **On 3010 since 2026-12-20 18:00** (owner approved): backup 17:59 checked, build PASS, only 3010 restarted, records unchanged, VPS connector back online, address tailnet only. Seen there as a guest: admin pages lead to `/admin/login`, an action without sign-in and a form from another site are refused, mode PILOT, real closed. The restart ended the open MT5 session. Committed on branch `dlowfinancial-accounts`.
- **Real demo account, before the restart:** one manual Refresh and several syncs on viewing the page PASS (about 1.3 s each). A scheduled sync has not run yet. Tests: `TEST_REPORT.md`. Pictures: `docs/screenshots/accounts/` (SIMULATED).
- Owner guide in Khmer: `OWNER_GUIDE-KH.md`.

### Codex review prompt

> Review `app/admin/[[...view]]/route.ts`, `lib/server/admin.ts`, `lib/server/auth.ts`, `lib/server/mt5host.ts` (`operation`, `approved`, `realOpen`, `setApproval`) and `scripts/mt5-pilot.mjs` (`mode`, `real`).
> Look for a way for a normal user to become admin or to reach an admin action, for a request from another site that an admin's browser would carry out, for a real account that connects without the owner's
> command in either mode, for a demo approval that lets a real login through, and for private data in the admin pages. Do not edit code.

## 2026-12-20 17:16: first real Lirunex demo account connected

- The owner approved one login (ending 442) for their website account and connected it at the private HTTPS address at 17:13, with the investor password typed by themselves.
- **PASS, real broker data:** sign-in, balance and equity (100,000.00 USD each, floating 0), history of December (one deal, the opening deposit, not counted in P&L), first sync 1.2 s, sync on viewing the page 1.5 s, no refusal.
- **PENDING:** closed trades, so also P&L, commission, swap and the comparison with an MT5 report; the scheduled sync; the broker's time zone (`zoneVerified` is false, so the day of a trade is not proven yet).

## 2026-12-20 17:01: simpler Chart settings, native chart first for everyone (owner's request)

- **Chart settings** has four rows and the close button: Volume, Timezone, Save PNG, Reset view. Gone from it: symbol information with bid, ask and spread, chart source, the storage note, the licence line and
  the grid lines switch (not in the owner's list; the grid stays on, an earlier choice is kept, and nothing on screen changes it now).
- **Native chart first** for guests and members. An earlier choice of Public widget or Demo in a browser is kept. The source is chosen in Settings > Chart source. Symbol information opens from the feed warning only.
- **Licences:** the notice, the link to TradingView and the Apache licence are on Settings > **About & Licenses** (`#credits`) and in Help. The notice text is the same as the NOTICE file of v5.4.0.
- **On 3010 since 16:58** (owner approved build and restart): backup 16:56 checked, build PASS, only 3010 restarted, records unchanged.
- **Guests are on again since 2026-12-20 17:02** (owner asked): `market public`, only 3010 restarted. Seen as a guest with real candles: 21 of 21 timeframes, the four controls at 1440 and 390 pixels, personal data closed, tailnet only.
- Before that, guests were off on 3010: `market private` was run by hand at 16:41, after the release; it was left like that. A guest sees "Sign in to see the broker's prices." `market public` and a restart turn it on.
- Files: `components/{Chart,App,Preferences}.tsx`, `app/native.css`, `tests/{market-ui,ui}.test.mjs`. No server code. Tests on a copy: see `TEST_REPORT.md`. Pictures: `docs/screenshots/chart-settings/` (FIXTURE).
- **NOT TESTED:** real phones, live ticks (market closed). With the real feed, Phnom Penh time can be chosen only after the server clock is measured (market open).

## 2026-12-20 16:18: the native chart for guests (owner's request)

- **On 3010 since 2026-12-20 16:41** (owner approved): backup 16:39 checked, build PASS, `market public`, only 3010 and 3020 restarted. Seen there as a guest: `XAUUSD.std`, 21 of 21 timeframes equal to the stored
  candles, 1440 and 390 pixels, personal data 401 or empty, P&L connector and market bridge online, records unchanged, address tailnet only, Funnel off. Going back: `market private` and a restart.
- **Switched off by default in the code.** `ATC_MARKET_PUBLIC` (`lib/server/market/access.ts`): empty = as before; `test` = everyone, but only while the site's
  own address is this PC or a private `*.ts.net` name; `confirmed` = everyone on any address. **Set `confirmed` only with Lirunex's written permission to show its prices.**
  Pilot: `node scripts/mt5-pilot.mjs market public` (writes `test`), `market private` goes back. Both need a restart.
- **One pipeline as before:** one terminal, one bridge, one market data server; a guest is one more WebSocket. Nothing on the VPS changes. A guest gets the one-minute ticket too; the name in it is a
  keyed hash of the address, not stored.
- **New limits in the market data server:** guests at most 80 % of all places (1,200 of 1,500), 40 charts behind one address, 10 for one member; 40 candle pages at once and 4 a second for one
  connection; 60 messages at once and 10 a second; 300 connections without a ticket, 20 from one address; 120 tickets a minute for one address. The newest page of a chart is made once for all viewers.
  A bridge message without a signature is refused before it is read.
- **Guests and personal pages:** P&L calendar, Trade history, Analytics, MT5 accounts, Connect MT5 and My account open `components/SignIn.tsx` and return there after signing in. All other pages are open.
  Stars for timeframes stay in a guest's browser. No other part of the design changed.
- **Seen with real Lirunex candles** (new build on port 3124, reading from 3020): a guest got `XAUUSD.std`, 21 of 21 timeframes, 29,926 closed candles equal to the stored ones. Pictures:
  `docs/screenshots/guest-chart/`.
- Files: `lib/server/market/{access,hub,tickets}.ts`, `app/api/market/ticket/route.ts`, `app/api/broker/[action]/route.ts` (says whether accounts can be made), `lib/marketFeed.ts`, `lib/market/protocol.ts`,
  `components/{App,SignIn,Chart,Timeframes,Preferences,SelfConnect}.tsx`, `scripts/{market-server,mt5-pilot}.mjs`, `.env.example`, tests.
- Tests on a copy: see `TEST_REPORT.md`. **PENDING:** live ticks and the "Market closed" label with the real feed (the server clock can only be measured when the market is open). **NOT TESTED:** real phones, many viewers over the internet.
- Only gold is offered: the bridge's `config.json` on the VPS names one symbol. More symbols are a setting there, not code.

### Codex review prompt

> Review `lib/server/market/access.ts`, `hub.ts`, `app/api/market/ticket/route.ts` and `components/App.tsx`. Look for a way for a guest to reach personal data, to get past the limits or to take every place,
> for a public address on which `test` would still let guests in, and for a personal page without the sign-in question. Do not edit code.

## 2026-12-20 15:50: Lirunex on the VPS prepared, audit of the whole project (owner's request)

- **The VPS now serves Lirunex.** Not done from here (no access). Seen on 3010: until 15:38 `lirunex-demo` was not verified and no server was offered; since 15:45 the connector
  reports `LirunexLimited-Demo` as verified, with a free slot, and is online (2026-12-20 15:51). The output of the script was not received. It was most likely the version of 15:23, without the
  changes below; it does not have to run again. Still to confirm on the VPS: the new `-CheckOnly` must say "Lirunex is the only broker already".
- **`Use-Lirunex.ps1` audited and changed:** it now waits until the connector has reached the website again (FAIL if not, 90 s); a failed stop no longer leaves
  the connector off; `-Undo` checks the earlier file before using it; `-CheckOnly` also checks the signature of the MT5 program and the free disk space; a second run
  changes nothing. It never reads `worker.secret`, deletes no history and no slot folder, and switches real-money servers of other brokers off.
- **New `vps/Measure-AngkorMT5.ps1`** (looks only): CPU, RAM and disk by number of open terminals, P&L and market data apart. **New `mt5-pilot.mjs timings`:** sign-in, waiting
  and sync times from what the website stores. Guide: `mt5-connector/RUNBOOK-KH.md`, parts I and J.
- **`mt5-reconcile.mjs` compares much more:** profit, commission, swap, fee, volume and direction of each deal; gross profit, gross loss, costs and net by day, week, month and in
  total against the totals the calendar shows; account type, currency, balance. No calculation of the website was changed; no real report exists yet.
- **Master password:** refused on purpose, as before (`not-read-only`). A master password can trade, so accepting it needs a decision of the owner.
- **Server names:** `LirunexLimited-Demo` was reported by MT5 itself. `LirunexLimited-Live-MT5` is named on public MQL5 signal pages. For `LirunexLimited-Live-MT5-2` nothing was found.
  Neither live name is in the settings. Real accounts stay locked.
- **Connect form:** all states seen at 390 and 1440 pixels (SIMULATED): `docs/screenshots/lirunex-only/states-*.jpg`. It has **no button to show the password** and **no search
  box** for servers (taken out with the broker list, because there is one server). Not added: design changes need the owner's approval.
- Files: `mt5-connector/vps/{Use-Lirunex,Measure-AngkorMT5}.ps1`, `scripts/{mt5-reconcile,mt5-timings,mt5-pilot}.mjs`, `tests/{use-lirunex,mt5-timings,mt5-reconcile}.test.mjs`, `package.json`, docs. The website's own code
  is unchanged, so 3010 needs no build. The package `mt5-connector/dist/angkor-mt5-vps.zip` was made again and equals the source.
- Tests on a copy: type check, build PASS; `npm test` 103/103; `test:api` 28/28; `test:mt5` 29/29 + 26/26 and `test:ui` 18/18 (SIMULATED); `test:market` 24/24 + 17/17, `test:market-ui` 15/15
  (FIXTURE). `npm audit` 0. No trading call found. Unsigned requests to 3010 refused (401).
- **NOT TESTED, next step of the owner:** approve a Lirunex demo login (none is approved yet) and sign in: balance, equity, history, Refresh, scheduled sync. Then the comparison with an MT5 report and the load measurements.
- **PENDING until the market opens:** live ticks, new candles, delay, the server's clock. **NOT TESTED:** iPhone Safari, physical phones.

### Proposed commit (made on 2026-12-20 with the guest chart and Chart settings added; see `git log`)

Everything since `df351d3` on `main`, in one commit, because the same files carry several of these steps:

> Lirunex-only MT5, native real-time chart, Dashboard V5
>
> - Lirunex is the only broker for new accounts, enforced on the server; older accounts keep their history
> - Native chart with 21 timeframes, market data bridge for the VPS, WebSocket server; private to named viewers
> - Dashboard V5, own illustrations
> - VPS: Use-Lirunex.ps1, Measure-AngkorMT5.ps1; fuller P&L comparison with an MT5 report; timings

### Codex review prompt

> Review `mt5-connector/vps/Use-Lirunex.ps1`, `Measure-AngkorMT5.ps1`, `scripts/mt5-reconcile.mjs` and `scripts/mt5-timings.mjs`. Look for a way to lose settings or history, a PASS without proof,
> and a difference between an MT5 report and the website that would not be reported. Do not edit code.

## 2026-12-20 15:29: Lirunex is the only broker for new accounts (owner's request)

- **One rule:** `OPEN_BROKERS` in `lib/mt5Brokers.ts` holds only `lirunex`. `brokerOpen(name)` is asked by the server and the pages. Another broker can be opened later by adding its id.
- **Server:** the connector's servers of other brokers are dropped on arrival (not listed, not stored in `broker_servers`; older rows there stay, unused and not shown); asking for one gives 403 `broker-unsupported`, also when the
  connector and the owner had approved it. Unverified servers are no longer sent to the page. MetaApi (off): other brokers are hidden, refused at the start, and refused again when the provider names the real broker.
- **Accounts linked earlier with another broker:** nothing is deleted or rewritten in the database. They show "Unsupported Broker", cannot be reconnected and are never queued for a sync. Calendar, trades and totals
  stay; the member can delete the account as before. They do not count towards the 10 accounts.
- **Connect form:** fixed Lirunex logo, Real/Demo, servers of that type, login, investor password, Connect Account. No Broker list. The only server of a type is chosen by itself. Real accounts stay locked.
- **Windows bridge:** not offered for new connections (`BRIDGE_OFFERED` in `components/Connect.tsx`), because it reports no broker name and so cannot be limited to Lirunex. Its code and zip are unchanged.
- **Brokers page:** Lirunex only, for visitors and the owner; the API refuses to save another name. Stored cards of others would be kept, unseen. The referral link is unchanged.
- **VPS:** new `mt5-connector/vps/Use-Lirunex.ps1` (`-CheckOnly`, `-Undo`): takes other brokers out of `config.json`, marks `LirunexLimited-Demo` as verified and makes its slot. Khmer steps: `mt5-connector/RUNBOOK-KH.md`, part I.
- Files: `lib/{mt5Brokers,status}.ts`, `lib/server/{mt5host,sync,broker}.ts`, `app/api/{brokers,broker/mt5/[route]}/route.ts`, `app/admin/route.ts`, `components/{SelfConnect,Connect,Accounts,Calendar,Brokers}.tsx`,
  `app/phase2.css`, `mt5-connector/{config.example.json,vps/Use-Lirunex.ps1,angkor_mt5/simulator.py}`, `scripts/mt5-simulated.mjs`, tests. No database migration. Pictures: `docs/screenshots/lirunex-only/`.
- Tests on a copy: type check, build PASS; `npm test` 101/101; `test:ui` 18/18, `test:mt5` 29/29 + 20/20 (SIMULATED); `test:api` 28/28; `test:market` 24/24 + 17/17, `test:market-ui` 14/14 (FIXTURE, without the speed
  measurement). The VPS script: 5 cases in temporary folders on this PC, with a stand-in for the MT5 copy step. A copy of the older simulated database with an Exness account: 4 deals and +16.50 USD unchanged.
- **On 3010 since 2026-12-20 15:32** (owner approved): backup 15:31 checked, build PASS, only 3010 restarted. Seen there: Lirunex form, one broker card with the exact link, real accounts locked, native chart still shows the stored Lirunex candles, P&L connector ready, record counts unchanged. It offers no server yet.
- **BLOCKED:** P&L with a real Lirunex account. The P&L connector has no verified Lirunex server and no Lirunex slot, so the form will say that no server is open until `Use-Lirunex.ps1` has run on the VPS.
  No real-money Lirunex server name has been verified; none was invented.

### Codex review prompt

> Review the uncommitted change "Lirunex is the only broker" (files above) against `AGENTS.md`. Look for a way to link, refresh or price an account of another broker (reserve, connect, MetaApi, scheduled sync,
> `/api/broker/mt5/*`), for stored history that could be lost, and for a broken real-account gate. Do not edit code.

## 2026-12-20 15:14: all 21 timeframes with real Lirunex candles

- The owner updated the VPS to bridge 1.1.0 (`INSTALL`, `TEST`, `START`, `STATUS` sent). All 21 timeframes arrived: 5,000 candles for M1 to D1, 1,176 W1, 271 MN1; none refused.
- **PASS:** the last closed candle of each of the 21 equals `TEST.cmd` (time, open, high, low, close, tick volume). 42,237 larger candles (M2 to W1) equal the sum of the smaller
  ones of the same broker, without a difference or a missing one. On 3000, each timeframe opened from the list shows the stored last candle and the right SMA 50 (21 of 21).
- No code changed. `STOP.cmd` needs a Command Prompt as administrator ("Access is denied" otherwise; it then stops the task but does not disable it).
- Pictures with real candles: `docs/screenshots/timeframes/real-*.jpg`. (`real-desktop-timeframes`, `real-phone-km-timeframes` and `real-m2-en` are from before the VPS update.)
- PENDING: live ticks, server clock (market closed). NOT TESTED: bars exported from the terminal, VPS load while prices move, physical phones.

## 2026-12-20 14:50: all 21 MT5 timeframes, starred timeframes on the toolbar

- **Timeframes:** M1 M2 M3 M4 M5 M6 M10 M12 M15 M20 M30, H1 H2 H3 H4 H6 H8 H12, D1 W1 MN1. Each is read from MT5 with its own constant
  (`mt5.TIMEFRAME_*`, compared with the real package by a test). None is built from another one.
- **Bridge 1.1.0:** names its timeframes in `hello`. The server answers with the charts that are open (`watch`): they get every price, the other timeframes follow
  once a second. A history shorter than 5,000 bars is read twice, because MT5 may still be loading it.
- **The bridge on the VPS is still 1.0.0.** The new server works with it and offers its nine timeframes; the other twelve are grey, with the reason. Checked with
  the old package and an invented MT5, and with a copy of the real stored candles (all kept).
- **Chart:** the list has the groups Minutes, Hours, Days, Weeks, Months; a star puts a timeframe on the toolbar; Reset brings back the nine defaults. The toolbar shows as many
  as fit, and always the one in use. Saved for each signed-in person: `GET/PUT /api/market/timeframes`, table `user_settings` (**database version 6**, additive). The browser keeps a copy.
- Files: `market-data/dlow_market/{__init__,source,service}.py`, `lib/market/{candles,protocol}.ts`, `lib/server/{db,settings}.ts`, `lib/server/market/hub.ts`,
  `app/api/market/timeframes/route.ts`, `components/{Timeframes,Chart}.tsx`, `app/native.css`, `scripts/market-server.mjs`, tests. Pictures: `docs/screenshots/timeframes/`.
- Tests on a copy: type check, build PASS; `npm test` 98/98; `test:market` 24/24 + 17/17, `test:market-ui` 15/15 (FIXTURE); `test:ui` 17/17, `test:mt5` 29/29 + 19/19
  (SIMULATED); `test:api` 27/27. After that one CSS correction: build and 14 of the 15 chart tests again, PASS.
- **On 3010 since 2026-12-20 14:50** (owner approved): backup 14:49 checked, build PASS, 3010 and 3020 restarted. Seen there with real Lirunex history: nine timeframes open, twelve
  grey; the old bridge reconnected; candles still equal `TEST.cmd`; pilot tables unchanged apart from the new empty `user_settings`; P&L connector ready; real accounts off.
- **Next:** the owner updates the VPS to bridge 1.1.0 (`market-data/RUNBOOK-KH.md`, part ច).
- BLOCKED until then: the twelve new timeframes against the real terminal. PENDING: live ticks (market closed), CPU and RAM of bridge 1.1.0 on the VPS, physical phones.

## 2026-12-20 14:23: native chart interface cleaned up (owner's reference picture)

- **Gone from the chart:** bid/ask/spread cards, "Waiting for a new price", the Native/Widget switch, the broker line and the TradingView line at the bottom.
- **Where it is now:** Chart settings → Symbol information (bid, ask, spread, status, broker, server, delays) and Chart source (Native, Public Widget, MT5, Demo).
  The TradingView notice and link are on the new page `#credits` (About and credits; from Settings, Help and Chart settings) and still in Chart settings.
- **Warning:** a small label beside the symbol, only for stale, disconnected, missing or delayed (3 s or more on the way) prices: `lib/feedWarning.ts`.
  "Quiet" and "closed" are not faults and are shown in Symbol information only.
- **First chart (owner's decision):** native for who may watch the feed, the Public Widget for everyone else. A choice made in the browser is kept.
- **Not changed:** the market data server, bridge, protocol, ticket rules and MT5 connection.
- Files: `components/{App,Chart,Credits,Preferences}.tsx`, `app/native.css`, `lib/{feedWarning,data,chartEngine}.ts` (in the last only a comment), `public/lucide-license.txt`,
  `tests/{market-ui.test.mjs,ui.test.mjs,market.unit.test.ts}`. Pictures: `docs/screenshots/native-chart-clean/` (`real-*` = Lirunex demo history).
- Tests on a copy: type check, build PASS; `npm test` 97/97; `test:ui` 17/17 (SIMULATED); `test:market-ui` 13/13 (FIXTURE); `test:api` 27/27,
  `test:mt5` 29/29 + 19/19, `test:market` 19/19 + 16/16 (these three before the last CSS correction).
- On 3010 and 3105 since 2026-12-20 14:24 (owner approved; backup 14:23 checked; build PASS; seen on 3010 with real history). The warning "Stale data" was seen there
  while the bridge reconnected after the restart, and went away by itself. PENDING: live ticks, the "Delayed" label with real delay, physical phones.

## 2026-12-20 14:04: first real Lirunex candles on the website

- The bridge runs on the VPS. 3010 shows `XAUUSD.std` from `LirunexLimited-Demo` in the native chart (seen in the owner's session).
- Received: 5,000 candles for each of M1 to D1, 1,176 W1, 271 MN1; none refused. The last closed candle of each timeframe equals the output of `TEST.cmd`.
  Larger candles built from the smaller ones equal the broker's own (9,814 compared, M5 to D1, prices and tick volume).
- **Bug found and fixed in the code:** the state "Waiting for a new price" was invisible, because an older style named `.quiet` hides text. The state classes are now
  `is-<state>`, and a test checks that every state is visible. Files: `components/Chart.tsx`, `app/native.css`, `tests/market-ui.test.mjs`.
- Tests on a copy: type check and build PASS, `npm test` 96/96, `test:market-ui` 11/11 (FIXTURE), `test:ui` 17/17 (SIMULATED).
- The fix is on 3010 and 3105 since 2026-12-20 14:05 (owner approved; backup 14:04 checked; build PASS). The label was seen on 3010, and the bridge
  connected again by itself after the restart.
- At 14:01 the member on 3010 deleted the linked Exness demo account on the page MT5 accounts (audit record `mt5-account-deleted`), and with it its 165 stored deals. The backup of
  13:50 still has them. The step "prove the P&L" needs a new sign-in.
- PENDING: live ticks, the server clock and "Market closed" (Sunday). NOT TESTED: comparison with an export from the MT5 terminal.

## 2026-12-20 13:52: 3010 and 3105 rebuilt with the native chart and Dashboard V5

- Owner approved. Pilot data backed up and the backup checked (`backups/`, 2026-12-20 13:50). Build in the project folder: PASS.
- Now running from this PC: 3000, 3010, 3105 and the market data server (`npm run market`, 3020). None starts with Windows by itself.
- Checked: the private HTTPS address answers and is tailnet only; `/market/health` passes through it; an unsigned `/market/ingest` is refused (401);
  pilot tables unchanged; the P&L connector on the VPS is back online; real-money accounts are off.
- `bridge.secret` is in `data/market/`. **The bridge on the VPS is not started, so the website still has no Lirunex price.**
- Who may watch the native chart on 3010: only the owner's member `pilot-XXXXXXXX` (owner approved the same day; 3010 restarted).

## 2026-12-20 13:49: market data bridge installed on the VPS by the owner

- `TEST.cmd` read real Lirunex demo data: server `LirunexLimited-Demo`, read-only, gold `XAUUSD.std`, all nine timeframes. No code changed.
- The bridge is not started. Still needed: `bridge.secret` in `data/market/`, and the owner's approval to build and restart 3010 and 3105.

## 2026-12-20 13:11: native real-time chart (owner's request)

- **State:** built and tested with **invented prices only (FIXTURE)**. No Lirunex price has been received: there is no Lirunex demo account yet and the
  VPS part is not installed. Today is Sunday, so live ticks are PENDING in any case.
- **Way of a price:** own MT5 terminal on the VPS → Python bridge → signed HTTPS → `npm run market` (127.0.0.1:3020) → WebSocket `/market/ws` through the
  website → chart. Separate from the P&L sync. Design and rules: `NATIVE_CHART_ARCHITECTURE.md`. Steps: `MARKET_DATA_SETUP.md`.
- **Chart page:** a switch "Native Chart | Public Widget"; the arrow beside it has the other sources. The widget stays the default. On a computer the
  chart page no longer repeats the title "Chart" (screen readers still get it).
- **Who may watch:** admins; others only by `node scripts/mt5-pilot.mjs market <member-id>`.
- **No new npm package.** Python on the VPS: the official `MetaTrader5` package, as in the connector.
- **New:** `market-data/`, `lib/market/`, `lib/server/market/`, `lib/{marketFeed,indicators}.ts`, `app/api/market/ticket/`, `app/native.css`,
  `scripts/{market-server,market-compare}.mjs`, `tests/market*`, `docs/{NATIVE_CHART_ARCHITECTURE,MARKET_DATA_SETUP}.md`.
- **Changed:** `components/{App,Chart,ui}.tsx`, `lib/{chartEngine,data}.ts`, `app/layout.tsx`, `next.config.ts`, `package.json`, `scripts/mt5-pilot.mjs`,
  `.claude/launch.json`, `.gitignore`. Also 4 px in `app/sections.css`: the buttons of the Dashboard banner were 2 px too wide at 768 px.
- **Tests (on a copy):** type check and build PASS; `npm test` 96/96; `test:api` 27/27; connector 29/29 and website 19/19 (SIMULATED); `test:ui` 17/17
  (SIMULATED); `test:market` 16/16 and 19/19, `test:market-ui` 11/11 (FIXTURE-ONLY). `npm audit` 0. Load: `TEST_REPORT.md`.
- **Seen on 3000:** the native mode says "Disconnected" (no market data server runs there); the TradingView widget loads in its mode.
- **Not committed, and not on 3010 or 3105** (they need a build and a restart, after the owner's approval).
- **NOT TESTED:** the VPS scripts on a VPS, Lirunex data, the way over Tailscale, physical phones, a real MT5 export in the compare tool.
- **Codex review prompt:** review the uncommitted diff of the files above. Look for: a way to show a price that the broker did not send; "Live" or
  "Market closed" without proof; a viewer without permission getting a ticket or candles; a replayed or changed bridge request that is accepted; a
  trading call or a password in `market-data/`; a WebSocket frame that crashes `lib/server/market/ws.ts`; anything that could stop or change
  `C:\AngkorMT5` in `market-data/vps/`; a change of the other chart sources.

## 2026-12-20 12:15: dashboard redesign V5 (owner's request, after the owner's reference picture)

- **Scope:** the Dashboard, and the parts it shares with the other pages: header, side menu, light colours. Backend, sync and P&L
  calculation unchanged. No new dependency.
- **Dashboard:** dark banner with one Connect button; five symbols; three events with date, flag and impact; three headlines with a
  picture; one lesson across the page. With an account: the same account card, figures and P&L chart as before, then the rest.
- **Header on the Dashboard:** no visible heading (screen readers still get it), no second Connect button, no account chip. On a phone it
  now has search and the profile. The other pages keep their header.
- **Side menu:** folds with the small round button on its edge.
- **`#lessons/<id>`** opens the player of that lesson; `#lessons/intro` the introduction.
- **Colours of the light theme (all pages):** blue `#1854ff`, page `#f2f5fa`, text `#0f172a`, lines `#e2e8f0`. The sign-in and admin pages
  (`lib/server/html.ts`) still have the earlier blue.
- **Pictures in `public/art/` (113 KB)** were drawn by our own program. They are not photographs: the news feeds bring none. `artOf` in
  `lib/newsView.ts` chooses one by the kind of news.
- **Files:** `components/{App,Dashboard,Upcoming,Lessons,Sections}.tsx`, `app/{globals,shell,sections}.css`, `lib/newsView.ts`,
  `public/art/`, `tests/{ui.test.mjs,views.unit.test.ts}`. Screenshots: `screenshots/dashboard-v5/`.
- **Tests (on a copy):** type check and build PASS; `npm test` 81/81; `test:api` 27/27; connector 29/29 and website 19/19 (SIMULATED);
  `test:ui` 17/17 (SIMULATED). Contrast on 42 page and theme combinations: none too low; the text on the banner was calculated by hand.
- **Speed, start page, slowed phone, median of 7:** layout shift 0.268 to 0.001; largest content 1024 to 1248 ms (the banner picture).
- **Known:** when the ECB feed does not answer, the server keeps the list without it for five minutes (as before).
- **Not committed, and not on 3010 or 3105.** 3000 shows it.
- **NOT TESTED:** physical phones, iPhone Safari, a screen reader, a real MT5 account.
- **Codex review prompt:** review the uncommitted diff. Look for: a figure on the Dashboard that changed; an action of the old Dashboard or
  header that cannot be reached any more; the effect in `Lessons.tsx` that opens a lesson; a page broken by the new colours.

## 2026-12-20 11:11: pilot and simulated site restarted with the redesign V2

- Owner approved. Pilot database backed up first (`backups/angkor-backup-2026-12-20_111024-342`). Build in the project folder: PASS.
- 3010 and 3105 show the new design; the private HTTPS address answers, nothing is public, real-money accounts are off.
- The VPS connector is online again (17 servers). Members, accounts and deals unchanged. Members sign in to MT5 again for live data.
- Checked: 11 pages on both sites at 390 and 1440 px. The only failed check expected 401 from `GET /api/mt5/accounts` without a
  sign-in; the route answers 200 with an empty list, and always did. NOT TESTED: physical phones, a real MT5 sign-in in the new screens.

## 2026-12-20 11:05: full frontend redesign V2 (owner's request)

- **Scope:** every screen, also sign-in, profile and admin. No database, API, sync, connector or P&L calculation change. No new dependency.
- **New:** Dashboard, Trade history, Analytics, MT5 accounts and Settings pages (existing data only). Grouped side menu that folds; on a
  phone five tabs and a "More" sheet. Each page has an address (`#dashboard` … `#settings`); the earlier addresses still work.
- **The site now opens on the Dashboard**, not on the chart.
- **Server pages:** one language at a time, the theme of the website. New: `POST /account/language`, cookies `atc_lang` and `atc_theme`
  (only these two choices), `font-src 'self'` in the CSP of these pages, fonts in `public/fonts/` with their licences.
- **Details, style sheet map, measurements:** `FRONTEND_REDESIGN_V2.md`. Pictures: `screenshots/redesign-v2/`.
- **Files:** new `app/shell.css`, `components/{AccountsPage,Dashboard,History,PnlChart,Preferences,Upcoming}.tsx`, `tests/{browser,ui.test}.mjs`,
  `public/fonts/`. Changed `app/*.css`, `app/layout.tsx`, `app/{account/[[...view]],admin,signin-with-chatgpt}/route.ts`,
  `components/{Analytics,App,Brokers,Calendar,Connect,EconCalendar,Lessons,News,Parts,Sections,Watch}.tsx`, `lib/{data,pnlView}.ts`,
  `lib/server/html.ts`, `scripts/mt5-simulated.mjs` (folder and port can be set for tests), `tests/views.unit.test.ts`, `package.json`
  (`test:ui`), `tsconfig.json` (skips `backups/`).
- **Tests (on copies):** type check and build PASS; `npm test` 80/80; `test:api` 27/27; connector 29/29 and website 19/19 (SIMULATED);
  new `npm run test:ui` 15/15, five runs in a row (SIMULATED, headless Chrome).
- **On the pilot (3010) and the simulated site (3105) since 11:11.**
- **Going back:** the earlier frontend is in `backups/frontend-before-v2-2026-12-20/`.
- **NOT TESTED:** physical phones, iPhone Safari, a screen reader, the new screens with a real MT5 account, lesson upload in the new form.
- **Codex review prompt:** review the uncommitted diff of the files above. Look for: a form or flow of `/account`, `/admin` or
  `/signin-with-chatgpt` that changed besides its look; the redirect of `POST /account/language`; a number shown without saying that it is
  simulated, stale or missing; a figure on the Dashboard that differs from the P&L Calendar; style names used by two pages (`.plot` was one).

## 2026-12-20 10:04: pilot and simulated site rebuilt and restarted without the old logo (owner's approval)

- **Done:** backup of the pilot database (`backups/angkor-backup-2026-12-20_095921-243`), `npm run build` here, restart of 3010 and 3105.
- **Checked:** text wordmark on both sites (225/225 browser checks each, the pilot as a visitor), old icon file answers 404, new lesson
  video served, 165 deals and 3 members still there, integrity ok, VPS connector online, private HTTPS address 200, no Funnel.
- Real accounts stay off. No code changed. The member must sign in to MT5 again.

## 2026-12-20 09:58: old temple logo removed, text wordmark Dlowfinancial (owner's request)

- **Header:** only the text `Dlowfinancial` (Inter, the site's own font and colours). The picture and the small line under it are gone.
- **Removed:** `public/favicon.svg` (also the browser icon; it is in git, commit `222ace1`), the temple in the bank drawing of the broker page.
- **Browser icon:** empty (`data:,` in `app/layout.tsx`), so browsers show their own neutral icon until the owner has a new logo.
- **Lesson video:** `public/candles.mp4` had "ANGKOR / TRADING COMMUNITY" in the picture. The same 30 s video now says Dlowfinancial.
- **Did not exist:** footer, loading screen logo, PWA icons, social sharing picture. Account and admin pages never had a logo.
- **Kept:** broker logos, menu icons, colours, the Cambodian flag (it shows Angkor Wat, as the national flag does), `Angkor-MT5-Bridge.zip`.
- **Files:** `components/{App,BrokerArt}.tsx`, `app/{layout.tsx,phase2.css}`, `public/{candles.mp4,favicon.svg}`,
  `tests/{brand.unit.test.ts,api.test.mjs}`, `docs/`. No server code.
- **Tests (on copies):** type check, build, `npm test` 78/78, `test:api` 27/27, connector 29/29 and website 19/19 (SIMULATED). Browser:
  225/225 as owner, 225/225 as visitor (360 to 1440 px, light and Midnight, Khmer and English); News and calendars 93/93.
- **Running sites:** all three show it since the restart (entry above).
- **NOT TESTED:** physical phones. A browser may show the old icon from its own cache for a while.
- **Codex review prompt:** review the uncommitted diff of the files above. Look for any picture or text of the old brand that a visitor can see.

## 2026-12-20 09:23: pilot and simulated site rebuilt and restarted with the new name (owner's approval)

- **Done:** backup of the pilot database (`backups/angkor-backup-2026-12-20_091811-708`), `npm run build` here, restart of 3010 and 3105.
- **Checked:** name and Lirunex link on both sites (189/189 browser checks each, the pilot as a visitor), stored link replaced in both
  databases, 165 deals and 3 members still there, integrity ok, VPS connector online, private HTTPS address shows the new name, no Funnel.
- Real accounts stay off. No code changed. The member must sign in to MT5 again.

## 2026-12-20 09:16: new name Dlowfinancial, new Lirunex referral link (owner's request)

- **Name:** header, broker page, News, Economic Calendar, MT5 dialog, sign-in, account and admin page titles, emails, browser title, SEO
  tags, lesson placeholder picture. One constant: `BRAND` in `lib/brand.ts`. Line under the name: "CHARTS & ACADEMY" (from the old title).
- **Link:** `LIRUNEX_URL` in `lib/brokers.ts`. The old link was also stored in each database, so `renewReferral` in `lib/server/db.ts`
  replaces exactly that link when the website starts. Other links are not touched.
- **Kept on purpose:** logo picture, colours, layout, `X-Angkor`, `angkor.db`, cookies, the connector and its VPS folder, the User-Agent
  of the calendar feed, the account label sent to MetaApi (off), `public/Angkor-MT5-Bridge.zip` (only its download name is new).
- **Files:** new `lib/brand.ts`, `tests/brand.unit.test.ts`. Changed `lib/brokers.ts`, `lib/server/{db,accounts,html}.ts`, `app/layout.tsx`,
  `app/signin-with-chatgpt/route.ts`, `app/phase2.css`, `components/{App,Brokers,Connect,EconCalendar,News}.tsx`, `public/lesson.svg`,
  `.env.example`, `package.json` (test list), `tests/{unit.test.ts,api.test.mjs}`, `README.md`, `AGENTS.md`, `docs/`.
- **Tests (on copies):** type check, build, `npm test` 77/77, `test:api` 27/27, connector 29/29 and website 19/19 (SIMULATED). Browser,
  simulated site: 189/189 for the owner and 189/189 for a visitor (name, header fit, links, 360 to 1440 px, light and Midnight, Khmer and
  English); News and calendars 93/93. The new link answered 200 from Lirunex.
- **Running sites:** all three show the new name and link since the restart (entry above).
- **Backups before the change:** `backups/angkor-backup-2026-12-20_091010-388` (site) and `-494` (pilot).
- **NOT TESTED:** a real registration through the new link, so whether Lirunex credits partner 376601. Physical phones.
- **Codex review prompt:** review `renewReferral`, `lib/brand.ts` and the uncommitted diff of the files above. Look for public text that still
  has the old name, and for any way a Lirunex button could show another link than `LIRUNEX_URL`.

## 2026-12-19 23:45: pilot and simulated site rebuilt and restarted (owner's approval)

- **Done:** backup of the pilot database (`backups/angkor-backup-2026-12-19_234439-941`), `npm run build` here, restart of 3010 and 3105.
- **Checked:** VPS connector online again, 165 deals and 3 members still there, database integrity ok, private HTTPS address answers 200,
  no public Funnel. News, Economic Calendar and P&L Calendar open on both sites at 390 and 1440 px without console errors.
- **Not signed in on the pilot:** the P&L Calendar there was seen as a visitor only. The member must sign in to MT5 again.
- Real accounts stay off (`real-member` is still missing). No code changed.

## 2026-12-19 23:42: News, Economic Calendar and P&L Calendar made simpler (owner's request)

- **Scope:** these three screens only. No route, sync, calculation or data change. No new dependency.
- **News:** opens first. One list (Fed, ECB, community posts), detail sheet, filters in one panel, upcoming events, TradingView headlines.
- **Economic Calendar:** Today / Tomorrow / This Week / Custom Date. A row opens its details. BLS figures and sources are folded.
- **P&L Calendar:** one account selector, status and Refresh, four figures, grid or list (phone), day panel (from 1180 px) or bottom sheet.
  Disconnect is now only in the account dialog ("Manage MT5 accounts"). Other figures are under Analytics.
- **Files:** new `app/clean.css`, `components/{News,Parts}.tsx`, `lib/{pnlView,newsView}.ts`, `tests/views.unit.test.ts`. Changed
  `components/{Calendar,EconCalendar,Sections,Analytics,Accounts,ui}.tsx`, `app/layout.tsx`, `app/phase2.css` (51 unused rules removed),
  `package.json` (test list), `docs/`.
- **Tests (copy of the final code):** type check, build, `npm test` 74/74, `test:api` 26/26, connector 29/29 and website 19/19 (SIMULATED).
  Browser script, simulated site: 93/93 checks (buttons, filters, navigation, account selector, refresh, keyboard).
  No sideways scrolling at 360, 390, 430, 768, 1024 and 1440 px.
- **Pictures:** `docs/screenshots/ui-improvement/` (`compare-*.jpg`, `before/`, `after/`). P&L figures in them are SIMULATED.
- **NOT TESTED:** a physical phone, a screen reader, Safari and Firefox, the new pages with a real MT5 account.
- **Codex review prompt:** review `lib/pnlView.ts`, `lib/newsView.ts`, `components/Calendar.tsx`, `components/EconCalendar.tsx` and
  `components/News.tsx`. Check that `dayCosts` adds up to the day's net P&L (separate commission rows included), that a late answer for
  one account never shows under another, that the cached month stays during Refresh, and the focus handling of `Modal sheet`.

## 2026-12-19 23:12: takeover review by the other Claude account

- **Checked:** documents, code, pilot database (read-only), VPS zip against the source, Tailscale, running sites. Every priority the
  owner listed is already built. Nothing was rebuilt or redesigned, and no page or server code changed.
- **Fixed:** `scripts/mt5-reconcile.mjs` stopped with "Several members are connected" when one member had two MT5 accounts, with or
  without `--member`. It now picks the account by the number and server printed in the report, and stops when two still fit.
- **Tests added:** sync queue limits, priority and fair order (`tests/sync-queue.unit.test.ts`); several accounts in the report comparison.
- **Test fixed:** `accounts.test.mjs` failed once in `test:api`. It let a session expire 1 ms ago, and the clocks of two processes
  differ by a few ms. Repeated 320 times with a diagnostic: every accepted session was refused 50 ms later. The session code is right.
- **Files changed:** `scripts/mt5-reconcile.mjs`, `tests/{sync-queue.unit.test.ts,mt5-reconcile.test.mjs,accounts.test.mjs}`,
  `package.json` (test list), `README.md`, `CLAUDE.md`, `docs/`.
- **Tests:** type check, build, `npm test` 68/68, `test:api` 26/26, `test:mt5` 29/29 + 19/19 (simulated; run before these script and test changes).
- **NOT TESTED:** a real MT5 report, scheduled sync with a real account, the new selection page with a real account.
- **Codex review prompt:** review `pick` and `reportAccount` in `scripts/mt5-reconcile.mjs`. Can a report be compared with another
  account than its own, or be called a match wrongly? A match also opens the way to `real approve`.

## 2026-12-19 22:39: broker logos, Real/Demo selection, lock for real accounts (owner's request)

- **Done:** account type selector, broker list with logos and search, server rows and account cards with logo and REAL/DEMO badge,
  account selector in the calendar. Files: `lib/mt5Brokers.ts`, `components/BrokerParts.tsx` (new), `components/{SelfConnect,
  Accounts,Analytics,Calendar}.tsx`, `app/phase2.css`, `lib/server/{mt5host,broker}.ts`, `scripts/mt5-{pilot,simulated}.mjs`,
  `public/brokers/*-icon.webp`, `docs/BROKER_LOGOS.md`, `docs/screenshots/broker-selection/`.
- **Real accounts are locked** (replaces the earlier "keep the Live switch on"): the server refuses them with `real-locked` until the
  owner runs `real approve` on the pilot, and that needs a demo account whose report matched (`reconcile`). Env: `ATC_MT5_REAL_APPROVED`.
- **Found:** `data/mt5-pilot/real-member` is missing since some time after 21:37 on 2026-12-19, so nobody sees real servers. Who
  removed it is unknown. It was not put back.
- **Server status:** "Confirmed" = an account signed in on that server; "Not tested yet" = offered, nobody signed in.
- **Tests:** typecheck, `npm test` 63/63, build, `test:api` 26/26, `test:mt5` 29/29 + 19/19 (simulated), browser on the simulated site.
- **Codex review prompt:** review the uncommitted diff of the files above. Check that no path connects a real account while
  `ATC_MT5_REAL_APPROVED` is empty, that members other than `ATC_MT5_REAL_MEMBER` never receive real servers, and the keyboard use of `Picker`.

## 2026-12-19 22:21: many Exness real-money servers (owner's request)

- **Done:** `mt5-connector/vps/Add-LiveServers.ps1` adds 47 Exness real servers (names from public lists, not from Exness). Nothing
  else changed: only the member in `ATC_MT5_REAL_MEMBER` sees them, each login needs an approval, reading only.
- **Tested:** on scratch settings: add, repeat, refuse a demo name, remove (which also turns `allow_real_accounts` off). NOT TESTED on
  the VPS. No real-money account has been connected.
- **On the VPS:** `Add-DemoServers.ps1` worked: at 22:17 the pilot site received all 16 Exness demo servers.

## 2026-12-19 22:16: first real broker sign-in

- **PASS:** the owner connected an own Exness demo account (Exness-MT5Trial14, investor password) on the pilot site. Read-only was
  proven by the terminal's journal, as required. Four syncs, 165 deals, no duplicates; the sum equals the balance MT5 reported.
- The account was trading during the test, by the owner's own means. This system placed nothing.
- **Still open:** comparison with a saved MT5 report, confirming the server clock (it looks like UTC), scheduled sync over time.
- `Add-DemoServers.ps1` restarts the connector, which ends this session; the history stays.

## 2026-12-19 22:14: many Exness demo servers

- **Done:** `mt5-connector/vps/Add-DemoServers.ps1` adds 16 Exness demo servers to the slots that already serve Exness. It stops and
  starts the connector, keeps `config.json.bak` and puts the old file back if the result is not valid. New zip built.
- **Source of the names:** public lists (bit-stat.com, partly mtbridge.in), not Exness. Trial13 is in none of them.
- **Tested:** on scratch settings, with a stand-in for the stop and start step: add, repeat, remove, refuse a real-money name,
  restore. NOT TESTED: on the VPS, and any sign-in.
- **Approval:** the owner's demo login is approved on the pilot for `exness-demo` and `exness-mt5trial14`. Its server is
  Exness-MT5Trial14. The owner posted its password in the chat and was told to change it; it was not used or stored here.
- **One slot still means one open account at a time**, however many servers it lists.

## 2026-12-19 21:52: connector 1.3.1, package for the VPS

- **Request:** local self-test without `SiteUrl`, private connection, safe update, steps in Khmer.
- **Done:** `Setup-AngkorMT5.ps1 -LocalTest` (installs nothing); `-CheckOnly` shows the installed and the new version; an update keeps
  the earlier program in `previous`; `Test-AngkorMT5.ps1` shows the version and looks for ports open to other computers.
- **Also:** `npm run dev` listened on every network, Wi-Fi included. It now listens on this PC only (`package.json`).
- **Files changed:** `mt5-connector/{angkor_mt5/__init__.py,vps/Setup-AngkorMT5.ps1,vps/Test-AngkorMT5.ps1,RUNBOOK-KH.md}`,
  `package.json`, `docs/MT5_VPS_SETUP.md`. New zip built.
- **Tests:** connector 29/29. On this PC: `-LocalTest` PASS; updating a 1.2.0 folder kept config, secret and slot, and going back
  worked (scratch folder). On the VPS (output pasted by the owner): `-LocalTest` PASS and the update
  from 1.1.0 to 1.3.1 PASS. At 21:58 the pilot site saw the VPS connector online again. NOT TESTED: `-Benchmark` and the full
  diagnosis with this version, and any real broker sign-in.

## 2026-12-19 21:41: V3.0 hybrid sync (connector 1.3.0, database version 5)

- **Request:** `Angkor_Hybrid_Sync_Workflow_V3_Claude_Code.txt` (project root).
- **Done:** website accounts and admin page; several MT5 accounts for one member; stored sync queue with scheduled, manual and
  incremental reads; status, year and date-range views, analytics; connector self-test, benchmark and setup without `SiteUrl`.
- **New files:** `lib/server/{accounts,html,limit,store,sync}.ts`, `lib/status.ts`, `app/account/`, `app/admin/`,
  `components/{Accounts,Analytics}.tsx`, `scripts/account.mjs`, `mt5-connector/angkor_mt5/selftest.py`,
  `tests/{fake-connector,sync-engine.unit.test}.ts`, `tests/accounts.test.mjs`, six documents in `docs/`.
- **Changed files:** `lib/server/{db,auth,mt5host,pnl,broker}.ts`, `lib/data.ts`, the routes in `app/api/{mt5,mt5-relay,broker/mt5}`
  and `app/signin-with-chatgpt`, `components/{App,Calendar,Connect,SelfConnect,Sections}.tsx`, `app/phase2.css`,
  `mt5-connector/**`, `scripts/{pilot-user,mt5-pilot,mt5-simulated}.mjs`, tests, `.env.example`, `package.json` (scripts only).
- **Tests:** `TEST_REPORT.md`. All MT5 evidence is FIXTURE-ONLY.
- **Last bug fixed:** a new worker secret made a second copy of the same linked account. Account ids now use
  `<database>.account-key`. Keep that file with the database.
- **State:** both databases (`data/angkor.db` and the pilot's) are at version 5. Each was backed up to `backups/` just before.
  The sites on ports 3000 and 3010 were restarted. Nothing is committed or deployed.
- **Real-money switch:** still ON for the owner's member, although V3.0 says demo only. The owner decided on
  2026-12-19 to keep it ON (read-only, that one member).
- **Waiting for:** the steps in `NEXT_STEPS.md`.
- **Undo:** stop the site, restore the code from `backups/code-before-hybrid-sync-v3.zip`, build. The older code also runs on the
  version 5 database.

### Codex review prompt for this work

```
You are the independent reviewer for this repository. Do not edit files.
Read AGENTS.md, docs/HANDOVER.md, docs/HYBRID_SYNC_ARCHITECTURE.md and docs/SECURITY_REPORT.md first.

Approved scope: Angkor_Hybrid_Sync_Workflow_V3_Claude_Code.txt. Read-only, no trading, no paid service, no deployment.
Files changed: see the entry "V3.0 hybrid sync" in docs/HANDOVER.md (git diff 222ace1 also holds earlier phases).
Checks already run: docs/TEST_REPORT.md. All MT5 tests used SIMULATED accounts.

Look for: one member reaching another member's account, job, history or session; weak points in registration, sign-in, reset
links and the admin page; an MT5 password, login or secret that can reach a log, error, URL or the database; a session accepted
without proof that it is read-only; deals lost, counted twice or put on the wrong Cambodia day when a month is replaced;
a status that says Synced or Connected when it is not; jobs that never finish or starve a member; and claims in the docs that
the code does not support.
For each finding give: severity, file and line, how to reproduce it, and the suggested fix.
Mark what you ran and what you only read. If you find nothing, say so.
```

## 2026-12-19 20:44: real-money accounts for the owner only (connector 1.2.0)

- **Scope change approved by the owner:** a real-money account, read-only, for one named member. Off by default on both sides.
- **VPS side:** `allow_real_accounts` plus a server of type `real`, set with `vps/Add-LiveServer.ps1` (undo: `-Remove`).
- **Website side:** `ATC_MT5_REAL_MEMBER`; on the pilot site `node scripts/mt5-pilot.mjs real <member id> | off`. Other members
  neither see nor can reserve a real server. The exact member, server and login must still be approved.
- **Also fixed:** a malformed answer from the website stopped the connector.
- **Files changed:** `mt5-connector/**`, `lib/server/mt5host.ts`, `lib/data.ts`, `app/api/mt5/[action]/route.ts`,
  `components/{SelfConnect,Connect,Calendar,App}.tsx` (labels "Live" / "LIVE"), `scripts/{mt5-pilot,mt5-simulated}.mjs`,
  `tests/selfhost.test.mjs`, `.env.example`, `README.md`, `docs/`.
- **Tests:** tsc PASS; `npm test` 45/45; build PASS; `npm run test:api` 17/17; `npm run test:mt5` 26/26 + 18/18 (SIMULATED). The Live dialog and calendar were checked in a browser at 393x852 with a simulated account.
- **Pilot site:** restarted with this build. The switch is on for the owner's member id.
- **Open problem:** since about 20:38 the VPS connector sends nothing, although the VPS answers on Tailscale. A website restart does
  not stop the connector in a local test, so the cause is on the VPS and unknown. The VPS still has connector 1.1.0.
- **Next, by the owner on the VPS:** update from the new zip, add the live server, start (`RUNBOOK-KH.md`, G).
- **Not tested:** any real broker account, demo or live.

## 2026-12-19 20:12: connector online, no real sign-in yet

- **Checked:** the pilot site sees the VPS connector in live mode with a free Exness slot. The zip for the VPS matches the
  source. Type check, unit, API and simulated MT5 tests pass again (`PROJECT_STATUS.md`). The member commands were tried on
  a temporary copy of the pilot database.
- **Files changed:** `docs/` only.
- **Do not run `npm run build` while the pilot site is running:** it serves from the same `.next` folder.
- **Next, by the owner:** `member add`, `member approve <id> exness-demo <login>`, sign in on the phone, then compare with a
  saved MT5 report (`mt5-connector/RUNBOOK-KH.md`, C1 and E).
- **Two real members at once** need a second slot: one for Lirunex demo, or another for Exness.

## 2026-12-19 19:51: private pilot site on the owner's PC

- **Done, with the owner's approval:** `scripts/mt5-pilot.mjs` (`npm run mt5:pilot`, port 3010, own database, members and
  settings in `data/mt5-pilot/`) and Tailscale Serve from this PC's private HTTPS name to it. Funnel is off.
- **Checked:** valid certificate; password-free sign-in refused (403); wrong code 401; another site's form 403; unsigned
  connector request refused; the website on port 3000 kept answering.
- **Files changed:** `scripts/mt5-pilot.mjs` (new), `package.json` (script), `.claude/launch.json`,
  `mt5-connector/RUNBOOK-KH.md`, `README.md`, `docs/`.
- **Not tested:** opening the address from the VPS or the iPhone; the connector against it; a real account.
- **Waiting for the owner:** `-CheckOnly` on the Windows VPS, Setup with `-SiteUrl`, then `worker.secret` copied into
  `data/mt5-pilot/`. Until then the site answers "misconfigured" to Connect.
- **Undo:** `tailscale serve reset`, stop the pilot site. `data/mt5-pilot/` can stay.

## 2026-12-19 20:02: connector installed on the owner's Windows VPS

- **Reported by the owner (pasted output):** `-CheckOnly` PASS and Setup PASS on Windows Server 2022. No slot and no real
  sign-in yet. The pilot site was restarted with `worker.secret` and waits for the connector (`worker-offline`).
- **First real test:** Exness demo, server `Exness-MT5Trial17`, from the VPS folder `C:\Program Files\new`.
- **Lirunex:** the VPS terminals have only been used with live servers. This pilot refuses live accounts, so a Lirunex demo
  account is still needed.
- **Fixed:** `New-AngkorSlot.ps1` now copies the broker's server list from the terminal's data folder. The VPS still has
  the earlier script, so the owner copies that one file by a separate command.
- **Watch:** Tailscale Serve was found pointing at port 3000 once and was set back to 3010. The cause is unknown.

## 2026-12-19: self-hosted MT5, second pass

The connection itself was built earlier the same day. This pass compared it with the specification and closed gaps.

- **History still loading:** the connector reads the whole history until two reads agree and add up to the MT5 balance.
  Before, two equal early reads could have passed as a complete, empty month. The calendar now says whether it adds up.
- **Server clock:** measured from live quotes and compared with `server_timezone`; a mismatch keeps the warning on.
- **Crash or stop:** a slot forgets its account at once, one process can hold a slot, and `Control -Do Stop` empties slots.
- **Owner tools:** `pilot-user.mjs approve/unapprove` (revoke removes approvals too, and an open session ends at its next
  read); `scripts/mt5-reconcile.mjs` compares tickets and days with a report saved from MT5; `npm run mt5:pack`.
- **VPS scripts:** optional `-AllowRemoteDesktop` for the connector user; Setup refuses to update a running connector.
- **Files changed:** `mt5-connector/**`, `lib/server/{mt5host,broker}.ts`, `components/Calendar.tsx` (one line of text under
  the calendar), `scripts/{pilot-user,mt5-reconcile}.mjs`, `tests/{selfhost.test,mt5-reconcile.test}.mjs`,
  `tests/mt5-session.unit.test.ts`, `package.json` (scripts only), `README.md`, `docs/`.
- **Dependencies and database:** unchanged.
- **Tests and evidence per part:** `PROJECT_STATUS.md`.
- **Not tested:** any real broker sign-in, a real report, the VPS installation, Tailscale Serve in front of the site.
- **Known limits:** signing out of the website does not end an open MT5 session; it ends on Disconnect, after 30 idle
  minutes, or after 8 hours. One slot serves one member at a time.
- **Waiting for:** the owner's VPS, HTTPS address and demo accounts; approval to commit; a Codex review.

### Codex review prompt for this work

```
You are the independent reviewer for this repository. Do not edit files.
Read AGENTS.md, docs/HANDOVER.md, docs/ARCHITECTURE.md and mt5-connector/README.md first.

Approved scope: self-hosted, read-only, demo-only MT5 connection as described in
Angkor_MT5_MultiBroker_VPS_Claude_Code.txt. No trading, no paid service, no deployment.
Files changed: see "self-hosted MT5, second pass" in docs/HANDOVER.md (git diff 222ace1; Phase 01 changes are in the same diff).
Checks already run: see docs/PROJECT_STATUS.md. All account tests used SIMULATED accounts.

Look for: a way for one member to see, change or end another member's session or data; a place where a password, login,
secret or balance can reach a log, error, URL or the database; a session accepted without proof that it is read-only;
deals lost, counted twice or put on the wrong Cambodia day; an incomplete history shown as complete; a script that could
touch the owner's own MT5 terminal; and claims in the docs that the code does not support.
For each finding give: severity, file and line, how to reproduce it, and the suggested fix.
Mark what you ran and what you only read. If you find nothing, say so.
```

## 2026-12-19: Phase 01

- **Done:** local git repository with a baseline commit; four bugs fixed; `npm run backup` and `npm run restore`.
- **Files changed:** `lib/server/{econ,auth}.ts`, `app/api/entries/route.ts`, `app/signin-with-chatgpt/route.ts`,
  `scripts/backup.mjs` (new), `tests/{econ-sync.unit.test.ts,backup.test.mjs}` (new), `tests/api.test.mjs`,
  `package.json` (scripts only), `.gitignore`, `README.md`, `docs/`.
- **UI and dependencies:** unchanged.
- **Tests:** results are in `PROJECT_STATUS.md`.
- **Not tested:** `restore --live` on the real data. It passed on temporary data.
- **Waiting for:** the owner's choice of the next phase, and a Codex review of this one.

## 2026-12-19: Phase 00 audit

- **Done:** read-only audit, all existing checks run on a copy, browser check, these documents.
- **Application code changed:** none.
- **State:** the checks pass. Four bugs are confirmed and not fixed (`PROJECT_STATUS.md`).
- **Not tested:** real MT5 accounts, MetaApi, VPS installation, HTTPS deployment, touch input, uploading through the
  browser, individual drawing tools.
- **Waiting for:** the owner's approval of the audit and of Phase 01 (`NEXT_STEPS.md`).

## Start a session

1. Check `D:\CLAUDE_SHARED_MEMORY\LOCKS\angkor-trading-website.lock` (owner's PC). If another session holds it, ask.
2. Run `npm run typecheck` and `npm test` to confirm the starting point.
3. Run the site with `npm run dev` at `http://localhost:3000`. It uses the real `data/` folder.

## Codex review prompt (template)

```
You are the independent reviewer for this repository. Do not edit files.
Read AGENTS.md, docs/HANDOVER.md and docs/ARCHITECTURE.md first.

Approved scope: <what the owner approved>
Files changed: <list>
Checks already run: <commands and real results>

Look for: wrong behaviour, security problems, data loss, broken existing features, work outside the approved scope,
and claims in the docs that the code does not support.
For each finding give: severity, file and line, how to reproduce it, and the suggested fix.
Mark what you ran and what you only read. If you find nothing, say so.
```
