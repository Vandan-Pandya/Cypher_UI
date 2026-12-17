@echo off
title CYPHER // JARVIS OS DESKTOP LAUNCHER
color 0b

echo.
echo  ==============================================================
echo     ______               __                
echo    / ____/_  ______  / /_  ___  _____      
echo   / /   / / / / __ \/ __ \/ _ \/ ___/      
echo  / /___/ /_/ / /_/ / / / /  __/ /          
echo  \____/\__, / .___/_/ /_/\___/_/           
echo       /____/_/                             
echo  ==============================================================
echo   [CYPHER OS] Initiating Autonomous Agent Interface...
echo  ==============================================================
echo.

cd /d "%~dp0"

:: Start Python web server in background
echo [1/2] Starting Local HTTP Server on port 3000...
start /b python server.py > nul 2>&1

:: Wait 1.5 seconds for port to open
timeout /t 2 /nobreak > nul

:: Launch standalone desktop window
echo [2/2] Launching Cypher Desktop HUD Application...

if exist "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" (
    start "" "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --app="http://localhost:3000" --window-size=1360,860
) else if exist "C:\Program Files\Microsoft\Edge\Application\msedge.exe" (
    start "" "C:\Program Files\Microsoft\Edge\Application\msedge.exe" --app="http://localhost:3000" --window-size=1360,860
) else (
    start http://localhost:3000
)

echo.
echo  [OK] Cypher is running! Keep this window open or close when done.
echo  Access UI manually at: http://localhost:3000
echo.
pause
