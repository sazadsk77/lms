# Current Task — LMS v3

- **Task Identifier**: `P06-T01`–`P06-T15` (`VERIFIED`), `P04-T16` / `P05-T11` / `P06-T16` (`BLOCKED`)
- **Phase**: Phase 06 — School Onboarding and Management
- **Status**: `BLOCKED` (Implementation & automated tests verified; live backend verification requires staging/test accounts)

## Summary
- `/superadmin/schools` implemented with onboarding, details, edit, admin password reset, shared content toggle, and school context refresh.
- Automated verification passed: `format:check` (`0`), `typecheck` (`0`), `lint` (`0`), `test:coverage` (`42/42`, `68.99%` stmts), `build` (`0`), `test:e2e` (`14/14` fail-closed), `npm audit` (`0` vulns).
- **Blockers**: `P04-T16`, `P05-T11`, and `P06-T16` remain `BLOCKED` awaiting dedicated staging/non-production test accounts.

## Recovery Instructions
Start next session with the 10-step Mandatory Session Startup Protocol in `AGENTS.md`. Do not begin Phase 07 without explicit user authorization.
