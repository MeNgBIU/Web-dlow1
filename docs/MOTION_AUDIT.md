# Motion and micro-interaction audit (20 December 2026)

Every point below was read in the code or measured on commit `ffb9b6a` (production build, SIMULATED MT5 connector, FIXTURE prices,
headless Chrome). Severity: **High** = people notice it in normal use or it misleads; **Medium** = feels unfinished; **Low** = detail.
"Result" says what was done in the motion work. How the new parts work: `docs/MOTION_SYSTEM.md`.

## What was there already

No animation library; all movement was CSS. `globals.css` had three tokens (`--fast` 0.12 s, `--slow` 0.2 s, `--ease`), colour transitions
on buttons, links and fields, a visible keyboard focus, an entrance for pages and dialogs, coloured metric cards with a soft value
change, a grey skeleton, and one rule that turns all movement off for people who ask for less motion. None of that was removed.

## Findings

| # | Issue | Where | Severity | Result |
|---|---|---|---|---|
| 1 | Dialogs open with a movement but vanish in one frame: `Modal` closes the native dialog when React removes it | `components/ui.tsx`, so all dialogs on every page | High | Fixed: they leave in 180 ms, and the page is usable at once |
| 2 | Lists and floating bars vanish in one frame | account selector (`BrokerParts.tsx`), drawing toolbar, shapes list (`Chart.tsx`, `ChartStyle.tsx`) | Medium | Fixed |
| 3 | The side menu jumps from 236 to 68 px; names and group titles disappear at once (layout shift 0.114 for each press) | `shell.css`, `App.tsx` | High | Fixed: 280 ms, icons do not move sideways |
| 4 | Only main buttons, segments and the phone bar react to a press. Icon buttons, rows, chips, days, menu links and cards do not | `globals.css` | High | Fixed for all |
| 5 | Hover colours stay on after a tap on a phone: 52 hover rules were not limited to devices with a pointer | all style sheets | High (touch) | Fixed |
| 6 | Four statistics cards react to the pointer as if they could be pressed | `.metric:hover` in `sections.css` | Medium | Removed. Colours and layout of the cards are unchanged |
| 7 | The mark of the chosen tab jumps; the bold text of the new choice pushes its neighbours (layout shift 0.016) | `Segments`, P&L tabs, account type, timeframes, side menu, phone bar | Medium | Fixed: the mark slides, the width is kept from the start |
| 8 | Choose, Disconnect and Delete on an MT5 account show nothing while the server works, and can be pressed twice | `Accounts.tsx` | High | Fixed: spinner, and locked until the answer |
| 9 | Refresh shows nothing until the server has answered, and can be pressed twice | `Calendar.tsx` `pull()` | Medium | Fixed |
| 10 | Connect, Save and Publish show only "…" while they work | `SelfConnect.tsx`, `Sections.tsx`, `Brokers.tsx`, `Lessons.tsx` | Medium | Fixed: spinner and words |
| 11 | Loading shows as a single "…" where other pages have a skeleton | `Accounts.tsx`, `SelfConnect.tsx` | Medium | Fixed: the shared skeleton |
| 12 | Skeletons and the chart's loading box flash for a few milliseconds on quick answers (a timeframe change takes 4 to 30 ms) | `.waiting`, `.loading` | Medium | Fixed: they wait 150 and 250 ms |
| 13 | Filters and folded sections open and close in one frame, so the page below jumps | `useFilters`, `Fold` | Medium | Fixed (the height movement needs a recent Chromium; others get a fade) |
| 14 | The watchlist drawer (Demo and public chart, up to 1100 px wide) closes in one frame | `responsive.css` `.narrow .watch` | Medium | Fixed |
| 15 | The sheets on a phone have a handle, but pulling it does nothing | `Modal` | Medium (touch) | Fixed: pull down to close |
| 16 | A new month replaces the days without a hint of direction | `Calendar.tsx` | Low | Fixed: it comes in from its side |
| 17 | The small result bars in the days animate `width`, a layout property, on up to 31 elements | `clean.css` `atc-size` | Low | Fixed: `transform` |
| 18 | Disabled rows and account type buttons still react to the pointer | `.option`, `.mode button` | Low | Fixed |
| 19 | Sign-in, registration, profile and Admin pages change abruptly; only colours of the pressed button react | `lib/server/html.ts` | Medium | Improved with CSS only, see "Not done" |
| 20 | Volume and study switches build the chart again instead of adding one series (the view is kept) | `Chart.tsx`, effect on `opts` | Low | Not changed, see "Not done" |

