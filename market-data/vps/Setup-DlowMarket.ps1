# Dlowfinancial market data bridge: setup on the Windows VPS. The .cmd files next to the README start it for you.
#   -CheckOnly              looks, changes nothing
#   -SiteUrl https://...    the website's private address. Left out: the address of the MT5 connector on this VPS is used.
#   -Source "C:\Program Files\<broker> MT5 Terminal"   which MT5 program to copy, when the script cannot tell
#   -User angkor-mt5        the Windows user whose session runs the terminal
#
# It makes ONE new MT5 folder for market data only (C:\DlowMarketData\terminal) and one startup task of its own.
# It never touches: C:\AngkorMT5 (the P&L connector and its slots), your own MT5 programs, charts or Expert Advisors.
# It opens no port, changes no firewall, Remote Desktop or SSH setting, and never asks for an MT5 password.
param([string]$SiteUrl, [string]$Source, [string]$User, [string]$InstallDir = 'C:\DlowMarketData', [string]$ConnectorDir = 'C:\AngkorMT5', [switch]$CheckOnly)
$ErrorActionPreference = 'Stop'
$package = Split-Path $PSScriptRoot -Parent
$task = 'DlowMarketData'
$problems = @()
function Good($t) { Write-Host "PASS  $t" -ForegroundColor Green }
function Note($t) { Write-Host "NOTE  $t" -ForegroundColor Yellow }

$admin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $admin) { $problems += 'Open Command Prompt with "Run as administrator".' }
if (-not [Environment]::Is64BitOperatingSystem) { $problems += 'A 64-bit Windows is required.' }
$python = $null
foreach ($v in '3.13', '3.12', '3.11') {
  if (-not $python -and (Get-Command py.exe -ErrorAction SilentlyContinue)) {
    try { $p = & py.exe "-$v-64" -c "import sys; print(sys.executable)" 2>$null; if ($LASTEXITCODE -eq 0 -and $p) { $python = $p } } catch {}
  }
}
if (-not $python) { $problems += 'Python 3.13 (64-bit, for all users) is missing.' }
$drive = Get-PSDrive -Name $InstallDir.Substring(0, 1)
if ($drive.Free -lt 5GB) { $problems += 'At least 5 GB of free disk space is needed.' }

# The Windows user: the connector's own user when it exists, because it already has a session and no administrator rights.
if (-not $User) { $User = if (Get-LocalUser -Name 'angkor-mt5' -ErrorAction SilentlyContinue) { 'angkor-mt5' } else { $env:USERNAME } }
$account = Get-LocalUser -Name $User -ErrorAction SilentlyContinue
if (-not $account) { $problems += "There is no Windows user '$User' on this VPS." }

# The website's private address: the one the connector uses already.
if (-not $SiteUrl -and (Test-Path -LiteralPath "$InstallDir\config.json")) { $SiteUrl = (Get-Content -LiteralPath "$InstallDir\config.json" -Raw | ConvertFrom-Json).site_url }
if (-not $SiteUrl -and (Test-Path -LiteralPath "$ConnectorDir\config.json")) { $SiteUrl = (Get-Content -LiteralPath "$ConnectorDir\config.json" -Raw | ConvertFrom-Json).site_url }
if ($SiteUrl -notmatch '^https://[^/\s]+$') { $problems += 'Give the private website address: -SiteUrl https://name (https only, nothing after the name).' }

