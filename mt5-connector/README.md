# Angkor MT5 connector

Read-only MT5 history for the website's P&L Calendar, run on the owner's own Windows x64 VPS.
Owner instructions in Khmer: [RUNBOOK-KH.md](RUNBOOK-KH.md). **Demo pilot only; no real broker sign-in has been tested yet.**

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
  when it is a demo account with the requested login and server, `trade_allowed` is false, **and** the terminal's
  journal says `trading has been disabled - investor mode` for that login. That wording was seen in the owner's own
  journals but is not documented by MetaQuotes; without it the sign-in is refused (`readonly-unproven`).
  Checked before and after every read.
- **P&L.** `history_deals_get` over a widened window, cut to Cambodia month boundaries after converting server time
  (`server_timezone`). Deals are read until two reads agree. Amounts travel as exact decimal text.
- **Not in the code:** orders, position changes, transfers. A test fails if such a call is added.

Real-terminal observations (2026-12-19, build 6380, separate copy, no account, no broker contacted): an emptied
terminal does not answer `initialize()` without a login (`-10005 IPC timeout`), so start and sign-in are one call;
the password did not appear on the terminal's command line or as plain text in its folder; reset left no process or data.

## Development

```powershell
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python -m unittest tests.test_connector
```

From the website folder: `npm run build`, `npm run test:mt5` (connector + website, SIMULATED), `npm run mt5:sim`
(preview at http://127.0.0.1:3105 with invented accounts).

Only one connector per website, and one website process: sessions live in memory by design.
