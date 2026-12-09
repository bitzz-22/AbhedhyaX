@echo off
setlocal
title Major Project Frontend
cd /d "%~dp0"

if not exist "node_modules" (
  echo Installing frontend dependencies...
  call npm install
  if errorlevel 1 (
    echo.
    echo Dependency installation failed. Make sure Node.js and npm are installed.
    pause
    exit /b 1
  )
)

echo Starting the frontend...
call npm run dev
pause
