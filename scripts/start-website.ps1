param(
  [switch]$WithTunnel
)

$ErrorActionPreference = 'Stop'
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$RunDir = Join-Path $ProjectRoot '.run'
$PidFile = Join-Path $RunDir 'pids.json'
$PreviewLog = Join-Path $RunDir 'preview.log'
$PreviewErr = Join-Path $RunDir 'preview.err.log'
$TunnelLog = Join-Path $RunDir 'tunnel.log'
$TunnelErr = Join-Path $RunDir 'tunnel.err.log'
$Port = 4173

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

# Check production build
$DistIndex = Join-Path $ProjectRoot 'dist\index.html'
if (-not (Test-Path $DistIndex)) {
  Write-Host '[LMS v3] Production build missing. Running npm run build...'
  Push-Location $ProjectRoot
  try {
    & npm run build
    if ($LASTEXITCODE -ne 0) {
      Write-Error 'Production build failed.'
      exit 1
    }
  } finally {
    Pop-Location
  }
}

# Check existing tracked PIDs or port conflict
if (Test-Path $PidFile) {
  $existing = Get-Content $PidFile -Raw | ConvertFrom-Json -ErrorAction SilentlyContinue
  if ($existing -and $existing.previewPid) {
    $proc = Get-Process -Id $existing.previewPid -ErrorAction SilentlyContinue
    if ($proc) {
      Write-Host "[LMS v3] Tracked preview server is already running (PID $($existing.previewPid)) at http://127.0.0.1:$Port"
      exit 0
    }
  }
}

$portInUse = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
if ($portInUse) {
  $ownerPid = ($portInUse | Select-Object -First 1).OwningProcess
  Write-Error "Port $Port is already in use by PID $ownerPid. Refusing to terminate unrelated processes."
  exit 1
}

# Start Vite preview server on 127.0.0.1:4173
$viteBin = Join-Path $ProjectRoot 'node_modules\vite\bin\vite.js'
if (-not (Test-Path $viteBin)) {
  Write-Error 'Vite binary not found in node_modules. Run npm ci.'
  exit 1
}

$previewProc = Start-Process -FilePath 'node' `
  -ArgumentList @($viteBin, 'preview', '--host', '127.0.0.1', '--port', "$Port", '--strictPort') `
  -WorkingDirectory $ProjectRoot `
  -RedirectStandardOutput $PreviewLog `
  -RedirectStandardError $PreviewErr `
  -WindowStyle Hidden `
  -PassThru

$ready = $false
for ($i = 0; $i -lt 30; $i++) {
  Start-Sleep -Milliseconds 500
  if ($previewProc.HasExited) {
    Write-Error "Preview server exited prematurely. Check $PreviewErr"
    exit 1
  }
  try {
    $resp = Invoke-WebRequest -Uri "http://127.0.0.1:$Port/login" -UseBasicParsing -TimeoutSec 2
    if ($resp.StatusCode -eq 200) {
      $ready = $true
      break
    }
  } catch {
    # Wait for server socket
  }
}

if (-not $ready) {
  Stop-Process -Id $previewProc.Id -Force -ErrorAction SilentlyContinue
  Write-Error "Preview server did not respond on http://127.0.0.1:$Port within 15 seconds."
  exit 1
}

$state = @{
  previewPid = $previewProc.Id
  tunnelPid  = $null
  port       = $Port
  startedAt  = (Get-Date).ToString('o')
}

if ($WithTunnel) {
  Write-Host ''
  Write-Host 'WARNING: A Cloudflare Quick Tunnel exposes your local preview via a public HTTPS URL.' -ForegroundColor Yellow
  $confirm = Read-Host 'Type YES to explicitly confirm starting a public Quick Tunnel'
  if ($confirm -ne 'YES') {
    Write-Host '[LMS v3] Public tunnel cancelled. Local preview remains running at http://127.0.0.1:4173/'
  } elseif (-not (Get-Command cloudflared -ErrorAction SilentlyContinue)) {
    Write-Warning 'cloudflared is not installed on PATH. Local preview remains running at http://127.0.0.1:4173/'
  } else {
    $tunnelProc = Start-Process -FilePath 'cloudflared' `
      -ArgumentList @('tunnel', '--url', "http://127.0.0.1:$Port") `
      -WorkingDirectory $ProjectRoot `
      -RedirectStandardOutput $TunnelLog `
      -RedirectStandardError $TunnelErr `
      -WindowStyle Hidden `
      -PassThru
    $state.tunnelPid = $tunnelProc.Id

    $tunnelUrl = $null
    for ($j = 0; $j -lt 30; $j++) {
      Start-Sleep -Milliseconds 500
      $logText = ''
      if (Test-Path $TunnelErr) { $logText += (Get-Content $TunnelErr -Raw -ErrorAction SilentlyContinue) }
      if (Test-Path $TunnelLog) { $logText += (Get-Content $TunnelLog -Raw -ErrorAction SilentlyContinue) }
      if ($logText -match 'https://[a-z0-9-]+\.trycloudflare\.com') {
        $tunnelUrl = $Matches[0]
        break
      }
    }
    if ($tunnelUrl) {
      Write-Host "[LMS v3] Cloudflare Quick Tunnel active: $tunnelUrl" -ForegroundColor Green
    } else {
      Write-Host "[LMS v3] Cloudflare Quick Tunnel started (PID $($tunnelProc.Id)). Check $TunnelErr for URL."
    }
  }
}

$state | ConvertTo-Json | Set-Content -Path $PidFile -Encoding UTF8
Write-Host "[LMS v3] Preview running at http://127.0.0.1:$Port/ (PID $($previewProc.Id))" -ForegroundColor Green
Write-Host "[LMS v3] Run Stop-Website.bat to stop only launcher-started processes."
