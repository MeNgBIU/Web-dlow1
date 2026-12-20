@echo off
rem Reads from the terminal and shows the result here. Sends nothing anywhere. Takes about two minutes.
cd /d C:\DlowMarketData
.venv\Scripts\python.exe -m dlow_market --config config.json --check
pause
