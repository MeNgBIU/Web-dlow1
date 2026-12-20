@echo off
rem Opens the market data terminal. Sign in with a Lirunex DEMO account and its INVESTOR (read-only) password.
if not exist "C:\DlowMarketData\terminal\terminal64.exe" (
  echo FAIL  Run INSTALL.cmd first.
  pause
  exit /b 1
)
echo In MT5: File, then "Login to Trade Account". Use a DEMO account and the INVESTOR password, and tick "Save password".
echo The line at the bottom right of MT5 must show numbers, not "No connection". Then close MT5 and run TEST.cmd.
start "" "C:\DlowMarketData\terminal\terminal64.exe" /portable
pause
