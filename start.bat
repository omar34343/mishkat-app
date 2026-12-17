@echo off
rem Mishkat Al-Huda: update from GitHub, install libraries, start the app,
rem and keep pulling new changes every minute (Expo Go refreshes by itself).
cd /d "%~dp0"
echo [1/3] Getting the latest version...
git checkout -- package-lock.json 2>nul
git pull --ff-only
echo [2/3] Installing libraries...
call npm install --no-audit --no-fund
echo [3/3] Starting auto-update and the app... scan the QR code with your phone
start "Mishkat auto-update" /min powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\auto-pull.ps1"
call npx expo start
pause
