# Handover

Start here. Newest entry first. Keep entries short; details belong in the other documents.
The whole project on one page: `PROJECT_HANDOVER.md`. Open work: `NEXT_TASKS.md`.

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
