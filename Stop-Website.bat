@echo off
setlocal
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\stop-website.ps1"
if errorlevel 1 (
  echo.
  echo [LMS v3] Stop script encountered an issue.
  pause
  exit /b 1
)
exit /b 0
