# Make Lirunex the only broker of this connector (Administrator). The website takes Lirunex accounts only.
#   powershell -ExecutionPolicy Bypass -File C:\AngkorMT5\vps\Use-Lirunex.ps1 -CheckOnly      (looks, changes nothing)
#   powershell -ExecutionPolicy Bypass -File C:\AngkorMT5\vps\Use-Lirunex.ps1
#   powershell -ExecutionPolicy Bypass -File C:\AngkorMT5\vps\Use-Lirunex.ps1 -Undo           (puts the earlier config.json back)
# It takes the servers of other brokers out of config.json, marks the Lirunex DEMO server as verified and makes a separate
# MT5 folder (slot) for it when there is none. The earlier file is kept as config.json.before-lirunex. Slot folders of other
# brokers stay on the disk, unused. No login or password is asked, worker.secret is not read or changed, and no other MT5
# on this computer is touched. A connector that was running is started again, and must reach the website within 90 seconds.
# LirunexLimited-Demo is the exact name MT5 reported after the owner's own demo sign-in on 2026-12-20. Never guess a name.
param([ValidatePattern('^[A-Za-z0-9][A-Za-z0-9 ._-]{2,63}$')][string]$Server = 'LirunexLimited-Demo', [string]$Source, [switch]$CheckOnly, [switch]$Undo, [int]$WaitSeconds = 90, [string]$InstallDir = 'C:\AngkorMT5')
$ErrorActionPreference = 'Stop'
$file = "$InstallDir\config.json"
$keep = "$file.before-lirunex"
$utf8 = New-Object Text.UTF8Encoding $false
if (-not (Test-Path -LiteralPath $file)) { throw "Run Setup-AngkorMT5.ps1 first ($file is missing)." }
if ($Server -match 'real|live') { throw "$Server looks like a real-money server. This script is for the demo server only." }
if (-not $CheckOnly) { try { [IO.File]::Open($file, 'Open', 'ReadWrite', 'ReadWrite').Dispose() } catch { throw 'Open CMD with "Run as administrator" and try again.' } }
$old = [IO.File]::ReadAllText($file)
$c = $old | ConvertFrom-Json
$control = "$InstallDir\vps\Control-AngkorMT5.ps1"
function Set-Connector([string]$Do) { & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $control -Do $Do -InstallDir $InstallDir; if ($LASTEXITCODE) { throw "Could not $($Do.ToLower()) the connector." } }
function Test-Config { Push-Location $InstallDir; try { & "$InstallDir\.venv\Scripts\python.exe" -c "from angkor_mt5.config import Config; Config('config.json')"; -not $LASTEXITCODE } finally { Pop-Location } }
# The connector writes "website reached" into its own log when the website has answered it.
function Test-Online([datetime]$Since) {
  Write-Host 'INFO  Waiting until the connector has reached the website (up to 90 seconds)...'
  $end = (Get-Date).AddSeconds($WaitSeconds)
  do {
    $lines = @(Get-Content -LiteralPath "$InstallDir\logs\connector.log" -Tail 60 -ErrorAction SilentlyContinue | Where-Object {
      $at = [datetime]::MinValue
      $_.Length -gt 23 -and [datetime]::TryParseExact($_.Substring(0, 19), 'yyyy-MM-dd HH:mm:ss', [Globalization.CultureInfo]::InvariantCulture, 'None', [ref]$at) -and $at -ge $Since
    })
    if ($lines -match 'website reached') { Write-Host 'PASS  The connector is online again.' -ForegroundColor Green; return $true }
    Start-Sleep -Milliseconds 500
  } while ((Get-Date) -lt $end)
  Write-Host 'FAIL  The connector has not reached the website. Is the website running on its PC, and is the Windows user of the connector signed in (Remote Desktop, then Disconnect, not Sign out)?' -ForegroundColor Red
  $lines | Select-Object -Last 8 | ForEach-Object { Write-Host "      $_" }
  return $false
}
$running = [bool](Get-ScheduledTask -TaskName 'AngkorMT5Connector' -ErrorAction SilentlyContinue | Where-Object { $_.State -eq 'Running' })

if ($Undo) {
  if (-not (Test-Path -LiteralPath $keep)) { throw 'There is no earlier file to put back.' }
  $ok = $false
  try {
    if ($running) { Set-Connector 'Stop' }
    [IO.File]::WriteAllText($file, [IO.File]::ReadAllText($keep), $utf8)
    $ok = Test-Config
  } finally {
    if (-not $ok) { [IO.File]::WriteAllText($file, $old, $utf8) }
    $since = (Get-Date).AddSeconds(-1)
    if ($running) { Set-Connector 'Start' }
  }
  if (-not $ok) { throw 'The earlier settings were not accepted. config.json was left as it was.' }
  Write-Host 'PASS  The earlier config.json is back. The website still takes Lirunex accounts only.' -ForegroundColor Green
  if ($running -and -not (Test-Online $since)) { exit 1 }
  exit 0
}

