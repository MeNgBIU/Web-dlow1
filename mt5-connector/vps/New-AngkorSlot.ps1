# Create one separate MT5 terminal folder (slot) for the connector, copied from a broker's MT5 program folder.
#   powershell -ExecutionPolicy Bypass -File .\vps\New-AngkorSlot.ps1 -Id slot-1 -Source "C:\Program Files\<broker> MT5 Terminal"
# Only program files are copied: no accounts, history or logs. The source folder is never changed or started.
param([Parameter(Mandatory)][ValidatePattern('^slot-\d{1,2}$')][string]$Id, [Parameter(Mandatory)][string]$Source, [string]$InstallDir = 'C:\AngkorMT5')
$ErrorActionPreference = 'Stop'
$target = Join-Path $InstallDir "slots\$Id"
if (-not (Test-Path -LiteralPath (Join-Path $Source 'terminal64.exe'))) { throw 'The source folder has no terminal64.exe.' }
if (-not (Test-Path -LiteralPath (Join-Path $InstallDir 'slots'))) { throw "Run Setup-AngkorMT5.ps1 first ($InstallDir\slots is missing)." }
if (Test-Path -LiteralPath $target) { throw "$target already exists. Stop the connector and delete that folder yourself if you want a new one." }
$sig = Get-AuthenticodeSignature -LiteralPath (Join-Path $Source 'terminal64.exe')
if ($sig.Status -ne 'Valid' -or $sig.SignerCertificate.Subject -notmatch 'MetaQuotes') { throw 'terminal64.exe is not signed by MetaQuotes. Install MT5 again from your broker''s own website.' }
& robocopy.exe $Source $target /E /XJ /R:1 /W:1 /NFL /NDL /NJH /NJS /NP /XD "$Source\Bases" "$Source\logs" "$Source\Tester" "$Source\MQL5\Logs" /XF accounts.dat common.ini uninstall.exe metaeditor64.exe metatester64.exe origin.txt | Out-Null
if ($LASTEXITCODE -ge 8) { throw "Copy failed (robocopy $LASTEXITCODE)." }
New-Item -ItemType Directory -Force "$target\config" | Out-Null
# The list of broker servers this terminal knows is kept in its data folder, not in Program Files. It holds no accounts.
$known = Get-ChildItem "$env:APPDATA\MetaQuotes\Terminal\*\origin.txt" -ErrorAction SilentlyContinue |
  Where-Object { (Get-Content -LiteralPath $_.FullName -TotalCount 1).Trim().TrimEnd('\') -eq $Source.TrimEnd('\') } |
  ForEach-Object { Join-Path $_.DirectoryName 'config\servers.dat' } | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
if ($known) { Copy-Item -LiteralPath $known "$target\config\servers.dat" -Force; Write-Host 'PASS  Broker server list copied.' -ForegroundColor Green }
else { Write-Host 'NOTE  No broker server list for this folder under your Windows user. If the sign-in times out, open that MT5 once and search for the broker.' -ForegroundColor Yellow }
# Password saving, news and automated trading are off. The connector writes the same file before every sign-in.
[IO.File]::WriteAllText("$target\config\common.ini", "[Common]`r`nKeepPrivate=0`r`nNewsEnable=0`r`nCertInstall=0`r`n[Experts]`r`nAllowLiveTrading=0`r`nAllowDllImport=0`r`nEnabled=0`r`n", [Text.Encoding]::Unicode)
[IO.File]::WriteAllText("$target\ANGKOR_SLOT.txt", "This MT5 folder belongs to the Angkor connector. It is emptied after every session. Never sign in here yourself.")
Write-Host "PASS  $Id is ready." -ForegroundColor Green
exit 0
