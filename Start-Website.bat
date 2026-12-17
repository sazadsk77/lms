@echo off
setlocal
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\start-website.ps1"
if errorlevel 1 (
  echo.
  echo [LMS v3] Startup failed. Check the message above.
  pause
  exit /b 1
)
exit /b 0
