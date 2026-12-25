# Security report

State of the code on 2026-12-19, after the hybrid sync work. "Tested" means an automated test or a browser check ran. This is
the developer's own review. An independent review (Codex) is still PENDING.

## Read-only

- The connector has no code to open, change or close an order or to move money. A test fails if such a call appears.
- A session is accepted only when the login, server and account type are exactly as requested, trading is off, and the
  terminal's own journal says investor mode. Anything else is refused and the slot is emptied. This is checked again
  before and after every read. Tested with simulated accounts.
- The journal wording is not documented by MetaQuotes. If it differs at a broker, the sign-in is refused. It is not let in.
- A master password is refused, but the terminal on the VPS would hold trading rights for the moments before that. This is
  why the form asks for the investor password only. Delegated sign-in on the broker's own page: no documented way was found.

## Guests and the native chart (2026-12-20)

- Off by default. With it, only the market data ticket is open to guests. All personal data still needs a session. Tested: 401, or an empty account list.
- The market data server knows no member, login or balance, so it cannot send one. Tested on every message a guest gets.
- Symbols and timeframes are checked against fixed lists; a page has at most 1,500 candles; viewers, messages, pages, tickets and waiting connections are limited. Tested.
- `test` is tied to the site's configured address, not to a header. Do not turn on Tailscale Funnel with it: that would make a `*.ts.net` address public.
- The limits for one address trust the last address in `X-Forwarded-For`. Check this again for the proxy of a public site.

## MT5 passwords

- Sealed in the browser with a one-time key of one slot. The website relays the sealed text in memory and cannot open it.
- Not stored anywhere. A test searches the database, logs and slot folders for every password it used.
- A request that contains a plain password field is refused.

## Website accounts

| Protection | Detail |
|---|---|
| Passwords | scrypt (N 32768, r 8, p 3), 10 characters or more, easy ones refused |
| Sessions | random token, only its hash is stored, 7 days, HttpOnly and SameSite=Lax, Secure over HTTPS |
| Sign-out | removed on the server. Changing or resetting the password ends every session |
| Guessing | 5 tries for an address and 30 for an IP address in 15 minutes |
| Reset and confirm links | work once; 1 hour and 24 hours; only hashes are stored; opening a confirm link changes nothing by itself |
| Finding out who has an account | "Forgot password" always answers the same. Registration does say that an address is already used |
| Other sites | every write needs the same origin; return addresses cannot leave the site |
| Google login | Built 2026-12-25, off without `ATC_GOOGLE_CLIENT_ID`, not on 3010 yet. Token checked on the server, bound to one browser, used once; an existing account needs its password first; never for administrators. Dangers and answers: `GOOGLE_SIGN_IN.md` |
| Email | No provider is chosen. The owner confirms addresses and makes reset links with `scripts/account.mjs` |

## Profile pictures (2026-12-22)

| Protection | Detail |
|---|---|
| Whose picture | Only the person of the session. No request names a person; a page opened for another account is refused (409). Another person's photo answers 404 |
| Other sites | Every change needs the header `X-Angkor: account`, the same origin and a session |
| What is accepted | JPG, PNG, WebP. The first bytes, the stated type and the decoder must agree. SVG, GIF, HTML and programs are refused |
| Size | 5 MB, counted while it arrives; sides 64 to 10,000 pixels, at most 50 megapixels, checked before decoding |
| What is stored | Never the file itself: it is decoded and written again as 256 x 256 WebP. EXIF, GPS and anything behind the picture are gone |
| Where | In the row of the person in the database: no file name, no path, one photo at most, replaced in one step |
| How often | 60 changes and 20 photos in 10 minutes for each person (in memory, a restart clears it) |
| Showing it | `image/webp`, `nosniff`, a closed CSP, `private, no-cache`: after signing out it does not open any more |

All of these are tested (`tests/account.test.mjs`, `tests/avatars.unit.test.ts`).

## Separation between members

Every account, history and job is looked up with the signed-in member's id from the session, never from the request. Another
member's account id gets 404 for reading, refreshing, choosing, disconnecting and deleting. Tested.

## Connector channel

- The VPS calls the website; it opens no port. Every request is signed (HMAC-SHA256) over time, nonce and content. Old,
  repeated, altered and unsigned requests are refused. Tested.
- Late answers that belong to another session are dropped. Tested.
- **New secret:** stop the connector, put the same new value into `worker.secret` on both sides, start both. Open sessions end.
  Linked accounts stay, because account ids use their own key in `<database>.account-key`.

## Roles and the admin area (2026-12-20)

- Two roles, checked on the server for every page and again for every button: ADMIN and USER (`users.role`, stored as `admin` and `member`). A guest has no account.
- The role is given only on the owner's PC (`scripts/account.mjs admin`). No page or request can give it, also not a form with an extra `role` field. Tested.
- `/admin/login` uses the same accounts, hashes and limits as `/account/login`. The right password of a normal user opens no session there. Tested.
- An admin can disable, enable and sign out normal users, approve or remove demo MT5 numbers, end MT5 sessions and fetch the news. Other admins, the mode and real accounts are changed only on the PC.
- Email addresses are only on the Users page. No section shows a password, a full MT5 login, balance, P&L or deal. Error lists hold codes only. Tested.
- The role has no influence on real-money accounts. Tested.
- `approvals` file: written as a whole, then renamed. When it cannot be read nothing counts as approved and nothing overwrites it.

## Pilot and production mode

| Protection | Pilot | Production |
|---|---|---|
| MT5 number approved by the owner | always | real accounts under test only |
| Lirunex only, verified server, type reported by MT5 itself, investor password only | yes | yes |
| 8 tries per member in 15 minutes, 3 wrong passwords per MT5 login in an hour, 10 accounts, 2 open at once | yes | yes |
| 30 tries per network address in 15 minutes | no | yes |

In production anybody who registers can use a slot, and without a mail provider the email address is not confirmed. Decide on a mail provider before this mode is used with strangers.

## Known gaps

1. **Pages of the main site send no Content-Security-Policy or HSTS.** The account and admin pages do have a CSP. Needed
   before a public launch; the TradingView widget has to be allowed first.
2. **Limits are kept in memory** and restart with the website. The site must run as one process.
3. Behind a proxy, the client address comes from its header. Set this up and check it before a public launch.
4. Backups and the database are not encrypted on disk.
5. No two-step sign-in, also not for admins.
6. Real-money accounts are LOCKED on the pilot. Since 2026-12-20 (owner's request) the owner can open exactly one for a controlled test:
   `node scripts/mt5-pilot.mjs real test <account id> <server key> <login>`. This no longer waits for a matched demo report, because the test is
   itself the check. Opening real accounts to everyone still needs production mode, a matched real report and `--approved`.
7. `npm audit --omit=dev` reported 0 known vulnerabilities on 2026-12-20. No dependency was added.
