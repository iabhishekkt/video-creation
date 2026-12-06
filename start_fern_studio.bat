@echo off
setlocal
title Fern Story Factory Studio
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
  echo [Fern Studio] First-time setup required. Launching SETUP_FRIEND.bat...
  call "%~dp0SETUP_FRIEND.bat"
  exit /b %ERRORLEVEL%
)
echo Starting Fern Story Factory Dashboard on http://127.0.0.1:8765 ...
start "" http://127.0.0.1:8765
"%~dp0.venv\Scripts\python.exe" -m uvicorn fern_studio.server:app --host 127.0.0.1 --port 8765
pause
