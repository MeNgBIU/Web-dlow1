# Existing workflow audit (Phase 00, 2026-12-19)

State audited: commit `222ace1` plus the uncommitted self-hosted MT5 work (connector 1.2.0). A copy of that state is in
`backups/code-before-hybrid-sync-v3.zip`, next to a database backup from the same minute.

## Baseline tests, before any change

| Command | Result |
|---|---|
| `npx tsc --noEmit` | PASS |
| `npm test` | PASS 45/45 |
| `npm run build` | PASS |
| `npm run test:api` | PASS 17/17 |
| `npm run test:mt5` | PASS connector 26/26, website 18/18 (FIXTURE-ONLY: simulated accounts) |
| `npm audit --omit=dev` | 0 known vulnerabilities |

## How it worked

Browser → sign-in cookie → Next.js route handlers → SQLite. The MT5 connector on the VPS calls the website over HTTPS and
takes jobs from the answer, so the VPS opens no port. This direction is right and is kept.

| Part | Where | State |
|---|---|---|
| Sign-in | `lib/server/auth.ts`, `app/signin-with-chatgpt` | local test mode, or access codes given out by the owner |
| MT5 sessions | `lib/server/mt5host.ts` | in memory, one per member |
| P&L sync | `lib/server/broker.ts` `syncMonth` | one calendar month for each page view |
| Calendar | `components/Calendar.tsx` | month view, net P&L only |
| Connector | `mt5-connector/` | one process and one portable terminal for each slot |
| MetaApi | `lib/server/metaapi.ts` | optional, paid, off |

## Findings

**Broken or missing workflow**

1. No registration. A visitor cannot create an account, reset a password or see a profile. Links say "Sign in with
   ChatGPT", which this copy cannot do.
2. One MT5 account per member. Connecting a second account deletes the history of the first.
3. No automatic sync. Data changes only while a calendar page is open.
4. Opening a month waits up to 12 s for MT5, even when a complete copy is already stored.
5. After a session ends, only the months already opened are available. Nothing fetches the others beforehand.
6. "Disconnect" also deletes the history. Ending a session and deleting an account are the same button.
7. No single status. The page infers it from several fields, and a stopped VPS looks the same as a broker error.
8. No balance, equity, floating P&L, costs, win rate, profit factor, year view or date range.
9. No admin page. VPS state, queues and failures can only be read from logs.

**Architecture and performance**

10. A sync request goes straight to the connector. There is no queue, priority, fairness or limit across members.
11. Late changes to an old month are found only when someone opens that month.
12. A session that is idle for 30 minutes ends, even when no other member needs the slot.
13. Totals are added up from every deal for each request. Correct, but it grows with history.

**Security**

14. Signed cookies cannot be revoked one by one. Signing out removes the cookie only from that browser.
15. Sign-in with an access code has no attempt limit. The codes have 160 random bits, so guessing is not realistic, but a
    password sign-in needs a limit.
16. No audit trail of sign-ins, connections and disconnections.
17. No Content-Security-Policy. The TradingView widget and YouTube need exceptions, so it must be planned and tested.
18. Confirmed good: every browser write checks a custom header and the origin; SQL uses parameters; no raw HTML insertion;
    passwords are sealed in the browser; the connector channel is signed and refuses replays.

**Deployment blockers**

19. `Setup-AngkorMT5.ps1` refuses to install anything without `-SiteUrl`.
20. No domain. The private Tailscale address is enough for testing, not for the public.
21. No mail provider, so the website cannot send verification or reset emails.
22. No real broker sign-in has been completed. Everything about MT5 data is FIXTURE-ONLY until that happens.

**Duplicates:** three connection methods exist on purpose (self-hosted, MetaApi, Windows Bridge). None is removed.
`tools/mt5-bridge-local/` is a local test copy and stays unpublished.

## What is not changed

Homepage, chart, lessons, economic calendar, news, broker page, manual journal, referral link, themes, languages, the
Windows Bridge download, and the MetaApi code.
