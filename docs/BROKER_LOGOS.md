# Broker logos

Small local copies (96 × 96 px WebP, 1 to 3 KB each) in `public/brokers/<broker id>-icon.webp`. No page loads a logo from
another site. A broker without a logo, or a file that cannot load, shows the broker's initials.

| Broker | Source, taken on 2026-12-19 |
|---|---|
| Exness | App icon of "Exness Trade", App Store, seller Exness Global Limited |
| IC Markets | App icon of "IC Markets", App Store, seller Raw Trading Ltd |
| XM | App icon of "XM App", App Store, seller Trading Point Holdings Ltd |
| CXM | App icon of "CXM Hub", App Store, seller CXM Direct LLC |
| Pepperstone | App icon of "Pepperstone", App Store, seller Pepperstone Financial Pty Ltd |
| FP Markets | App icon of "FP Markets", App Store, seller First Prudential Markets Pty Ltd |
| Lirunex | Website icon of lirunex.com |

The images were only made smaller. The older wordmark `public/brokers/lirunex.webp` is unchanged.

**Permission: NOT CONFIRMED.** These are the brokers' own marks, used only to show which broker a server belongs to. No broker
has given written permission. Before a public launch, the owner should check each broker's brand rules or affiliate terms.

To add a broker: put its icon in `public/brokers/`, add it in `lib/mt5Brokers.ts` and in the `broker_registry` table (a new
database migration). Server names are never added there; they come from the connector's settings on the VPS.

Since 2026-12-20 only Lirunex takes new accounts (`OPEN_BROKERS` in `lib/mt5Brokers.ts`). The other logos are used only for accounts linked earlier.
