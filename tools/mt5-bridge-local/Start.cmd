@echo off
setlocal
cd /d "%~dp0"
if exist ".venv\Scripts\python.exe" goto setup
where py >nul 2>&1
if errorlevel 1 (
    python -m venv .venv
) else (
    py -3 -m venv .venv
)
if errorlevel 1 goto failure
:setup
".venv\Scripts\python.exe" -m pip --disable-pip-version-check install --only-binary=:all: -r requirements.txt
if errorlevel 1 goto failure
".venv\Scripts\python.exe" angkor_bridge.py
if errorlevel 1 goto failure
exit /b 0
:failure
echo Check Python x64, your MT5 terminal and README.txt.
pause
exit /b 1
