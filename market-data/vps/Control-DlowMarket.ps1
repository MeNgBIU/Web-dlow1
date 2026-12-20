# Start, stop or remove the market data bridge, or show its state (Administrator). STATUS works for every user.
# Only programs that run from its own folder are ever ended. The P&L connector and other MT5 terminals are not touched.
param([Parameter(Mandatory)][ValidateSet('Start', 'Stop', 'Status', 'Remove')][string]$Do, [string]$InstallDir = 'C:\DlowMarketData')
$ErrorActionPreference = 'Stop'
$task = 'DlowMarketData'
if ($Do -eq 'Status') {
  $t = Get-ScheduledTask -TaskName $task -ErrorAction SilentlyContinue
  Write-Host "Task: $(if ($t) { $t.State } else { 'not visible to this user' })"
  if (Test-Path -LiteralPath "$InstallDir\logs\bridge.log") { Get-Content -LiteralPath "$InstallDir\logs\bridge.log" -Tail 12 -Encoding UTF8 } else { Write-Host 'No log yet.' }
  $own = "$InstallDir\"
  Get-Process | Where-Object { $_.Path -and $_.Path.StartsWith($own, [StringComparison]::OrdinalIgnoreCase) } |
    Format-Table Name, Id, @{ n = 'CPU seconds'; e = { [math]::Round($_.CPU, 1) } }, @{ n = 'RAM MB'; e = { [math]::Round($_.WorkingSet64 / 1MB) } } -AutoSize | Out-Host
  exit 0
}
if ($Do -eq 'Start') {
  Enable-ScheduledTask -TaskName $task | Out-Null
  Start-ScheduledTask -TaskName $task
  Write-Host 'Started. Its Windows user must be signed in (a disconnected session is fine). Wait 20 seconds, then run STATUS.cmd.'
  exit 0
}
Stop-ScheduledTask -TaskName $task
Disable-ScheduledTask -TaskName $task | Out-Null
$own = (Resolve-Path -LiteralPath $InstallDir).Path.TrimEnd('\') + '\'
Get-Process | Where-Object { $_.Path -and $_.Path.StartsWith($own, [StringComparison]::OrdinalIgnoreCase) } | Stop-Process -Force
Write-Host 'Stopped. The chart shows "Stale data", then "Disconnected", with the last verified candles.'
if ($Do -eq 'Remove') { Unregister-ScheduledTask -TaskName $task -Confirm:$false; Write-Host "Startup task removed. Delete $InstallDir yourself when you no longer need it." }
