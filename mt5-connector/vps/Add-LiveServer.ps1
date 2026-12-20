# Let this connector read the OWNER'S OWN real-money account (investor password, read-only). Off until you run this.
#   powershell -ExecutionPolicy Bypass -File C:\AngkorMT5\vps\Add-LiveServer.ps1 -Broker Exness -Server "EXACT-SERVER-NAME" -Slot slot-2
# It only changes config.json (the old one is kept as config.json.bak) and checks the result. It asks for no password or login.
# Turn it off again: the same command with -Remove.
param([Parameter(Mandatory)][ValidatePattern('^[A-Za-z0-9 ]{2,40}$')][string]$Broker, [Parameter(Mandatory)][ValidatePattern('^[A-Za-z0-9 ._-]{3,64}$')][string]$Server,
  [ValidatePattern('^slot-\d{1,2}$')][string]$Slot, [switch]$Remove, [string]$InstallDir = 'C:\AngkorMT5')
$ErrorActionPreference = 'Stop'
$file = "$InstallDir\config.json"
if (Get-ScheduledTask -TaskName 'AngkorMT5Connector' -ErrorAction SilentlyContinue | Where-Object { $_.State -eq 'Running' }) { throw "The connector is running. Stop it first: $InstallDir\vps\Control-AngkorMT5.ps1 -Do Stop" }
$old = [IO.File]::ReadAllText($file)
$c = $old | ConvertFrom-Json
$key = ($Broker.ToLower() -replace '[^a-z0-9]+', '-').Trim('-') + '-live'
# Take out an earlier entry with this key, so the command can be repeated.
$c.servers = @($c.servers | Where-Object { $_.key -ne $key })
foreach ($s in $c.slots) { $s.servers = @($s.servers | Where-Object { $_ -ne $key }) }
if (-not $Remove) {
  $target = $c.slots | Where-Object { $_.id -eq $Slot }
  if (-not $target) { throw "Give an existing slot with -Slot. This config has: $(($c.slots | ForEach-Object { $_.id }) -join ', ')" }
  $c.servers = @($c.servers) + [pscustomobject]@{ key = $key; broker = $Broker; server = $Server; type = 'real'; verified = $true; server_timezone = ''; timezone_verified = $false }
  $target.servers = @($target.servers) + $key
}
$on = [bool]($c.servers | Where-Object { $_.type -eq 'real' })
$c | Add-Member -NotePropertyName allow_real_accounts -NotePropertyValue $on -Force
[IO.File]::WriteAllText("$file.bak", $old, (New-Object Text.UTF8Encoding $false))
[IO.File]::WriteAllText($file, ($c | ConvertTo-Json -Depth 6), (New-Object Text.UTF8Encoding $false))
Push-Location $InstallDir
try { & "$InstallDir\.venv\Scripts\python.exe" -c "from angkor_mt5.config import Config; Config('config.json')"; $bad = $LASTEXITCODE } finally { Pop-Location }
if ($bad) { [IO.File]::WriteAllText($file, $old, (New-Object Text.UTF8Encoding $false)); throw 'The new settings were not accepted. config.json was put back.' }
if ($Remove) { Write-Host "PASS  $key removed. Real-money servers allowed: $on" -ForegroundColor Green }
else { Write-Host "PASS  $key added to $Slot. Use the key `"$key`" when you approve the account on the website's PC." -ForegroundColor Green }
Write-Host 'Start the connector again: Control-AngkorMT5.ps1 -Do Start'
exit 0
