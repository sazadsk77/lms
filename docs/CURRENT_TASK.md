# Current Task — LMS v3

- **Task Identifier**: `P17-T01`–`P17-T16`, `P17-T18`–`P17-T24` (`VERIFIED`), `P04-T16`–`P17-T17` & `P17-T25` (`BLOCKED`)
- **Phase**: Phase 17 — Final Release Preparation, Production Build, Deployment & Handover
- **Status**: `BLOCKED` (Release candidate `1.0.0-rc.1` verified locally; stopped at Deployment Authorization Gate pending staging test accounts & explicit deployment approval)

## Summary
- Created `docs/DEPLOYMENT_GUIDE.md`, `docs/ROLLBACK_GUIDE.md`, `docs/user-guides/{SUPERADMIN,ADMIN,STUDENT}_GUIDE.md`, `docs/API_INTEGRATION_HANDOVER.md`, `docs/FINAL_HANDOVER.md`, `docs/phases/PHASE_17.md`, and local release candidate `release/lms-v3-1.0.0-rc.1/` (`SHA256SUMS.txt`: `b729b7b480ecc4dd829c7c206dffec1029bc38e7056191c6181adc65e94caa92`).
- Automated verification passed: `format:check` (`0`), `typecheck` (`0`), `lint` (`0`), `npx vitest run --coverage --testTimeout=15000` (`18/18` files, `96/96`, `68.68%` stmts / `71.72%` lines), `build` (`6.24s`, `1,031,269` bytes, largest chunk `316.81 kB`), `test:e2e` (`26/26` on `vite preview`, `41.6s`), `npm audit` (`0`).
- Implementation & release preparation: `18/18` (`100%`); fully verified phases (with live backend): `4/18`.

## Recovery Instructions
`BUG-003` Teacher Login Failure is resolved locally in `C:\Projects\lms` (`114/114` Vitest, `39/39` Playwright, `0` lint warnings, `0` audit vulns). Confirmed `POST /api/auth/login.php` and `teacher_login.php` accept registered Mobile Number only for teachers (`sct_id`/`sct_number` unsupported — `GAP-012`). Live backend verification (`P04-T16`–`P17-T17`), `GAP-009`–`GAP-012`, and permanent deployment (`P17-T25`) remain `BLOCKED`/`PAUSED`. Do not push without authorization.
