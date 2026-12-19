$ErrorActionPreference = 'Stop'
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$RunDir = Join-Path $ProjectRoot '.run'
$PidFile = Join-Path $RunDir 'dev-pids.json'

if (-not (Test-Path $PidFile)) {
  Write-Host '[LMS v3 Dev] No active development PID file found. Nothing to stop.'
  exit 0
}

$state = Get-Content $PidFile -Raw | ConvertFrom-Json -ErrorAction SilentlyContinue
if (-not $state) {
  Remove-Item $PidFile -Force -ErrorAction SilentlyContinue
  Write-Host '[LMS v3 Dev] Cleared empty development PID file.'
  exit 0
}

if ($state.devPid) {
  $proc = Get-Process -Id $state.devPid -ErrorAction SilentlyContinue
  if ($proc) {
    Stop-Process -Id $state.devPid -Force -ErrorAction SilentlyContinue
    Write-Host "[LMS v3 Dev] Stopped LMS Vite development server (PID $($state.devPid))."
  } else {
    Write-Host "[LMS v3 Dev] LMS Vite development server (PID $($state.devPid)) was already stopped."
  }
}

Remove-Item $PidFile -Force -ErrorAction SilentlyContinue
Write-Host '[LMS v3 Dev] Development shutdown complete. Unrelated processes were not touched.'
