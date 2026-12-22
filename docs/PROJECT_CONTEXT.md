# Project context

Durable facts about what this project is and why. Current state is in `PROJECT_STATUS.md`.

## Purpose

The Dlowfinancial website (until 2026-12-20: Angkor Trading Community) is a bilingual (Khmer and English) site for a Forex learning community. It offers
charts, video lessons, market news with an economic calendar, a P&L calendar, a read-only MT5 connection and a broker
referral page. It is a local rebuild of the owner's earlier hosted site (the "reference"), extended with a real backend.

## Owner's specifications

They are in the project root. A later file wins where two conflict.

| File | Covers |
|---|---|
| `Angkor_Trading_V4_Master_Prompt.txt` | The original rebuild: same UI, colours and fonts as the reference |
| `Angkor_Trading_Phase_02_Claude_Code.txt` | Real data: chart sources, lessons, economic calendar, broker connection |
| `Angkor_MT5_MultiBroker_VPS_Claude_Code.txt` | Self-hosted MT5. Replaces MetaApi as the first choice for the P&L calendar |

## Decisions already made

- The reference site is never changed or deployed from here. `reference/` holds its downloaded assets and is not served.
- The public chart is TradingView's official widget. Its prices are not read, copied or mixed with other data.
- Economic data comes only from official sources (Federal Reserve, BEA, BLS). Forex Factory is a link only, because
  there is no permission to use its data. Forecast stays "—" because there is no licensed source.
- `bls.gov` refuses unidentified automated clients. Set `ATC_BLS_CONTACT` or import `bls.ics`. Do not use a fake user agent.
- A lesson is an uploaded MP4 file or, since 2026-12-22 (owner's Academy brief), a YouTube video: administrators only, only the video id is stored. Other links are refused.
- MetaApi is paid and is off. The self-hosted connector never falls back to it.
- Investor passwords are encrypted in the browser for the connector. The website cannot read them and stores none.
- "Sign in with ChatGPT" worked only on the reference host. This build has a LOCAL TEST MODE sign-in and invited pilot codes.

## Words used in the code

| Word | Meaning |
|---|---|
| Bridge | The original Windows program on the member's own PC, `127.0.0.1:18741` |
| Connector | `mt5-connector/`, the Python program for the owner's Windows VPS |
| Relay | `/api/mt5-relay`, which the connector polls. The VPS opens no inbound port for it |
| Pilot | An invited member with an access code. Only the code's hash is stored |
| Owner | The user whose id is `ATC_OWNER_ID`, or `local-owner` in local test mode |
