@echo off
echo ===========================================
echo Starting Curtain Order App
echo ===========================================

REM Check if npm is in the system path, if not use full path
where npm >nul 2>nul
if %errorlevel% neq 0 (
    echo npm not found in PATH, using default installation path...
    set "NPM_CMD=C:\Program Files\nodejs\npm.cmd"
    set "NODE_CMD=C:\Program Files\nodejs\node.exe"
) else (
    set "NPM_CMD=npm"
    set "NODE_CMD=node"
)

echo Installing dependencies...
call "%NPM_CMD%" install

echo Starting Server...
"%NODE_CMD%" server.js
pause
