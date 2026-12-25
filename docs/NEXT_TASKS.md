# Next tasks

The live task list. `NEXT_STEPS.md` keeps the longer phase plan. Work top to bottom.

## Open since 2026-12-22

1. MT5 connector is back: checked in 2026-12-22 11:38:36, demo account reconnected 11:39. Its first sync ended `history-incomplete` (MT5 gave 0 trades just after sign-in); the 121 stored trades are kept, last full sync still 2026-12-21 15:08. Check that the next sync (automatic, or the Sync button) is complete.
2. Done: the two "angle alignment" tests of `test:market-ui` were faults of the tests, not of drawing. Fixed in `tests/market-ui.test.mjs` (`CHART_TEST_REPORT.md`, Watch). Committed 2026-12-22.
3. Done: `test:market-ui` "Dlow ICT Liquidity & FVG: added from the menu" failed at some hours because of the test, not the indicator: it zoomed in
   about 25 candles before the newest one, where the newest gaps are off the screen to the right. No gap is lost. Fixed in
   `tests/market-ui.test.mjs`; 3/3 now and 3/3 with the candles of 12:44 (`ICT_INDICATOR_TEST_REPORT.md`, "0 gaps painted"). Committed 2026-12-22.
   The whole `test:market-ui` was run again on 2026-12-22 with the MT5 accounts page: 43/43 (FIXTURE; 9 in one run, the other 34 in four parts at the same time).

## Sign-in card in the middle on phones (2026-12-25 23:20, committed, not on 3010)

1. Done: centring, tests, pictures before and after (`AUTH_REDESIGN_REPORT.md`, "Phones: the sign-in card in the middle").
2. **Owner:** the register card on tall phones: 32 px below the header (now) or in the middle like sign-in (`docs/screenshots/auth-centering/register-430-choice.jpg`).
3. **Owner:** decide about 3010 (together with the space below). Build it from the commit, not from the folder, as long as the folder has other open work. Afterwards look at it on the iPhone, also with the keyboard open.

## Space around Create an account on phones (2026-12-25 23:15, committed, not on 3010)

1. Done: spacing, tests, pictures before and after (`AUTH_REDESIGN_REPORT.md`, "Phones: the space around Create an account").
2. **Owner:** look at `docs/screenshots/auth-spacing/`; the approved picture did not arrive with the brief.
3. **Owner:** decide about 3010, together with the card above.
4. Done: the sign-in page (above).

## Arrow in the phone header of sign-in and register (2026-12-25 22:17, on 3010 since 22:24, committed)

1. Done: arrow, tests, pictures before and after (`AUTH_REDESIGN_REPORT.md`, "Phones: the arrow in the header").
2. **Owner:** look at `docs/screenshots/auth-header/`; the reference picture did not arrive with the brief.
3. Done 22:24: on 3010 (owner asked). Looks of the arrow on the owner's iPhone: right (owner, 2026-12-25 22:30). Browser used, keyboard, saved password and signing in on the phone: not reported, NOT TESTED. The iPad: NOT TESTED.
4. **Owner:** try the iPad.

## Sign-in and register on phones, "Style 03" (2026-12-25, on 3010 since 21:48, committed, not pushed)

1. Done: light and dark design, Google's white button below the main button, tests, pictures (`AUTH_REDESIGN_REPORT.md`, "Phones").
2. **Owner:** compare the pictures in `docs/screenshots/auth-phone/` with the approved reference; it did not arrive with the brief.
3. Done 21:48: on 3010, then committed on its own (owner asked). **Owner:** decide about a push.
4. Looks of the phone design of 21:48 (before the arrow) on the owner's iPhone: "They look right" (owner, about 21:55, reported by the session "Running 3010"). Browser used, keyboard, saved password and signing in on the phone: not reported, NOT TESTED.
   **Owner:** still to try: the iPad, the keyboard, the password manager and signing in.
5. **Owner:** keep the faint border of the fields (1.4 to 1 in light), or a darker one of at least 3 to 1.
6. Found, not started: the website itself shows one light picture before a dark theme when it is loaded (`App.tsx` starts with "light").

## Sign in with Google (2026-12-25, on 3010 since 20:45, committed `ad080d4`, not pushed)

