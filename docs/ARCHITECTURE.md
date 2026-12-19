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

- `app/page.tsx` renders `components/App.tsx`. It is one client app with hash routes: `#chart`, `#lessons`, `#news`,
  `#calendar`, `#brokers`.
- Text is written inline as `t(km, en)`. The three themes are Light Blue, Midnight Blue and Emerald.
- Browser preferences are in localStorage under `atc:*`.
- `app/globals.css`, `responsive.css`, `sections.css` and `brokers.css` come from the reference. New styles go in
  `app/phase2.css`.

| Component | Role |
|---|---|
| `Chart.tsx`, `Watch.tsx` | Chart engine view, watchlist, symbol picker, TradingView widget |
| `Connect.tsx`, `SelfConnect.tsx` | The three MT5 connection methods, theme dialog |
| `Calendar.tsx` | P&L calendar, manual and MT5 |
| `EconCalendar.tsx`, `Sections.tsx` | Economic calendar, news |
| `Lessons.tsx`, `Brokers.tsx` | Lessons and upload, broker page |

## API

| Route | Role |
|---|---|
| `/api/entries` | Manual P&L records |
| `/api/brokers` | Broker list, owner writes |
| `/api/market-news`, `/api/econ` | News and economic calendar |
| `/api/lessons`, `/api/lessons/progress`, `/api/uploads`, `/api/uploads/[id]`, `/api/media/[key]` | Lessons, resumable upload, playback |
| `/api/broker/[action]`, `/api/broker/mt5/[route]` | Broker connection and MT5 data |
| `/api/mt5/[action]`, `/api/mt5-relay` | Self-hosted MT5, connector relay |
| `/signin-with-chatgpt` | Local test sign-in or pilot sign-in |

Writes need the `X-Angkor` header and the same origin. The session is an HMAC-signed, HttpOnly, SameSite=Lax cookie.

## Server code and data

- `lib/server/db.ts` opens SQLite in WAL mode and runs additive migrations tracked by `PRAGMA user_version` (now 4).
- Tables: `meta`, `entries`, `brokers`, `lessons`, `uploads`, `lesson_progress`, `econ_events`, `econ_sync`, `econ_obs`,
  `broker_connections`, `broker_deals`, `broker_sync`, `pilot_users`.
- Money uses BigInt micro-units (`lib/decimal.ts`). Days follow Cambodia time, UTC+7 (`lib/time.ts`).
- `data/` is ignored by git. A backup must include `angkor.db-wal`, because recent data can be only there.

## Limits

- The connector's leases live in memory, so the website must run as exactly one process.
- SQLite and local media tie the site to one server with a persistent disk. Hosting without one will not work as is.
