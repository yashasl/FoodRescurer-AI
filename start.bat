@echo off
title FoodRescue AI - Startup
color 0A

echo.
echo  ============================================
echo   FoodRescue AI  -  Smart Food Rescue Platform
echo  ============================================
echo.

REM ── Store root path ─────────────────────────────────────
set ROOT=%~dp0
REM Remove trailing backslash
if "%ROOT:~-1%"=="\" set ROOT=%ROOT:~0,-1%

echo  Root: %ROOT%
echo.

REM ── Check Node ──────────────────────────────────────────
where node >nul 2>nul
if errorlevel 1 (
    echo  [ERROR] Node.js not found. Install from https://nodejs.org
    pause
    exit /b 1
)
echo  [OK] Node.js found.

REM ── Check Python ────────────────────────────────────────
where python >nul 2>nul
if errorlevel 1 (
    echo  [ERROR] Python not found. Install from https://python.org
    pause
    exit /b 1
)
echo  [OK] Python found.

REM ── Check MongoDB ───────────────────────────────────────
where mongod >nul 2>nul
if errorlevel 1 (
    echo  [WARN]  mongod not in PATH - make sure MongoDB is running on port 27017
) else (
    echo  [OK] mongod found.
)

echo.
echo  ── Installing / checking dependencies ─────────────────
echo.

REM ── Backend deps ────────────────────────────────────────
if not exist "%ROOT%\backend\node_modules" (
    echo  [1/3] Installing backend node_modules...
    pushd "%ROOT%\backend"
    call npm install
    popd
) else (
    echo  [1/3] Backend node_modules OK.
)

REM ── Frontend deps ───────────────────────────────────────
if not exist "%ROOT%\frontend\node_modules" (
    echo  [3/3] Installing frontend node_modules...
    pushd "%ROOT%\frontend"
    call npm install
    popd
) else (
    echo  [3/3] Frontend node_modules OK.
)

REM ── Python venv + deps ──────────────────────────────────
if not exist "%ROOT%\ai-engine\venv" (
    echo  [2/3] Creating Python venv and installing deps...
    pushd "%ROOT%\ai-engine"
    python -m venv venv
    call venv\Scripts\pip install -r requirements.txt
    popd
) else (
    REM Quick check if fastapi is present
    "%ROOT%\ai-engine\venv\Scripts\python.exe" -c "import fastapi" >nul 2>nul
    if errorlevel 1 (
        echo  [2/3] Installing missing Python deps...
        pushd "%ROOT%\ai-engine"
        call venv\Scripts\pip install -r requirements.txt
        popd
    ) else (
        echo  [2/3] Python venv OK.
    )
)

echo.
echo  ── Launching services ─────────────────────────────────
echo.

REM ── 1. Backend ──────────────────────────────────────────
echo  Starting Backend on port 5000...
start "Backend - FoodRescue" /d "%ROOT%\backend" cmd /k "npm run dev"
timeout /t 2 /nobreak >nul

REM ── 2. AI Engine ────────────────────────────────────────
echo  Starting AI Engine on port 8000...
start "AI Engine - FoodRescue" /d "%ROOT%\ai-engine" cmd /k "venv\Scripts\python.exe -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload"
timeout /t 2 /nobreak >nul

REM ── 3. Frontend ─────────────────────────────────────────
echo  Starting Frontend on port 5173...
start "Frontend - FoodRescue" /d "%ROOT%\frontend" cmd /k "npm run dev"
timeout /t 3 /nobreak >nul

echo.
echo  ============================================
echo   All services launched!
echo  ============================================
echo.
echo   Frontend  :  http://localhost:5173
echo   Backend   :  http://localhost:5000
echo   AI Engine :  http://localhost:8000/docs
echo.
echo   Demo Accounts  (password: Demo@1234)
echo   ------------------------------------------
echo   donor@demo.com      (Donor)
echo   receiver@demo.com   (Receiver / NGO)
echo   customer@demo.com   (Customer)
echo   delivery@demo.com   (Delivery Partner)
echo   admin@demo.com      (Admin)
echo.
echo   Seed data:  cd backend  then  npm run seed
echo.
echo  ============================================
echo.
echo  Opening browser in 5 seconds...
timeout /t 5 /nobreak >nul
start http://localhost:5173

echo.
echo  Done! This window can be closed.
echo  Each service runs in its own window.
pause
