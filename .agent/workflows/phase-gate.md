# Workflow: Phase Completion Gate

Execute all steps before declaring any phase complete:

1. Verify every acceptance criterion in `docs/phases/PHASE_<NN>.md`.
2. Inspect all created/modified files (`git status`, `git diff`).
3. Run all relevant tests (unit, component, integration, E2E where applicable).
4. Run lint and TypeScript type checks when available.
5. Run a production build when applicable.
6. Record exact command results in `docs/TEST_REPORT.md` and `docs/DEVELOPMENT_LOG.md` (mark any unrun checks as unverified).
7. Document any known blockers or API gaps in `docs/API_GAP_REPORT.md` and `docs/HANDOVER.md`.
8. Update `docs/PROJECT_STATE.json`, `docs/SESSION_LOG.md`, `docs/CHANGELOG.md`, `docs/CURRENT_TASK.md`, and `docs/HANDOVER.md`.
9. Create a verified local Git checkpoint commit (`chore:` / `docs:` / `feat:`).
10. Present a concise phase completion report to the user and **STOP**—wait for explicit user authorization before starting the next phase.
