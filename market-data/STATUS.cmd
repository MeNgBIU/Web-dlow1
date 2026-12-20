@echo off
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\DlowMarketData\vps\Control-DlowMarket.ps1" -Do Status
pause
