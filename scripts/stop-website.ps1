$ErrorActionPreference = 'Stop'
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$RunDir = Join-Path $ProjectRoot '.run'
$PidFile = Join-Path $RunDir 'pids.json'

if (-not (Test-Path $PidFile)) {
  Write-Host '[LMS v3] No active launcher PID file found. Nothing to stop.'
  exit 0
}

$state = Get-Content $PidFile -Raw | ConvertFrom-Json -ErrorAction SilentlyContinue
if (-not $state) {
  Remove-Item $PidFile -Force -ErrorAction SilentlyContinue
  Write-Host '[LMS v3] Cleared empty PID file.'
  exit 0
}

foreach ($entry in @(
  @{ Name = 'Cloudflare Tunnel'; Id = $state.tunnelPid },
  @{ Name = 'LMS Preview Server'; Id = $state.previewPid }
)) {
  if ($entry.Id) {
    $proc = Get-Process -Id $entry.Id -ErrorAction SilentlyContinue
    if ($proc) {
      Stop-Process -Id $entry.Id -Force -ErrorAction SilentlyContinue
      Write-Host "[LMS v3] Stopped $($entry.Name) (PID $($entry.Id))."
    } else {
      Write-Host "[LMS v3] $($entry.Name) (PID $($entry.Id)) was already stopped."
    }
  }
}

Remove-Item $PidFile -Force -ErrorAction SilentlyContinue
Write-Host '[LMS v3] Shutdown complete. Unrelated processes were not touched.'
