# Next steps

The live task list is `NEXT_TASKS.md`. This file keeps the phase plan.

Nothing here is approved yet. Each phase needs the owner's approval before it starts.

## Phase 01: done on 2026-12-19

Local git repository, the four confirmed bugs, backup and restore. See `PROJECT_STATUS.md`.

## V3.0 hybrid sync: code finished on 2026-12-19, real test waiting

Steps for the owner, in this order:

1. Run `Test-AngkorMT5.ps1`, and `-Benchmark` with the connector stopped (`MT5_VPS_SETUP.md`). The VPS has 1.3.1 since 2026-12-19.
2. Approve the Exness demo login for the member, sign in on the phone with the investor password.
3. Compare the P&L with an MT5 report (`PANDL_RECONCILIATION.md`), then set the server's time zone as verified.
4. Get a Lirunex demo account and repeat steps 2 and 3.
5. Decide: Codex review (prompt in `HANDOVER.md`). The local commit is done (branch `dlowfinancial-v2`). The Live switch stays on (owner, 2026-12-19).

## Later phases

| Phase | Work | Needs from the owner |
|---|---|---|
| 02 | Real MT5 demo test with the self-hosted connector; compare P&L with a real report (`scripts/mt5-reconcile.mjs`) | Windows VPS, demo accounts, HTTPS address. Follow `mt5-connector/RUNBOOK-KH.md` |
| 03 | Sign-in is built (V3.0). Left: security headers for the main pages, proxy address check, two-step sign-in for admins. Google login: built 2026-12-25 (`GOOGLE_SIGN_IN.md`) | Mail provider |
| 04 | Deployment on one server with a persistent disk, backups, monitoring | Hosting and domain, cost approval |
| 05 | UI and speed: done with the redesign V2 (2026-12-20). Left: screen reader test, physical phones | Design approval |

The owner can run Phase 03 before Phase 02.

## Open owner inputs

- `ATC_BLS_CONTACT` or a `bls.ics` import, for the BLS schedule.
- Whether MetaApi stays off. It is paid.
- A second disk or private folder for backups. `backups/` is on the same disk as the website.
- First lesson videos.