- Done 21:09: Google's button has the language of the page (on 3010, committed `df2bf80`, not pushed: `lib/server/authPages.ts`, `tests/google-ui.test.mjs`).
- Open: `test:pnl-ui` "every width" is unsteady: it failed twice and passed five times this evening with the same browser files. It wants at least 40 px, and the three tabs on phones are exactly 40 px high.

1. Done: button, token check, new and existing accounts, protection of administrators, tests, pictures (`GOOGLE_SIGN_IN.md`).
2. **Owner:** enter the address of the phone in Google Cloud, remove the client secret that was seen (`GOOGLE_SIGN_IN.md`, steps A to C; Khmer in `OWNER_GUIDE-KH.md`, part 6).
3. **Owner:** decide: commit (it builds on the uncommitted sign-in pages below, so both together or those first), and 3010.
4. After it is on 3010, **owner:** sign in once with a real Google account that is not an administrator (step D).
5. Before a public launch: a privacy policy page, which Google wants for its window.
6. Ideas, not started: connect and disconnect Google in My account; a stricter `Referrer-Policy` for the sign-in pages (`next.config.ts` replaces it for every page).

## Sign-in and register pages (2026-12-23, on 3010, committed `ad080d4`, not pushed)

1. Done: both pages, password typed twice, tests, pictures (`AUTH_REDESIGN_REPORT.md`).
2. Done 11:16: on 3010 (owner asked), checked there as a guest. It also closed an older fault: a prepared sign-in link could lead to another website after the sign-in. **Owner:** sign in there once with your own account.
3. **Owner:** decide about a commit (on its own, without the indicator work).
4. **Owner:** try both pages on a real iPhone and Android, with the password manager of the phone.
5. Idea, not started: Forgot password, New password, access code and Admin sign-in in the same look. The brief named only two pages.

## Any number of each indicator (2026-12-23, on 3010, committed, not pushed)

1. Done: list, settings, legend, menu, panes, saving, older records, tests, measurements, pictures (`INDICATOR_INSTANCES.md`).
2. Done 08:13: on 3010 (owner asked), checked there as a guest with real prices. Committed on its own on 2026-12-25 (owner asked). **Owner:** look at it signed in.
3. **Owner:** try it on a real iPhone, iPad and Android.
4. Done with the commit of the logo: `test:api` "public pages carry the website name" looks for the name in two colours.

## Smaller headings and figures (2026-12-23, on 3010, committed, not pushed)

1. Done: sizes measured on all pages, too large ones reduced, tests, pictures (`TYPOGRAPHY.md`).
2. Done 02:52: on 3010 (owner asked), measured there as a guest. **Owner:** look at it signed in and on a real phone.
3. Done: committed on its own (owner asked), without the logo and the label layout of the same folder.

## Official logo and two-coloured name (2026-12-23, on 3010, committed, not pushed)

1. Done: brand part, browser icon, light and dark, all sizes, tests, pictures (`BRANDING.md`).
2. Done 02:29: on 3010 (owner asked), checked there as a guest. **Owner:** look at it signed in, with your own profile picture.
3. Done: committed on its own (owner asked). `test:api` now looks for the logo and the name in two colours.
4. **Owner:** look at it on a real iPhone, iPad and Android.

## Bar Replay and several charts (2026-12-23, on 3010, committed, not pushed)

1. Done: replay, layouts, shared connection, saved workspace, tests, measurements, pictures (`BAR_REPLAY_MULTI_CHART.md`).
2. Done 01:57: on 3010, candles in a replay compared with the broker's. **Owner:** try it signed in (layout, a replay drawing saved).
3. **Owner:** try replay and two charts on a real iPhone, iPad and Android.
4. **Owner:** ask Lirunex for written permission before prices, live or replayed, are public.
5. Small, older than this work: "Sign in" on the chart notice is red on blue (`.notice a` in the styles). Needs the owner's OK, it is a change of looks.
6. Idea, not started: keep more M1 history than 6,000 candles, so a replay can begin earlier.

## Labels of Long and Short Positions by click (2026-12-23, on 3010 since 00:20, committed, not pushed)

1. Done: click and tap, menu, saving, tests, pictures, docs (`CHART_DRAWING_ENGINE.md`, "Labels of a Long or Short Position").
2. Done: labels beside the right edge after the owner's layout, on 3010 since 2026-12-23 00:30, committed, not pushed. **Owner:** look at it, and say whether percent and points should come back.
3. On 3010 since 2026-12-23 00:20 (owner asked). **Owner:** try it signed in and on a phone.
4. **Owner:** try it on a real iPhone, iPad and Android.
5. Done with the My account commit: `test:ui` "register, see the profile, sign out" waits for the address `/` after "Sign out".

