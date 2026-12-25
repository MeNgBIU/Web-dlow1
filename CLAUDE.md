@AGENTS.md

# Claude-specific notes

- The rules are in `AGENTS.md`, so Claude and Codex share one copy. Do not repeat them here.
- The owner's cross-account memory is `D:\CLAUDE_SHARED_MEMORY` (project slug `angkor-trading-website`). Follow its
  `CLAUDE.md`: check the project lock before writing, and update its status, tasks, changelog and handover files after
  each meaningful task.
- Start with `docs/PROJECT_HANDOVER.md` (whole project, one page) and `docs/NEXT_TASKS.md` (open work).
- Do not build or run `test:api` / `test:mt5` in this folder while port 3010 or 3105 is running: they serve from the same `.next`.
  Use a copy without `data/` and `.env.local`.
- VPS: nobody but the owner runs anything there. Give steps from `mt5-connector/RUNBOOK-KH.md` (parts I and J) and wait for the output. Never say it was updated without it.
- P&L proof: `node scripts/mt5-pilot.mjs reconcile`. Times: `node scripts/mt5-pilot.mjs timings`. Simulated passes are not broker evidence.
- Two website roles: ADMIN (`/admin/login`) and USER (stored as `member`). The owner gives the role on the PC: `account admin <id>`. Never do it for them, and
  never connect a role with MT5 demo or real.
- Modes: `node scripts/mt5-pilot.mjs mode`. `production` and `real test|everyone` are the owner's decisions. Owner guide: `docs/OWNER_GUIDE-KH.md`.
- Guests in the chart: `ATC_MARKET_PUBLIC`. Never set `confirmed` without the owner saying that Lirunex gave written permission.
- Native chart: `docs/NATIVE_CHART_ARCHITECTURE.md` and `docs/MARKET_DATA_SETUP.md`. Its market data server is `npm run market` (3020). Build test
  copies with `ATC_MARKET_PORT=3121`, so tests never reach the real one. Passing with the fixture is not proof of real prices.
- The dev server is `atc-dev` (port 3000) in `.claude/launch.json`. The simulated MT5 preview is `atc-mt5-sim` (3105).
- ICT indicator "Dlow ICT Liquidity & FVG" (BSL, SSL, FVG only): state in `docs/ICT_INDICATOR_PROGRESS.md`, rules in
  `docs/ICT_INDICATOR_ALGORITHM.md`. Code `lib/ict.ts`, `lib/ictPaint.ts`, `components/IctSettings.tsx`; its presets are in `Prefs.ict`.
  Never add signals, order blocks, BOS/CHoCH or trading to it without the owner's approval. Speed: `node tests/chart-engine/ict-bench.mjs`.
- Indicators, any number of each kind: `docs/INDICATOR_INSTANCES.md`. Kinds in `lib/indicators.ts` (`STUDIES`), list in `lib/instances.ts`, painting `lib/studyLayer.ts`,
  screens `components/Indicators.tsx`, browser test `npm run test:indicators-ui` (FIXTURE). Never code for one kind outside of its entry; never change an id or drop the older fields.
- Movement: use the tokens and parts in `docs/MOTION_SYSTEM.md` (`Modal`, `Pop`, `Spinner`, `useSlide`). No animation library, no endless or delaying movement, hover rules only inside `@media (hover: hover)`.
- Bar Replay and several charts: `docs/BAR_REPLAY_MULTI_CHART.md`. Rules in `lib/replay.ts` and `lib/desk.ts`, workspace `components/Charts.tsx`, looks in `app/desk.css`, browser test
  `npm run test:desk-ui` (FIXTURE; shares port 3121 with `test:market-ui`: one after the other). Only candles that had closed at the replay clock may reach the engine. No made-up ticks.
- Economic Calendar: `docs/CALENDAR_REDESIGN.md`. Rules in `lib/econView.ts`, looks in `app/econ.css`, browser test `npm run test:econ-ui` (FIXTURE). Never show a figure,
  forecast, description or currency that a connected source does not give.
- P&L Calendar: `docs/PNL_REDESIGN_REPORT.md`. Looks in `app/pnl.css`, rules in `lib/pnlView.ts`, browser test `npm run test:pnl-ui` (SIMULATED). Every answer is
  kept with its account and period: never show a figure without checking that key. Unknown is a dash, never zero.
- MT5 accounts page: `docs/MT5_ACCOUNTS_REDESIGN_REPORT.md`. Looks in `app/mt5.css`, form `components/SelfConnect.tsx`, browser test `npm run test:accounts-ui`
  (SIMULATED). The password lives only in its input with `data-secret`: never in state, storage, a log or a picture. Say only what the server reported.
- Connected accounts (same page, after connecting): `docs/MT5_CONNECTED_PAGE_REPORT.md`. Parts in `components/AccountParts.tsx`, words and check marks in `lib/status.ts`
  (`accountLook`, `linkSteps`). A green check only for what is true now; stored history is not a live MT5 session. Remove deletes the imported history: keep its warning and tick.
- Academy: `docs/ACADEMY_REDESIGN_REPORT.md`. Rules in `lib/academy.ts`, looks in `app/academy.css`, browser test `npm run test:academy-ui` (FIXTURE lessons).
  Never publish a lesson, duration or view count that is not real. Progress belongs to one website account and never needs MT5.
- Brokers: `docs/BROKERS_REDESIGN_REPORT.md`. Looks in `app/brokers.css` (names start with `br-`), browser test `npm run test:brokers-ui`. The referral link only from
  `lib/brokers.ts`, both parameters. The laptop picture is made by `tools/broker-laptop/render.mjs`; its candles are decoration.
- My account (`/account`, a real page of the app): `docs/ACCOUNT_REDESIGN_REPORT.md`. Looks in `app/account.css` (names start with `ac-`), rules in `lib/avatars.ts`, tests
  `npm run test:account-ui` and `tests/account.test.mjs`. Show a person's picture only with `components/Avatar.tsx`. The photo is in the database (`user_avatars`), never a file.
- Sign-in and register: `docs/AUTH_REDESIGN_REPORT.md`. Both pages in `lib/server/authPages.ts`, browser test `npm run test:auth-ui` (SIMULATED). `register` needs `confirm`; never keep a password in the page after an answer. Up to 760 px it is "Style 03": themes change colours only, never a size or place.
  Their one script is allowed by its hash. The only outside file is Google's button, and only on these two pages.
- Sign in with Google: `docs/GOOGLE_SIGN_IN.md`. Token check `lib/server/google.ts`, accounts at the end of `lib/server/accounts.ts`, tests `npm run test:google` and `test:google-ui` (SIMULATED).
  Never use a client secret, never trust an address instead of `sub`, never connect without the account's password, never open an administrator with it.
- Logo and name: `docs/BRANDING.md`. Website frame `components/Brand.tsx`, server pages `lib/server/html.ts`, both from `lib/brand.ts`. Outfit is for the name only; the logo is never a person's picture.
- Text sizes: `docs/TYPOGRAPHY.md` has the scale and each size. Use the `--t` tokens of `app/globals.css`; a new page heading is 26 px on desktop and 22 on phones.
- Backup of 3010 before a deploy: its data is `data/mt5-pilot/`, not `data/angkor.db`. Set `ATC_DB_FILE` and `ATC_MT5_PILOTS_FILE` to the files there before `npm run backup`.
