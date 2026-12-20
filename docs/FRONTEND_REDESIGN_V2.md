# Frontend redesign V2 (2026-12-20)

Asked for by the owner ("Implement the complete frontend redesign"). Only the frontend changes: no API, database, sync or
P&L calculation. A copy of the frontend before this work is in `backups/frontend-before-v2-2026-12-20/`.

## 1. Audit of the earlier frontend

Checked on a copy with simulated accounts: 7 views at 1440, 1024, 768, 430, 390 and 360 px, three themes, Khmer and English.

| Area | Problem |
|---|---|
| Start page | The site opened on the chart. There was no home page or dashboard, and balance and equity were hidden in a closed "Analytics" section. |
| Navigation | The Economic Calendar was a tab inside News. Trade history existed only inside one day. MT5 accounts were a dialog. Settings were dialogs that opened more dialogs. |
| Phone header | Wordmark, theme, language, MT5 and settings in one row of 56 px. Five icons fought for attention on every page. |
| Chart | With the public source the watchlist took 25% of the width and showed only names, no prices. On a phone the toolbar used three rows. |
| P&L | Every profitable day looked the same: +15 and +1,300 had the same green. Filters, period and view controls were mixed in the calendar header. |
| News | Every headline had the same weight. Categories were hidden behind a Filters button. |
| Lessons | No "continue" and no progress on a lesson. Categories existed in the data but could not be chosen. |
| Account and admin pages | Every label was written in two languages. They had their own colours and fonts and no site name on the page. |
| Style sheets | Six files in which later files overrode earlier ones. About 60 different font sizes, and weights such as 525, 535, 545, 555, 605 and 665. |

## 2. Plan

1. One set of tokens: colours, 8 text sizes, 4 weights, a 4 px spacing scale, 3 corner sizes, 2 shadows, 2 speeds.
2. New frame: a grouped, collapsible side menu on a computer. On a phone: five tabs, and "More" as a bottom sheet.
3. Every page has its own address: `#dashboard #chart #news #economy #calendar #history #analytics #accounts #lessons #brokers #settings`.
   The earlier addresses still work.
4. New pages from data that already exists: Dashboard, Trade history, Analytics, MT5 accounts, Settings.
5. P&L Calendar: a bar in each day shows how large the result was. The main figures come first, the rest is on its own tab.
6. Heavy parts (chart engine, broker editor, lesson editor, MT5 forms) are downloaded only when they are opened.
7. Account, sign-in and admin pages use the same look, in one language at a time.
8. Browser tests for the new navigation and pages (`npm run test:ui`).

## 3. Result

| Page | What it does now |
|---|---|
| Dashboard (start page) | Account, balance, equity, net P&L, closed trades, win rate, P&L chart, next events, news, watchlist, next lesson. A visitor sees how to begin |
| P&L Calendar | Period beside the tabs, a size bar in each day, day panel (computer) or bottom sheet (phone) |
| Trade history | Table (computer) or lines per day (phone), search, All / Profit / Loss |
| Analytics | Daily or running P&L chart, figures in five groups |
| Chart | One toolbar row, symbols of the watchlist one press away, drawing tools on demand on a phone |
| News, Economic Calendar | Lead story and category buttons; the calendar is its own page, in Cambodia time |
| Academy | Next lesson, progress per lesson and in all, categories |
| MT5 accounts, Brokers, Settings | Own pages instead of dialogs inside dialogs |
| Sign-in, registration, profile, admin | Same look, one language at a time, light or dark like the website |

## 4. Style sheets

| File | Holds |
|---|---|
| `globals.css` | Tokens, base elements, buttons, inputs, dialogs, movement |
| `shell.css` | Frame: top bar, side menu, phone tabs |
| `responsive.css` | Chart page only |
| `sections.css` | Shared page parts, Dashboard, P&L chart |
| `clean.css` | News, Economic Calendar, P&L Calendar, history, analytics |
| `phase2.css` | Academy, MT5 forms and accounts, settings |
| `brokers.css` | Broker page and editor |

A colour variable that points to another one must not be set in `:root`: there it keeps the light value in the dark themes.

## 5. Measured

First visit, empty cache, 390 px, processor slowed 4 times, 10 Mbit/s, median of 7, old and new in turns, on this PC. Website files only.

| | Before | After |
|---|---|---|
| JavaScript, start page | 257 KB | 171 KB |
| JavaScript, P&L Calendar | 257 KB | 187 KB |
| Layout shift, P&L Calendar | 0.094 | 0.000 |
| Layout shift, News | 0.098 | 0.012 |
| Largest content, P&L Calendar | 1016 ms | 784 ms |
| Largest content, News | 1060 ms | 944 ms |
| First content, all pages | 216 to 224 ms | 248 to 252 ms |
| Fonts, start page | 105 KB | 189 KB |

The start page is another page now (Dashboard instead of the chart), so its drawing times cannot be compared. Style sheets: 16 KB both.

| Check | Result |
|---|---|
| Text contrast (WCAG AA), 14 pages in three themes, 1440 px | PASS, except the Bitcoin sign inside its logo |
| Sideways scrolling and clipped controls, 16 pages at 360, 390, 430, 768, 1024, 1440 px | none |
| Buttons and links on a phone | at least 40 px high; TradingView's credit line is 32 px |
| Keyboard | dialogs keep the focus and give it back; Escape closes; arrow keys move in the calendar |
| Reduced motion | nothing moves for longer than 0.05 s |

## 6. Found while testing, and fixed

White table headers in the dark themes; the practice chart at a third of its height (a style name used twice); the net column of the history
cut off on a tablet; News 4 px too wide and a cut off chart button at 360 px. Tests now cover the last four.

## 7. Limits

- The TradingView chart sometimes stays on its loading circle. In 12 alternating loads each, the earlier and the new design failed once
  each; in an earlier series only the new one failed (4 of 4), and the same series passed later. It is TradingView's own page.
- NOT TESTED: physical phones, iPhone Safari, a screen reader, a real MT5 account.
- No logo yet; the folded menu shows the letter D.
