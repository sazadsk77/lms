@echo off
setlocal
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\stop-dev.ps1"
if errorlevel 1 (
  echo.
  echo [LMS v3 Dev] Stop script encountered an issue.
  pause
  exit /b 1
)
exit /b 0
