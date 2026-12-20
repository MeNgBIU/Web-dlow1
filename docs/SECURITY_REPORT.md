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
| Google login | NOT IMPLEMENTED: no provider is set up |
| Email | No provider is chosen. The owner confirms addresses and makes reset links with `scripts/account.mjs` |

## Separation between members

Every account, history and job is looked up with the signed-in member's id from the session, never from the request. Another
member's account id gets 404 for reading, refreshing, choosing, disconnecting and deleting. Tested.

## Connector channel

- The VPS calls the website; it opens no port. Every request is signed (HMAC-SHA256) over time, nonce and content. Old,
  repeated, altered and unsigned requests are refused. Tested.
- Late answers that belong to another session are dropped. Tested.
- **New secret:** stop the connector, put the same new value into `worker.secret` on both sides, start both. Open sessions end.
  Linked accounts stay, because account ids use their own key in `<database>.account-key`.

## Admin page

Only accounts marked as admin, or the configured owner. It shows shortened member ids, slots, jobs and server load. It shows
no email address, password, full login, balance or deal. Tested.

## Known gaps

1. **Pages of the main site send no Content-Security-Policy or HSTS.** The account and admin pages do have a CSP. Needed
   before a public launch; the TradingView widget has to be allowed first.
2. **Limits are kept in memory** and restart with the website. The site must run as one process.
3. Behind a proxy, the client address comes from its header. Set this up and check it before a public launch.
4. Backups and the database are not encrypted on disk.
5. No two-step sign-in, also not for admins.
6. Real-money accounts are LOCKED on the pilot (the owner's newest instruction, 2026-12-19). They need a demo account that matched its MT5
   report and then `node scripts/mt5-pilot.mjs real approve`. No member is named at the moment, so nobody sees real servers.
7. `npm audit --omit=dev` reported 0 known vulnerabilities on 2026-12-20. No dependency was added.
