# Current Task — LMS v3

- **Task Identifier**: `P09-T01`–`P09-T18` (`VERIFIED`), `P04-T16` / `P05-T11` / `P06-T16` / `P07-T16` / `P08-T21` / `P09-T19` (`BLOCKED`)
- **Phase**: Phase 09 — Classes and Sections Management
- **Status**: `BLOCKED` (Implementation & automated tests verified; live backend verification requires non-production test accounts)

## Summary
- `/admin/classes` and `/admin/sections` implemented with class creation (`POST /onboard_class.php`), section creation (`POST /sections.php`), safe unused-section deletion (`DELETE /sections.php?section_id=...`), read-only details, and `Classes` / `Sections` navigation enabled.
- Automated checks passed: `format:check` (`0`), `typecheck` (`0`), `lint` (`0`), `test:coverage` (`56/56`), `build` (`0`), `test:e2e` (`19/19` fail-closed), `npm audit` (`0` vulns).
- **Blockers**: `P04-T16`, `P05-T11`, `P06-T16`, `P07-T16`, `P08-T21`, `P09-T19` remain `BLOCKED` awaiting dedicated non-production test accounts / staging environment.

## Recovery Instructions
Start next session with the 10-step Mandatory Session Startup Protocol in `AGENTS.md`. Do not begin Phase 10 without explicit user authorization.
