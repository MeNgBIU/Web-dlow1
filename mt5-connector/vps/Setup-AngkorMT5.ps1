# Angkor MT5 connector: one-time setup on the Windows x64 VPS. Run in PowerShell "as Administrator".
#   powershell -ExecutionPolicy Bypass -File .\vps\Setup-AngkorMT5.ps1 -CheckOnly     (looks, changes nothing)
#   powershell -ExecutionPolicy Bypass -File .\vps\Setup-AngkorMT5.ps1 -LocalTest     (tests this package, installs nothing)
#   powershell -ExecutionPolicy Bypass -File .\vps\Setup-AngkorMT5.ps1                                  (no website yet)
#   powershell -ExecutionPolicy Bypass -File .\vps\Setup-AngkorMT5.ps1 -SiteUrl https://your-site
# Without -SiteUrl everything is installed and tested with simulated accounts, but the connector does not start. Run it
# again with -SiteUrl later. An address that was set before is kept when you leave -SiteUrl out, for example in an update.
# An update keeps config.json, worker.secret and the slots, and puts the earlier program in the folder "previous".
# It opens no port and changes no firewall, Remote Desktop service or SSH setting.
# -AllowRemoteDesktop lets the new user sign in to this VPS with Remote Desktop, which MT5 needs when the VPS has no
# other screen. It adds that one user to the Windows group "Remote Desktop Users". Leave it out to change nothing there.
param([string]$SiteUrl, [string]$InstallDir = 'C:\AngkorMT5', [string]$User = 'angkor-mt5', [switch]$AllowRemoteDesktop, [switch]$CheckOnly, [switch]$LocalTest)
$ErrorActionPreference = 'Stop'
$source = Split-Path $PSScriptRoot -Parent
$problems = @()
function Get-Version([string]$Folder) {
  $f = "$Folder\angkor_mt5\__init__.py"
  if (-not (Test-Path -LiteralPath $f)) { 'none' } elseif ([IO.File]::ReadAllText($f) -match 'VERSION = "([^"]+)"') { $Matches[1] } else { 'unknown' }
}
$installed = Get-Version $InstallDir
Write-Host "INFO  This package: $(Get-Version $source). Installed in ${InstallDir}: $installed."
$admin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not [Environment]::Is64BitOperatingSystem -or $env:PROCESSOR_ARCHITECTURE -ne 'AMD64') { $problems += 'Windows x64 (Intel/AMD) is required.' }
if (-not $admin) { $problems += 'Open PowerShell with "Run as administrator".' }
$python = $null
foreach ($v in '3.13', '3.12', '3.11') {
  if (-not $python -and (Get-Command py.exe -ErrorAction SilentlyContinue)) {
    try { $p = & py.exe "-$v-64" -c "import sys; print(sys.executable)" 2>$null; if ($LASTEXITCODE -eq 0 -and $p) { $python = $p } } catch {}
  }
}
if (-not $python) { $problems += 'Install 64-bit Python 3.13 from python.org first. Choose "Install for all users" and keep "py launcher" ticked.' }
elseif ($python -like "$env:SystemDrive\Users\*") { $problems += 'Python is installed for one Windows user only. Install it with "Install for all users" so the connector user can run it.' }
if ($LocalTest) {
  # Runs this package's own code with simulated accounts. No website, MT5 account, password or administrator is needed, and
  # an installed connector may keep running. Only a temporary folder is written, and it is deleted at the end.
  if (-not $python) { Write-Host 'FAIL  Install 64-bit Python 3.13 from python.org first.' -ForegroundColor Red; exit 1 }
  $tmp = Join-Path ([IO.Path]::GetTempPath()) ('angkor-localtest-' + [Guid]::NewGuid().ToString('N'))
  $code = 1
  try {
    New-Item -ItemType Directory $tmp | Out-Null
    Copy-Item "$source\angkor_mt5" $tmp -Recurse
    & $python -m venv "$tmp\.venv"
    if ($LASTEXITCODE) { throw 'Could not create the temporary Python environment.' }
    & "$tmp\.venv\Scripts\python.exe" -m pip install --quiet --disable-pip-version-check --only-binary :all: -r "$source\requirements.txt"
    if ($LASTEXITCODE) { throw 'Could not download the Python packages.' }
    Push-Location $tmp
    try { & "$tmp\.venv\Scripts\python.exe" -m angkor_mt5 --self-test; $code = $LASTEXITCODE } finally { Pop-Location }
  } finally { Remove-Item -LiteralPath $tmp -Recurse -Force -ErrorAction SilentlyContinue }
  if ($code) { Write-Host 'FAIL  Local test. Nothing was installed or changed.' -ForegroundColor Red }
  else { Write-Host 'PASS  Local test. Nothing was installed or changed.' -ForegroundColor Green }
  exit $code
}
$drive = Get-PSDrive -Name $InstallDir.Substring(0, 1)
if ($drive.Free -lt 5GB) { $problems += 'At least 5 GB of free disk space is needed.' }
if ($SiteUrl -and $SiteUrl -notmatch '^https://[^/\s]+$') { $problems += 'Give the website address, for example -SiteUrl https://example.com (https only, nothing after the name).' }
if ($AllowRemoteDesktop -and -not (Get-LocalGroup -SID 'S-1-5-32-555' -ErrorAction SilentlyContinue)) { $problems += 'This Windows edition (Home) cannot be a Remote Desktop host. Use Windows Server or Pro, or leave out -AllowRemoteDesktop.' }
if ($problems) { $problems | ForEach-Object { Write-Host "FAIL  $_" -ForegroundColor Red }; exit 1 }
Write-Host 'PASS  This Windows can run the connector.' -ForegroundColor Green
if ($CheckOnly) { exit 0 }

