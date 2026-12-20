# Start, stop, restart or remove the connector, or show its state (Administrator).
#   powershell -ExecutionPolicy Bypass -File .\vps\Control-AngkorMT5.ps1 -Do Start | Stop | Restart | Status | Remove
# Remove = rollback: deletes the startup task only. The folder and the Windows user stay until you delete them yourself.
param([Parameter(Mandatory)][ValidateSet('Start', 'Stop', 'Restart', 'Status', 'Remove')][string]$Do, [string]$InstallDir = 'C:\AngkorMT5')
$ErrorActionPreference = 'Stop'
$name = 'AngkorMT5Connector'
function Start-Connector {
  $site = (Get-Content "$InstallDir\config.json" -Raw | ConvertFrom-Json).site_url
  if (-not $site -or $site -match 'REPLACE-WITH') { throw 'No website address yet. Run Setup-AngkorMT5.ps1 -SiteUrl https://your-site first.' }
  Enable-ScheduledTask -TaskName $name | Out-Null; Start-ScheduledTask -TaskName $name
  Write-Host 'Started. Its Windows user must be signed in (a disconnected session is fine).'
}
if ($Do -eq 'Start') { Start-Connector; exit 0 }
if ($Do -eq 'Status') {
  $t = Get-ScheduledTask -TaskName $name; $i = $t | Get-ScheduledTaskInfo
  Write-Host "Task: $($t.State). Last start: $($i.LastRunTime)."
  if (Test-Path -LiteralPath "$InstallDir\logs\connector.log") { Get-Content -LiteralPath "$InstallDir\logs\connector.log" -Tail 8 }
  exit 0
}
Stop-ScheduledTask -TaskName $name
Disable-ScheduledTask -TaskName $name | Out-Null
# Each slot first forgets its signed-in account. This waits for that (up to 40 s) and finishes it when needed.
$py = "$InstallDir\.venv\Scripts\python.exe"
if (Test-Path -LiteralPath $py) {
  Push-Location $InstallDir
  try { & $py -m angkor_mt5 --config config.json --clean; if ($LASTEXITCODE) { Write-Warning 'A slot could not be emptied. Run Stop again.' } } finally { Pop-Location }
}
# Only programs that run from the connector's own folder are ended; other MT5 terminals are never touched.
$own = ((Resolve-Path $InstallDir).Path.TrimEnd('\') + '\')
Get-Process | Where-Object { $_.Path -and $_.Path.StartsWith($own, [StringComparison]::OrdinalIgnoreCase) } | Stop-Process -Force
if ($Do -eq 'Restart') { Start-Connector; exit 0 }
Write-Host 'Stopped. Members see "server not answering" and their earlier data.'
if ($Do -eq 'Remove') { Unregister-ScheduledTask -TaskName $name -Confirm:$false; Write-Host "Startup task removed. Delete $InstallDir and the Windows user yourself when you no longer need them." }
