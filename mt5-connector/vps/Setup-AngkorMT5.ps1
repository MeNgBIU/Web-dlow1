# Angkor MT5 connector: one-time setup on the Windows x64 VPS. Run in PowerShell "as Administrator".
#   powershell -ExecutionPolicy Bypass -File .\vps\Setup-AngkorMT5.ps1 -CheckOnly     (looks, changes nothing)
#   powershell -ExecutionPolicy Bypass -File .\vps\Setup-AngkorMT5.ps1 -SiteUrl https://your-site
# It opens no port and changes no firewall, Remote Desktop or SSH setting.
param([string]$SiteUrl, [string]$InstallDir = 'C:\AngkorMT5', [string]$User = 'angkor-mt5', [switch]$CheckOnly)
$ErrorActionPreference = 'Stop'
$source = Split-Path $PSScriptRoot -Parent
$problems = @()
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
$drive = Get-PSDrive -Name $InstallDir.Substring(0, 1)
if ($drive.Free -lt 5GB) { $problems += 'At least 5 GB of free disk space is needed.' }
if (-not $CheckOnly -and $SiteUrl -notmatch '^https://[^/\s]+$') { $problems += 'Give the website address, for example -SiteUrl https://example.com (https only, nothing after the name).' }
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

# 2. Program files. An existing config, secret and slots are kept.
New-Item -ItemType Directory -Force $InstallDir, "$InstallDir\slots", "$InstallDir\logs" | Out-Null
Copy-Item "$source\angkor_mt5", "$source\vps", "$source\requirements.txt", "$source\config.example.json" $InstallDir -Recurse -Force
if (-not (Test-Path "$InstallDir\.venv")) { & $python -m venv "$InstallDir\.venv"; if ($LASTEXITCODE) { throw 'Could not create the Python environment.' } }
& "$InstallDir\.venv\Scripts\python.exe" -m pip install --disable-pip-version-check --only-binary :all: -r "$InstallDir\requirements.txt"
if ($LASTEXITCODE) { throw 'Could not install the Python packages.' }

# 3. Settings and the shared worker secret.
$utf8 = New-Object Text.UTF8Encoding $false
if (-not (Test-Path "$InstallDir\config.json")) {
  $c = Get-Content "$source\config.example.json" -Raw | ConvertFrom-Json
  $c.site_url = $SiteUrl
  [IO.File]::WriteAllText("$InstallDir\config.json", ($c | ConvertTo-Json -Depth 6), $utf8)
}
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
Write-Host "PASS  Installed in $InstallDir. Next: create the slots with vps\New-AngkorSlot.ps1." -ForegroundColor Green
Write-Host "The website needs the same secret: copy the content of $InstallDir\worker.secret into ATC_MT5_WORKER_SECRET in the website's .env.local. Never send it by chat or email."
