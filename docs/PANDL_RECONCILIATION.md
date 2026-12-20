# P&L rules and reconciliation

## Rules

**Net P&L = profit + commission + swap + fee**, with the signs MT5 uses, on the day the deal was booked, in Cambodia time.

| Item | Treatment |
|---|---|
| Buy and sell deals | Counted. Opening deals count too, because a broker may book the commission there |
| Separate commission postings | Counted as commission, never as a losing trade |
| Deposits, withdrawals, transfers, credit, bonus | Left out. The calendar says how many |
| Other adjustments (correction, interest, ...) | Left out and named under the calendar, for the member to compare |
| Open positions | Never in net P&L. Shown apart as "Floating P&L" with the time |
| A fee field the broker did not send | Counted as zero and reported as missing |

**A trade** is a deal that closes volume. Two partial closes are two trades, as in the MT5 report. A trade won or lost by
its own result plus its share of the opening costs. That share only decides won or lost: the cost itself stays on the day it
was booked and is not added twice.

**Gross profit and gross loss** add up the positive and the negative `profit` values before costs.
**Profit factor** = gross profit / |gross loss|; "—" when there was no loss.

**Money** is kept as whole millionths, not as floating-point numbers. **Currencies** are never added together or
converted: each account has its own totals, and a cent account stays in USC.

**Duplicates:** a deal is identified by account and ticket. Two accounts may have the same ticket number.

**Days:** the broker's server time is converted to UTC and then to Asia/Phnom_Penh. Until the server's clock has been checked
against an MT5 report, the calendar warns that deals near midnight may be on the neighbouring day.

## How a wrong total would be noticed

1. The connector reads the history until two reads agree and all deals add up to the MT5 balance. If they do not add up,
   the calendar says so.
2. After every sync the website compares the number of deals and their sum, month by month, with the broker's. A month that
   differs is read again.
3. Daily totals are rebuilt from the stored deals in the same transaction that stores them. A test compares the two sums.
4. A month that has not been read is shown as "—" with a message, never as zero.

## Compare with a real MT5 report

In MT5: History → right-click → All History → Report → HTML. Then, on the website's PC:

```powershell
node scripts/mt5-pilot.mjs reconcile "C:\PATH\ReportHistory.html" --zone UTC+3
```

Press Refresh on the website just before saving the report, while no trade is being made: deals made after the last Refresh are
listed as differences. When a member has several accounts, the account number and server printed in the report choose the right one.
If two accounts still fit, the tool stops and compares nothing.

It compares every ticket (profit, commission, swap, fee, volume, direction, time), then gross profit, gross loss, commission, swap, fee and net
profit by Cambodia day, by week (from Monday), by month and in total with the totals the calendar shows, and the account type, currency and balance. Deposits and
withdrawals are compared as records and left out of the P&L. "Gross Profit" in the report's own results counts costs in and the website's does
not, so that line is not used. **Equity** is not in the history report: compare it by eye with MT5 at the moment of a Refresh.

Expected: `RESULT: all ... match`. Use the time zone the connector logged as
`server clock is UTC+N`.

## Evidence so far

| Check | Label |
|---|---|
| Profit, loss, commission, swap, fee, separate costs, partial closes, reversal | FIXTURE-ONLY, PASS |
| Deposits, credit and corrections left out | FIXTURE-ONLY, PASS |
| Same ticket on two accounts, repeated reads, late and removed deals | FIXTURE-ONLY, PASS |
| Cent account kept in USC | FIXTURE-ONLY, PASS |
| Cambodia midnight, daylight-saving server clocks | FIXTURE-ONLY, PASS |
| Comparison tool with a made-up report | FIXTURE-ONLY, PASS |
| Lirunex Demo against its MT5 report | NOT TESTED: no Lirunex account has signed in yet |
| Exness Demo: deals add up to the balance MT5 reported, calendar equals the stored deals | PASS on 2026-12-19, 165 deals of one evening |
| Exness Demo against its MT5 report | NOT TESTED |

No figure on this website has been compared with a real MT5 statement yet.