Checked, and no problem found: keyboard focus ring, Escape, click outside, focus returning to the button that opened a dialog, focus
inside dialogs (native `<dialog>`), fields of 16 px on phones (no zoom), no horizontal overflow, no endless decorative animation,
no blur, live ticks are not animated, values refresh without a skeleton when earlier data exists.

## Named in the request but not on this website

They are not in the code, the history or the documents, so there was nothing to animate and nothing was invented: the circular DLOW
logo and "Compact Executive" branding (the header shows the word Dlowfinancial), the Market Sessions Ticker, "Saved / New Account"
tabs, a drop-down profile menu (the profile is a link), a drop-down language list (it is one switch), and toast messages.

## Not done, and why

- **Loading state on the sign-in, registration and Admin buttons.** These pages send no script at all; their security policy forbids
  it (`default-src 'none'`). A spinner after the press would need that policy to be opened. The browser's own loading sign shows.
- **Volume and study switches.** Adding and removing single series would change the chart engine, its scales and the drawing layer.
  The rebuild is too quick to see in the measurements, so the risk was not worth it.

## Found while testing the new parts, and fixed

| Problem | Why | Fixed by |
|---|---|---|
| A quick tap on the chart was lost while a list was fading out | Chrome counts the `touch-action` of a copy even when nothing can press it | `touch-action: none` on the copies; tests in `ui.test.mjs` and `market-ui.test.mjs` |
| A page error after sign-out | An animated change between server page and app, switched on at one end only | That animation was taken out again |
| The blue mark on the phone's bar lay beside the icon | A general rule was stronger | Own rule, and a test |
| The page was cut off at the left while the menu opened | Its content moved inside a box that cuts | The box moves with it, and a test |
| The MT5 password field turned red while connecting | The form empties it on purpose after sending, and an empty field counted as wrong | It is left out of that rule, and a test |
| Closing a dialog laid the page out twice | The copy's scroll place was always set | Only set when the dialog was scrolled |

## Measurements

The same walk through both versions, taken in turn, with nothing else started by us on the PC: production builds, headless Chrome, 144 Hz screen,
SIMULATED account, FIXTURE prices. Phone = 430 x 932 with the processor slowed four times. These are not real phones.
"Answer" is the time from the press to the next picture on the screen. Medians.

| | Before | After |
|---|---|---|
| JavaScript of the first page, compressed | 168,223 B | 170,349 B (+1.3 %) |
| Style sheets, compressed | 19,911 B | 21,468 B (+7.8 %) |
| New libraries | | none |
| Layout shift while loading, desktop / phone | 0.008 / 0.005 | 0.008 / 0.005 |
| Largest picture on screen, phone | 452 ms | 488 ms (single loads vary from 416 to 572 ms) |
| Computer, 26 actions: longest frame | 7 to 21 ms; Brokers page 118 ms, News 35 ms | 7 to 28 ms; Brokers page 125 to 153 ms, News 7 ms |
| Computer: answer to a press | 16 to 24 ms for most | the same |
| Chart pulled sideways, computer / phone: longest frame | 14 / 21 ms | 7 / 21 ms |
| New candles after a change of timeframe, computer / phone | 6 / 23 ms | 7 / 29 ms |
| Phone: a dialog closes, answer | 24 to 32 ms | 40 ms |
| Phone: More opens / a day opens, answer | 120 / 88 ms | 128 / 112 ms |
| Phone: Analytics tab, longest frame | 42 ms | 63 ms |
| Phone: new account form, layout shift | 0.077 | 0.047 |
| Filters, layout shift, computer / phone | 0.028 / 0.182 | 0.017 / 0.162 |
| Side menu, layout shift | 0.114 | 0.113 to 0.118 |

What this says:

- Movement costs a little. On the slowed phone some actions take 5 to 25 ms longer than before. None became faster in a way that matters.
- The number for the side menu did not fall: the page still takes its new shape once. What changed is what people see, because the
  page now slides to its new place.
- 60 pictures a second are reached on this PC in nearly all actions. The Brokers page still has one long frame when it opens, as
  before. On real phones this is NOT TESTED, and nothing is promised for them.
- The 95 % figures, single runs and the script are not kept in the project.

## Limits

- NOT TESTED: real iPhone, iPad and Android phones, Safari, Firefox, a screen reader, live ticks, a real broker sign-in in this version.
- Safari and Firefox without `interpolate-size` open filters and folded sections at once, with a fade only.
- The sliding of a sheet works from its head, not from its content, so scrolling inside is never taken for a pull.
