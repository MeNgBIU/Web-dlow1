# Architecture

One Next.js process serves the pages, the API and the files. Storage is SQLite plus a media folder. MT5 for members runs
in a separate Python program on Windows.

```
Browser ── Next.js (app/, components/) ── /api/* ── lib/server/* ── data/angkor.db, data/media/
   │                                         │
   │                                         ├── official sources: Fed, FOMC, BEA, BLS, news feeds
   │                                         ├── MetaApi (paid, off)
   │                                         └── /api/mt5-relay ◄── outbound polling ── mt5-connector (Windows VPS, off)
   ├── TradingView widget (public chart)
   └── Windows bridge on the member's own PC, 127.0.0.1:18741
```

## Stack

Next.js 16.5.3 (App Router, Turbopack), React 19.3.1, TypeScript 5.9.3, lightweight-charts 5.4.0, lucide-react 1.94.0,
Inter and Noto Sans Khmer fonts, `node:sqlite`. `package.json` allows Node 22.13 or later; `README.md` says 24 or later.
The audit used Node 24.16.0 and Python 3.13.17.

## Frontend

- `app/page.tsx` renders `components/App.tsx`. It is one client app with hash routes (`ROUTES` in `lib/data.ts`):
  `#dashboard`, `#chart`, `#news`, `#economy`, `#calendar`, `#history`, `#analytics`, `#accounts`, `#lessons`, `#brokers`, `#settings`.
- Text is written inline as `t(km, en)`. The three themes are Light Blue, Midnight Blue and Emerald.
- Browser preferences are in localStorage under `atc:*`. Angle alignment: `atc:align`. Look of the chart: `atc:look:<workspace>`, for a member also in `user_settings`. Drawings: `atc:drawings:v2:<workspace>:<source>:<symbol>` (`NATIVE_CHART_ARCHITECTURE.md`).
- Style sheets: map in `FRONTEND_REDESIGN_V2.md`, part 4. Colours and sizes are variables in `app/globals.css`.
- Sign-in, account and admin pages are made by the server (`lib/server/html.ts`, own styles, no script). They read the language and the
  theme from the cookies `atc_lang` and `atc_theme`. Sign-in and register (`lib/server/authPages.ts`) have one small script, allowed by its hash; they work without it too.

| Component | Role |
|---|---|
| `ChartStyle.tsx`, `useLook.ts` | Colour picker, bar and settings of a drawing, candle and appearance settings; keeping the look |
| `Chart.tsx`, `Watch.tsx` | Chart engine view, watchlist, symbol picker, TradingView widget |
| `Dashboard.tsx`, `PnlChart.tsx`, `Upcoming.tsx` | Start page, P&L chart, next events |
| `History.tsx`, `Analytics.tsx` | The other two tabs of the P&L Calendar |
| `AccountsPage.tsx`, `ConnectParts.tsx`, `Preferences.tsx` | MT5 accounts page with its picture and help, settings page |
| `Connect.tsx`, `SelfConnect.tsx` | The three MT5 connection methods, theme choice |
| `Calendar.tsx`, `Analytics.tsx`, `Accounts.tsx` | P&L calendar, manual and MT5; status, analytics, weeks; linked accounts |
| `AccountParts.tsx` | connected MT5 accounts page: message, status, Connection & sync, Manage dialog |
| `News.tsx`, `EconCalendar.tsx` (with `EconDetails.tsx`, `EconParts.tsx`), `Sections.tsx` | News, economic calendar, and the page that switches between them |
| `Parts.tsx` | Shared parts: segments, filter panel, folds, Khmer dates. Their logic is in `lib/pnlView.ts` and `lib/newsView.ts` |
| `Lessons.tsx` (with `LessonParts.tsx`, `LessonWatch.tsx`, `LessonEditor.tsx`), `Brokers.tsx` | Academy: library, one lesson, administration (rules in `lib/academy.ts`); broker page |

## API

| Route | Role |
|---|---|
| `/api/entries` | Manual P&L records |
| `/api/brokers` | Broker list, owner writes |
| `/api/market-news`, `/api/econ` | News and economic calendar |
| `/api/market/ticket`, `/api/market/timeframes`, `/api/market/look` | Native chart: ticket for the price stream, starred timeframes and look of the chart of one member |
| `/api/lessons`, `/api/lessons/progress`, `/api/uploads`, `/api/uploads/[id]`, `/api/media/[key]` | Lessons, categories and progress, resumable upload, playback |
| `/api/broker/[action]`, `/api/broker/mt5/[route]` | Broker connection and MT5 data |
| `/api/mt5/[action]`, `/api/mt5-relay` | Self-hosted MT5, connector relay |
| `/account` | My account, a page of the app like the others (`components/MyAccount.tsx`). Without a session it leads to `/account/login` |
| `/account/...` | Website accounts: register, sign in, sign out, reset, email links (server-rendered) |
| `/account/google`, `/account/google/connect` | Google's signed answer; the password question before an existing account is connected (`GOOGLE_SIGN_IN.md`) |
| `/api/account`, `/api/account/avatar` | The signed-in person: profile, name, website password; profile picture |
| `/admin/login`, `/admin/*` | Admin sign-in, and eight sections: overview, users, MT5 accounts, VPS and workers, market data, errors, academy and news, security (`lib/server/admin.ts`; admin only, server-rendered) |
| `/signin-with-chatgpt` | Local test sign-in, access code, or redirect to `/account/login` |

Writes need the `X-Angkor` header and the same origin. The session is an HttpOnly,
SameSite=Lax cookie: a random token stored as a hash for accounts, HMAC-signed data for pilot and test members.

## Server code and data

- `lib/server/db.ts` opens SQLite in WAL mode and runs additive migrations tracked by `PRAGMA user_version` (now 10; 3010 still has 9).
- Tables: `meta`, `entries`, `brokers`, `lessons`, `uploads`, `lesson_progress`, `econ_events`, `econ_sync`, `econ_obs`,
  `broker_connections`, `broker_deals`, `broker_sync`, `pilot_users`; since version 5 also `users`, `user_sessions`,
  `user_tokens`, `broker_registry`, `broker_servers`, `daily_pnl`, `account_snapshots`, `sync_jobs`, `sync_history`,
  `worker_leases`, `audit_events`; since version 8 `lesson_categories`; since version 9 `user_avatars` (the profile picture, photo included);
  since version 10 `user_google` and `google_requests` (`GOOGLE_SIGN_IN.md`).
- Hybrid sync (`lib/server/sync.ts`, `store.ts`, `mt5host.ts`): see `HYBRID_SYNC_ARCHITECTURE.md`.
- Money uses BigInt micro-units (`lib/decimal.ts`). Days follow Cambodia time, UTC+7 (`lib/time.ts`).
- `data/` is ignored by git. Recent data can be only in `angkor.db-wal`, so do not copy `angkor.db` by hand.
  `scripts/backup.mjs` makes a consistent copy while the site is running (see `README.md`).
- A source in `lib/server/econ.ts` that returns no current events is treated as failed, so stored events are kept.

## Limits

- The connector's leases live in memory, so the website must run as exactly one process.
- SQLite and local media tie the site to one server with a persistent disk. Hosting without one will not work as is.
