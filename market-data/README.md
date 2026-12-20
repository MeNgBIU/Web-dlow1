# Dlowfinancial market data bridge

Reads prices and candles from one dedicated MT5 terminal on the VPS and sends them to the website's market data server.
Guide: `RUNBOOK-KH.md` (Khmer), `docs/MARKET_DATA_SETUP.md` in the project. Design: `docs/NATIVE_CHART_ARCHITECTURE.md`.

- Separate from the P&L connector (`C:\AngkorMT5`): its own folder `C:\DlowMarketData`, terminal, secret and startup task.
- Only reads. It refuses a real-money account, an account that can trade, another broker and any other MT5 terminal.
- Asks for no password. You sign in inside MT5 itself, with a demo account and its investor password.
- Calls the website over HTTPS. It opens no port.

| File | Run as | What it does |
|---|---|---|
| `CHECK.cmd` | administrator | looks, changes nothing |
| `INSTALL.cmd` | administrator | makes `C:\DlowMarketData`, leaves the bridge off |
| `SIGN-IN.cmd` | `angkor-mt5` | opens the market data terminal |
| `TEST.cmd` | `angkor-mt5` | shows broker, symbol, candles and new prices; sends nothing |
| `START.cmd`, `STOP.cmd` | administrator | turns the bridge on or off |
| `STATUS.cmd` | administrator | state, log, CPU and memory |

Tests with an invented MT5 (FIXTURE ONLY): `npm run test:market`. Package for the VPS: `npm run market:pack`.
