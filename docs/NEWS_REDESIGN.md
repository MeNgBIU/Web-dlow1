# Market News redesign (2026-12-21)

After the owner's reference picture `screenshots/news-redesign/reference.webp`. Only the News page and the parts it owns changed.
Test results and screenshots: `HANDOVER.md` (entry of 2026-12-21 23:xx) and `screenshots/news-redesign/`.

## What the page shows

| Part | Source of the data | Notes |
|---|---|---|
| Search, category chips, source list, "Updated …", Clear filters | the stories on the page | Search looks in the headline, a community post's text, the source, the publisher's topic and the category names |
| Featured story | the newest story that matches the filters | Picture left, category, headline, source, date and time (UTC+7), "Read article" opens the publisher's page in a new tab. The headline opens the details sheet |
| Latest news | the other matching stories | Cards with a picture of one size, headline (2 lines, 3 on a phone), community post text when there is one, source, time, category. Six at first, "Load more" adds six |
| Upcoming economic events | `/api/econ` (Fed, FOMC, BEA, BLS), unchanged | Next four releases: date and time in Cambodia time, flag, name, currency and country, impact badge, a countdown to the next timed release, "View calendar" |
| Top stories | TradingView's timeline widget, unchanged source | Its own "Top Stories" title and logo stay; our heading is for screen readers only, so the page does not say it twice. Attribution link "Top stories by TradingView" kept |

The news feed is still `/api/market-news` (Federal Reserve and ECB press releases, headline, link and time only). It was not changed.

## Rules that keep it honest

- **Categories** (`categoriesOf` in `lib/newsView.ts`, unit-tested): "Central banks" = the source is the Federal Reserve or the ECB.
  Gold, Forex, Crypto and Economic news = words the publisher itself wrote in the headline (or a community post's own text), plus the
  publisher's "Monetary policy" topic for Economic news. A chip is shown only when at least one story belongs to it, so with today's
  feeds only All, Central banks and Economic news appear. Gold, Forex and Crypto appear by themselves when a real headline uses those words.
- **No summaries are invented.** The feeds send only headlines; the card shows a summary only for a community post (its own text).
- **Pictures** are the program-drawn drawings already in `public/art/` (`artOf`), chosen by the kind of news, never a photograph of the
  event. The featured picture carries the label "Illustration". A community post has a picture only when it is about gold.
- Headlines are never translated; only the interface is in Khmer and English.

## Look

- Two columns from 1101 px (about 65 / 35), one column below. Page width up to 1640 px on this page only (`.inner:has(> .newsgrid)`).
- Light theme on this page: blue `#2563eb`, secondary text `#64748b`, lines `#e2e8f0`, cards white, text `#0f172a` (scoped to
  `.app[data-theme="light"] .newsgrid`). Midnight and emerald keep their own colours. The page background stays the site token `#f2f5fa`
  (one step from `#f1f5f9`), because it is shared with every page.
- Sizes: featured headline 26 px (24 px under 1280 px, 22 px on a phone), section headings 18 px, card headlines 16 px (15 px on a phone),
  text 14 px, details 12-13 px. The page title in the top bar is shared by all pages and was not changed.
- Movement (tokens of `MOTION_SYSTEM.md`, no library): colour and border on hover inside `@media (hover: hover)`, the existing press tint
  on cards and the existing press scale on buttons, chips change colour in 180 ms and keep their width, pictures fade in once loaded,
  skeletons after 150 ms, the details sheet is the existing `Modal`. "Reduce motion" switches all of it off (rule in `globals.css`).

## Class names

All new class names start with `news` (or `nevent`, `nbadge`) so they cannot reach other pages: `.eventline`, `.badge`, `.events` and
`.thumb` already belong to the Dashboard, the Economic calendar and the Academy.

## Known limits

- The TradingView widget scrolls inside its own frame (it cannot be made part of the page), shows English text, and takes several
  seconds to load; a line says "Loading top stories from TradingView…" until it does.
- With only two central-bank feeds, Gold, Forex and Crypto are usually hidden. More sources need permission from their publishers and an
  approved change of the news API.
- The Refresh button asks the server again, but the server keeps its answer for five minutes (unchanged behaviour of the API).
- Physical iPhone, iPad and Android: NOT TESTED (checked at 375, 768 and 1440 px in the browser pane only).
