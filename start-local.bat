@echo off
title mePOS Platform - Lancement Local
cd /d "%~dp0"

echo ============================================
echo   mePOS Platform - Demarrage en local
echo ============================================
echo.

REM 1. Installer les dependances si node_modules est absent
if not exist "node_modules" (
    echo [1/3] Installation des dependances npm...
    call npm install
    if errorlevel 1 (
        echo Erreur lors de npm install.
        pause
        exit /b 1
    )
) else (
    echo [1/3] Dependances npm deja installees.
)

echo.
echo [2/3] Demarrage de la base de donnees PostgreSQL via Docker...
docker compose up -d db
if errorlevel 1 (
    echo Attention: Docker n'est pas demarre ou indisponible. Lancez Docker Desktop puis reessayez pour PostgreSQL.
)

echo.
echo [3/3] Lancement de toutes les applications en parallele...

start "mePOS - Stock Backend (5000)" cmd /k "cd /d %~dp0apps\mepos-stock\backend && npm run dev"
start "mePOS - Stock Frontend (5173)" cmd /k "cd /d %~dp0apps\mepos-stock\frontend && npm run dev"
start "mePOS - Caisse (5174)" cmd /k "cd /d %~dp0apps\mepos-caisse && npm run dev"
start "mePOS - Backoffice Backend (5001)" cmd /k "cd /d %~dp0apps\mepos-backoffice\backend && npm run dev"
start "mePOS - Backoffice Frontend (5175)" cmd /k "cd /d %~dp0apps\mepos-backoffice && npm run dev"

echo.
echo Toutes les fenetres ont ete ouvertes :
echo   - Stock Frontend    : http://localhost:5173
echo   - Caisse            : http://localhost:5174
echo   - Backoffice        : http://localhost:5175
echo   - Stock Backend API : http://localhost:5000
echo   - Backoffice API    : http://localhost:5001
echo.
pause
