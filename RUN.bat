@echo off
setlocal EnableExtensions
title Lumina Cards - Launcher
cd /d "%~dp0"

echo.
echo   ==================================================
echo      L U M I N A   C A R D S    -    Launcher
echo   ==================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js was not found on this computer.
  echo.
  echo Lumina Cards needs Node.js 20.19 or newer to run (22 LTS recommended).
  echo 1. Download it from https://nodejs.org/
  echo 2. Install it with the default options.
  echo 3. Run this RUN.bat file again.
  echo.
  pause
  exit /b 1
)

for /f "tokens=1,2 delims=." %%v in ('node -v') do (
  set "NODEMAJOR=%%v"
  set "NODEMINOR=%%w"
)
set "NODEMAJOR=%NODEMAJOR:v=%"
if %NODEMAJOR% LSS 20 (
  echo [ERROR] Node.js 20.19 or newer is required.
  echo Found version:
  node -v
  echo.
  echo Please update Node.js from https://nodejs.org/
  echo.
  pause
  exit /b 1
)
if %NODEMAJOR% EQU 20 if %NODEMINOR% LSS 19 (
  echo [ERROR] Node.js 20.19 or newer is required.
  echo Found version:
  node -v
  echo.
  echo Please update Node.js from https://nodejs.org/
  echo.
  pause
  exit /b 1
)

echo [OK] Node.js detected:
node -v
echo.

if not exist "node_modules" (
  echo [SETUP] First run detected - installing dependencies.
  echo This can take a minute. Please wait...
  echo.
  call npm install
  if errorlevel 1 (
    echo.
    echo [ERROR] Dependency installation failed.
    echo Check your internet connection and run this file again.
    echo.
    pause
    exit /b 1
  )
  echo.
  echo [OK] Dependencies installed successfully.
  echo.
) else (
  echo [OK] Dependencies already installed. Skipping setup.
  echo.
)

echo [START] Starting Lumina Cards...
echo.
echo   App address : http://localhost:5173
echo   Keep this window open while using the app.
echo   Press Ctrl+C in this window to stop the server.
echo   If port 5173 is busy, use the address printed by Vite below.
echo.

start "" /min powershell -NoProfile -Command "Start-Sleep -Seconds 4; Start-Process 'http://localhost:5173'"

call npm run dev

echo.
echo [STOPPED] The Lumina Cards server has stopped.
echo.
pause
exit /b 0
