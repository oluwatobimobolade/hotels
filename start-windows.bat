@echo off
REM HotelOps Platform - Cross-Platform Startup Script for Windows
REM This is a wrapper that calls the Node.js startup script
REM Works on Windows 7, 10, 11, etc.

setlocal enabledelayedexpansion

color 0B
title HotelOps Platform - Starting...

echo.
echo ============================================================
echo     HotelOps Management Platform - Windows Launcher
echo ============================================================
echo.

REM Check if Node.js is installed
where node >nul 2>nul
if errorlevel 1 (
    color 0C
    echo.
    echo ERROR: Node.js is not installed or not in PATH
    echo.
    echo Please install Node.js 20+ from https://nodejs.org/
    echo and try again.
    echo.
    pause
    exit /b 1
)

REM Show Node and npm versions
echo Checking environment...
for /f "tokens=*" %%i in ('node --version') do set NODE_VERSION=%%i
for /f "tokens=*" %%i in ('npm --version') do set NPM_VERSION=%%i

echo   Node.js: %NODE_VERSION%
echo   npm: %NPM_VERSION%
echo.

REM Run the Node.js startup script
echo Starting HotelOps Platform...
echo.

node start.js

REM Pause on error
if errorlevel 1 (
    color 0C
    echo.
    echo ERROR: Startup failed
    echo.
    pause
    exit /b 1
)

endlocal
