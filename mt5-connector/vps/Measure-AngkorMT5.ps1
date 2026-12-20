# Measure this VPS while the connector works (Administrator). Looks only: starts, stops and changes nothing.
#   powershell -ExecutionPolicy Bypass -File C:\AngkorMT5\vps\Measure-AngkorMT5.ps1 -Minutes 10
# Every 5 seconds: CPU, RAM and disk of the whole computer, and CPU and RAM of the MT5 programs of the P&L connector
# and of the market data bridge, apart. The result is logs\measure-DATE.csv. It holds no login, address or amount.
# Sign-in and sync times are on the website's PC: node scripts/mt5-pilot.mjs timings
param([double]$Minutes = 10, [int]$Every = 5, [string]$InstallDir = 'C:\AngkorMT5', [string]$MarketDir = 'C:\DlowMarketData')
$ErrorActionPreference = 'Stop'
if (-not (Test-Path -LiteralPath $InstallDir)) { throw "$InstallDir is missing." }
$cores = [Environment]::ProcessorCount
$drive = $InstallDir.Substring(0, 1)
New-Item -ItemType Directory -Force "$InstallDir\logs" | Out-Null
$out = "$InstallDir\logs\measure-$((Get-Date).ToString('yyyyMMdd-HHmmss')).csv"
$last = @{}
# All programs that run from one folder: how many MT5 terminals, their memory, and their share of the whole computer's CPU.
function Get-Use([string]$Folder) {
  $own = $Folder.TrimEnd('\') + '\'
  $now = [DateTime]::UtcNow; $cpu = 0.0; $ram = 0; $terminals = 0
  foreach ($p in Get-Process | Where-Object { $_.Path -and $_.Path.StartsWith($own, [StringComparison]::OrdinalIgnoreCase) }) {
    $ram += $p.WorkingSet64
    if ($p.ProcessName -eq 'terminal64') { $terminals++ }
    $used = try { $p.TotalProcessorTime.TotalSeconds } catch { $null }
    if ($null -ne $used) {
      $key = "$($p.Id)"
      if ($last[$key]) { $cpu += ($used - $last[$key].used) / [Math]::Max(0.1, ($now - $last[$key].at).TotalSeconds) / $cores * 100 }
      $last[$key] = @{ used = $used; at = $now }
    }
  }
  [pscustomobject]@{ terminals = $terminals; ram = [Math]::Round($ram / 1MB); cpu = [Math]::Round([Math]::Max(0, $cpu), 1) }
}
[void](Get-Use $InstallDir); [void](Get-Use $MarketDir)
Write-Host "INFO  $cores logical CPUs. Measuring for $Minutes minutes. Ctrl+C stops earlier and keeps the file."
$rows = @()
$end = (Get-Date).AddMinutes($Minutes)
do {
  Start-Sleep -Seconds $Every
  $os = Get-CimInstance Win32_OperatingSystem
  $disk = Get-CimInstance Win32_PerfFormattedData_PerfDisk_PhysicalDisk -Filter "Name='_Total'"
  $pnl = Get-Use $InstallDir; $market = Get-Use $MarketDir
  $row = [pscustomobject][ordered]@{
    time = (Get-Date).ToString('yyyy-MM-dd HH:mm:ss')
    cpu_percent = [int](Get-CimInstance Win32_PerfFormattedData_PerfOS_Processor -Filter "Name='_Total'").PercentProcessorTime
    ram_used_mb = [Math]::Round(($os.TotalVisibleMemorySize - $os.FreePhysicalMemory) / 1KB)
    ram_free_mb = [Math]::Round($os.FreePhysicalMemory / 1KB)
    disk_busy_percent = [Math]::Min(100, [int]$disk.PercentDiskTime)
    disk_mb_per_s = [Math]::Round($disk.DiskBytesPersec / 1MB, 1)
    disk_free_gb = [Math]::Round((Get-PSDrive -Name $drive).Free / 1GB, 1)
    pnl_terminals = $pnl.terminals; pnl_ram_mb = $pnl.ram; pnl_cpu_percent = $pnl.cpu
    market_terminals = $market.terminals; market_ram_mb = $market.ram; market_cpu_percent = $market.cpu
  }
  $rows += $row
  $row | Export-Csv -LiteralPath $out -Append -NoTypeInformation -Encoding UTF8
} while ((Get-Date) -lt $end)
$rows | Group-Object pnl_terminals | Sort-Object { [int]$_.Name } | ForEach-Object {
  $g = $_.Group
  $avg = { param($n) [Math]::Round(($g | Measure-Object $n -Average).Average, 1) }
  [pscustomobject][ordered]@{ 'P&L terminals' = $_.Name; samples = $g.Count; 'CPU %' = & $avg cpu_percent; 'CPU % highest' = ($g | Measure-Object cpu_percent -Maximum).Maximum
    'RAM free MB, lowest' = ($g | Measure-Object ram_free_mb -Minimum).Minimum; 'P&L RAM MB' = & $avg pnl_ram_mb; 'P&L CPU %' = & $avg pnl_cpu_percent; 'market RAM MB' = & $avg market_ram_mb; 'market CPU %' = & $avg market_cpu_percent; 'disk busy %' = & $avg disk_busy_percent }
} | Format-Table -AutoSize | Out-String -Width 220 | Write-Host
$low = ($rows | Measure-Object ram_free_mb -Minimum).Minimum; $total = [Math]::Round($os.TotalVisibleMemorySize / 1KB); $high = ($rows | Measure-Object cpu_percent -Average).Average
if ($low -lt [Math]::Max(1536, $total * 0.2) -or $high -gt 70) { Write-Host 'WARN  Little room left (less than 20% RAM free, or CPU above 70%). Do not add another slot.' -ForegroundColor Yellow }
else { Write-Host 'PASS  There is room. Add one slot at a time and measure again.' -ForegroundColor Green }
Write-Host "INFO  All samples: $out"
exit 0
