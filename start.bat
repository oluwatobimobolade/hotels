@echo off
TITLE HotelOps Platform Launcher
echo ==================================================
echo   HotelOps Management Platform - Windows Launcher
echo ==================================================

echo.
echo [1/5] Cleaning up old processes...
taskkill /F /IM node.exe >nul 2>&1

echo.
echo [2/5] Starting Backend Server...
cd backend
REM Start backend in a new minimization window
start /MIN "HotelOps Backend" cmd /c "npm run dev"

echo.
echo [3/5] Waiting for Backend to initialize...
timeout /t 10 /nobreak >nul

echo.
echo [4/5] Starting Frontend Client...
cd ../frontend
start "HotelOps Frontend" cmd /c "npm run dev"

echo.
echo [5/5] Launch Complete!
echo.
echo --------------------------------------------------
echo Frontend running at: http://localhost:5173
echo Backend running at:  http://localhost:3001
echo.
echo To stop the app, close the opened command windows.
echo --------------------------------------------------
pause
