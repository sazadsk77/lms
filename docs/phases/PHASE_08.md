# Phase 08 — Student, Teacher and Parent Management

- **Phase**: Phase 08
- **Status**: `VERIFIED` (Implementation & automated verification; `P08-T21` live backend verification `BLOCKED`)
- **Authorization**: Authorized by user while `P04-T16`, `P05-T11`, `P06-T16`, and `P07-T16` live backend verification blockers remain documented.
- **Completed**: `2026-12-13 23:03 +05:30`

## Scope & Strict Boundaries
- Implemented `/admin/students` and `/admin/teachers` using only the documented operations in `docs/api/contracts/07-students-teachers-and-parents.md`:
  - `GET /onboard_student.php`, `POST /onboard_student.php` (canonical; `Student_onbaording.php` compatibility alias preserved in `endpoints.ts`, never double-submitted)
  - `GET /onboard_teacher.php`, `POST /onboard_teacher.php`
  - `GET /parent_api.php` (typed contract preserved; NOT called from School Admin portal)
  - `GET /student_manage.php`, `PUT /student_manage.php`, `POST /student_manage.php?action=promote`
- No class/section creation (Phase 09), no unsupported student/teacher deletion, no standalone Parent/Teacher portals, no document/video uploads.

## Tasks
| Task ID | Description | Status |
| :--- | :--- | :--- |
| `P08-T01`–`P08-T20` | Contracts, services, Student & Teacher Management pages, parent linking, details, reassignment, 3-mode promotion, bulk selection safety, nav/routes, unit & E2E tests | `VERIFIED` |
| `P08-T21` | Live backend verification (requires non-production Admin test account / staging environment) | `BLOCKED` |
