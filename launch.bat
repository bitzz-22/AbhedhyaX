
@echo off
setlocal EnableExtensions
title AbhedyaX Launcher

cd /d "%~dp0"

set "PROJECT_ROOT=%~dp0"
set "BLOCKCHAIN_PATH=%PROJECT_ROOT%blockchain"
set "CONTRACTS_PATH=%PROJECT_ROOT%contracts"
set "BACKEND_PATH=%PROJECT_ROOT%backend"
set "FRONTEND_PATH=%PROJECT_ROOT%"
set "FRONTEND_URL=http://localhost:3000"

echo.
echo ========================================
echo          ABHEDYAX LAUNCHER
echo ========================================
echo.

:: Check Node.js
where node >nul 2>&1
if errorlevel 1 (
    echo ERROR: Node.js is not installed or not in PATH.
    goto :error
)

:: Validate package.json files
for %%D in ("%BLOCKCHAIN_PATH%" "%CONTRACTS_PATH%" "%BACKEND_PATH%" "%FRONTEND_PATH%") do (
    if not exist "%%~D\package.json" (
        echo ERROR: package.json not found in %%~D
        goto :error
    )
)

:: Install dependencies if missing
for %%D in ("%BLOCKCHAIN_PATH%" "%CONTRACTS_PATH%" "%BACKEND_PATH%" "%FRONTEND_PATH%") do (
    if not exist "%%~D\node_modules" (
        echo Installing dependencies in %%~D...
        pushd "%%~D"
        call npm install
        if errorlevel 1 (
            popd
            echo ERROR: npm install failed.
            goto :error
        )
        popd
    )
)

:: Start blockchain
echo Starting blockchain...
start "AbhedyaX - Blockchain" cmd /k "cd /d ""%BLOCKCHAIN_PATH%"" && npm start"

:: Wait for blockchain
timeout /t 5 /nobreak >nul

:: Deploy contracts on first launch
if not exist "%CONTRACTS_PATH%\deployed-addresses.json" (
    echo Deploying contracts for first launch...

    pushd "%CONTRACTS_PATH%"
    call npm run deploy:local

    if errorlevel 1 (
        popd
        echo ERROR: Contract deployment failed.
        goto :error
    )

    popd
)

:: Start backend
echo Starting backend...
start "AbhedyaX - Backend" cmd /k "cd /d ""%BACKEND_PATH%"" && npm start"

:: Start frontend
echo Starting frontend...
start "AbhedyaX - Frontend" cmd /k "cd /d ""%FRONTEND_PATH%"" && npm run dev"

:: Open browser
timeout /t 3 /nobreak >nul
start "" "%FRONTEND_URL%"

echo.
echo ========================================
echo       ABHEDYAX IS LAUNCHING
echo ========================================
echo.
echo Blockchain: http://127.0.0.1:8545
echo Frontend:   %FRONTEND_URL%
echo Backend:    http://localhost:5000
echo.
echo Keep all three terminal windows open.
echo.

pause
exit /b 0

:error
echo.
echo Launcher encountered an error.
pause
exit /b 1
