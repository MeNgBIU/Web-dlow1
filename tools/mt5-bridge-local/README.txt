ANGKOR TRADING COMMUNITY   /   Windows MT5 Bridge 1.0

1. Extract all files. Use a Windows 64-bit PC with Python 3.13 x64 and your MT5 desktop terminal open. Sign in inside MT5, preferably using investor access. Add your instruments to Market Watch. This bridge places no orders and does not require enabling automated trading.
2. Run Start.cmd. It creates a .venv here and installs Python packages from PyPI on the first run. If you have multiple terminals, put the exact path in config.json as terminal_path, using forward slashes like C:/Program Files/MetaTrader 5/terminal64.exe.
3. Verify the account ending and currency shown on your PC. Stop if wrong. Use the code only on
https://angkor-trading-community.goldendrape1024.chatgpt.site
Open the site in a current desktop browser on the same PC. Use Connect MT5. If prompted, permit local network access for this site. No firewall ports need to be opened. The site connects to 127.0.0.1 on port 18741. This connection will not work from another computer, a phone, a remote browser or browsers that block local requests.
4. On the chart, choose the MT5 source. P&L Calendar uses the MT5 tab after connecting. Select another month to request that month's history. If your broker uses XAUUSDc, add that instrument to Market Watch. To resolve multiple visible matches, edit the symbols field in config.json, for example {"XAUUSD":"XAUUSDc"}. Restart the bridge after editing.
5. Check the displayed date of a known deal against your records before relying on totals. Timestamps are assumed to be UTC and displayed in Cambodia time (UTC+7). Only if your broker's returned timestamps are offset from UTC, set timestamp_adjustment_hours to the observed extra hours (e.g. 2 to subtract two hours), then restart. A fixed adjustment cannot model changes in daylight saving time.
6. Press Ctrl+C to stop. Restart after changing accounts. Do not share the code. A page reload forgets the code and live data. The local bridge can be inspected in angkor_bridge.py. It only reads the account currency, masked identity, available bars, quotes and monthly trade deals for the current account. No trading password is requested. Avoid untrusted extensions or software on this PC.

P&L includes buy/sell deal profit, swap, commissions and fees, plus commission-type postings, on the posted date including opening costs. It excludes floating P&L, transfers, standalone balance adjustments and deposits or withdrawals. Values remain in the broker's own reporting units. Broker-specific tax, corrections or other ledger codes can cause a difference from your statement. The H1 sparkline uses up to 64 bars, daily highs/lows use the broker's D1 bars. Last available bars can be old outside trading hours. Use quotes only within your broker's data permissions.

ការប្រើប្រាស់
បើក MT5 លើ Windows ហើយពិនិត្យគណនី។ ដាក់គូរូបិយប័ណ្ណក្នុង Market Watch។
បើក Start.cmd រួចយកកូដ ATC ទៅបញ្ចូលក្នុង «ភ្ជាប់ MT5» នៅគេហទំព័រឯកជនខាងលើលើកុំព្យូទ័រដដែល។
មិនត្រូវផ្ញើលេខសម្ងាត់ ឬចែករំលែកកូដនេះទេ។ ផ្ទៀងផ្ទាត់កាលបរិច្ឆេទ និងចំនួនប្រាក់ជាមួយរបាយការណ៍ MT5។
ចុច Ctrl+C ដើម្បីបញ្ឈប់ការភ្ជាប់។

