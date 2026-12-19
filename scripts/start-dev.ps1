param(
  [switch]$NoBrowser
)

$ErrorActionPreference = 'Stop'
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$RunDir = Join-Path $ProjectRoot '.run'
$PidFile = Join-Path $RunDir 'dev-pids.json'
$DevLog = Join-Path $RunDir 'dev.log'
$DevErr = Join-Path $RunDir 'dev.err.log'
$Port = 5173
$Url = "http://localhost:$Port"

New-Item -ItemType Directory -Force -Path $RunDir | Out-Null

# Check Node / npm
if (-not (Get-Command node -ErrorAction SilentlyContinue) -or -not (Get-Command npm -ErrorAction SilentlyContinue)) {
  Write-Error 'Node.js and npm are required on PATH.'
  exit 1
}

# Check dependencies
if (-not (Test-Path (Join-Path $ProjectRoot 'node_modules'))) {
  Write-Error "Missing node_modules in $ProjectRoot. Run 'npm ci' first."
  exit 1
}

$viteBin = Join-Path $ProjectRoot 'node_modules\vite\bin\vite.js'
if (-not (Test-Path $viteBin)) {
  Write-Error "Vite binary not found in node_modules ($viteBin). Run 'npm ci' first."
  exit 1
}

# Reuse already running tracked development server safely
if (Test-Path $PidFile) {
  $existing = Get-Content $PidFile -Raw | ConvertFrom-Json -ErrorAction SilentlyContinue
  if ($existing -and $existing.devPid) {
    $proc = Get-Process -Id $existing.devPid -ErrorAction SilentlyContinue
    if ($proc -and -not $proc.HasExited) {
      Write-Host "[LMS v3 Dev] Tracked Vite development server is already running (PID $($existing.devPid)) at $Url"
      if (-not $NoBrowser) {
        Start-Process $Url | Out-Null
      }
      exit 0
    }
  }
  Remove-Item $PidFile -Force -ErrorAction SilentlyContinue
}

# Check port conflict without terminating unrelated processes
$portInUse = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
if ($portInUse) {
  $ownerPid = ($portInUse | Select-Object -First 1).OwningProcess
  Write-Error "Port $Port is already in use by PID $ownerPid. Stop that process or use Stop-Development.bat if it is a tracked server."
  exit 1
}

Write-Host "[LMS v3 Dev] Starting Vite development server (HMR + Fast Refresh) at $Url ..."
$devProc = Start-Process -FilePath 'node' `
  -ArgumentList @($viteBin, '--host', 'localhost', '--port', "$Port", '--strictPort') `
  -WorkingDirectory $ProjectRoot `
  -RedirectStandardOutput $DevLog `
  -RedirectStandardError $DevErr `
  -WindowStyle Hidden `
  -PassThru

$ready = $false
for ($i = 0; $i -lt 30; $i++) {
  Start-Sleep -Milliseconds 500
  if ($devProc.HasExited) {
    Write-Error "Vite development server exited prematurely. Check $DevErr"
    exit 1
  }
  try {
    $resp = Invoke-WebRequest -Uri "$Url/login" -UseBasicParsing -TimeoutSec 2
    if ($resp.StatusCode -eq 200) {
      $ready = $true
      break
    }
  } catch {
    # Wait for dev server socket
  }
}

if (-not $ready) {
  Stop-Process -Id $devProc.Id -Force -ErrorAction SilentlyContinue
  Write-Error "Vite development server did not respond on $Url within 15 seconds. Check $DevErr"
  exit 1
}

$state = @{
  devPid    = $devProc.Id
  port      = $Port
  url       = $Url
  startedAt = (Get-Date).ToString('o')
}
$state | ConvertTo-Json | Set-Content -Path $PidFile -Encoding UTF8

Write-Host "[LMS v3 Dev] Development server is running (PID $($devProc.Id)) at $Url"
if (-not $NoBrowser) {
  Start-Process $Url | Out-Null
}
exit 0
