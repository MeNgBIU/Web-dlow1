<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:angkor-project-rules (hand-written; keep outside the generated blocks above) -->

# Dlowfinancial website (formerly Angkor Trading Community): rules for every AI agent

Read in this order: `docs/HANDOVER.md`, `docs/PROJECT_STATUS.md`, `docs/NEXT_STEPS.md`. Use
`docs/PROJECT_CONTEXT.md` and `docs/ARCHITECTURE.md` as reference. Commands and settings are in `README.md`.
Check the real files before trusting any note.

## Hard rules

- Do not rewrite the app, create a second project, delete files or features, or overwrite working code.
- Do not change the UI design without the owner's approval.
- No fake data. Simulated data is always labelled Demo or Simulated.
- No trade execution anywhere. MT5 access is read-only.
- Never print, log or commit a password, token, key or `.env.local` value. Say where a secret lives, not what it is.
- The public name is exactly `Dlowfinancial` (`lib/brand.ts`). Do not rename internal identifiers.
- Keep the Lirunex referral URL exactly as it is in `README.md`. It is set only in `lib/brokers.ts`.
- Do not publish `tools/mt5-bridge-local/`, and do not change `public/Angkor-MT5-Bridge.zip`.
- Do not commit, push, deploy, or turn on a paid service without the owner's approval.
- Ask before adding a dependency. Stay on TypeScript 5 unless the owner approves 7.
- Never write "done", "PASS" or "verified" for something that was not run. Use NOT TESTED, BLOCKED or PENDING.

## Two-agent workflow

Claude is the primary developer. Codex is the independent reviewer and does not edit code unless the owner asks.

1. Review the current state.
2. Write a short plan and wait for the owner's approval.
3. Implement only the approved scope.
4. Run the checks listed below.
5. Document the modified files in `docs/HANDOVER.md`.
6. Write a Codex review prompt (template in `docs/HANDOVER.md`).
7. Fix the findings that are confirmed. Record rejected findings with the reason.
8. Update `docs/PROJECT_STATUS.md`, `docs/NEXT_STEPS.md` and `docs/DEVELOPMENT_HISTORY.md`.

Only one agent writes to the project at a time.

## Checks before saying a change works

`npm run typecheck`, `npm test`, `npm run build`, `npm run test:api`, `npm run test:mt5`, `npm run test:ui`, then look at the changed
screens in a browser. Tests use temporary databases. Never point them at `data/`.

<!-- END:angkor-project-rules -->