## My account and profile pictures (2026-12-22, on 3010 since 23:48, committed 2026-12-23)

1. Done: page, picture system, API, migration 9, tests, pictures, docs (`ACCOUNT_REDESIGN_REPORT.md`).
2. **Owner:** sign in on 3010, choose a picture, load the page again. Only seen there as a guest so far.
3. **Owner:** try a real photo on an iPhone, iPad and Android, also a HEIC photo of an iPhone.
4. `test:pnl-ui` "the history of a day": let the test wait for the number of closed trades (fails now and then on a busy PC).
5. Two registrations in the same instant: seen only in a test with many at once, the website can answer 400 or 500 instead of an account (the program does not wait when the
   database is being written). The test makes its people one after the other now; the program is NOT changed. Look at a waiting time for the database in `lib/server/db.ts`.

## Brokers page redesign (2026-12-22, on 3010 since 21:39, committed, not pushed)

1. Done: page, laptop picture, tests, pictures, docs (`BROKERS_REDESIGN_REPORT.md`).
2. On 3010 since 21:39 (owner asked). **Owner:** sign in there, look at "Manage broker".
3. **Owner:** say whether "Visit broker website" should open another address than the client portal `https://client.lirunextrd.com/`.
4. **Owner:** look on a real iPhone, iPad and Android.
5. `components/BrokerArt.tsx` is no longer used. Delete it if the owner agrees.

## Academy redesign (2026-12-22, on 3010 since 19:45, committed, not pushed)

1. Done: page, lesson page, administration, migration 8, tests, pictures, docs (`ACADEMY_REDESIGN_REPORT.md`).
2. **Owner:** sign in on 3010 as administrator and look at the Academy.
3. **Owner:** add the first own lessons, and look on a real iPhone, iPad and Android; try one real YouTube lesson.
4. `test:market-ui` "a rectangle: border, fill …" passes or fails with the minute (the invented prices follow the clock, the trend line can lie over the rectangle;
   the same on `aa605dc`). Give the test fixed places that do not cross.

## Connected MT5 accounts page (2026-12-22, on 3010 since 18:55, committed, not pushed)

1. Done: page, tests, pictures, docs (`MT5_CONNECTED_PAGE_REPORT.md`).
2. **Owner:** reconnect the demo account on 3010 (the restart ended its MT5 session; its 121 trades are kept) and look at the new page there.
3. **Owner:** look on a real iPhone, iPad and Android.

## MT5 accounts page redesign (2026-12-22, on 3010 since 17:33, committed, not pushed)

1. Done: page, tests, pictures, docs (`MT5_ACCOUNTS_REDESIGN_REPORT.md`).
2. Done: commit (owner asked, 2026-12-22).
3. **Owner:** connect the real demo account through the new page on 3010 (it was removed there on 2026-12-22 13:33, with its history; the 121 trades are in
   `backups/angkor-backup-2026-12-22_112727-667`, and a new connection reads the history from the broker again); look on a real iPhone, iPad and Android.
4. **Owner:** check the steps for the investor password (Help) in the Lirunex MT5 terminal.

## P&L Calendar redesign (2026-12-22, on 3010 since 13:30, committed, not pushed)

1. Done: page, tests, docs (`PNL_REDESIGN_REPORT.md`).
2. **Owner:** sign in on 3010 and look at the P&L page with the real demo account, then on a real iPhone, iPad and Android.
3. Committed 2026-12-22 (owner asked). Not pushed.

## Economic Calendar redesign (2026-12-22, on 3010 since 11:28, committed, not pushed)

1. Done: page, tests, docs (`CALENDAR_REDESIGN.md`).
2. **Owner:** look at `docs/screenshots/calendar-redesign/` or 3010.
3. **Owner:** connect the BLS schedule, or CPI, PPI and NFP stay out of the calendar: download the .ics at bls.gov and import it under Data sources
   (signed in as admin), or set `ATC_BLS_CONTACT` in `.env.local`.
4. **Owner:** look on a real iPhone, iPad and Android.

