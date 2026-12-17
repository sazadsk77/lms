@echo off
setlocal
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\start-website.ps1" -WithTunnel
if errorlevel 1 (
  echo.
  echo [LMS v3] Startup with tunnel failed or was cancelled.
  pause
  exit /b 1
)
exit /b 0
