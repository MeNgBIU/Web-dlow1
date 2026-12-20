# MT5 and VPS setup

Step-by-step instructions for the owner, in Khmer: `mt5-connector/RUNBOOK-KH.md`. This page is the short technical version.

## Three modes

| | A: local | B: private pilot | C: production |
|---|---|---|---|
| Domain | not needed | not needed (private Tailscale HTTPS name) | a real domain with HTTPS |
| VPS | not needed | the owner's Windows VPS | the owner's Windows VPS |
| Accounts | invented, labelled SIMULATED | approved accounts, investor password | not started; needs the owner's approval |
| Start | `npm run mt5:sim` | `npm run mt5:pilot` | `.env.local` as in the runbook, part C2 |
| Address | `http://127.0.0.1:3105` | `https://<tailnet>` in front of port 3010 | `https://<domain>` |
| Data | `data/mt5-sim/` | `data/mt5-pilot/` | `data/` |

Real credentials are refused over plain HTTP in every mode, and TLS certificates are always checked.

### Mode A

```powershell
npm run build
```

```powershell
npm run mt5:sim
```

Sign in as "local test owner" or create an account at `/account`. The invented logins and passwords are in
`mt5-connector/angkor_mt5/simulator.py`. `5550010` on SIM-Lirunex-Demo shows partial closes, costs and an open position.

## Is `-SiteUrl` still required?

No. To test the package itself without installing anything, also next to a connector that is running:

```powershell
powershell -ExecutionPolicy Bypass -File .\vps\Setup-AngkorMT5.ps1 -LocalTest
```

Setup also installs everything without an address. The connector then simply stays off:

```powershell
powershell -ExecutionPolicy Bypass -File .\vps\Setup-AngkorMT5.ps1
```

Later, run it again with the address. Older commands that include `-SiteUrl` work as before. When it is left out in an
update, the address that was set earlier is kept.

```powershell
powershell -ExecutionPolicy Bypass -File .\vps\Setup-AngkorMT5.ps1 -SiteUrl https://YOUR-SITE
```

## Private connection without a domain

The website's PC and the VPS are in the owner's own Tailscale network. `tailscale serve` gives the pilot site (which listens on
`127.0.0.1:3010` only) an HTTPS name with a valid certificate that only devices in that network can open. The connector calls
that name; it opens no port itself. Funnel, which would make the name public, stays off. Show the state:

```powershell
tailscale serve status
```

It must say `(tailnet only)`. This is the address for `-SiteUrl` (`https://<tailnet>`).

## Update the VPS to connector 1.3

Run as Administrator. `config.json` (with the website address), `worker.secret` and the slots are kept, so `-SiteUrl` is not
needed again. The earlier program is kept in `C:\AngkorMT5\previous`. `-CheckOnly` shows the installed and the new version. The website also accepts the older connector,
but then it has no month check, balance, equity or server load.

1. Copy `mt5-connector\dist\angkor-mt5-vps.zip` to the VPS, extract it, and open PowerShell in the folder `mt5-connector`.
2. Stop:

```powershell
powershell -ExecutionPolicy Bypass -File C:\AngkorMT5\vps\Control-AngkorMT5.ps1 -Do Stop
```

3. Install:

```powershell
powershell -ExecutionPolicy Bypass -File .\vps\Setup-AngkorMT5.ps1
```

4. Measure, while the connector is stopped:

```powershell
powershell -ExecutionPolicy Bypass -File C:\AngkorMT5\vps\Test-AngkorMT5.ps1 -Benchmark
```

5. Start, then check:

```powershell
powershell -ExecutionPolicy Bypass -File C:\AngkorMT5\vps\Control-AngkorMT5.ps1 -Do Start
```

```powershell
powershell -ExecutionPolicy Bypass -File C:\AngkorMT5\vps\Test-AngkorMT5.ps1
```

Back to the earlier program: Stop, then this, then Start.

```powershell
Copy-Item C:\AngkorMT5\previous\angkor_mt5, C:\AngkorMT5\previous\vps, C:\AngkorMT5\previous\requirements.txt C:\AngkorMT5 -Recurse -Force
```

## Commands

| Command | What it does |
|---|---|
| `Setup-AngkorMT5.ps1 -CheckOnly` | Shows both versions and checks Windows. Changes nothing |
| `Setup-AngkorMT5.ps1 -LocalTest` | Tests the package with simulated accounts in a temporary folder. Installs nothing |
| `Test-AngkorMT5.ps1 -Local` | Tests the installed program with simulated accounts. No website or password |
| `Test-AngkorMT5.ps1 -Benchmark` | Starts each slot's empty terminal and measures start time, memory and CPU |
| `Test-AngkorMT5.ps1` | Full diagnosis. Writes `logs\status.json`, which holds nothing private |
| `Control-AngkorMT5.ps1 -Do Start`, `Stop`, `Restart`, `Status`, `Remove` | Runs the connector |
| `New-AngkorSlot.ps1` | Adds a slot, copied from an installed broker terminal |
| `Use-Lirunex.ps1` | Makes Lirunex the only broker (the website accepts no other): takes the others out, verifies `LirunexLimited-Demo`, makes its slot, and waits until the connector is online again. `-CheckOnly` looks, `-Undo` goes back |
| `Measure-AngkorMT5.ps1` | Looks only: CPU, RAM and disk while accounts are open, P&L and market data apart. Writes `logs\measure-*.csv` |
| `Add-DemoServers.ps1` | Adds 16 Exness demo servers, or others with `-Broker` and `-Names`. `-Remove` takes them out again |
| `Add-LiveServers.ps1` | Adds 47 Exness real-money servers, or others with `-Broker` and `-Names`. Same rules as below. `-Remove` takes them out |
| `Add-LiveServer.ps1` | Real-money server, read-only, for the owner's one named member |

None of them opens a port, changes the firewall or touches an MT5 terminal outside `C:\AngkorMT5`.

## How many slots?

One slot is one open account. Run `-Benchmark`, keep at least 1.5 GB or 20% of the memory free, add one slot at a time and
watch `/admin`. The number for this VPS is **NOT MEASURED** yet, so no capacity is promised.

Steps: `RUNBOOK-KH.md`, part J. Sign-in, waiting and sync times come from the website: `node scripts/mt5-pilot.mjs timings`.
Members without an open session still see their stored history, so registered members and slots are different numbers. An idle session
gives its slot to the next member after 30 minutes.