## Market News redesign (2026-12-21 23:20, committed `ae38f41` on `ict-liquidity-fvg`, on 3010 since 23:12)

1. Done: layout, filters, featured card, Latest news, events panel, Top stories, English/Khmer, three themes; tests on a copy (`HANDOVER.md`).
2. **Owner:** look at the screenshots in `docs/screenshots/news-redesign/`; commit approved and done (`ae38f41`); on 3010 since 23:12 (owner asked; backup `angkor-backup-2026-12-21_231120-348`).
3. Later: look on a real iPhone, iPad and Android; more news sources only with publisher permission and an approved API change.
4. Pre-existing test failures seen on the copy (not from this work): `test:ui` "a quick tap right after a dialog closed is not lost";
   `test:market-ui` "Dlow ICT Liquidity & FVG: added from the menu…" (fails with the uncommitted ICT work).

## 3010 and 3020 started again (2026-12-21 12:2x, owner approved)

1. Done: both had stopped (no Node process on the PC). Started from the approved build of 00:55 (`f754101`), no rebuild: market server 3020
   (bridge secret found), pilot 3010 (PILOT, real-money OFF, connector secret found). The chart opens with real Lirunex history; status DISCONNECTED, last price 08:39:57.
2. Done 12:53: the chart on 3010 is LIVE again (XAUUSD live, new prices, candle countdown). Cause: Tailscale on the VPS was not connected;
   the bridge itself was running (`gaierror` in its log). The owner ran `tailscale.exe up` in a normal (not administrator) Command Prompt
   as `angkor-mt5`; Tailscale there belongs to that user, so an administrator window gets "401 Unauthorized". Earlier note: the Windows VPS was offline on Tailscale (last seen about 3 h before 12:28). Bring it back (Tailscale on the VPS), then
   `C:\DlowMarketData\STATUS.cmd` and, if needed, `START.cmd` (`market-data/RUNBOOK-KH.md`, part ង). Send the output.
3. **Owner:** sign in to the website, then to the MT5 demo account again.
4. Done 12:34 (owner asked "Start with Windows"): Windows task **Dlowfinancial pilot** runs `scripts/autostart-pilot.ps1` 30 s after the
   owner signs in. It starts 3020, waits for Tailscale (up to 5 minutes), then 3010, each in a minimized window (closing it stops it); never a second
   copy; it never builds, so it serves only the build already in `.next`. Log: `data/mt5-pilot/autostart.log`. Tested by running the task:
   both started, 3010 answered 200, chart opened. A real sign-in after a restart: NOT TESTED.
   Off: `Disable-ScheduledTask -TaskName "Dlowfinancial pilot"`. Remove: `Unregister-ScheduledTask -TaskName "Dlowfinancial pilot"`.
   Note: an approved new build in this folder is served at the next sign-in; test builds stay in copies (`CLAUDE.md`).

## ICT indicator "Dlow ICT Liquidity & FVG" (2026-12-21, on 3010 since 15:10, committed, not pushed)

1. Done: rules, painting, settings, menu, tests (unit 187/187, market-ui 42/42, api 31/31 on a copy), speed, docs. `ICT_INDICATOR_PROGRESS.md`.
2. **Owner:** look at it on 3010 (Indicators > ICT / Smart Money Concepts), then approve a commit.
3. Claude, next: compare levels and gaps by hand with real candles; look as a signed-in member. Not built: HTF overlay, replay, multi-chart.

## Chart upgrade, Task O (2026-12-21, in progress, not committed)

1. Done: code; all test suites on a copy (market-ui 34/34 after five test fixes). Details: `CHART_UPGRADE_PROGRESS.md`.
2. Done 14:10: dark theme at 390/360 px, six new browser tests (market-ui 40/40 on the copy), speed old against new, test and speed reports.
5. Claude, next: faster panning with more than 100 drawings; the slow frames on prices with 250 drawings; the few tests still missing (see `CHART_UPGRADE_PROGRESS.md`).
3. Done (owner approved): the FIXTURE label is no longer covered on phones. The Khmer tab was not cut (misread picture); no change.
4. **Owner:** approve the commit, and separately the build and restart of 3010.

## Motion and small interactions (2026-12-21)

