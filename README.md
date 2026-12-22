# Dlowfinancial (formerly Angkor Trading Community) — local reproduction (V4)

The public name is set in `lib/brand.ts`. Internal names (`angkor.db`, `X-Angkor`, the `angkor_mt5` connector) keep the old word on purpose.

Local rebuild of the owner's reference site
`https://angkor-trading-community.goldendrape1024.chatgpt.site/`, following
`Angkor_Trading_V4_Master_Prompt.txt`. The reference site itself was not changed or deployed.

- Next.js 16.5.3 (App Router), React 19, TypeScript 5, Lightweight Charts 5.4.0, lucide-react.
- CSS is the reference's own compiled CSS, split into `app/globals.css`, `app/responsive.css`,
  `app/sections.css` and `app/brokers.css`. Fonts: Inter Variable + Noto Sans Khmer Variable (npm).
- Storage: `node:sqlite` (Node 24+) in `data/angkor.db` (ignored by git).

## Run

```powershell
npm install
npm run dev          # http://localhost:3000
npm run typecheck
npm test             # unit tests (P&L fixtures, time zones, calendar parsers, MP4 checks, bar merging, ...)
npm run build
npm run test:api     # starts `next start` (ports 3101/3102) with temporary databases and a fake MetaApi
npm run market       # market data server of the native chart (127.0.0.1:3020)
npm run test:market  # candle rules, market data server and VPS bridge with invented prices
npm run test:market-ui  # the native chart in headless Chrome; build with ATC_MARKET_PORT=3121 first
npm run test:desk-ui # Bar Replay and several charts in headless Chrome; same build as test:market-ui, not at the same time
npm run bench:desk   # CPU, memory, frames and network with 1, 2, 4 and 6 charts (about a minute, same build)
npm run test:ui      # the screens in headless Chrome or Edge, simulated MT5 accounts (port 3108, after a build)
```

## Back up and restore

```powershell
npm run backup                                  # saves to backups\ ; the website may stay open
npm run backup -- "E:\Angkor backups"           # saves to another disk
npm run restore -- "backups\<backup folder>"    # checks a backup, changes nothing
npm run restore -- "backups\<backup folder>" --live   # puts it in place; close the website first
```

A backup holds the database, lesson videos and the MT5 pilot list. It does not hold `.env.local`,
`data/session-secret` or `data/angkor.db.account-key` (the key that recognises an MT5 account when it signs in again;
without it, the next sign-in adds the account a second time). It contains members' private records, so keep it private. `--live` keeps the data it replaces,
beside it, with `.before-restore-` in the name. `--to <empty folder>` restores a separate copy instead.

## Environment variables (all optional locally)

| Variable | Meaning |
|---|---|
| `ATC_LOCAL_AUTH=1` | Enables the **LOCAL TEST MODE** sign-in page at `/signin-with-chatgpt` in production builds (always on in `next dev`). Without it a production build refuses sign-in (503) and all writes. |
| `ATC_OWNER_ID` | Extra user id that counts as admin. In local test mode the owner is `local-owner`. |
| `ATC_SESSION_SECRET` | HMAC secret for the `atc_session` cookie. If missing, a random secret is created in `data/session-secret`. |
| `ATC_DB_FILE` | Path to the SQLite file (default `data/angkor.db`). |

"Sign in with ChatGPT" from the reference is not available outside its host. This build has its own accounts with email and
password at `/account` (`ATC_ACCOUNTS=1`), invited members with an access code (`ATC_PILOT_AUTH=1`), and a clearly marked
local test sign-in. Two website roles: **USER** (stored as `member`) and **ADMIN**. Admins sign in at `/admin/login`; the role is given only
on this PC with `node scripts/account.mjs admin <email or id>`. A role says nothing about MT5 demo or real. Owner guide in Khmer: `docs/OWNER_GUIDE-KH.md`.
All other settings are explained in `.env.example`.

## Phase 02 — backend and real data

