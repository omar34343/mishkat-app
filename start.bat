@echo off
rem Mishkat Al-Huda: get the latest version from GitHub, install libraries, start the app.
cd /d "%~dp0"
echo [1/3] Getting the latest version...
git pull
echo [2/3] Installing libraries...
call npm install --no-audit --no-fund
echo [3/3] Starting... scan the QR code with your phone
call npx expo start
pause
