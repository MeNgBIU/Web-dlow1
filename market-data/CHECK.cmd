@echo off
rem Looks only. Changes nothing on this VPS.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0vps\Setup-DlowMarket.ps1" -CheckOnly %*
pause