Settings: copy `.env.example` to `.env.local` (ignored by git) and fill it in on this PC only.
Database changes are additive migrations in `lib/server/db.ts` (`PRAGMA user_version`).

1. **Chart data sources** (Settings → Chart source; a new visit opens the native chart)
   - *Public market*: official TradingView Advanced Chart widget (`OANDA:XAUUSD`, BTC/ETH from Coinbase).
     Its prices are never read, copied or drawn on; the watchlist beside it shows names only.
   - *Native chart*: candles of one broker feed (Lirunex demo, through the owner's VPS) over a WebSocket. Admins and chosen
     members, or everyone without an account when `ATC_MARKET_PUBLIC` is set (off by default). See `docs/NATIVE_CHART_ARCHITECTURE.md`. Real Lirunex demo history works since 2026-12-20; live ticks are not tested yet.
   - *My MT5*: the same chart engine with the user's own broker bars through the Windows bridge or a
     verified MetaApi connection (instrument suffixes resolved; the user chooses when several match).
   - *Demo*: only when chosen; labelled practice data.
2. **Video lessons** — the owner uploads MP4 (H.264, optional AAC) from this computer: drag-and-drop or
   picker, preview, resumable 8 MB chunks with progress, cancel and retry, server-side signature and codec
   check, draft → publish. Files live in `ATC_MEDIA_DIR` (default `data/media`) under random keys;
   metadata in SQLite. Drafts and unpublished lessons are never served to visitors, even by direct URL.
   Playback uses HTTP Range requests. A lesson can also be a YouTube video (`youtubeUrl`, only the id is
   stored); every other link is refused. Earlier personal YouTube records stay visible and editable.
3. **Economic calendar** (second view in News) — official sources only, each event labelled:
   Federal Reserve calendar JSON and FOMC page, BEA release schedule, BLS schedule (needs
   `ATC_BLS_CONTACT` or an owner import of `bls.ics`), BLS data API for Actual/Previous with revisions.
   Times are stored in UTC and shown in Asia/Phnom_Penh. Forecast is "—" (no licensed consensus source).
   Importance is the website's own classification. Forex Factory is only linked (no permission to use its data).
4. **Broker connection** — MetaApi hosted flow: broker and server from MetaApi's directory, the user
   enters login and **investor** password on MetaApi's own page, the server verifies
   `investorMode=true` and `tradeAllowed=false` (otherwise the account is deleted and blocked), then syncs
   deals for the P&L Calendar (Cambodia month boundaries, every page, de-duplicated, decimal totals,
   deposits/withdrawals/credit excluded). Disconnect deletes the provider account and cached history.
   Off until `ATC_METAAPI_TOKEN` and `ATC_METAAPI_ENABLED=1` are set.

   **Lirunex only:** since 2026-12-20 the site links accounts of Lirunex only (`OPEN_BROKERS` in `lib/mt5Brokers.ts`, enforced
   on the server). Accounts of other brokers keep their stored history and are no longer synced. The Windows bridge cannot tell
   the broker, so it is not offered for new connections (`BRIDGE_OFFERED` in `components/Connect.tsx`).
5. **Self-hosted MT5 (demo pilot, off by default)** — members sign in on the site with server, login and
   **investor** password; the owner's Windows VPS runs the MT5 side (`mt5-connector/`, see its README and the Khmer
   `RUNBOOK-KH.md`). Turned on with `ATC_MT5_SELFHOST=1`, independent of MetaApi, which it never falls back to.
   Real accounts are accepted only over `ATC_MT5_PUBLIC_ORIGIN` (HTTPS) with `ATC_PILOT_AUTH=1` (invited members,
   `node scripts/pilot-user.mjs`) and `ATC_LOCAL_AUTH=0`, for pairs listed in `data/mt5-pilots.json`.
   The password is encrypted in the browser for the connector; this server cannot read it and stores none.
   **Modes:** `ATC_MT5_MODE` is `pilot` (the default: every MT5 login needs the owner's approval, on the admin page under MT5
   accounts) or `production` (a verified demo server is enough). Pilot site: `node scripts/mt5-pilot.mjs mode`.
   Real-money accounts are off. `node scripts/mt5-pilot.mjs real test <account id> <server key> <login>` allows exactly one, read-only
   (`ATC_MT5_REAL_MEMBER`, `ATC_MT5_REAL_APPROVED=1`); the VPS needs `vps/Add-LiveServers.ps1` as well. For everyone
   (`ATC_MT5_REAL_APPROVED=all`) it also takes production mode and a real account that matched its MT5 report. Package for the VPS:
   `npm run mt5:pack`. Check P&L against a report saved from MT5: `node scripts/mt5-reconcile.mjs`.
   **Hybrid sync:** history is stored here and updated after sign-in, every 15 minutes (active) or 60 minutes (idle), and by
   Refresh, for as long as the MT5 session is open (at most 8 hours). See `docs/HYBRID_SYNC_ARCHITECTURE.md`,
   `docs/MT5_VPS_SETUP.md` and `docs/PANDL_RECONCILIATION.md`.
   Private pilot site for real demo accounts: `npm run mt5:pilot` (port 3010, own database in `data/mt5-pilot/`, HTTPS
   through Tailscale Serve; needs a current `npm run build`). Simulated preview: `npm run mt5:sim`. Tests: `npm run test:mt5`. One real Exness demo account has signed in (2026-12-19); no P&L has been compared with an MT5 report yet.

