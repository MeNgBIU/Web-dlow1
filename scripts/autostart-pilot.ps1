# Starts the market data server (3020) and the pilot website (3010) after the owner signs in to Windows.
# Run by the Windows task "Dlowfinancial pilot" (Task Scheduler, at sign-in). Each one opens in its own minimized window:
# closing that window stops it. It uses the build that is already in .next; it never builds, so it starts only what was approved.
# Turn off:  Disable-ScheduledTask -TaskName "Dlowfinancial pilot"      Remove:  Unregister-ScheduledTask -TaskName "Dlowfinancial pilot"
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $root
$log = Join-Path $root "data\mt5-pilot\autostart.log"

function Write-Note([string]$text) {
  Add-Content -LiteralPath $log -Value ("{0}  {1}" -f (Get-Date -Format "yyyy-MM-dd HH:mm:ss"), $text) -Encoding utf8
}
function Test-Listening([int]$port) {
  [bool](Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue)
}
function Start-Window([string]$title, [string]$script) {
  # cmd /k keeps the window open after an error, so the owner can read why it stopped.
  Start-Process -FilePath "cmd.exe" -ArgumentList "/k title $title && npm run $script" -WorkingDirectory $root -WindowStyle Minimized
}

Write-Note "sign-in: start"
if (-not (Test-Path -LiteralPath (Join-Path $root ".next\BUILD_ID"))) { Write-Note "no build in .next: nothing started"; exit 1 }

# 1. The market data server. Never a second copy.
if (Test-Listening 3020) { Write-Note "3020 already running" } else { Start-Window "Dlowfinancial market 3020" "market"; Write-Note "3020 started" }

# 2. The pilot website needs Tailscale (its private address). After a restart Tailscale may need a minute.
$tailscale = Join-Path $env:ProgramFiles "Tailscale\tailscale.exe"
$ready = $false
for ($i = 0; $i -lt 60 -and -not $ready; $i++) {
  try { $ready = ((& $tailscale status --json | ConvertFrom-Json).BackendState -eq "Running") } catch { $ready = $false }
  if (-not $ready) { Start-Sleep -Seconds 5 }
}
if (-not $ready) { Write-Note "Tailscale not connected after 5 minutes: 3010 not started. Open Tailscale, then run this task again." ; exit 1 }
if (Test-Listening 3010) { Write-Note "3010 already running" } else { Start-Window "Dlowfinancial pilot 3010" "mt5:pilot"; Write-Note "3010 started" }
