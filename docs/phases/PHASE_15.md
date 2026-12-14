# Phase 15 — Student Learning Portal

- **Phase ID**: `Phase 15`
- **Status**: `VERIFIED` (Implementation & automated tests verified; `P15-T27` live backend verification `BLOCKED` pending staging/test accounts)
- **Git Baseline**: `1ef3b79` (`main`, clean working tree)
- **Authoritative Spec**: `docs/api/openapi.json` (v3.0.0, 46 paths, 63 operations)

---

## 1. Student Operation-Permission & Access-Semantics Matrix

| Operation | Method & Path | `student` | Key Contract & Security Semantics |
| :--- | :--- | :--- | :--- |
| `auth.01` | `POST /api/auth/login.php` | `ALLOWED` | Unified login (`username`: Admission ID or mobile; `password`). Returns HS256 JWT + user profile. |
| `auth.02` | `GET /api/auth/verify_token.php` | `ALLOWED` | Validates active Bearer JWT. |
| `auth.04` | `GET /api/auth/me.php` | `ALLOWED` | Returns authenticated Student profile (`id`, `adm_id`, `school_id`, `class_id`, `section_id`, `name`, etc.). |
| `catalog.03` | `GET /index.php?action=student_login` | `ALLOWED` | Requires `stu_id` (authenticated student ID), optional `owner`. Returns implicit class folder, extra enrolled folders, `expanded_single_class` subject folders, and top-level videos. Never send credentials. |
| `catalog.02` | `GET /index.php?action=get_tree` | `CONDITIONAL` | Nested folder & video retrieval (`folder_id`). Must only be called after `ac.php` access validation succeeds. Draft videos excluded from Student UI. |
| `access.05` | `GET /ac.php` | `ALLOWED` | Validates Student folder access (`student_id`, `folder_id`). `200` allowed, `403` denied. Fails closed on error/malformed response. |
| `mcq.01` | `GET /mcqs.php` | `CONDITIONAL` | Student random 5-question non-repeating draw (`video_id`, `mode=quiz`, `limit=5`, `exclude_ids`). Never call admin bank mode; only after video authorization & published status check. |
| `timetable.01` | `GET /timetable.php` | `CONDITIONAL` | Read-only Student timetable (`school_id`). No class/section switching, no `available_teachers`, no mutations. |

---

## 2. Targeted Previous-Phase Safety Checkpoint (Phases 04, 10–14)

- **Auth & Session (Phase 04)**: Memory-only JWT (`tokenProvider`), `ProtectedRoute` fail-closed role guard (`student`), `logout()` clears `queryClient` and `clearAllQuizSessions()`.
- **Catalog & Videos (Phases 10–11)**: Cycle detection (`parseCatalogTreeResponse`), `validateSafeMediaUrl` rejecting deceptive YouTube hostnames, embedded credentials, and unsafe schemes (`javascript:`, `data:`, `file:`, `blob:`, `vbscript:`).
- **Access & Quizzes (Phases 12–13)**: `accessService.validateAccessGet` fails closed (`allowed: false`); `quizSessionStore` isolates `exclude_ids` and `pool_reset` by `userId` and `videoId`.
- **Timetable (Phase 14)**: `useStudentTimetableQuery` scopes to `role === 'student'`, `userId`, and `schoolId`; `evaluateTimetableCapabilities` denies all mutations and `available_teachers`. Phase 14 coverage decline (`68.83%` stmts / `71.89%` lines) and unresolved live-verification scenarios preserved in Phase 16 backlog.

---

## 3. Task Checklist

- `P15-T01`–`P15-T02`: Student API contract review, permission matrix, and safety checkpoint (`VERIFIED`)
- `P15-T03`–`P15-T05`: Student learning contracts (`studentLearning.ts`), service (`studentLearningService.ts`), hooks, identity normalization, capabilities, routes & navigation (`VERIFIED`)
- `P15-T06`–`P15-T11`: Student Dashboard, `student_login` content discovery, My Learning page, `ac.php` folder validation, Student Folder Explorer, and published-only video filtering (`VERIFIED`)
- `P15-T12`–`P15-T18`: Video Learning Page, `toYouTubeEmbedUrl` (`youtube-nocookie.com`), external HTTPS video playback, Student quiz authorization, 5-question non-repeating quiz, and local practice feedback (`VERIFIED`)
- `P15-T19`–`P15-T24`: Student Timetable (`/student/timetable`), Read-only Profile (`/student/profile`), centralized capabilities, cache/session isolation, responsive/accessible UI, and security handling (`VERIFIED`)
- `P15-T25`–`P15-T26`: Unit/integration tests (`90/90`) & fail-closed Playwright browser tests (`26/26`) (`VERIFIED`)
- `P15-T27`: Live backend verification (`BLOCKED` awaiting non-production Student test account)