# 1. A dedicated Windows user without administrator rights. You type its password; nothing stores it.
if (-not (Get-LocalUser -Name $User -ErrorAction SilentlyContinue)) {
  $pw = Read-Host "Choose a Windows password for the new user '$User'" -AsSecureString
  New-LocalUser -Name $User -Password $pw -Description 'Angkor read-only MT5 connector (no admin rights)' | Out-Null
  Add-LocalGroupMember -SID 'S-1-5-32-545' -Member $User
}
$sid = (Get-LocalUser -Name $User).SID.Value
if (Get-LocalGroupMember -SID 'S-1-5-32-544' | Where-Object { $_.SID.Value -eq $sid }) { throw "$User is an administrator. Remove it from Administrators first." }
if ($AllowRemoteDesktop -and -not (Get-LocalGroupMember -SID 'S-1-5-32-555' | Where-Object { $_.SID.Value -eq $sid })) { Add-LocalGroupMember -SID 'S-1-5-32-555' -Member $User }

# 2. Program files. An existing config, secret and slots are kept. Stop a running connector before updating it.
if (Get-ScheduledTask -TaskName 'AngkorMT5Connector' -ErrorAction SilentlyContinue | Where-Object { $_.State -eq 'Running' }) { throw "The connector is running. Stop it first: $InstallDir\vps\Control-AngkorMT5.ps1 -Do Stop" }
New-Item -ItemType Directory -Force $InstallDir, "$InstallDir\slots", "$InstallDir\logs" | Out-Null
if ($installed -ne 'none' -and $installed -ne (Get-Version $source)) {
  # For going back: the earlier program and settings. The secret is not copied; it does not change.
  $old = "$InstallDir\previous"
  if (Test-Path -LiteralPath $old) { Remove-Item -LiteralPath $old -Recurse -Force }
  New-Item -ItemType Directory $old | Out-Null
  foreach ($n in 'angkor_mt5', 'vps', 'requirements.txt', 'config.json') { if (Test-Path -LiteralPath "$InstallDir\$n") { Copy-Item -LiteralPath "$InstallDir\$n" $old -Recurse } }
}
Copy-Item "$source\angkor_mt5", "$source\vps", "$source\requirements.txt", "$source\config.example.json" $InstallDir -Recurse -Force
if (-not (Test-Path "$InstallDir\.venv")) { & $python -m venv "$InstallDir\.venv"; if ($LASTEXITCODE) { throw 'Could not create the Python environment.' } }
& "$InstallDir\.venv\Scripts\python.exe" -m pip install --disable-pip-version-check --only-binary :all: -r "$InstallDir\requirements.txt"
if ($LASTEXITCODE) { throw 'Could not install the Python packages.' }

