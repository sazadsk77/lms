@echo off
setlocal
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\stop-dev.ps1"
if errorlevel 1 (
  echo.
  echo [LMS v3 Dev] Failed to stop the existing development server.
  pause
  exit /b 1
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\start-dev.ps1"
if errorlevel 1 (
  echo.
  echo [LMS v3 Dev] Failed to restart the development server.
  pause
  exit /b 1
)
exit /b 0
