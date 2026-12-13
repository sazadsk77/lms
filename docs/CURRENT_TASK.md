# Current Task — LMS v3

- **Task Identifier**: `P08-T01`–`P08-T20` (`VERIFIED`), `P04-T16` / `P05-T11` / `P06-T16` / `P07-T16` / `P08-T21` (`BLOCKED`)
- **Phase**: Phase 08 — Student, Teacher and Parent Management
- **Status**: `BLOCKED` (Implementation & automated tests verified; live backend verification requires non-production test accounts)

## Summary
- `/admin/students` and `/admin/teachers` implemented with onboarding, parent linking, details, reassignment (`PUT /student_manage.php`), 3-mode promotion (`POST /student_manage.php?action=promote`), bulk selection safety, and `Students` / `Teachers` navigation enabled.
- Automated checks passed: `format:check` (`0`), `typecheck` (`0`), `lint` (`0`), `test:coverage` (`52/52`, `72.31%` stmts / `74.65%` lines), `build` (`0`), `test:e2e` (`18/18` fail-closed), `npm audit` (`0` vulns).
- **Blockers**: `P04-T16`, `P05-T11`, `P06-T16`, `P07-T16`, `P08-T21` remain `BLOCKED` awaiting dedicated non-production test accounts / staging environment.

## Recovery Instructions
Start next session with the 10-step Mandatory Session Startup Protocol in `AGENTS.md`. Do not begin Phase 09 without explicit user authorization.