# 3. Settings and the shared worker secret.
$utf8 = New-Object Text.UTF8Encoding $false
if (-not (Test-Path "$InstallDir\config.json")) {
  $c = Get-Content "$source\config.example.json" -Raw | ConvertFrom-Json
  $c.site_url = ''
  [IO.File]::WriteAllText("$InstallDir\config.json", ($c | ConvertTo-Json -Depth 6), $utf8)
}
$c = Get-Content "$InstallDir\config.json" -Raw | ConvertFrom-Json
if ($SiteUrl -and $c.site_url -ne $SiteUrl) {
  Copy-Item "$InstallDir\config.json" "$InstallDir\config.json.bak" -Force
  $c.site_url = $SiteUrl
  [IO.File]::WriteAllText("$InstallDir\config.json", ($c | ConvertTo-Json -Depth 6), $utf8)
}
$site = if ($c.site_url -notmatch 'REPLACE-WITH') { $c.site_url } else { '' }
if (-not (Test-Path "$InstallDir\worker.secret")) {
  $b = New-Object byte[] 32
  $rng = [Security.Cryptography.RandomNumberGenerator]::Create(); $rng.GetBytes($b); $rng.Dispose()
  [IO.File]::WriteAllText("$InstallDir\worker.secret", (-join ($b | ForEach-Object { $_.ToString('x2') })), $utf8)
}

# 4. Permissions: administrators everything, the connector user reads the program and writes slots and logs only.
& icacls $InstallDir /inheritance:r /grant:r '*S-1-5-32-544:(OI)(CI)F' '*S-1-5-18:(OI)(CI)F' "*${sid}:(OI)(CI)RX" | Out-Null
if ($LASTEXITCODE) { throw 'Could not set folder permissions.' }
foreach ($d in 'slots', 'logs') { & icacls "$InstallDir\$d" /grant "*${sid}:(OI)(CI)M" | Out-Null; if ($LASTEXITCODE) { throw 'Could not set folder permissions.' } }

# 5. Start when that user signs in to Windows. MT5 is a desktop program, so it needs a signed-in (or disconnected) session.
$action = New-ScheduledTaskAction -Execute "$InstallDir\.venv\Scripts\python.exe" -Argument '-m angkor_mt5 --config config.json --log logs\connector.log' -WorkingDirectory $InstallDir
$trigger = New-ScheduledTaskTrigger -AtLogOn -User "$env:COMPUTERNAME\$User"
$principal = New-ScheduledTaskPrincipal -UserId "$env:COMPUTERNAME\$User" -LogonType Interactive -RunLevel Limited
$settings = New-ScheduledTaskSettingsSet -RestartCount 999 -RestartInterval (New-TimeSpan -Minutes 1) -ExecutionTimeLimit ([TimeSpan]::Zero) -MultipleInstances IgnoreNew -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
Register-ScheduledTask -TaskName 'AngkorMT5Connector' -Action $action -Trigger $trigger -Principal $principal -Settings $settings -Force | Out-Null
if (-not $site) { Disable-ScheduledTask -TaskName 'AngkorMT5Connector' | Out-Null }

# 6. Check the installed program with simulated accounts: no website, MT5 account or password is used.
Push-Location $InstallDir
try { & "$InstallDir\.venv\Scripts\python.exe" -m angkor_mt5 --self-test; if ($LASTEXITCODE) { throw 'The self-test failed. Nothing was started.' } } finally { Pop-Location }
Write-Host "PASS  Version $(Get-Version $InstallDir) is installed in $InstallDir. New slots are made with vps\New-AngkorSlot.ps1." -ForegroundColor Green
if (-not $site) { Write-Host 'NOTE  No website address yet, so the connector stays off. Run this script again with -SiteUrl when you have one.' -ForegroundColor Yellow }
Write-Host "The website needs the same secret: copy the content of $InstallDir\worker.secret into ATC_MT5_WORKER_SECRET in the website's .env.local. Never send it by chat or email."
