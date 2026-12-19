# Handover

Start here. Newest entry first. Keep entries short; details belong in the other documents.

## 2026-12-19: Phase 00 audit

- **Done:** read-only audit, all existing checks run on a copy, browser check, these documents.
- **Application code changed:** none.
- **State:** the checks pass. Four bugs are confirmed and not fixed (`PROJECT_STATUS.md`).
- **Not tested:** real MT5 accounts, MetaApi, VPS installation, HTTPS deployment, touch input, uploading through the
  browser, individual drawing tools.
- **Waiting for:** the owner's approval of the audit and of Phase 01 (`NEXT_STEPS.md`).

## Start a session

1. Check `D:\CLAUDE_SHARED_MEMORY\LOCKS\angkor-trading-website.lock` (owner's PC). If another session holds it, ask.
2. Run `npm run typecheck` and `npm test` to confirm the starting point.
3. Run the site with `npm run dev` at `http://localhost:3000`. It uses the real `data/` folder.

## Codex review prompt (template)

```
You are the independent reviewer for this repository. Do not edit files.
Read AGENTS.md, docs/HANDOVER.md and docs/ARCHITECTURE.md first.

Approved scope: <what the owner approved>
Files changed: <list>
Checks already run: <commands and real results>

Look for: wrong behaviour, security problems, data loss, broken existing features, work outside the approved scope,
and claims in the docs that the code does not support.
For each finding give: severity, file and line, how to reproduce it, and the suggested fix.
Mark what you ran and what you only read. If you find nothing, say so.
```