1. Done: audit, code, tests, films, pictures, commit on `main`, local (`MOTION_AUDIT.md`, `MOTION_SYSTEM.md`).
2. Done: backup, build and restart of 3010 (2026-12-21 00:57). **Owner:** connect the MT5 demo account again if its session has ended.
3. **Owner, on the iPhone (Safari) and the iPad:** open and close a few dialogs, pull a sheet down, switch tabs, fold the menu, draw a line right after a list closed.
4. Codex review: prompt in `HANDOVER.md`.

## Drawings in steps of 45 degrees (2026-12-20 22:30)

1. Done: code, tests, films and commit (local, `main`).
2. Done: backup, build and restart of 3010 (2026-12-20 22:34). **Owner:** sign in to the website first, then to the MT5 demo account again.
3. **Owner, on the iPhone (Safari) and the iPad:** draw a trend line, press the angle button, draw again, drag an end, switch it off. Safari was not tested.
4. Codex review: prompt in `HANDOVER.md`.

## Chart customization (2026-12-20 21:52)

1. Done: code, tests, pictures and commit (local, `main`).
2. Done: backup, build and restart of 3010 (2026-12-20 22:00). **Owner:** sign in to the MT5 demo account again.
3. Codex review: prompt in `HANDOVER.md`.
4. On a real phone: select a drawing, two taps, change its text. When the market is open: change colours while prices arrive.

## Drawings on every timeframe (2026-12-20 20:37)

1. Done: fix, migration, tests and commit (local, `main`).
2. Done: backup, build and restart of 3010 (2026-12-20 20:43). **Owner:** sign in to the website **before** opening the chart there, so the old drawings go to your account and not to the guest. Then sign in to the MT5 demo account again; if it is refused with `timeout` twice, look at the connector on the VPS.
3. Codex review: prompt in `HANDOVER.md`.
4. When the market is open: draw on H1 on a computer and a phone, and switch while prices arrive.

## Coloured P&L cards (2026-12-20 19:42)

1. Done: in `main` (`d203614`), on 3010 since 2026-12-20 19:46.
2. **Owner:** set the VPS time zone (next section), sign in to the demo account again, then look at the cards on the computer and a real phone.

## Now: clock of the Lirunex server (2026-12-20 18:52)

1. Open: the first scheduled sync with the real demo account (after signing in, close all pages of the site for 15 to 20 minutes).
2. **Owner, on the VPS:** `server_timezone` of `lirunex-demo` from empty to `UTC+2` (RUNBOOK part E), restart the connector. 3010 was restarted on 2026-12-20 19:13, so no session is open: do it before signing in again.
3. Sign in again, check that the 20 trades of 2026-12-20 are shown around 18:21, then `reconcile` with the HTML report and `--zone UTC+2`.

## Now: roles, admin and the real test (guide: `OWNER_GUIDE-KH.md`)

1. Done: backup, build and restart of 3010 (2026-12-20 18:00). **Owner:** sign in to the demo account again with the investor password.
2. **Owner, on the PC:** `node scripts/mt5-pilot.mjs account list`, then `account admin <your id>`. Sign in at `/admin/login`.
3. **Owner:** exact name of the real server in your own MT5. On the VPS: `Add-LiveServers.ps1 -Broker Lirunex -Names "<name>"`.
4. **Owner, on the PC:** `real test <account id> <server key> <login>`, restart of 3010, connect with the **investor** password.
5. Check balance, history, Refresh, a scheduled sync, then `reconcile` with the HTML report.
6. Production mode: after a matched demo report, measured capacity (RUNBOOK part J) and a mail provider. The owner decides.

## Lirunex only

1. Done: backup, build and restart of 3010 with this change (2026-12-20 15:32).
2. Done: the VPS connector offers `LirunexLimited-Demo` with a free slot (seen on 3010 since 2026-12-20 15:45).
   Owner, to confirm: copy the newest `Use-Lirunex.ps1` and `Measure-AngkorMT5.ps1` to `C:\AngkorMT5\vps`, run the first with `-CheckOnly`, send the output.
3. Done: one demo login approved and connected (2026-12-20 17:13).

## Now: prove the P&L with a real Lirunex demo account

1. Done (2026-12-20 17:13). **Owner:** close a few demo trades when the market is open.
2. **Owner:** while no trade is being made, press Refresh. Then in MT5 (English): History → All History → Report → HTML.
3. **Owner or Claude:** compare. The clock of the Lirunex server is not measured yet (market closed); a wrong zone is reported. Put the right zone in place of UTC.

   ```powershell
   node scripts/mt5-pilot.mjs reconcile "C:\PATH\ReportHistory.html" --zone UTC
   ```

