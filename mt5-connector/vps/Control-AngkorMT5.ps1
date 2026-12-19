# Start, stop or remove the connector (Administrator).
#   powershell -ExecutionPolicy Bypass -File .\vps\Control-AngkorMT5.ps1 -Do Start | Stop | Remove
# Remove = rollback: deletes the startup task only. The folder and the Windows user stay until you delete them yourself.
param([Parameter(Mandatory)][ValidateSet('Start', 'Stop', 'Remove')][string]$Do, [string]$InstallDir = 'C:\AngkorMT5')
$ErrorActionPreference = 'Stop'
$name = 'AngkorMT5Connector'
if ($Do -eq 'Start') { Enable-ScheduledTask -TaskName $name | Out-Null; Start-ScheduledTask -TaskName $name; Write-Host 'Started. Its Windows user must be signed in (a disconnected session is fine).'; exit 0 }
Stop-ScheduledTask -TaskName $name
Disable-ScheduledTask -TaskName $name | Out-Null
# Only programs that run from the connector's own folder are ended; other MT5 terminals are never touched.
$own = ((Resolve-Path $InstallDir).Path.TrimEnd('\') + '\')
Get-Process | Where-Object { $_.Path -and $_.Path.StartsWith($own, [StringComparison]::OrdinalIgnoreCase) } | Stop-Process -Force
Write-Host 'Stopped. Members see "server not answering" and their earlier data.'
if ($Do -eq 'Remove') { Unregister-ScheduledTask -TaskName $name -Confirm:$false; Write-Host "Startup task removed. Delete $InstallDir and the Windows user yourself when you no longer need them." }
