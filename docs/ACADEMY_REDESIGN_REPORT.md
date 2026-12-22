# Academy redesign (2026-12-22)

The page `#lessons`, after the owner's picture (`docs/screenshots/academy-redesign/reference.webp`; its lessons, figures and names were not used).
**State: on 3010 since 2026-12-22 19:45 (owner asked). Committed on `ict-liquidity-fvg`, not pushed.** Lessons in the tests are invented (FIXTURE).

## What is better

| Part | Now |
|---|---|
| Heading | "Learn trading at your own pace". "Add lesson" and "Categories" only for administrators |
| Featured lesson | The lesson an administrator chose; without a choice, the first published one |
| Your learning progress | Completed and published lessons, percent, bar, "My learning". A guest gets an invitation to sign in and no figures |
| Video lessons | Search and category together; cards of one size: 4, 3, 2 or 1 in a row |
| One lesson (`#lessons/<id>`) | Back, title, 16:9 player, speed, description, Mark as complete, previous and next, related lessons |
| My learning (`#lessons/my`) | Continue, not started, completed |
| Administrators | Add, edit, preview, publish, hide, feature, order, delete with a question first; categories: add, rename, order, delete |
| States | Loading in the shape of the page, no lessons, nothing found, video not available, website away with "Try again" |

## Behaviour worth knowing

- **"How to read a candlestick" is now a real lesson.** It was written into the page itself and was in no database. Migration 8 adds it as a record
  (id `00000000-0000-4000-8000-000000000001`, files still in `public/`), so it can be edited, hidden or deleted. No other lesson was added.
- **The earlier "done" mark is not carried over.** It was kept per browser, so on a shared browser it could belong to another person.
- **YouTube is allowed again**, by this brief; Phase 02 had refused it. Only administrators, one checked field, and only the 11-character video id is stored.
  The player is `youtube-nocookie.com`. A YouTube lesson is completed by hand, and its duration is what the administrator typed.
- Nothing plays by itself. A video of this website goes on where it was left and is completed at its end (signed-in people).
- A guest's place in a video stays in that browser. A signed-in person's progress is stored for that account only.
- A published lesson always has something to play. A category that is in use cannot be deleted.
- Administrators here are the website administrators, or ids in `ATC_LESSON_EDITORS` (as before). The server checks this for every change.

## Database: migration 8 (additions only)

- `lessons`: `description_km`, `source` (`upload`, `youtube`, `builtin`), `source_ref`, `source_duration`, `featured`.
- New table `lesson_categories` (`name`, `name_km`, `sort`) with the six suggested categories; categories already used by lessons join the list.
- One new row: the lesson above. Nothing is deleted. A database of version 7 with lessons and progress is upgraded in a unit test.
- The pilot database is version 8 since 2026-12-22 19:45; every other table count stayed the same. A build from before still runs on version 8.

## API

- `GET /api/lessons` also gives `categories`; the save action takes `descriptionKm`, `source`, `youtubeUrl`, `duration`, `featured`.
- New actions: `category-save`, `category-delete`, `category-order`. All other link fields are still refused. Text loses control characters.
- `POST /api/lessons/progress`: a position alone never takes back a completion.

## Files

| File | What |
|---|---|
| `lib/academy.ts` (new) | rules without a screen: search, featured, progress, neighbours, durations |
| `components/LessonParts.tsx`, `LessonWatch.tsx`, `LessonEditor.tsx` (new) | cards and progress; one lesson with its player; form and categories |
| `components/Lessons.tsx` | the page, rewritten |
| `components/Sections.tsx` | the lesson that was written into the page is removed; personal YouTube records of before stay |
| `app/academy.css` (new), `app/{layout.tsx,phase2.css,sections.css}` | looks; the old lesson rules are removed |
| `lib/server/{db,lessons}.ts`, `app/api/lessons/route.ts`, `app/api/lessons/progress/route.ts`, `app/api/uploads/[id]/route.ts` | server |
| `tests/academy.unit.test.ts`, `academy.test.mjs`, `academy-ui.test.mjs` (new) | tests; script `test:academy-ui` |
| `tests/{phase2,ui}.test.mjs`, `tests/drawing-store.unit.test.ts`, `package.json` | adapted (see below) |

