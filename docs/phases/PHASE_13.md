# Phase 13 — MCQs and Quizzes

- **Phase**: Phase 13
- **Status**: `VERIFIED` (Implementation & automated verification; `P13-T25` live backend verification `BLOCKED`)
- **Authorization**: Authorized by user while `P04-T16`–`P12-T26` live backend verification blockers remain documented.
- **Completed**: `2026-12-14 00:12 +05:30`

## Operation-Permission & Assessment-Semantics Matrix (`docs/api/contracts/04-mcqs-and-quizzes.md`)
| Operation | Superadmin | School Admin (`admin`) | Teacher | Student | Semantics & Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET /mcqs.php` (bank) | `ALLOWED` (Master Library) | `ALLOWED` (own school) | `ALLOWED` | `DENIED` | Returns full bank with `correct_option` (`A`–`D`) |
| `GET /mcqs.php?mode=quiz` | `CONDITIONAL` (preview) | `CONDITIONAL` (preview) | `CONDITIONAL` | `ALLOWED` (published only) | Up to `limit` (5) random non-repeating MCQs; `exclude_ids`, `pool_reset` |
| `POST /mcqs.php` | `ALLOWED` (Master Library) | `ALLOWED` (own school) | `ALLOWED` | `DENIED` | Auto-publishes draft video (`201`) |
| `PUT /mcqs.php` | `ALLOWED` (Master Library) | `ALLOWED` (own school) | `ALLOWED` | `DENIED` | Updates `question`, options, `correct_option`, `explanation` |
| `DELETE /mcqs.php?mcq_id=...` | `ALLOWED` (Master Library) | `ALLOWED` (own school) | `CONDITIONAL` | `DENIED` | Single MCQ delete; syncs `video_status` (`draft` if 0 remain) |
| `POST /mcqs.php?action=delete_video_mcqs` | `ALLOWED` (Master Library) | `ALLOWED` (own school) | `DENIED` | `DENIED` | Bulk/all MCQ delete for `video_id`; syncs `video_status` |

## Phase 12 Safety Checkpoint (`P13-T02`)
- Verified `access.ts` / `accessService.ts` fail closed (`allowed: false`) on malformed, denied, 403, or network errors.
- Verified `AdminEnrollmentsPage` & `AssignAccessDialog` isolate school scope and prevent duplicate submissions.

## Tasks
| Task ID | Description | Status |
| :--- | :--- | :--- |
| `P13-T01`–`P13-T24` | MCQ contracts/services, conservative normalization, `VideoMcqManagerDialog`, `McqFormDialog`, single & bulk deletion, video publication lifecycle sync, `getRandomQuiz` & `quizSessionStore` (`exclude_ids`/`pool_reset` + logout cleanup), reusable `QuizRunner`, `FolderExplorer` integration, unit & Playwright E2E tests | `VERIFIED` |
| `P13-T25` | Live backend verification (requires non-production Superadmin, Admin & Student accounts) | `BLOCKED` |
