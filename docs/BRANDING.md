# Branding: official logo and two-coloured name

Built 2026-12-23 from the owner's brief ("Option B, two-tone branding"). **On 3010 since 2026-12-23 02:29 and committed (owner asked).**
Only the round logo came with the brief. The picture of Option B was not attached, so the exact values of the written brief were used.

| Part | Rule |
|---|---|
| Name | `Dlowfinancial`, one word. "Dlow" and "financial" have their own colour (`lib/brand.ts`, `BRAND_PARTS`) |
| Light | `#0F172A` and `#00877F` |
| Dark (midnight, emerald) | `#F8FAFC` and `#2DD4BF` |
| Letters | Outfit 700, 22 px, spacing -0.5 px, line height 1.2. Only for the name; the rest of the site keeps Inter and Noto Sans Khmer |
| Logo | 36 x 36 px, on phones 32 x 32 px, 10 px beside the name, always on the left. Sign-in and register: 44 x 44 px on the navy part, 36 x 36 px on phones |
| Menu folded, and 761 to 1100 px | Only the logo, in the same place, above the icons |
| Small phones | Up to 345 px the name is 16 px. On the connected MT5 accounts page, where the account stands in the same bar: 16 px up to 404 px, only the logo up to 345 px |

Where: website frame `components/Brand.tsx` with `.brand` in `app/shell.css` (last case in `app/mt5.css`); sign-in, register, password and admin pages `lib/server/html.ts` (`.name`).
Other pages on a phone show the page name in the bar, as before.

Files:
- `docs/brand/dlowfinancial-logo-original.webp`: the owner's file, 1254 x 1254, unchanged. Its corners are already transparent.
- `public/brand/logo.webp` (144 px, 7 KB) and `icon-32.png`, `icon-192.png`, `apple-touch-icon.png` (180 px): the same picture, only smaller. Browser icon: `ICONS` in `lib/brand.ts`.
- `public/fonts/outfit-latin-700.woff2` (14 KB) from the npm package `@fontsource/outfit` 5.3.1, SIL OFL 1.1, licence beside it. Not a dependency of the project.

The logo is never a person's picture: those come only from `components/Avatar.tsx` and the database. A unit test guards it.
The sign-in and admin pages may now load pictures from this website itself (`img-src 'self'` in their Content-Security-Policy); before, they allowed none.
Tests: `tests/brand.unit.test.ts`, and "the logo and the two-coloured name" in `npm run test:ui`, and "public pages carry the website name" in `npm run test:api`. Pictures before and after: `screenshots/branding/` (before and after: 3010 as a guest; `10-my-account-own-photo.jpg`: a copy with an invented person).