# 1. The new settings: Lirunex servers only, and only slots that still serve one of them.
$mine = @($c.servers | Where-Object { $_.broker -eq 'Lirunex' })
$gone = @($c.servers | Where-Object { $_.broker -ne 'Lirunex' })
$demo = $mine | Where-Object { $_.server -eq $Server -and $_.type -eq 'demo' } | Select-Object -First 1
if (-not $demo) {
  $demo = [pscustomobject]@{ key = ($Server.ToLower() -replace '[^a-z0-9]+', '-').Trim('-'); broker = 'Lirunex'; server = $Server; type = 'demo'; verified = $false; server_timezone = ''; timezone_verified = $false }
  $mine += $demo
}
$demo.verified = $true
$keys = @($mine | ForEach-Object { $_.key })
$root = Join-Path $InstallDir $c.slots_root
$slots = @()
foreach ($s in $c.slots) {
  $left = @($s.servers | Where-Object { $keys -contains $_ })
  if ($left -and (Test-Path -LiteralPath "$root\$($s.id)\terminal64.exe")) { $slots += [pscustomobject]@{ id = $s.id; servers = $left } }
}
# 2. A slot for the demo server: one that has it already, or a new one copied from the Lirunex MT5 program folder.
$new = $null
if (-not ($slots | Where-Object { $_.servers -contains $demo.key })) {
  if (-not $Source) {
    $found = @(Get-ChildItem "$env:ProgramFiles\*irunex*\terminal64.exe" -ErrorAction SilentlyContinue)
    if ($found.Count -ne 1) {
      Write-Host 'FAIL  Tell me the Lirunex MT5 program folder with -Source "C:\Program Files\FOLDER NAME". MT5 folders on this VPS:' -ForegroundColor Red
      Get-ChildItem "$env:ProgramFiles\*\terminal64.exe" -ErrorAction SilentlyContinue | ForEach-Object { Write-Host "      $($_.DirectoryName)" }
      exit 1
    }
    $Source = $found[0].DirectoryName
  }
  if (-not (Test-Path -LiteralPath (Join-Path $Source 'terminal64.exe'))) { throw "No terminal64.exe in $Source" }
  # The same conditions New-AngkorSlot.ps1 has, known before anything is stopped or changed.
  $sig = Get-AuthenticodeSignature -LiteralPath (Join-Path $Source 'terminal64.exe')
  if ($sig.Status -ne 'Valid' -or $sig.SignerCertificate.Subject -notmatch 'MetaQuotes') { throw "terminal64.exe in $Source is not signed by MetaQuotes. Install MT5 again from the broker's own website." }
  $size = (Get-ChildItem -LiteralPath $Source -Recurse -File -ErrorAction SilentlyContinue | Measure-Object Length -Sum).Sum
  if ((Get-PSDrive -Name $InstallDir.Substring(0, 1)).Free -lt $size + 2GB) { throw "Not enough free disk space for another MT5 folder ($([Math]::Ceiling($size / 1MB)) MB, and 2 GB to spare)." }
  $new = 1..99 | ForEach-Object { "slot-$_" } | Where-Object { -not (Test-Path -LiteralPath "$root\$_") } | Select-Object -First 1
  $slots += [pscustomobject]@{ id = $new; servers = @($demo.key) }
}
Write-Host "INFO  Servers of other brokers to take out: $($gone.Count)"
Write-Host "INFO  Lirunex demo server: $Server (key: $($demo.key))"
$real = [bool]($mine | Where-Object { $_.type -eq 'real' })
Write-Host "INFO  Real-money servers in the settings: $(if ($real) { 'Lirunex only, still locked by the website' } else { 'none' }). Trading: not possible, the connector only reads"
Write-Host "INFO  Connector: $(if ($running) { 'running; it is stopped for a moment and started again' } else { 'not running; it stays stopped' })"
Write-Host "INFO  Slots: $(($slots | ForEach-Object { $_.id }) -join ', ')$(if ($new) { " ($new is new, copied from $Source)" })"
$c.servers = @($mine)
$c.slots = @($slots)
$c | Add-Member -NotePropertyName allow_real_accounts -NotePropertyValue $real -Force
$text = $c | ConvertTo-Json -Depth 6
if (-not $new -and $text -eq ($old | ConvertFrom-Json | ConvertTo-Json -Depth 6)) { Write-Host "PASS  $(if ($CheckOnly) { 'Check only. ' })Lirunex is the only broker already; there is nothing to change." -ForegroundColor Green; exit 0 }
if ($CheckOnly) { Write-Host 'PASS  Check only. Nothing was changed.' -ForegroundColor Green; exit 0 }

# 3. Stop, make the slot, write, check, start. Anything that fails puts the earlier file back.
$ok = $false
try {
  if ($running) { Set-Connector 'Stop' }
  if ($new) {
    & powershell.exe -NoProfile -ExecutionPolicy Bypass -File "$InstallDir\vps\New-AngkorSlot.ps1" -Id $new -Source $Source -InstallDir $InstallDir
    if ($LASTEXITCODE) { throw 'The MT5 folder could not be made.' }
  }
  if ($gone -or -not (Test-Path -LiteralPath $keep)) { [IO.File]::WriteAllText($keep, $old, $utf8) }
  [IO.File]::WriteAllText($file, $text, $utf8)
  $ok = Test-Config
} finally {
  if (-not $ok) { [IO.File]::WriteAllText($file, $old, $utf8) }
  $since = (Get-Date).AddSeconds(-1)
  if ($running) { Set-Connector 'Start' }
}
if (-not $ok) { throw 'The new settings were not accepted. config.json was put back.' }
Write-Host "PASS  Lirunex is the only broker now. Approve members on the website's PC with the key `"$($demo.key)`"." -ForegroundColor Green
if (-not $running) { Write-Host 'NOTE  The connector was not running. Start it with Control-AngkorMT5.ps1 -Do Start.' -ForegroundColor Yellow }
elseif (-not (Test-Online $since)) { exit 1 }
exit 0
