@echo off
setlocal
set "ELECTRON_RUN_AS_NODE="
if not exist "%~dp0node_modules\electron\dist\electron.exe" (
  echo Run npm ci in the project folder first.
  pause
  exit /b 1
)
if /i "%~1"=="--check" goto check
start "" "%~dp0node_modules\electron\dist\electron.exe" "%~dp0plugins\codex-pet\app\desktop.cjs"
exit /b %errorlevel%
:check
set "ELECTRON_RUN_AS_NODE=1"
"%~dp0node_modules\electron\dist\electron.exe" "%~dp0scripts\check-codex.cjs"
exit /b %errorlevel%
