@echo off
REM ZEVNUE one-click launcher - double-click this file anytime
cd /d C:\Users\Ayush\ZEVNUE
echo Starting ZEVNUE server on http://localhost:3001 ...
start "ZEVNUE Server" cmd /k "npm run dev -- -p 3001"
timeout /t 14 /nobreak >nul
start "" http://localhost:3001
echo Browser opened. Keep the "ZEVNUE Server" window open while browsing.
pause
