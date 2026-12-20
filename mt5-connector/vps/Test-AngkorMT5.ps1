# Check the installation without signing in to any MT5 account. Writes logs\status.json, which contains no
# logins, passwords, secrets, addresses, history or balances and can be shared for support.
#   -Local       only the installed program, with simulated accounts: needs no website, account or password
#   -Benchmark   measure one empty MT5 terminal of each slot on this VPS. Stop the connector first.
param([string]$InstallDir = 'C:\AngkorMT5', [string]$User = 'angkor-mt5', [switch]$Local, [switch]$Benchmark)
$ErrorActionPreference = 'Stop'
if ($Local -or $Benchmark) {
  Push-Location $InstallDir
  try { & "$InstallDir\.venv\Scripts\python.exe" -m angkor_mt5 --config config.json $(if ($Benchmark) { '--benchmark' } else { '--self-test' }); exit $LASTEXITCODE } finally { Pop-Location }
}
$r = New-Object System.Collections.ArrayList
function Add-Check([string]$Name, [string]$State, [string]$Note = '') { [void]$r.Add([pscustomobject]@{ check = $Name; state = $State; note = $Note }) }
$py = "$InstallDir\.venv\Scripts\python.exe"
$cfg = $null
try { $cfg = Get-Content "$InstallDir\config.json" -Raw | ConvertFrom-Json; Add-Check 'config' 'PASS' $cfg.mode } catch { Add-Check 'config' 'FAIL' 'config.json is missing or not valid JSON' }
$init = "$InstallDir\angkor_mt5\__init__.py"
$ver = if ((Test-Path -LiteralPath $init) -and [IO.File]::ReadAllText($init) -match 'VERSION = "([^"]+)"') { $Matches[1] } else { '' }
Add-Check 'connector version' $(if ($ver) { 'PASS' } else { 'FAIL' }) $ver
try {
  # Import only. initialize() is never called here: it could attach to a terminal you use yourself.
  $v = & $py -c "import sys, MetaTrader5, cryptography, psutil; print('%d.%d %s' % (*sys.version_info[:2], MetaTrader5.__version__))"
  if ($LASTEXITCODE) { throw 'x' }; Add-Check 'python' 'PASS' $v
} catch { Add-Check 'python' 'FAIL' 'Run Setup-AngkorMT5.ps1 again' }
if ($cfg) {
  Push-Location $InstallDir
  try {
    $e = & $py -c "from angkor_mt5.config import Config; from angkor_mt5.files import SlotFolder; c = Config('config.json'); [SlotFolder(s['path'], c.root) for s in c.slots]; assert len(c.secret()) >= 32; print(sum(s['verified'] for s in c.servers.values()), len(c.slots))"
    if ($LASTEXITCODE) { throw 'x' }
    $n = $e -split ' '
    Add-Check 'settings' 'PASS' "$($n[1]) slot(s)"
    Add-Check 'verified servers' $(if ([int]$n[0]) { 'PASS' } else { 'PENDING' }) $n[0]
  } catch { Add-Check 'settings' 'FAIL' 'See the message above' } finally { Pop-Location }
  foreach ($s in $cfg.slots) {
    $f = Join-Path (Join-Path $InstallDir $cfg.slots_root) $s.id
    $ini = if (Test-Path "$f\config\common.ini") { [IO.File]::ReadAllText("$f\config\common.ini") } else { '' }
    $ok = (Test-Path "$f\terminal64.exe") -and (Test-Path "$f\ANGKOR_SLOT.txt") -and $ini -match 'KeepPrivate=0'
    Add-Check $s.id $(if ($ok) { 'PASS' } else { 'FAIL' }) $(if ($ok) { 'separate terminal, password saving off' } else { 'Create it with New-AngkorSlot.ps1' })
  }
  $site = if ($cfg.site_url -and $cfg.site_url -notmatch 'REPLACE-WITH') { $cfg.site_url } else { '' }
  # The website must answer 401 to an unsigned request: reachable, certificate valid, channel switched on.
  [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
  $date = $null
  if (-not $site) { Add-Check 'website channel' 'PENDING' 'no website address yet: run Setup-AngkorMT5.ps1 -SiteUrl https://your-site' }
  else { try {
    $w = Invoke-WebRequest "$site/api/mt5-relay" -Method Post -Body '{}' -ContentType 'application/json' -UseBasicParsing -TimeoutSec 20
    Add-Check 'website channel' 'FAIL' "unexpected answer $($w.StatusCode)"
  } catch {
    $resp = $_.Exception.Response
    if ($resp) {
      $code = [int]$resp.StatusCode; $date = $resp.Headers['Date']
      if ($code -eq 401) { Add-Check 'website channel' 'PASS' 'reachable; unsigned requests refused' }
      elseif ($code -eq 404) { Add-Check 'website channel' 'FAIL' 'website reached, but ATC_MT5_SELFHOST or its secret is not set there' }
      else { Add-Check 'website channel' 'FAIL' "answer $code" }
    } else { Add-Check 'website channel' 'FAIL' 'not reachable or its certificate is not valid' }
  } }
  if ($date) {
    $skew = [Math]::Abs(([DateTime]::Parse($date).ToUniversalTime() - [DateTime]::UtcNow).TotalSeconds)
    Add-Check 'clock' $(if ($skew -lt 45) { 'PASS' } else { 'FAIL' }) "$([Math]::Round($skew)) s difference"
  }
}
$task = Get-ScheduledTask -TaskName 'AngkorMT5Connector' -ErrorAction SilentlyContinue
# What the connector itself last said about the website. The log holds no logins, passwords or amounts.
$log = "$InstallDir\logs\connector.log"
if (Test-Path -LiteralPath $log) {
  $last = Get-Content -LiteralPath $log -Tail 200 | Where-Object { $_ -match 'website (not )?reached' } | Select-Object -Last 1
  if ($last) { Add-Check 'connector log' $(if ($last -match 'not reached') { 'FAIL' } else { 'PASS' }) $last.Substring(0, [Math]::Min(110, $last.Length)) }
}
# Nothing that runs from this folder may wait for connections from outside this computer.
$own = ((Resolve-Path $InstallDir).Path.TrimEnd('\') + '\')
$ids = @(Get-Process | Where-Object { $_.Path -and $_.Path.StartsWith($own, [StringComparison]::OrdinalIgnoreCase) } | ForEach-Object { $_.Id })
$open = @(Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue | Where-Object { $ids -contains $_.OwningProcess -and $_.LocalAddress -notin '127.0.0.1', '::1' })
if (-not $ids) { Add-Check 'open ports' 'PENDING' 'the connector is not running' }
else { Add-Check 'open ports' $(if ($open) { 'FAIL' } else { 'PASS' }) $(if ($open) { "port $(($open.LocalPort | Sort-Object -Unique) -join ', ') accepts outside connections" } else { 'none' }) }
Add-Check 'startup task' $(if ($task) { 'PASS' } else { 'FAIL' }) $(if ($task) { [string]$task.State } else { 'not registered' })
# MT5 needs a signed-in Windows session of the connector user. On a VPS that normally means Remote Desktop.
$u = Get-LocalUser -Name $User -ErrorAction SilentlyContinue
if (-not $u) { Add-Check 'connector user' 'FAIL' 'Run Setup-AngkorMT5.ps1' }
else {
  $isAdmin = [bool](Get-LocalGroupMember -SID 'S-1-5-32-544' -ErrorAction SilentlyContinue | Where-Object { $_.SID.Value -eq $u.SID.Value })
  Add-Check 'connector user' $(if ($isAdmin) { 'FAIL' } else { 'PASS' }) $(if ($isAdmin) { 'must not be an administrator' } else { 'no administrator rights' })
  $rdp = [bool](Get-LocalGroupMember -SID 'S-1-5-32-555' -ErrorAction SilentlyContinue | Where-Object { $_.SID.Value -eq $u.SID.Value })
  Add-Check 'remote sign-in' $(if ($rdp) { 'PASS' } else { 'PENDING' }) $(if ($rdp) { 'allowed for the connector user' } else { 'Run Setup again with -AllowRemoteDesktop if you reach this VPS by Remote Desktop' })
}
Add-Check 'real broker sign-in' 'NOT TESTED' 'Only a member sign-in on the website can show this'
$r | Format-Table -AutoSize | Out-String | Write-Host
$out = [pscustomobject]@{ created = [DateTime]::UtcNow.ToString('s') + 'Z'; checks = $r }
New-Item -ItemType Directory -Force "$InstallDir\logs" | Out-Null
[IO.File]::WriteAllText("$InstallDir\logs\status.json", ($out | ConvertTo-Json -Depth 4))
if ($r | Where-Object { $_.state -eq 'FAIL' }) { exit 1 }
exit 0
