@echo off
setlocal
cd /d "%~dp0"
echo Launching automated Fern Studio friend installer...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0setup_friend.ps1" -InstallFFmpeg
if %ERRORLEVEL% NEQ 0 (
  echo.
  echo [ERROR] Setup encountered an issue. Review the message above or paste FRIEND_ANTIGRAVITY_SETUP_GUIDE.pdf into Antigravity.
  pause
  exit /b %ERRORLEVEL%
)
pause
