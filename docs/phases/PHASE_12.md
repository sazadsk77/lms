# Phase 12 — Student Access and Enrollments

- **Phase**: Phase 12
- **Status**: `VERIFIED` (Implementation & automated verification; `P12-T26` live backend verification `BLOCKED`)
- **Authorization**: Authorized by user while `P04-T16`–`P11-T22` live backend verification blockers remain documented.
- **Completed**: `2026-12-13 23:57 +05:30`

## Operation-Permission & Access-Semantics Matrix (`docs/api/contracts/03-videos-and-access-control.md`)
| Operation | Superadmin | School Admin (`admin`) | Student | Semantics & Notes |
| :--- | :--- | :--- | :--- | :--- |
| `GET /index.php?action=list_students` | `CONDITIONAL` (`school_id`) | `ALLOWED` (own school) | `DENIED` | Directory for enrollment selection |
| `GET /index.php?action=list_enrollments` | `CONDITIONAL` (`school_id`) | `ALLOWED` (own school) | `DENIED` | Lists explicit folder enrollments |
| `POST /index.php?action=Student_access` | `CONDITIONAL` | `ALLOWED` (own school) | `DENIED` | Single-student `{ student_id, folder_id }` explicit grant |
| `GET /folder_access.php` | `CONDITIONAL` (`school_id`) | `ALLOWED` (own school) | `DENIED` | Student / folder access listing |
| `POST /folder_access.php` | `CONDITIONAL` | `ALLOWED` (own school) | `DENIED` | Single-student `{ student_id, folder_id }` assignment |
| `GET /ac.php` / `POST /ac.php` | `CONDITIONAL` | `CONDITIONAL` | `ALLOWED` | Fail-closed access validation (`200` allowed, `403` denied) |

- **Implicit Class Access vs Explicit Folder Enrollment**: Students receive implicit access to their assigned class folder upon onboarding (`POST /onboard_student.php`). Missing explicit rows in `list_enrollments` do not prove absence of implicit class access.
- **Assignment Scope**: Both `Student_access` and `folder_access.php` accept single-student `{ student_id, folder_id }` payloads; no bulk array assignment or revocation/deletion is supported by the API. Never call both operations for the same assignment.

## Tasks
| Task ID | Description | Status |
| :--- | :--- | :--- |
| `P12-T01`–`P12-T25` | Enrollment & access contracts/services, `/admin/enrollments`, `AssignAccessDialog`, `Student_access` / `folder_access.php`, fail-closed `ac.php` service, `FolderExplorer` & `StudentManagementPage` integration, unit & Playwright E2E tests | `VERIFIED` |
| `P12-T26` | Live backend verification (requires non-production Admin & Student test accounts) | `BLOCKED` |
