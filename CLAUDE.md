@AGENTS.md

# Claude-specific notes

- The rules are in `AGENTS.md`, so Claude and Codex share one copy. Do not repeat them here.
- The owner's cross-account memory is `D:\CLAUDE_SHARED_MEMORY` (project slug `angkor-trading-website`). Follow its
  `CLAUDE.md`: check the project lock before writing, and update its status, tasks, changelog and handover files after
  each meaningful task.
- Start with `docs/PROJECT_HANDOVER.md` (whole project, one page) and `docs/NEXT_TASKS.md` (open work).
- Do not build or run `test:api` / `test:mt5` in this folder while port 3010 or 3105 is running: they serve from the same `.next`.
  Use a copy without `data/` and `.env.local`.
- The dev server is `atc-dev` (port 3000) in `.claude/launch.json`. The simulated MT5 preview is `atc-mt5-sim` (3105).
