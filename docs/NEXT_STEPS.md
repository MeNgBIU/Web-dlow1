# Next steps

Nothing here is approved yet. Each phase needs the owner's approval before it starts.

## Phase 01 (recommended): safety net and confirmed bugs

1. Create a local git repository and a first commit, after checking that no secret or `data/` file is included.
2. Fix the four confirmed bugs in `PROJECT_STATUS.md`, with a test for each.
3. Add a database and media backup script that handles the WAL file, and test a restore.

Done when the bugs have passing tests, all existing checks still pass, and a restore has been shown to work.
The UI does not change.

## Later phases

| Phase | Work | Needs from the owner |
|---|---|---|
| 02 | Real MT5 demo test with the self-hosted connector; compare P&L with a real statement | Windows VPS, demo accounts, HTTPS address. Follow `mt5-connector/RUNBOOK-KH.md` |
| 03 | Real member sign-in, security headers, rate limits, visible sign-out | Choice of sign-in method |
| 04 | Deployment on one server with a persistent disk, backups, monitoring | Hosting and domain, cost approval |
| 05 | UI and speed: split the bundle, accessibility, error and loading pages | Design approval |

## Open owner inputs

- `ATC_BLS_CONTACT` or a `bls.ics` import, for the BLS schedule.
- Whether MetaApi stays off. It is paid.
- First lesson videos.
