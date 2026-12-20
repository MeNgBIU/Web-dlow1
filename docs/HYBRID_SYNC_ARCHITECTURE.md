# Hybrid sync architecture

```
Browser ── cookie ──> Website (Next.js, one process) ──> SQLite (history, daily P&L, queue)
                         │  ▲
       answer: jobs, sessions │ signed HTTPS request (the VPS calls out; it opens no port)
                         ▼  │
                  Connector on the VPS ──> slot process ──> its own MT5 terminal ──> broker
```

The browser never talks to the VPS. The VPS never accepts a connection.

## Words

- **Account**: one row in `broker_connections`. It keeps its history after a session ends.
- **Session** (lease): one signed-in terminal for one account. It exists only in memory and has no stored password.
- **Slot**: one portable terminal folder and process. It serves one session at a time and is emptied between sessions.
- **Job**: "read months A to B for this account". Stored in `sync_jobs`, without any credential.

## When a sync happens

| Reason | Trigger | Priority |
|---|---|---|
| `initial` | right after a verified sign-in; the month on screen | 0 |
| `manual` | Refresh button; at most once every 30 s per account | 1 |
| `view` | a calendar is opened or switched and its copy is old or missing | 2 |
| `scheduled` | every 15 min while the member is active, every 60 min while idle | 5 |
| `backfill` | months whose stored deals differ from the broker's | 8 |

The stored copy is always answered first. The page then asks again until the job is finished.

## Incremental reading

A job always covers whole Cambodia months. An incremental job starts at the month of *last success minus 3 days* and ends
with the current month. Inside one transaction the received months replace the stored ones, so repeating a job changes
nothing and a corrected or removed deal does not stay behind.

Connector 1.3 also sends a summary of the whole history: number of deals and sum for every month. The website compares it
with its own. A month that differs, however old, gets a `backfill` job. This finds late postings without downloading
everything again. With an older connector this check is skipped.

## Limits

| Limit | Default | Setting |
|---|---|---|
| Jobs at the same time | 4 | `ATC_SYNC_CONCURRENCY` |
| Waiting jobs, whole site / one member | 200 / 12 | `ATC_SYNC_MAX_QUEUE` / fixed |
| Jobs at the same time for one account | 1 | fixed |
| Open sessions for one member | 2 | `ATC_MT5_MEMBER_SESSIONS` |
| A session may be taken back for another member after | 30 min idle | `ATC_MT5_SESSION_MINUTES` |
| An unused session ends after | 8 h (0 = the idle limit above) | `ATC_MT5_BACKGROUND_MINUTES` |
| Longest session | 8 h | fixed |
| Terminals | number of slots on the VPS | `config.json` |

The next job is the one with the best priority; between equal ones, the member who waited longest goes first.

## What cannot be automatic

The investor password is never stored. When a session ends (8 hours, VPS restart, slot needed by someone else), the site
shows **Reconnect Required** and keeps the history. It does not pretend to sync. Syncing for days without the member
needs either a renewable read-only permission from the broker, which MT5 does not document, or a separately approved way
of storing credentials.

## Status shown to the member

| Status | Meaning |
|---|---|
| Not Connected | no account linked |
| Connecting | signing in and checking read-only access |
| Queued / Synchronizing | a job is waiting / running |
| Connected | session verified, nothing read yet |
| Synced / Stale Data | last success is recent / older than the schedule allows |
| Reconnect Required | no session; history kept |
| VPS Offline | no signed message from the connector for 45 s |
| Broker Error | the last job failed |
| Unsupported Server | the owner no longer offers this server |
| Disconnected | ended by the member; history kept |

"Connected" is never shown unless the connector reported the exact login, server, account type and investor access.

## Tables (migration 5, additions only)

`users`, `user_sessions`, `user_tokens`, `broker_registry`, `broker_servers`, `daily_pnl`, `account_snapshots`,
`sync_jobs`, `sync_history`, `worker_leases`, `audit_events`, and new columns in `broker_connections` and `broker_deals`.
The id of an account is a keyed hash of member, server and login. Its key is the file `<database>.account-key`, separate from the
worker secret, so a new worker secret keeps every linked account.
No table has a column for an MT5 password or a full MT5 login. Older code still runs on the migrated database, so a
rollback needs no database change.

Kept: sync history 90 days, ended sessions 90 days, audit events 365 days, one balance snapshot for each account and day.
