# Sign in with Google (2026-12-25)

The button "Continue with Google" on `/account/login` and `/account/register`, with the official Google Identity Services in a popup window. It leads to the same accounts, sessions and roles as an email and a password.
**State: built and tested on a copy with a SIMULATED Google. On 3010 since 2026-12-25 20:45 (owner asked), committed `ad080d4`, not pushed. A sign-in with a real Google account: PENDING (owner).**

Since the phone design of 2026-12-25 (`AUTH_REDESIGN_REPORT.md`, "Phones"; on 3010 since 21:48) the button is white in every theme (`theme: "outline"`).

## What a person sees

| Who | What happens |
|---|---|
| New here | A new account with the name, address and picture from Google, always as a normal user, and signed in |
| Came with Google before | Signed in to the same account, with everything in it. Changes of name, address or picture at Google change nothing here |
| Has an account with a password and the same address | Nobody is signed in yet. A page asks once for the password of that account ("Connect your Google account", 10 minutes). After that Google and the password both work |
| Administrator | Refused: "This account can only sign in with its email and password." A Google account alone must never be enough to manage the website |
| Google does not answer or is blocked | A message in the place of the button after 10 seconds at most. The form with email and password works as before |
| The browser has no scripts | No button. The form works as before |

An account made with Google has no password. My account says so. "Forgot password" gives it a first one; without a mail provider the owner does it with `reset-link`.

## What is where

| Part | File |
|---|---|
| Is this token real, for this website and this browser? Google's keys, the picture | `lib/server/google.ts` |
| Whose account is it: new, known, ask for the password, refuse | `lib/server/accounts.ts`, last part |
| Button, messages, page that asks for the password, script | `lib/server/authPages.ts` |
| Content-Security-Policy of the pages with the button | `lib/server/html.ts` |
| Addresses `/account/google`, `/account/google/connect` | `app/account/[...view]/route.ts` |
| Tables `user_google`, `google_requests` | `lib/server/db.ts`, migration 10 (two new tables, nothing else is touched) |
| Notes in My account; the owner's pages | `components/MyAccount.tsx`, `lib/server/admin.ts` |
| Simulated Google for the tests | `tests/google-fixture.ts`. The website itself has no test switch |

No new package, no Firebase, no client secret, no access to anything at Google (only `openid`, `email`, `profile`).

## Settings and commands

`ATC_GOOGLE_CLIENT_ID` turns it on, together with `ATC_ACCOUNTS=1`. Empty means off: no button and no address of Google in the page. The client ID is public. `scripts/mt5-pilot.mjs` sets it for 3010.

```
node scripts/mt5-pilot.mjs google               on or off?
node scripts/mt5-pilot.mjs google off           takes the button away after the next start; "google on" brings it back
node scripts/mt5-pilot.mjs account google-off <who>   forgets which Google account belongs to somebody, and signs them out
```

## Security

| Danger | Answer |
|---|---|
| A made-up or changed token | Checked on the server with Google's public keys (RS256 only, never the method the token names), then issuer, client ID, expiry and time of issue |
| A token of another browser, page or website; a token used twice | The page carries the hash of a random value that only this browser has in a cookie no script can read (60 minutes). Google signs that hash. Each one works once |
| A form sent from another website | The same check of the origin as every other form here |
| Believing the browser | Only the token is read. A name, address, role or id sent beside it is ignored |
| Taking over an account through its address | Google's `sub` recognises a person, never the address. An existing account needs its password first, with the same limits as signing in (5 for an address in 15 minutes) |
| Somebody registered another person's address first | The real person is not led into that account. A letter gives them a new password and ends the other sessions |
| An address that belonged to somebody else before | Only `@gmail.com` and company accounts of Google count as confirmed. Others get our own letter. A new password through a letter also ends the Google connection of any address that is not `@gmail.com` |
| Becoming an administrator | Google never opens or connects one. An account that is made administrator is signed out everywhere if it has Google |
| Letting something out | No token, key name or `sub` in a log, letter or message; tested. The list of refused sign-ins has only a short reason |
| Google's script in the page | Allowed on these two pages only, and only from `accounts.google.com/gsi/`. It is not on the page that asks for the password |
| The picture | Only from `lh3` to `lh6.googleusercontent.com`, 1 MB, no forwarding, then cleaned like an uploaded photo |

What this changes for visitors: opening the sign-in or register page now contacts Google, because the button comes from there.

## Language of the button

The words come from the address of Google's script (`gsi/client?hl=en` or `hl=km`), not from `locale` alone; without `hl` Google chooses by browser or Google account. So the page asks for the script in its own language, and again when the
language is changed. If Google cannot be reached then, the button that is there stays. Google writes a warning ("initialize() is called multiple times") in the console after a change; the last one counts.

## Limits

- `first.last@gmail.com` and `firstlast@gmail.com` are one mailbox at Google but two addresses here. Somebody who registered with one spelling and comes with the other gets a second account.
- My account has no button to connect or disconnect Google. Connecting happens at the sign-in page, disconnecting is the owner's command.
- The used-once list and the limits are in memory. A restart clears them; the cookie of the browser is still needed.
- `next.config.ts` sets `Referrer-Policy` and `X-Frame-Options` for every page and so replaces the stricter ones of these pages. It was like this before. `frame-ancestors 'none'` still protects them.

## Tests

On a copy without the data and `.env.local` of the project, with invented people, temporary databases and a key made for the test (SIMULATED).