Costs: TradingView widget, Fed/BEA/BLS data and the BLS API key are free. MetaApi is a paid service
(billed for deployed accounts; see metaapi.cloud pricing) and stays disabled by default. Video storage
uses this server's disk.

## Safety rules kept

- Demo data is labelled "Demo data"; nothing is presented as live unless the MT5 bridge sends it.
- MT5: read-only same-PC bridge on `http://127.0.0.1:18741/`, `ATC-` code kept in tab memory only,
  no broker passwords, no trade execution. `public/Angkor-MT5-Bridge.zip` is the original Windows MT5
  Bridge 1.0, downloaded unchanged from the reference site on 2026-12-19 (6,587 bytes, SHA-256
  `cf24383166aa0da6af5c97fc522c450f8f0a8c24f90216f1f7748f00ee11b489`).
  **Limit:** the bridge only answers requests whose `Origin` is the reference site
  (`ORIGIN` in `angkor_bridge.py`), so this local build on `http://localhost:3000` gets HTTP 403 from
  it. For local testing, `tools/mt5-bridge-local/` holds an owner-approved **local test copy**
  (2026-12-19) whose only change is that it also accepts `http://localhost:3000` and
  `http://127.0.0.1:3000` (see `LOCAL-TEST-COPY.txt`). Do not publish that copy.
  Only one bridge can use port 18741: stop any other running bridge first, because on Windows a
  second one can bind the same port and requests then reach either of them.
- Lirunex referral URL, set only in `lib/brokers.ts` (`LIRUNEX_URL`), both parameters exactly:
  `https://client.lirunextrd.com/auth/signup?partnerId=376601&affiliateId=82020`
  (`target="_blank" rel="noopener noreferrer nofollow sponsored"`), seeded once. To change it later, put the old link into `OLD_LIRUNEX_URLS` in the same file:
  stored listings get the new one when the website starts.
- Only the configured owner can change brokers (`/api/brokers`, optimistic concurrency → 409).

## Folders

- `app/`, `components/`, `lib/` — the site. `lib/server/` — database, auth, news parser, media,
  lessons, economic calendar (`econ.ts`), MetaApi client, broker connections and P&L (`pnl.ts`).
- `data/` — database, uploaded media (`data/media`), session secret. Ignored by git; use `npm run backup`.
- `tests/` — unit and API tests; `tests/visual/` — bounds-measuring scripts used for comparison.
- `mt5-connector/` — Windows MT5 connector, its tests and VPS scripts.
- `market-data/` — market data bridge for the VPS, separate from `mt5-connector/`.
- `reference/` — downloaded reference assets and prettified bundles used for porting (not served).