# The MT5 program to copy. Never a folder of the connector: its slots are in use.
$terminal = "$InstallDir\terminal\terminal64.exe"
if (-not (Test-Path -LiteralPath $terminal) -and -not $Source) {
  $found = @(Get-ChildItem "$env:ProgramFiles\*\terminal64.exe" -ErrorAction SilentlyContinue | ForEach-Object { $_.DirectoryName })
  $lirunex = @($found | Where-Object { $_ -match 'lirunex' })
  if ($lirunex.Count -eq 1) { $Source = $lirunex[0] }
  elseif ($found.Count -eq 1) { $Source = $found[0] }
  elseif ($found.Count) { $problems += "Several MT5 programs are installed. Choose one with -Source:`n        " + ($found -join "`n        ") }
  else { $problems += "No MT5 program in $env:ProgramFiles. Install the MT5 of Lirunex from the broker's own website first, then run this again." }
}
if ($Source) {
  if ($Source.TrimEnd('\') -like "$ConnectorDir*") { $problems += "Do not use a folder of the connector ($ConnectorDir) as the source." }
  elseif (-not (Test-Path -LiteralPath "$Source\terminal64.exe")) { $problems += "No terminal64.exe in $Source." }
  else {
    $sig = Get-AuthenticodeSignature -LiteralPath "$Source\terminal64.exe"
    if ($sig.Status -ne 'Valid' -or $sig.SignerCertificate.Subject -notmatch 'MetaQuotes') { $problems += 'terminal64.exe is not signed by MetaQuotes. Install MT5 again from the broker''s own website.' }
  }
}
if ($problems) { $problems | ForEach-Object { Write-Host "FAIL  $_" -ForegroundColor Red }; exit 1 }
Good "Python: $python"
Good "Windows user for the terminal: $User"
Good 'Website address: found (not shown).'
if (Test-Path -LiteralPath $terminal) { Good 'The market data terminal exists already and is kept.' } else { Good "MT5 program to copy: $Source" }
$other = Get-ScheduledTask -TaskName 'AngkorMT5Connector' -ErrorAction SilentlyContinue
if ($other) { Good "P&L connector: $($other.State). It is left as it is." }
if ($CheckOnly) { Good 'This VPS is ready. Nothing was changed.'; exit 0 }

$running = Get-ScheduledTask -TaskName $task -ErrorAction SilentlyContinue | Where-Object { $_.State -eq 'Running' }
if ($running) { throw 'The bridge is running. Run STOP.cmd first, then this again.' }

# 1. Program files and Python packages.
New-Item -ItemType Directory -Force $InstallDir, "$InstallDir\logs", "$InstallDir\state" | Out-Null
Copy-Item "$package\dlow_market", "$package\vps", "$package\requirements.txt", "$package\config.example.json" $InstallDir -Recurse -Force
Copy-Item "$package\*.cmd" $InstallDir -Force
if (-not (Test-Path "$InstallDir\.venv")) { & $python -m venv "$InstallDir\.venv"; if ($LASTEXITCODE) { throw 'Could not create the Python environment.' } }
& "$InstallDir\.venv\Scripts\python.exe" -m pip install --quiet --disable-pip-version-check --only-binary :all: -r "$InstallDir\requirements.txt"
if ($LASTEXITCODE) { throw 'Could not install the Python package MetaTrader5.' }

# 2. The dedicated terminal: program files only, without accounts, history, logs or Expert Advisors of the source.
if (-not (Test-Path -LiteralPath $terminal)) {
  & robocopy.exe $Source "$InstallDir\terminal" /E /XJ /R:1 /W:1 /NFL /NDL /NJH /NJS /NP /XD "$Source\Bases" "$Source\logs" "$Source\Tester" "$Source\MQL5" /XF accounts.dat common.ini uninstall.exe metaeditor64.exe metatester64.exe origin.txt | Out-Null
  if ($LASTEXITCODE -ge 8) { throw "Copy failed (robocopy $LASTEXITCODE)." }
  New-Item -ItemType Directory -Force "$InstallDir\terminal\config" | Out-Null
  # The list of broker servers, when this MT5 was opened before. It holds no accounts.
  $known = Get-ChildItem "$env:APPDATA\MetaQuotes\Terminal\*\origin.txt" -ErrorAction SilentlyContinue |
    Where-Object { (Get-Content -LiteralPath $_.FullName -TotalCount 1).Trim().TrimEnd('\') -eq $Source.TrimEnd('\') } |
    ForEach-Object { Join-Path $_.DirectoryName 'config\servers.dat' } | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
  if (-not $known -and (Test-Path -LiteralPath "$Source\config\servers.dat")) { $known = "$Source\config\servers.dat" }
  if ($known) { Copy-Item -LiteralPath $known "$InstallDir\terminal\config\servers.dat" -Force }
  # Trading by programs is off. MT5 itself keeps the sign-in, encrypted, so it can come back after a restart.
  [IO.File]::WriteAllText("$InstallDir\terminal\config\common.ini", "[Common]`r`nKeepPrivate=1`r`nNewsEnable=0`r`nCertInstall=0`r`n[Experts]`r`nAllowLiveTrading=0`r`nAllowDllImport=0`r`nEnabled=0`r`n", [Text.Encoding]::Unicode)
  [IO.File]::WriteAllText("$InstallDir\terminal\MARKET_DATA_ONLY.txt", 'This MT5 only reads prices for the Dlowfinancial chart. Sign in with a DEMO account and its INVESTOR password. Never trade here.')
}

# 3. Settings and the bridge's own secret (not the connector's).
$utf8 = New-Object Text.UTF8Encoding $false
if (-not (Test-Path "$InstallDir\config.json")) { Copy-Item "$package\config.example.json" "$InstallDir\config.json" }
$c = Get-Content "$InstallDir\config.json" -Raw | ConvertFrom-Json
$c.site_url = $SiteUrl
[IO.File]::WriteAllText("$InstallDir\config.json", ($c | ConvertTo-Json -Depth 6), $utf8)
if (-not (Test-Path "$InstallDir\bridge.secret")) {
  $b = New-Object byte[] 32
  $rng = [Security.Cryptography.RandomNumberGenerator]::Create(); $rng.GetBytes($b); $rng.Dispose()
  [IO.File]::WriteAllText("$InstallDir\bridge.secret", (-join ($b | ForEach-Object { $_.ToString('x2') })), $utf8)
}

# 4. Permissions: administrators everything; the user reads the program and writes the terminal, logs and state only.
$sid = $account.SID.Value
& icacls $InstallDir /inheritance:r /grant:r '*S-1-5-32-544:(OI)(CI)F' '*S-1-5-18:(OI)(CI)F' "*${sid}:(OI)(CI)RX" | Out-Null
if ($LASTEXITCODE) { throw 'Could not set folder permissions.' }
foreach ($d in 'terminal', 'logs', 'state') { & icacls "$InstallDir\$d" /grant "*${sid}:(OI)(CI)M" | Out-Null; if ($LASTEXITCODE) { throw 'Could not set folder permissions.' } }

# 5. Its own startup task, in the session of that user. It stays off until START.cmd.
$action = New-ScheduledTaskAction -Execute "$InstallDir\.venv\Scripts\pythonw.exe" -Argument '-m dlow_market --config config.json --log logs\bridge.log' -WorkingDirectory $InstallDir
$trigger = New-ScheduledTaskTrigger -AtLogOn -User "$env:COMPUTERNAME\$User"
$principal = New-ScheduledTaskPrincipal -UserId "$env:COMPUTERNAME\$User" -LogonType Interactive -RunLevel Limited
$settings = New-ScheduledTaskSettingsSet -RestartCount 999 -RestartInterval (New-TimeSpan -Minutes 1) -ExecutionTimeLimit ([TimeSpan]::Zero) -MultipleInstances IgnoreNew -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
$was = Get-ScheduledTask -TaskName $task -ErrorAction SilentlyContinue
Register-ScheduledTask -TaskName $task -Action $action -Trigger $trigger -Principal $principal -Settings $settings -Force | Out-Null
if (-not $was -or $was.State -eq 'Disabled') { Disable-ScheduledTask -TaskName $task | Out-Null }
Good "Installed in $InstallDir. The P&L connector and your other MT5 programs were not touched."
Write-Host ''
Write-Host "NEXT  1. Sign in to Windows as '$User' (Remote Desktop) and run $InstallDir\SIGN-IN.cmd"
Write-Host "      2. Still as '$User', run $InstallDir\TEST.cmd"
Write-Host "      3. Copy $InstallDir\bridge.secret yourself to the website PC: data\market\bridge.secret. Never send it by chat or email."
Write-Host "      4. As administrator, run $InstallDir\START.cmd"
