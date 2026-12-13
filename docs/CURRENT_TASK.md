# Current Task — LMS v3

- **Task Identifier**: `P13-T01`–`P13-T24` (`VERIFIED`), `P04-T16`–`P13-T25` (`BLOCKED`)
- **Phase**: Phase 13 — MCQs and Quizzes
- **Status**: `BLOCKED` (Implementation & automated tests verified; live backend verification requires non-production test accounts)

## Summary
- MCQ CRUD (`GET/POST/PUT/DELETE /mcqs.php`, `POST /mcqs.php?action=delete_video_mcqs`) integrated into `FolderExplorer` via `VideoMcqManagerDialog` and `McqFormDialog`, alongside reusable `getRandomQuiz`, `quizSessionStore` (`exclude_ids`/`pool_reset` + logout cleanup), and `QuizRunner`.
- Automated checks passed: `format:check` (`0`), `typecheck` (`0`), `lint` (`0`), `npx vitest run --coverage --testTimeout=15000` (`72/72`, `71.64%` stmts / `74.78%` lines), `build` (`0`), `test:e2e` (`24/24` fail-closed), `npm audit` (`0` vulns).
- **Blockers**: `P04-T16`–`P13-T25` remain `BLOCKED` awaiting dedicated non-production test accounts / staging environment.

## Recovery Instructions
Start next session with the 10-step Mandatory Session Startup Protocol in `AGENTS.md`. Do not begin Phase 14 without explicit user authorization.
