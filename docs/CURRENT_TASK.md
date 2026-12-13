# Current Task — LMS v3

- **Task Identifier**: `P04-T01`–`P04-T15` (`VERIFIED`), `P04-T16` (`BLOCKED`)
- **Phase**: Phase 04 — Unified Login and JWT Authentication
- **Status**: `BLOCKED` (Implementation & automated tests verified; live backend verification `P04-T16` requires dedicated test accounts)

## Summary
- Security preflight (`d9ddc95`): `0` vulnerabilities in `npm audit` and `npm audit --omit=dev`.
- Implementation & automated tests: `format:check` (`0`), `typecheck` (`0`), `lint` (`0`), `test:coverage` (`33/33`), `test:e2e` (`12/12`), `build` (`0`).
- **Blocker (`P04-T16`)**: Dedicated non-production test accounts (`Superadmin`, `admin`, `student`) or staging environment required to runtime-verify `POST /api/auth/login.php`, `GET /api/auth/verify_token.php`, and `GET /api/auth/me.php`.

## Recovery Instructions
Start next session with the 10-step Mandatory Session Startup Protocol in `AGENTS.md`. If dedicated test accounts are provided, execute Stage B of `docs/API_TEST_PLAN.md` (`P04-T16`) and mark Phase 04 `COMPLETED`. Do not begin Phase 05 without explicit user authorization.
