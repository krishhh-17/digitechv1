@echo off
setlocal
cd /d "%~dp0"

echo ============================================
echo   Starting DigiTech Services
echo ============================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is not installed or not in PATH.
  pause
  exit /b 1
)

echo [1/2] Starting Local MongoDB + Backend API (port 4000)...
start "DigiTech Backend + MongoDB" cmd /k "cd /d "%~dp0" && npm --prefix server run dev:local"

echo Waiting for MongoDB and API server to initialize...
timeout /t 5 /nobreak >nul

echo [2/2] Starting Frontend Vite Server (port 3000)...
start "DigiTech Frontend" cmd /k "cd /d "%~dp0" && npm run dev"

echo.
echo ============================================
echo   DigiTech is starting up!
echo   Storefront: http://localhost:3000
echo   Admin/CRM:  http://localhost:3000/admin
echo   API Health: http://localhost:4000/api/v1/health
echo ============================================
echo.
echo Close the two service windows to stop the servers.
pause
