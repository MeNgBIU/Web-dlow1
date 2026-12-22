# Text sizes

Owner's brief, 2026-12-23: make text that is visibly too large a little smaller, change nothing else.
Only `font-size` lines in eight stylesheets changed. No root size, zoom, scale, font, colour, spacing or button size changed.

## Sizes to use

12 13 14 15 16 18 20 22 26 30 px (`--t12` to `--t30` in `app/globals.css`; `--t20` and `--t26` are new).

| Use | Desktop | Phone |
|---|---|---|
| Dashboard banner | 28 (Khmer 26, as before) | 22 |
| Heading of a page | 26 | 22 |
| Section on the page background | 18 to 22 | 18 to 22 |
| Heading of a card or a dialog | 16 to 20 | 16 to 20 |
| Large figure (P&L, countdown, progress) | 26 | 20 to 26 |
| Text under a page heading | 15 to 16 | 15 to 16 |

## What changed (computed sizes, px)

"Same" means the size there was right already and stays.

| Page | Text | Desktop | Tablet 820 | Phone 390 |
|---|---|---|---|---|
| Dashboard | Banner heading, English ("Welcome, ...", "Connect your MT5 account") | 30 to 28 | same (24) | same (22) |
| Dashboard | Text in the banner | 17 to 16 | 17 to 16 | same (15) |
| Dashboard | Watchlist, Upcoming events, Latest news, Academy | 20 to 18 | 20 to 18 | same (18) |
| Dashboard | Title of the lesson | 17 to 16 | 17 to 16 | 17 to 16 |
| Market news | Title of the large article | 26 to 22 | 24 to 22 | 22 to 20 |
| Economic calendar | Countdown figures | 30 to 26 | 28 to 24 | 28 to 24 |
| Economic calendar | Letters beside the countdown, English | 21.6 to 18.7 | 20.2 to 17.3 | 20.2 to 17.3 |
| P&L calendar | Monthly net P&L, win rate, total trades, profit factor | 28 to 26 | same (24) | same (20) |
| P&L calendar | Net P&L of a day | 30 to 26 | 30 to 26 | 30 to 26 |
| MT5 accounts | Page heading, before and after connecting | 30 to 26 | 30 to 26 | 26 to 22 |
| MT5 accounts | Text under it | 16 to 15 | 16 to 15 | same (15) |
| MT5 accounts | Connected accounts, Connection & sync | 20 to 18 | 20 to 18 | 20 to 18 |
| MT5 accounts | Broker name on an account card and in Manage account | 18 to 16 | 18 to 16 | 18 to 16 |
| Academy | "Learn trading at your own pace", "My learning" | 30 to 26 | 30 to 26 | 24 to 22 |
| Academy | Text under it | 16 to 15 | 16 to 15 | same (15) |
| Academy | Title of the featured lesson | 22 to 20 | 22 to 20 | 22 to 20 |
| Academy | Figure of the learning progress | 30 to 26 | 30 to 26 | 30 to 26 |
| Academy | Video lessons | 22 to 20 | 22 to 20 | 22 to 20 |
| Brokers | Name "Lirunex" | 36 to 30 | 36 to 30 | 30 to 26 |
| Brokers | Name "Lirunex", wide windows (from about 1500 px) | 44 to 32 | | |
| Brokers | Getting started | 30 to 22 | 30 to 22 | same (22) |
| Brokers | Text under the name, wide windows only | 18 to 16 | same (16) | same (16) |
| Brokers | Titles of the three cards, wide windows only | 20 to 18 | same (18) | same (18) |
| My account | Name of the person | 26 to 24 | 26 to 24 | 26 to 24 |
| My account | Profile details, Password & security, MT5 accounts, Sessions | 20 to 18 | 20 to 18 | 20 to 18 |

The net P&L of a day has one rule for all widths; its new size was also measured on tablet and phone, with the whole amount in view.

Most changes are 6 to 15 %. Larger on purpose: "Getting started" (27 %), which was as large as a page heading and is 22 on phones already; "Lirunex" on wide
windows (27 %), which stood at 44 under the logo of the same name. Both now follow the target sizes of the brief.

The Khmer words beside the countdown keep their size (13.8 px on desktop, 12.7 on phones, before 12.9): their share of the figure went from 0.46 to 0.53.

## Looked at and left alone

- Economic calendar: date range (18), title of the next event (16), "Upcoming high-impact events" (16). Market news: "Latest news", "Upcoming economic events" (18).
- Titles of the three broker cards at 1440 px and smaller (18); text of the buttons of the broker card (18 on wide windows).
- Chart page: symbol, prices, timeframes, indicators, drawings. No chart stylesheet was touched.
- Settings, About, dialogs (18), sign-in, register and admin pages (22 and 16): nothing there is too large.
- Logo and name (`BRANDING.md`), menu, labels, badges, tables, days of the calendar, fields, buttons, pictures of lessons.
- "Top Stories" on the news page belongs to TradingView and cannot be styled here.

## How it was checked

- Every visible text of 13 pages of 3010 (guest) and 32 views of a copy with invented accounts (SIMULATED, FIXTURE), before and after, same window sizes, zoom 100 %.
  At 1440 px on the copy: 29 kinds of text smaller, 1,113 unchanged, none larger; line height and weight of unchanged text equal; nothing newly cut off, nothing wider than the window.
- Also 1920, 820 and 390 px, Khmer, and the dark theme (Midnight). 488 buttons, links and fields compared: none lower, except the lesson row of the Dashboard on phones (99.8 to 96.8 px).
- The "after" pictures of 3010 were made in a test browser that showed 3010 with the new stylesheets in place of its own. 3010 itself was not changed for them.
- On 3010 since 2026-12-23 02:52 (owner asked). Measured again there without any replacement, as a guest, at the same five settings: every size equals the tested copy.
- Pictures: `screenshots/typography/`. "simulated" in a name means invented accounts and figures.
- NOT TESTED: physical phones, Safari, Firefox, a signed-in person on 3010, the Emerald theme.
