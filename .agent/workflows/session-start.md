# Workflow: Session Start & Recovery

Run this workflow at the start of every session before making changes:

1. Read `AGENTS.md`.
2. Read `docs/PROJECT_STATE.json`.
3. Read `docs/CURRENT_TASK.md`.
4. Read `docs/HANDOVER.md`.
5. Read `docs/MASTER_ROADMAP.md`.
6. Read the active phase specification in `docs/phases/PHASE_<NN>.md`.
7. Run `git status` and `git log -n 10 --oneline`.
8. Compare documented state (`PROJECT_STATE.json`, `CURRENT_TASK.md`, `HANDOVER.md`) against actual files and `git status`.
9. If discrepancies or interrupted work exist:
   - Log the reconciliation findings in `docs/SESSION_LOG.md` (and `docs/ERROR_LOG.md` if work failed or broke).
   - Align `docs/CURRENT_TASK.md` and `docs/PROJECT_STATE.json` with reality.
10. Resume from the last verified checkpoint without duplicating already-verified work.
