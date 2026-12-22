# Economic Calendar redesign (2026-12-22)

After the owner's picture (`screenshots/calendar-redesign/reference.webp`; its dates and events are examples and were not used).

## Files

| File | What |
|---|---|
| `components/EconCalendar.tsx` | the page: periods, time zone, filters, next event, table, high-impact list, sources |
| `components/EconDetails.tsx` | the details dialog |
| `components/EconParts.tsx` | flag, impact badge, state names, coloured Actual |
| `lib/econView.ts` | rules without a screen: days, zones, states, filters, search words, countdown, comparison |
| `lib/time.ts` | `zoneParts`, `zoneDayStart`, `offsetName` (daylight saving from the platform's IANA data) |
| `app/econ.css` | all looks; every name starts with `econ` |
| `lib/server/econ.ts` | only additions to the answer: `metric` and `seen` of an event, `history` (12 months) of a BLS figure |

## What the sources give (checked 2026-12-22)

| Source | Schedule | Actual | Forecast | Previous | History |
|---|---|---|---|---|---|
| Federal Reserve, FOMC page | yes | no | no | no | no |
| BEA (GDP, PCE, trade) | yes | no | no | no | no |
| BLS schedule (CPI, PPI, jobs) | OFF: needs `ATC_BLS_CONTACT` or the owner's .ics import | | | | |
| BLS data API | | yes, shown on BLS events | no | yes, with revisions | yes, 12 months |

All of them are USD. Currency chips show only what is supported (`ECON_CURRENCIES`). No source reports a delay; "Awaiting figure" means the
time has passed and the BLS figure has not reached us. BEA's page corrects some dates with a script that we do not read, so a date it moves
can stay old until BEA changes the table itself. BLS figures are read every six hours.

## Rules

- States: Upcoming, Time not set (date only), Released (only with a figure), Awaiting figure, Time passed (the source sends no figures).
- The countdown takes the next event with a set time in 45 days that passes the filters. An event with only a date is never counted down to.
- A date without a time keeps the source's date in every zone.
- The zone (`atc:econ-zone`) and the filters (`atc:econ-filter`) are kept in this browser. News and the Dashboard show events in the same zone.
- A period is at most 56 days (server limit 62).
- The owner's amber #D97706 is 3.1:1 as text, too weak to read; it colours the dot and the edge, the word is #B45309 (4.8:1).
- Above or below the forecast is coloured as a number only. It needs a forecast source to be seen.
