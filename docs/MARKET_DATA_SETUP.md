# Market data setup (Windows VPS and website PC)

State on 2026-12-20: installed and running on the VPS; gold is `XAUUSD.std`. `STOP.cmd` and removal were not tried there.
`START.cmd` must be run in a Command Prompt opened with "Run as administrator"; it answers `Started.`
Design: `NATIVE_CHART_ARCHITECTURE.md`. Short version in Khmer: `market-data/RUNBOOK-KH.md`.

## What you need

- A **Lirunex MT5 demo account** that you own, and its **investor (read-only) password**. Never the master password.
- The MT5 program of Lirunex on the VPS, installed from the broker's own website.
- The private website address that the P&L connector already uses. The script finds it by itself.

Not touched: `C:\AngkorMT5`, its task and slots, your own MT5 programs and Expert Advisors, firewall, RDP and SSH settings.

## Part A: website PC

1. Make the package. Result: `market-data/dist/dlow-market-vps.zip`.

   ```powershell
   npm run market:pack
   ```

2. Copy that zip to the VPS by Remote Desktop (copy and paste), and extract it to `C:\Install`. You then have `C:\Install\market-data\INSTALL.cmd`.

## Part B: VPS, as Administrator, in Command Prompt (CMD)

Open CMD with "Run as administrator".

1. Go to the folder:

   ```bat
   cd /d C:\Install\market-data
   ```

2. Look only, change nothing. Every line must say PASS:

   ```bat
   CHECK.cmd
   ```

   If it lists several MT5 programs, choose the one of Lirunex (use the folder it shows):

   ```bat
   CHECK.cmd -Source "C:\Program Files\NAME OF THE LIRUNEX MT5 FOLDER"
   ```

3. Install. Add the same `-Source` if step 2 needed it:

   ```bat
   INSTALL.cmd
   ```

## Part C: VPS, as the Windows user `angkor-mt5`

Windows Server allows two sessions. Afterwards **disconnect; do not sign out**, because the P&L connector runs in this session.

1. Open the market data terminal:

   ```bat
   C:\DlowMarketData\SIGN-IN.cmd
   ```

2. In MT5: File → Login to Trade Account. Demo login, **investor** password, the Lirunex demo server, tick "Save password".
   The bottom right corner must show numbers. Then close this MT5.
3. Test. It sends nothing and takes about two minutes:

   ```bat
   C:\DlowMarketData\TEST.cmd
   ```

   Keep the output: it shows the exact broker symbol (XAUUSD can have another ending), bid, ask, spread and all 21 timeframes (nine with bridge 1.0.0).
   "No new price came" is normal while the market is closed.
4. Disconnect the Remote Desktop window.

| Message of TEST | Meaning |
|---|---|
| `not-demo` | A real-money account is signed in. Sign in with a demo account |
| `not-read-only` | The master password was used. Sign in again with the investor password |
| `wrong-broker` | The account is not at Lirunex |
| `not-connected`, `terminal-unavailable` | No sign-in or no connection. Open `SIGN-IN.cmd` again |
| `symbol-missing`, `symbol-ambiguous` | Write the exact broker symbol as `broker_symbol` in `config.json` |
| `no history yet` | Wait a minute and run TEST again |

## Part D: the shared secret

Copy `C:\DlowMarketData\bridge.secret` from the VPS to `data\market\bridge.secret` in the project folder on the website PC, by Remote
Desktop. Never send it by chat or email. Make the folder first:

```powershell
New-Item -ItemType Directory -Force "C:\Users\USER\Music\Web dlow\data\market"
```

## Part E: website PC

The running pilot site (3010) was built before this work. It needs **a build and a restart, after the owner's approval**.
Build only while 3010 and 3105 are stopped.

1. Start the market data server and leave its window open:

   ```powershell
   npm run market
   ```

2. Start the pilot site in a second window:

   ```powershell
   npm run mt5:pilot
   ```

3. Choose who sees the native chart (one member; admins always may), then restart the pilot site:

   ```powershell
   node scripts/mt5-pilot.mjs market MEMBER_ID
   ```

   Or everyone who can open the pilot site (this PC and your private Tailscale network), without an account. `market private` takes it back:

   ```powershell
   node scripts/mt5-pilot.mjs market public
   ```

## Part F: start, look, stop (VPS, as Administrator)

```bat
C:\DlowMarketData\START.cmd
```

```bat
C:\DlowMarketData\STATUS.cmd
```

```bat
C:\DlowMarketData\STOP.cmd
```

On the website PC:

```powershell
npm run market -- status
```

## Part G: prove the candles

1. In the same Lirunex MT5: Ctrl+U → XAUUSD → Bars → H1 → at least 10 days → Request → Export Bars.
2. Copy the file to the website PC and compare. It must say `RESULT: equal.`

   ```powershell
   node scripts/market-compare.mjs "C:\PATH\XAUUSD_H1.csv" XAUUSD H1
   ```

3. Repeat for M1, M15, H4 and D1.
4. Look at live ticks when the market is open, next to the real terminal.

Until then the prices are not fully verified. By the owner's decision (2026-12-20) the native chart is already the first chart for the members who may watch it;
everyone else starts with the Public Widget.

## Settings

| Setting | Where | Meaning |
|---|---|---|
| `symbols` | `C:\DlowMarketData\config.json` | Website symbol and broker symbol. An empty `broker_symbol` is found by the bridge |
| `broker_match` | same | Text that the broker's name must contain |
| `ATC_MARKET_PORT` | website PC, at **build** and for the market data server | Default 3020 |
| `ATC_MARKET_VIEWERS` | website | Member ids, or `members` for all. `members` only with the broker's written permission |
| `ATC_MARKET_PUBLIC` | website | Guests: `test` on private addresses only, `confirmed` anywhere. `confirmed` only with the broker's written permission |
| `ATC_MARKET_MAX_VIEWERS`, `ATC_MARKET_PER_USER`, `ATC_MARKET_PER_ADDRESS` | market data server | Default 1500, 10, 40 |
| `ATC_MARKET_ALLOW_FIXTURE` | tests only | Never set it on the pilot |

## Going back

`STOP.cmd` on the VPS and Ctrl+C on the market data server. The site keeps working with the Public Market Widget. To remove the startup task:

```bat
powershell -NoProfile -ExecutionPolicy Bypass -File C:\DlowMarketData\vps\Control-DlowMarket.ps1 -Do Remove
```
