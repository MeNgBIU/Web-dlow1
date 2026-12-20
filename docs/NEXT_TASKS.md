# Next tasks

The live task list. `NEXT_STEPS.md` keeps the longer phase plan. Work top to bottom.

## Now: prove the P&L with a real demo account

1. **Owner:** on the pilot site, sign in to the Exness demo account with the **investor** password. This also tests the new selection page.
2. **Owner:** while no trade is being made, press Refresh. Then in MT5 (English): History → All History → Report → HTML.
3. **Owner or Claude:** compare. The server clock looks like UTC; a wrong zone is reported.

   ```powershell
   node scripts/mt5-pilot.mjs reconcile "C:\PATH\ReportHistory.html" --zone UTC
   ```

4. When it matches: set `server_timezone` and `timezone_verified` on the VPS (`mt5-connector/RUNBOOK-KH.md`, part E).
5. Leave the session open for an hour or more, then check that a scheduled sync ran with the real account.

## Owner

- [ ] Look at the redesign V2 on a real phone, and sign in to the demo account in it.
- [ ] Check in the Lirunex partner area that a registration through the new link is credited.
- [ ] Provide a new logo when ready (header, browser icon, sharing picture).
- [ ] Look at the new screens on a real phone.
- [x] Local commit of the work since `222ace1` (2026-12-20, branch `dlowfinancial-v2`)
- [ ] Decide whether to merge `dlowfinancial-v2` into `main`.
- [ ] Change the demo account's password that was posted in a chat, if that was not done yet.
- [ ] On the VPS: `Test-AngkorMT5.ps1`, then `-Benchmark` with the connector stopped.
- [ ] Get a Lirunex demo account (BLOCKED until then).
- [ ] Codex review (prompts in `HANDOVER.md`).
- [ ] Keep a backup on another disk: `npm run backup -- "<folder>"`. `backups/` is on the same disk.
- [ ] Real accounts: only after step 3 matched. Name the member, then `real approve`.

## Before a public launch (each needs the owner's approval)

- [ ] Domain with HTTPS, hosting, mail provider.
- [ ] Content-Security-Policy and HSTS for the main pages.
- [ ] Check of the client address behind the proxy; two-step sign-in for admins.
- [ ] Brokers' permission for their logos.

## Not planned

Trading functions, storing MT5 passwords, a mandatory MetaApi subscription.