| Command | Result |
|---|---|
| `npm run typecheck` (project folder), `next build` (copy) | PASS |
| `npm test` | 288/288 (9 new: token rules, and the owner's on/off command) |
| `npm run test:google` (new): the website with a simulated Google | 16/16 |
| `npm run test:google-ui` (new): both pages, the password question and My account in Chrome | 8/8 |
| `npm run test:auth-ui`, `npm run test:api` | 11/11, 50/50 |
| `npm run test:ui` | 29/29 |
| `test:account-ui`, `test:accounts-ui`, `test:pnl-ui`, `test:brokers-ui` | 20/20, 15/15, 9/9, 12/12 |
| `test:academy-ui` | 11 passed, 1 skipped (the pictures) |
| `npm run test:mt5` | 29 + 27/27 (SIMULATED) |
| `test:market-ui`, only the seven tests around accounts and guests | 7/7 (FIXTURE) |

NOT RUN: the other tests of `test:market-ui`, and `test:desk-ui`, `test:indicators-ui`, `test:chart`, `test:econ-ui`, `test:market` (nothing they cover was changed).
Every row was run on the final code. The last change of the program (a new password ends a Google connection that is not Gmail) has a test that fails without it.

| Requirement | Result |
|---|---|
| New registration, returning person, connecting an existing account | PASS (SIMULATED) |
| Wrong signature, method, issuer, client ID, expired, too early, other browser, used twice | PASS (SIMULATED) |
| Same address twice, two answers at one moment, no takeover | PASS (SIMULATED) |
| Administrators protected | PASS (SIMULATED) |
| Signing out, sessions in several browsers, after a restart of the website | PASS (SIMULATED) |
| Google away, popup closed, no scripts, switched off | PASS (SIMULATED) |
| English and Khmer; three themes; 320 to 1920 px; nothing cut off from 650 px height | PASS (headless Chrome) |
| The real button of Google with the real client ID, both languages and three themes, no error of the page rules | PASS (headless Chrome, nobody signed in) |
| Google's own window for `http://localhost:3010` and `http://127.0.0.1:3010` | Accepted: "Sign in to continue to Dlowfinancial" |
| The same for an address that is not entered (`http://localhost:3999`) | Refused with `origin_mismatch`, so the line above means something |
| Signing in with a real Google account | PENDING (owner) |
| The private Tailscale address | NOT TESTED. Refused until the owner enters it (below) |
| Physical phones, Safari, Firefox, browsers inside Telegram and Facebook | NOT TESTED. Google itself refuses many browsers inside apps |

Pictures: `screenshots/google-sign-in/`. Those named `simulated-…` have the simulated Google and invented people; the others have the real button and nobody signed in. The state before: `screenshots/auth-redesign/after-*.jpg`.

## Steps of the owner in Google Cloud

Khmer: `OWNER_GUIDE-KH.md`, part 6. Sign in at Google yourself; nobody else needs your password.

**A. Enter the address for phones (needed, otherwise the button works only on this PC)**

1. Open `https://console.cloud.google.com/auth/clients` and choose the project of the website at the top.
2. Click the name of the client of type "Web application" whose ID starts with `515492160849`.
3. Under "Authorized JavaScript origins" there should be `http://localhost`, `http://localhost:3010` and `http://127.0.0.1:3010`.
4. Click "Add URI" and enter the address your phone uses for the website, only up to `.ts.net`, with `https://` and without a `/` at the end: `https://<pc-name>.<tailnet>.ts.net`.
5. Leave "Authorized redirect URIs" empty. The popup does not need one.
6. Click "Save". It can take from 5 minutes to a few hours.

**B. What people see in Google's window**

1. Open `https://console.cloud.google.com/auth/branding`. "App name" is `Dlowfinancial`. Check "User support email" and the contact address below.
2. Open `https://console.cloud.google.com/auth/audience`. "User type" should be "External".
3. "Testing" is fine while you try it. When everybody may use it, click "Publish app" and "Confirm". This website only asks for name, address and picture, so Google needs no review of its access.
4. For a public website Google also wants the address of the home page and of a privacy policy. There is no privacy policy page yet: PENDING, before a public launch.
5. "Data access" stays empty, or has only `openid`, `email` and `profile`.

**C. Remove the client secret that was seen**

The website does not use any client secret, so nothing here stops working.

1. Open the same client as in A. On the right is "Client secrets".
2. Is there only one? Click "Add secret" first. Do not copy the new one anywhere.
3. At the old one click "Disable", and confirm.
4. Look at the website: the button still works. Then click the bin beside the old one and confirm. This cannot be undone.
5. Never put a client secret into a chat, a picture or a file of this project.

**D. Try it, after it is on 3010**

1. Sign out. Open the sign-in page, click "Continue with Google" and choose an account. An administrator's address is refused on purpose: use another one.
2. Look at My account: name, address, picture, "You sign in with Google".
3. Sign out and in again: the same account.
4. With an address that already has a password here: the page asks for that password once.
5. The same on the phone, after A.

## Putting it on 3010 (only when the owner says so)

1. Backup with `ATC_DB_FILE` and `ATC_MT5_PILOTS_FILE` set to the files in `data/mt5-pilot/`.
2. Build outside of the folder, exchange `.next`, start only 3010 again. The database goes from version 9 to 10: two empty tables.
3. Way back: the earlier `.next`. It runs on a database of version 10 and does not know Google. People who came only with Google then need a `reset-link`.