4. When it matches: set `server_timezone` and `timezone_verified` on the VPS (`mt5-connector/RUNBOOK-KH.md`, part E).
5. Leave the session open for an hour or more, then check that a scheduled sync ran with the real account.

6. With the session open: `Measure-AngkorMT5.ps1 -Minutes 10` on the VPS and `node scripts/mt5-pilot.mjs timings` on the PC. Then one more slot, and again (part J).

## Now: real prices in the native chart (`MARKET_DATA_SETUP.md`)

1. Done: Lirunex MT5 demo account, signed in on the VPS (2026-12-20 13:49, output sent by the owner).
2. Done: VPS installation and `TEST.cmd`. `LirunexLimited-Demo`, demo, read-only; gold is `XAUUSD.std` (`XAUUSD.stdDec` also exists, meaning unknown).
3. Done: `bridge.secret` copied; backup, build, restart of 3010 and 3105; `npm run market` runs (2026-12-20 13:52).
4. Done: the bridge runs, real history is on 3010, only the owner's member may watch. 3010 and 3105 run with the fix of the hidden state (2026-12-20 14:05).
5. 21 timeframes are in the code (2026-12-20 14:50). Done: on 3010, VPS updated to bridge 1.1.0, all 21 equal to `TEST.cmd`.
   **Claude:** compare exported MT5 bars with `scripts/market-compare.mjs` for M1, M15, H1, H4 and D1.
6. **When the market is open:** live ticks next to the real terminal; delay; CPU and RAM on the VPS.
7. Clean interface and native chart first for who may watch: done, on 3010 and 3105 (2026-12-20 14:24). **Before the site gets a public address: the broker's written permission.**
8. Done: guests may watch on 3010, on this PC and in the private Tailscale network only (2026-12-20 16:41, owner approved).
   After the permission: `ATC_MARKET_PUBLIC=confirmed` on the public site.
9. More symbols than gold: the owner names them; then `symbols` in `C:\DlowMarketData\config.json` on the VPS.

Later: Liquidity Matrix Pro in the chart (`STUDIES` in `lib/indicators.ts`), drawings saved in the account, start of `npm run market` with Windows.

## Owner

- [x] Approved native chart design received and followed (2026-12-20 14:23).

- [x] Commits up to `7605493` (2026-12-20).
- [x] Commit of the roles, admin dashboard and modes (2026-12-20, branch `dlowfinancial-accounts`)
- [ ] Decide: a button to show the password in the Connect form? (Not there today.)
- [ ] Ask Lirunex for the exact names of its real MT5 servers, and for written permission to show its prices to other people.
- [ ] Decide on photographs for the news: they need a source that allows their use.
- [ ] Look at the redesign V2 on a real phone, and sign in to the demo account in it.
- [ ] Check in the Lirunex partner area that a registration through the new link is credited.
- [x] New logo in header and browser icon (2026-12-23, `BRANDING.md`). A sharing picture for social media does not exist yet.
- [ ] Look at the new screens on a real phone.
- [x] Local commit of the work since `222ace1` (2026-12-20, branch `dlowfinancial-v2`)
- [x] `dlowfinancial-v2` merged into `main` (2026-12-20)
- [ ] Change the demo account's password that was posted in a chat, if that was not done yet.
- [ ] On the VPS: `Test-AngkorMT5.ps1`, then `-Benchmark` with the connector stopped.
- [x] Lirunex demo account for market data (2026-12-20). For the P&L connector: not used yet.
- [ ] Codex review (prompts in `HANDOVER.md`).
- [ ] Keep a backup on another disk: `npm run backup -- "<folder>"`. `backups/` is on the same disk.
- [ ] Real accounts for everyone: only after production mode and a matched real report (`real everyone --approved`).

## Before a public launch (each needs the owner's approval)

- [ ] Domain with HTTPS, hosting, mail provider.
- [ ] Content-Security-Policy and HSTS for the main pages.
- [ ] Check of the client address behind the proxy; two-step sign-in for admins.
- [ ] Brokers' permission for their logos.

## Not planned

Trading functions, storing MT5 passwords, a mandatory MetaApi subscription.
