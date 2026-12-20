@echo off
rem Run as administrator. Makes C:\DlowMarketData. The P&L connector and other MT5 programs are not touched.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0vps\Setup-DlowMarket.ps1" %*
pause
