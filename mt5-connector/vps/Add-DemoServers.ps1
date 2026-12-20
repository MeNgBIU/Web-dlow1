# Add many DEMO servers of one broker to the connector at once (Administrator). Without -Names: the Exness demo servers.
#   powershell -ExecutionPolicy Bypass -File .\vps\Add-DemoServers.ps1
#   powershell -ExecutionPolicy Bypass -File .\vps\Add-DemoServers.ps1 -Broker Lirunex -Names "First-Demo,Second-Demo"
#   powershell -ExecutionPolicy Bypass -File .\vps\Add-DemoServers.ps1 -Remove        (takes out what this script added)
# The servers go to the slots that already serve this broker. Servers, slots and settings that exist are kept, and the old
# file stays as config.json.bak. A running connector is stopped first and started again. No login or password is asked.
# The Exness names come from public server lists (2026-12-19), not from Exness. A wrong name cannot show wrong data: a
# sign-in is accepted only when MT5 reports exactly the server and the demo account that were asked for.
param([ValidatePattern('^[A-Za-z0-9 ]{2,40}$')][string]$Broker = 'Exness', [string]$Names, [switch]$Remove, [string]$InstallDir = 'C:\AngkorMT5')
$ErrorActionPreference = 'Stop'
$file = "$InstallDir\config.json"
if (-not (Test-Path -LiteralPath $file)) { throw "Run Setup-AngkorMT5.ps1 first ($file is missing)." }
try { [IO.File]::Open($file, 'Open', 'ReadWrite', 'ReadWrite').Dispose() } catch { throw 'Open PowerShell with "Run as administrator" and try again.' }
if ($Names) { $list = @($Names -split ',' | ForEach-Object { $_.Trim() } | Where-Object { $_ }) }
elseif ($Broker -eq 'Exness') { $list = @('Exness-MT5Trial') + @((2..12) + (14..17) | ForEach-Object { "Exness-MT5Trial$_" }) }
else { $list = @() }
if (-not $list -and -not $Remove) { throw 'Give the exact server names: -Names "First-Demo,Second-Demo"' }
foreach ($n in $list) {
  if ($n -notmatch '^[A-Za-z0-9][A-Za-z0-9 ._-]{2,39}$') { throw "Not a server name: $n" }
  if ($n -match 'real|live') { throw "$n looks like a real-money server. This script is for demo servers only." }
}
function Get-Key([string]$Name) { ($Name.ToLower() -replace '[^a-z0-9]+', '-').Trim('-') }

$old = [IO.File]::ReadAllText($file)
$c = $old | ConvertFrom-Json
$mine = @($c.servers | Where-Object { $_.broker -eq $Broker -and $_.type -eq 'demo' })
$slots = @($c.slots | Where-Object { $s = $_; $mine | Where-Object { $s.servers -contains $_.key } })
if (-not $slots) { throw "No slot serves a $Broker demo server yet. Make one with New-AngkorSlot.ps1 and put its first server into config.json." }
$changed = 0
if ($Remove) {
  # Only entries that carry the key this script gives. An entry you made yourself, such as exness-demo, stays.
  $gone = @($mine | Where-Object { $_.key -eq (Get-Key $_.server) -and (-not $list -or $list -contains $_.server) } | ForEach-Object { $_.key })
  $c.servers = @($c.servers | Where-Object { $gone -notcontains $_.key })
  foreach ($s in $c.slots) { $s.servers = @($s.servers | Where-Object { $gone -notcontains $_ }) }
  $changed = $gone.Count
} else {
  foreach ($n in $list) {
    if ($c.servers | Where-Object { $_.server -eq $n }) { continue }
    $key = Get-Key $n
    $c.servers = @($c.servers) + [pscustomobject]@{ key = $key; broker = $Broker; server = $n; type = 'demo'; verified = $true; server_timezone = ''; timezone_verified = $false }
    foreach ($s in $slots) { $s.servers = @($s.servers) + $key }
    $changed++
  }
}
if (-not $changed) { Write-Host 'PASS  Nothing to change.' -ForegroundColor Green; exit 0 }

$control = "$InstallDir\vps\Control-AngkorMT5.ps1"
function Set-Connector([string]$Do) { & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $control -Do $Do -InstallDir $InstallDir; if ($LASTEXITCODE) { throw "Could not $($Do.ToLower()) the connector." } }
$running = [bool](Get-ScheduledTask -TaskName 'AngkorMT5Connector' -ErrorAction SilentlyContinue | Where-Object { $_.State -eq 'Running' })
if ($running) { Set-Connector 'Stop' }
$utf8 = New-Object Text.UTF8Encoding $false
[IO.File]::WriteAllText("$file.bak", $old, $utf8)
[IO.File]::WriteAllText($file, ($c | ConvertTo-Json -Depth 6), $utf8)
Push-Location $InstallDir
try { & "$InstallDir\.venv\Scripts\python.exe" -c "from angkor_mt5.config import Config; Config('config.json')"; $bad = $LASTEXITCODE } finally { Pop-Location }
if ($bad) { [IO.File]::WriteAllText($file, $old, $utf8) }
if ($running) { Set-Connector 'Start' }
if ($bad) { throw 'The new settings were not accepted. config.json was put back.' }
Write-Host "PASS  $changed server(s) $(if ($Remove) { 'removed' } else { 'added' }). $Broker demo servers now:" -ForegroundColor Green
$c.servers | Where-Object { $_.broker -eq $Broker -and $_.type -eq 'demo' } | ForEach-Object { Write-Host "      $($_.server)   key: $($_.key)" }
if (-not $running) { Write-Host 'NOTE  The connector was not running. Start it with Control-AngkorMT5.ps1 -Do Start.' -ForegroundColor Yellow }
exit 0
