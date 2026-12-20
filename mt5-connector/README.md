# Angkor MT5 connector

Read-only MT5 history for the website's P&L Calendar, run on the owner's own Windows x64 VPS.
Owner instructions in Khmer: [RUNBOOK-KH.md](RUNBOOK-KH.md). **Private pilot; no real broker sign-in has been tested yet.**

```text
member's browser ──HTTPS──> website (Next.js) <──outbound HTTPS, signed long poll── connector (VPS)
   seals the investor            relays the sealed text once;                      slot process ── own portable MT5
   password (RSA-OAEP)           cannot read it; nothing stored                    (one process + terminal per member)
```

- **No inbound port.** The connector calls `POST /api/mt5-relay`. TLS certificates are checked; each request has an
  HMAC-SHA256 signature over time, nonce and body (60 s window, replays refused).
- **Slots.** `slots/<id>` is a portable terminal with its own data folder and process. A slot is reserved before the
  browser may send a secret, serves one member, and is emptied (terminal stopped, accounts, history and journal
  deleted, `KeepPrivate=0`) before it is offered again with a new one-time key.
- **Read-only check.** The official Python API has no field that says "investor login". A session is accepted only
  when it is the expected kind of account (demo, unless the server is marked `real`) with the requested login and server, `trade_allowed` is false, **and** the terminal's
  journal says `trading has been disabled - investor mode` for that login. That wording was seen in the owner's own
  journals but is not documented by MetaQuotes; without it the sign-in is refused (`readonly-unproven`).
  Checked before and after every read.
- **Real-money accounts.** Off by default. Both sides must be switched on: `allow_real_accounts` plus a server of type
  `real` here (`vps/Add-LiveServer.ps1`), and one named member on the website (`ATC_MT5_REAL_MEMBER`). The read-only check
  is the same. Contest accounts are always refused. A master password would give the slot's terminal trading rights for the
  moments before it is refused and emptied; the connector has no trading code.
- **P&L.** The whole history is read with `history_deals_get`, then cut to Cambodia month boundaries after converting
  server time (`server_timezone`). The official page gives no time basis and no warning about incomplete history, so:
  reads repeat until two agree **and** all deals add up to the balance MT5 shows. If they never add up (a broker can
  archive old deals), the calendar says so. A balance with no history at all is "incomplete", never "no deals".
  Amounts travel as exact decimal text. Since 1.3 the website also receives balance, equity, open profit and credit of
  the account, the number and sum of deals in every month, and each closing deal's share of the opening costs.
- **Server clock.** The connector compares moving quote times with real UTC time and logs `server clock is UTC+N`.
  If `server_timezone` disagrees, the log warns and the calendar stays marked "time not verified".
- **After a crash or stop.** A slot process that loses its supervisor stops its own terminal and deletes the account
  data at once. One process can hold a slot (`ANGKOR_SLOT.lock`). `-m angkor_mt5 --clean` empties all free slots.
- **Not in the code:** orders, position changes, transfers. A test fails if such a call is added.

Real-terminal observations (2026-12-19, build 6380, separate copy, no account, no broker contacted): an emptied
terminal does not answer `initialize()` without a login (`-10005 IPC timeout`), so start and sign-in are one call;
the password did not appear on the terminal's command line or as plain text in its folder; reset left no process or data.
A second probe the same day killed the supervisor while the real terminal was open: the slot's terminal stopped, its
data was deleted, and the other MT5 terminal on that PC kept running.

- **Without a website.** `site_url` may stay empty: everything is installed, but the connector does not start.
  `-m angkor_mt5 --self-test` checks the program with simulated accounts; `--benchmark` measures one empty terminal of each
  slot. Neither needs a website, an account or a password.
- **Server load.** Every 30 s the connector reports CPU, memory and its own terminals for the website's admin page.

## Development

```powershell
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python -m unittest tests.test_connector
```

From the website folder: `npm run build`, `npm run test:mt5` (connector + website, SIMULATED), `npm run mt5:sim`
(preview at http://127.0.0.1:3105 with invented accounts), `npm run mt5:pack` (builds `dist/angkor-mt5-vps.zip` for the
VPS), `node scripts/mt5-reconcile.mjs` (compares the website with a History Report saved from MT5).

Only one connector per website, and one website process: sessions live in memory by design.
