# Next tasks

The live task list. `NEXT_STEPS.md` keeps the longer phase plan. Work top to bottom.

## Now: Lirunex only

1. Done: backup, build and restart of 3010 with this change (2026-12-20 15:32).
2. Done: the VPS connector offers `LirunexLimited-Demo` with a free slot (seen on 3010 since 2026-12-20 15:45).
   Owner, to confirm: copy the newest `Use-Lirunex.ps1` and `Measure-AngkorMT5.ps1` to `C:\AngkorMT5\vps`, run the first with `-CheckOnly`, send the output.
3. **Owner, on the PC:** approve the login: `node scripts/mt5-pilot.mjs member approve pilot-XXXXXXXX lirunex-demo YOUR-LOGIN`.

## Now: prove the P&L with a real Lirunex demo account

1. **Owner:** on the pilot site, sign in to the Lirunex demo account with the **investor** password.
2. **Owner:** while no trade is being made, press Refresh. Then in MT5 (English): History → All History → Report → HTML.
3. **Owner or Claude:** compare. The clock of the Lirunex server is not measured yet (market closed); a wrong zone is reported. Put the right zone in place of UTC.

   ```powershell
   node scripts/mt5-pilot.mjs reconcile "C:\PATH\ReportHistory.html" --zone UTC
   ```

4. When it matches: set `server_timezone` and `timezone_verified` on the VPS (`mt5-connector/RUNBOOK-KH.md`, part E).
5. Leave the session open for an hour or more, then check that a scheduled sync ran with the real account.

6. With the session open: `Measure-AngkorMT5.ps1 -Minutes 10` on the VPS and `node scripts/mt5-pilot.mjs timings` on the PC. Then one more slot, and again (part J).

## Now: real prices in the native chart (`MARKET_DATA_SETUP.md`)

1. Done: Lirunex MT5 demo account, signed in on the VPS (2026-12-20 13:49, output sent by the owner).
2. Done: VPS installation and `TEST.cmd`. `LirunexLimited-Demo`, demo, read-only; gold is `XAUUSD.std` (`XAUUSD.stdDec` also exists, meaning unknown).
3. Done: `bridge.secret` copied; backup, build, restart of 3010 and 3105; `npm run market` runs (2026-12-20 13:52).
4. Done: the bridge runs, real history is on 3010, only the owner's member may watch. 3010 and 3105 run with the fix of the hidden state (2026-12-20 14:05).
5. 21 timeframes are in the code (2026-12-20 14:50). Done: on 3010, VPS updated to bridge 1.1.0, all 21 equal to `TEST.cmd`.
   **Claude:** compare exported MT5 bars with `scripts/market-compare.mjs` for M1, M15, H1, H4 and D1.
6. **When the market is open:** live ticks next to the real terminal; delay; CPU and RAM on the VPS.
7. Clean interface and native chart first for who may watch: done, on 3010 and 3105 (2026-12-20 14:24). **Before the site gets a public address: the broker's written permission.**
8. Done: guests may watch on 3010, on this PC and in the private Tailscale network only (2026-12-20 16:41, owner approved).
   After the permission: `ATC_MARKET_PUBLIC=confirmed` on the public site.
9. More symbols than gold: the owner names them; then `symbols` in `C:\DlowMarketData\config.json` on the VPS.

Later: Liquidity Matrix Pro in the chart (`STUDIES` in `lib/indicators.ts`), drawings saved in the account, start of `npm run market` with Windows.

## Owner

- [x] Approved native chart design received and followed (2026-12-20 14:23).

- [ ] Approve a commit of everything since `df351d3` (proposal: first entry of `HANDOVER.md`).
- [ ] Decide: a button to show the password in the Connect form? (Not there today.)
- [ ] Ask Lirunex for the exact names of its real MT5 servers, and for written permission to show its prices to other people.
- [ ] Decide on photographs for the news: they need a source that allows their use.
- [ ] Look at the redesign V2 on a real phone, and sign in to the demo account in it.
- [ ] Check in the Lirunex partner area that a registration through the new link is credited.
- [ ] Provide a new logo when ready (header, browser icon, sharing picture).
- [ ] Look at the new screens on a real phone.
- [x] Local commit of the work since `222ace1` (2026-12-20, branch `dlowfinancial-v2`)
- [x] `dlowfinancial-v2` merged into `main` (2026-12-20)
- [ ] Change the demo account's password that was posted in a chat, if that was not done yet.
- [ ] On the VPS: `Test-AngkorMT5.ps1`, then `-Benchmark` with the connector stopped.
- [x] Lirunex demo account for market data (2026-12-20). For the P&L connector: not used yet.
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