Not touched: Dashboard, chart, indicators, drawings, market data, news, economic calendar, P&L, MT5, connector, VPS, sign-in, Lirunex link. No new package.

## Tests

On copies without `data/` and `.env.local`, temporary databases, own `ATC_MARKET_PORT`. The project has no linter.

| Check | Result |
|---|---|
| `npm run typecheck`, production build | PASS |
| `npm test` | 222/222 |
| `npm run test:api` | 39/39 |
| `npm run test:mt5` | 29 Python + 27/27, SIMULATED |
| `npm run test:academy-ui` (new) | 12/12 |
| `npm run test:ui` | 28/28 |
| `npm run test:accounts-ui`, `test:pnl-ui`, `test:econ-ui` | 15/15, 9/9, 7/7 |
| `npm run test:market-ui` | 41/43 (FIXTURE), four parts at the same time. The two left: see below |

The owner's points and where they are checked:

| Point | Checked in |
|---|---|
| A guest views public lessons | `academy-ui` 1, 2; `academy` 1 |
| A registered person watches; website sign-in without MT5 | `academy-ui` 3, 4 (MT5 is switched off there) |
| An administrator adds and edits; others cannot | `academy-ui` 6, 7; `academy` 2 (every action, as guest and as member) |
| Search and category | `academy-ui` 5; unit |
| Playback, completion after a reload | `academy-ui` 1, 3, 4 |
| Progress of one person only | `academy-ui` 3; `academy` 7 |
| Light, dark, Khmer, English, 1920 to 390 px, 44 px targets, contrast | `academy-ui` 9, 10 |

The two chart tests:
- "Dlow ICT … added from the menu" timed out while two other suites ran; alone 2 of 2.
- "a rectangle: border, fill …" passes or fails with the minute, because the invented prices follow the clock and the test's trend line can lie over its
  rectangle. The last commit `aa605dc` (without the Academy) and this version were run at the same moment, twice: all passed at 19:40, all failed at 19:41.
  A fault of the test, open in `NEXT_TASKS.md`.

Tests that were changed on purpose:
- `phase2.test.mjs`: the lesson of the migration is expected. `drawing-store`: database version 8.
- `ui.test.mjs`: the lesson opens on its own page; the link of a lesson covers its card, so the card is measured. The "quick tap" test did not wait for
  the Settings page; it failed alone also before this work (noted 2026-12-21). Now 3 of 3.

Found and fixed by the tests and pictures: a lesson opened partly scrolled down; two icons on top of each other without a thumbnail; category buttons cut off
at 1440 px; the title was below the player.

## Limits

- NOT TESTED: physical phones, Safari, Firefox; a real YouTube video (YouTube is blocked in the tests, only the address of the player is checked).
- On 3010 seen as a guest only. Its sign-in button leads to `/account/login` with the way back; signing in itself was tried on a copy with the same settings.
- In the local test mode (port 3000) the page "Sign in with an email account" does not come back to the Academy. That is the test sign-in, not 3010.
- "Lesson order" is a number in the form; there is no dragging.

## Putting it on 3010 (done 2026-12-22 19:45, backup `angkor-backup-2026-12-22_194339-339`)

1. Back up with `ATC_DB_FILE` and `ATC_MT5_PILOTS_FILE` set to the files in `data/mt5-pilot/`.
2. The restart ends the open MT5 session of the demo account; the owner has to connect it again.
3. Afterwards there is one more row in `lessons` (0 before, 1 after) and the new table. All other counts stay.

Pictures: `docs/screenshots/academy-redesign/` (invented test lessons in the administrator pictures).
