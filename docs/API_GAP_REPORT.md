# API Gap Report — LMS v3

> **Audit Status**: `PHASE_01_OPENAPI_AUDITED_SCOPE_REVISED` (`2026-12-13`)
>
> **Scope Decision (`DEC-007`)**: All missing backend capabilities below remain **`DEFERRED`** and **`NOT_RESOLVED`** (see [DEFERRED_FEATURES.md](./DEFERRED_FEATURES.md)). Current frontend development strictly uses the `63` existing documented operations in [docs/api/openapi.json](./api/openapi.json) and will NOT build placeholder UIs or simulated endpoints for deferred items.

## 1. Known Pre-Audit Risks (Historical Baseline from Phase 00 — Preserved)
| ID | Requirement Area | Risk / Concern | Verification Needed in Phase 01 | Status |
| :--- | :--- | :--- | :--- | :--- |
| `GAP-PRE-01` | Direct binary file uploads (videos, PDFs, Office docs, images, audio, text, code, ZIPs) | Directive notes direct binary uploads are not confirmed in the supplied summary | Inspect `openapi.json` for `multipart/form-data`, upload endpoints, max file size, and storage URLs | `CONFIRMED_MISSING` (See `GAP-001`) |
| `GAP-PRE-02` | General document & resource management (rename, move, preview metadata, permitted downloads) | Directive notes general document management is unconfirmed | Inspect `openapi.json` for document CRUD, folder move/rename, MIME/preview metadata, and download endpoints | `CONFIRMED_MISSING` (See `GAP-002`) |
| `GAP-PRE-03` | Student profile management | Directive specifies "where supported" | Inspect `openapi.json` for profile read/update endpoints for Student role | `CONFIRMED_PARTIAL` (See `GAP-003`) |
| `GAP-PRE-04` | Platform-wide & school analytics | Directive specifies "where supported by the API" | Inspect `openapi.json` for dashboard/aggregation endpoints vs client-computed metrics | `CONFIRMED_MISSING` (See `GAP-004`) |
| `GAP-PRE-05` | Superadmin school context switching / authorized impersonation | Requires explicit backend support via header, query param, or token exchange | Inspect `openapi.json` for impersonation or school-context switching endpoints/parameters | `PARTIALLY_SUPPORTED` (See `GAP-005`) |

---

## 2. Confirmed Phase 01 Gaps & Findings

### `GAP-001` — Direct Binary Video & Media Uploads (`GAP-PRE-01`)
- **Affected Feature**: Direct video file uploads, thumbnail binary uploads, upload progress, HTTP `Range` streaming for uploaded videos.
- **Supporting Evidence**: `docs/api/openapi.json` contains **0** `multipart/form-data` operations. `POST /index.php?action=add_video` and `PUT /index.php?action=update_video` accept `application/json` with string `video_url` and `thumbnail_url` only.
- **Severity**: `HIGH`
- **Current Backend Capability**: Registers YouTube and external `video_url` links (`application/json`).
- **Missing Functionality**: Binary upload endpoint, file size/MIME validation, private storage, and authorized HTTP `206` Range streaming.
- **Proposed Resolution**: Implement `POST /api/resources/upload.php` and `GET /api/resources/stream.php` per `docs/BACKEND_EXTENSION_PROPOSAL.md` (`NOT IMPLEMENTED`). In frontend Phase 10, support YouTube and external video URLs natively and clearly gate direct file upload UI behind backend availability.
- **Affected Phases**: Phase 10, Phase 11, Phase 15.
- **Frontend Can Continue?**: Yes (for YouTube/external video URLs). Direct binary upload requires backend developer assistance.

### `GAP-002` — General Document & Multimedia Resource Management (`GAP-PRE-02`)
- **Affected Feature**: PDF, Word, PowerPoint, Excel, Image, Audio, Text, Code, ZIP archives, and external educational link management, previews, and permitted downloads.
- **Supporting Evidence**: `docs/api/openapi.json` has no document/resource endpoints. Using `POST /index.php?action=add_video` for documents would violate the video draft/MCQ auto-publish lifecycle.
- **Severity**: `CRITICAL`
- **Current Backend Capability**: Folder hierarchy (`index.php`) and URL-based video lectures (`add_video`) only.
- **Missing Functionality**: Dedicated resource table, upload/link/list/rename/move/delete/download endpoints, MIME/size validation, school-isolated download authorization.
- **Proposed Resolution**: Implement the `resources` endpoints specified in `docs/BACKEND_EXTENSION_PROPOSAL.md` (`NOT IMPLEMENTED`).
- **Affected Phases**: Phase 11, Phase 15.
- **Frontend Can Continue?**: Phase 11 UI can only be built as a gated/placeholder or deferred module until backend endpoints are implemented; backend developer assistance is required.

### `GAP-003` — Self-Service Student Profile Updates (`GAP-PRE-03`)
- **Affected Feature**: Student profile editing.
- **Supporting Evidence**: `GET /api/auth/me.php` is read-only; no `PUT`/`PATCH` profile endpoint exists in `Authentication` or `Students, Teachers & Parents`. Only School Admin can update student details via `PUT /student_manage.php`.
- **Severity**: `MEDIUM`
- **Current Backend Capability**: Read-only profile via `GET /api/auth/me.php`.
- **Missing Functionality**: Self-service student profile/password update endpoint.
- **Proposed Resolution**: Render `/student/profile` as a clean read-only profile view (matching directive: "where supported").
- **Affected Phases**: Phase 15.
- **Frontend Can Continue?**: Yes (read-only profile).

### `GAP-004` — Dedicated Analytics & Aggregation Endpoints (`GAP-PRE-04`)
- **Affected Feature**: Superadmin platform dashboard charts, School Admin dashboard KPIs, Student progress analytics.
- **Supporting Evidence**: `docs/api/openapi.json` has no `/analytics` or `/dashboard` endpoints.
- **Severity**: `LOW`
- **Current Backend Capability**: List endpoints (`school_onboard.php`, `onboard_class.php`, `list_students`, `onboard_teacher.php`, `list_delete_requests`, `list_enrollments`).
- **Missing Functionality**: Pre-aggregated time-series/engagement analytics.
- **Proposed Resolution**: Compute honest summary KPIs and charts from existing list endpoints in Phases 05, 07, and 16 without fabricating time-series data.
- **Affected Phases**: Phase 05, Phase 07, Phase 15, Phase 16.
- **Frontend Can Continue?**: Yes.

### `GAP-005` — Superadmin School Context Switching & Impersonation Scope (`GAP-PRE-05`)
- **Affected Feature**: Superadmin operating inside a specific school context across all School Admin workflows.
- **Supporting Evidence**: `info.description` documents `?school_id=...` impersonation for Superadmin, and most catalog/class/section/timetable endpoints accept `school_id`. However, `student_manage.php` (`GET`, `PUT`, `promote`, `reassign`) explicitly states `Admin Only` / `School Admin only` (`403`).
- **Severity**: `MEDIUM`
- **Current Backend Capability**: `school_id` query/body scoping on most endpoints; `student_manage.php` restricted to `admin`.
- **Missing Functionality**: Dedicated impersonation token exchange or Superadmin access to `student_manage.php`.
- **Proposed Resolution**: Implement `?school_id=` context switching for all Superadmin-supported endpoints and clearly indicate/handle `403` on `Admin Only` endpoints.
- **Affected Phases**: Phase 06, Phase 08.
- **Frontend Can Continue?**: Yes.

### `GAP-006` — Unspecified Response JSON Schemas & Missing `operationId`s in OpenAPI
- **Affected Feature**: TypeScript type generation and Zod response validation across all endpoints.
- **Supporting Evidence**: Only `ErrorResponse`, `LoginRequest`, and `LoginSuccessResponse` are defined in `components.schemas`; most operations have `schema=null` on responses and omit `operationId`. Also `ErrorResponse` defines both `Success` and `success`.
- **Severity**: `MEDIUM`
- **Current Backend Capability**: Returns JSON responses, but exact field shapes are undocumented in `openapi.json`.
- **Missing Functionality**: Formal OpenAPI response schemas.
- **Proposed Resolution**: Assign deterministic logical IDs in `docs/API_CONTRACT.md`, handle `success ?? Success` in Axios error parsing, and verify exact response shapes using safe read-only `GET` tests with dedicated test accounts (`docs/API_TEST_PLAN.md`) before Phase 04+ integration.
- **Affected Phases**: Phase 02, Phase 04–16.
- **Frontend Can Continue?**: Yes, with defensive Zod parsing and staging/test-account verification.

### `GAP-007` — Missing Standalone CRUD Endpoints (Delete School/Class/Student/Teacher, Unenroll Folder)
- **Affected Feature**: Full lifecycle management for schools, classes, teachers, students, and folder unenrollment.
- **Supporting Evidence**: `openapi.json` has no `DELETE` for schools, classes, teachers, or students; no `PUT` for classes/teachers; no explicit unenroll/revoke endpoint for `Student_access` / `folder_access.php`; no `POST`/`PUT` for standalone parent onboarding outside `onboard_student.php`.
- **Severity**: `MEDIUM`
- **Current Backend Capability**: Create/read/update for schools, create/read for classes/teachers, create/read/promote/reassign for students, grant access for folders.
- **Missing Functionality**: Delete/archive/revoke endpoints for those entities.
- **Proposed Resolution**: Build UI strictly for supported operations; do not expose fake delete/revoke buttons.
- **Affected Phases**: Phase 06, Phase 08, Phase 12.
- **Frontend Can Continue?**: Yes.


### `GAP-008` — Missing Subject CRUD, Teacher-Subject Modification & Class-Subject Mapping
- **Affected Feature**: Creating, editing, or deleting academic subjects; modifying an existing teacher's assigned subject; independent class-subject mapping.
- **Supporting Evidence**: `docs/api/openapi.json` (63 operations across 46 paths) contains **0** subject CRUD endpoints (`POST`/`PUT`/`DELETE`). Subjects are returned read-only via `GET /onboard_teacher.php` (`subjects`) and `GET /timetable.php` (`subjects`). Teacher-subject association is set only at onboarding (`POST /onboard_teacher.php` requires `subject_id`), with no `PUT /onboard_teacher.php` endpoint.
- **Severity**: `MEDIUM`
- **Current Backend Capability**: Read-only `subjects` catalog in `GET /onboard_teacher.php` and `GET /timetable.php`; initial `subject_id` assignment during `POST /onboard_teacher.php`; subject-specialized filtering in `GET /timetable.php?action=available_teachers`.
- **Missing Functionality**: Subject creation, renaming, deletion, teacher-subject reassignment, and standalone class-subject assignment endpoints.
- **Proposed Resolution**: Expose a read-only `/admin/subjects` directory showing real API subjects and associated teachers with navigation to `/admin/teachers` and `/admin/timetable`; document CRUD/reassignment as `DEFERRED`.
- **Affected Phases**: Phase 08, Phase 09, Phase 14.
- **Frontend Can Continue?**: Yes (read-only subject directory + existing teacher onboarding and timetable integration).

### `GAP-009` — Mandatory `subject_id` Blocking Complete Subject-Free Allocation (`ACADEMIC-UI-001`)
- **Affected Feature**: Subject-free teacher onboarding and subject-free timetable slot assignment.
- **Supporting Evidence**: `docs/api/openapi.json` requires `subject_id` in `POST /onboard_teacher.php`, `GET /timetable.php?action=available_teachers`, and `POST /timetable.php`, and enforces teacher-subject specialization.
- **Severity**: `MEDIUM` (blocks complete `subject_id` removal from onboarding/assignment dialogs; frontend cleanup `/admin/subjects` removal & teacher directory simplification completed).
- **Proposed Resolution**: See `docs/SUBJECT_REMOVAL_API_REQUIREMENTS.md` for required optional/nullable `subject_id` backend updates.

### `GAP-010` — Missing `HttpOnly` Cookie Sessions, Refresh Tokens & Server-Side Logout (`AUTH-SESSION-001`)
- **Affected Feature**: Persistent authentication across page reloads, new tabs, browser restarts, and system reboots; multi-tab server revocation on logout.
- **Supporting Evidence**: `docs/api/openapi.json` (9 auth operations) returns a 7-day HS256 JWT in `POST /api/auth/login.php` JSON only, with no `Set-Cookie` (`HttpOnly`), no `/api/auth/refresh.php`, and no `/api/auth/logout.php` revocation endpoint.
- **Severity**: `HIGH` (blocks persistent session restoration under zero-web-storage-secret security policy).
- **Proposed Resolution**: Implement `docs/PERSISTENT_SESSION_API_REQUIREMENTS.md` on the PHP backend (`HttpOnly`/`Secure`/`SameSite` cookies, rotating refresh tokens, credentialed CORS allowlist, CSRF protection, and server-side revocation).
- **Frontend Can Continue?**: No for persistent sessions (`BLOCKED` at backend approval gate); existing in-memory session portal flows remain operational.

### `GAP-011` — Missing Teacher-Scoped Student Directory API (`TEACHER-PORTAL-001`)
- **Affected Feature**: `My Students` (`/teacher/students`) in the Teacher Portal.
- **Supporting Evidence**: `GET /student_manage.php` is explicitly `Admin Only` (`DENIED` for `teacher`), and `GET /index.php?action=list_students` accepts only `school_id` without `class_id`/`section_id` teacher authorization and returns parent contact information.
- **Severity**: `MEDIUM` (blocks `My Students` directory; Teacher Portal navigation omits `My Students` and `/teacher/students` displays an unavailable notice without calling Admin-only or school-wide student endpoints).
- **Proposed Resolution**: Add a backend teacher-scoped student endpoint restricted to the teacher's assigned `class_id`/`section_id` pairs, returning only non-sensitive student fields.

### `GAP-012` — Teacher Login by Staff ID (`sct_id`) / Staff Number (`sct_number`) Unsupported (`BUG-003`)
- **Affected Feature**: Teacher authentication using Staff ID (`sct_id`) or Staff Number (`sct_number`).
- **Supporting Evidence**: `docs/api/openapi.json` (`LoginRequest.username`) specifies `"Student Admission ID or Mobile Number"` for both `POST /api/auth/login.php` and `POST /api/auth/teacher_login.php`. Attempting `RCM123` returns `401` from the PHP backend.
- **Severity**: `LOW` (teachers can authenticate using their registered Mobile Number).
- **Proposed Resolution**: If Staff ID login is desired, update PHP `login.php` and `teacher_login.php` to look up teachers by `sct_id` (and return generic `Invalid credentials.` on `401` to avoid account enumeration).

### `GAP-013` — Missing Admin Teacher Class-Section Assignment CRUD (`TEACHER-ASSIGNMENT-001`)
- **Affected Feature**: School Admin assigning, updating, or removing permanent `(class_id, section_id)` assignments for existing teachers on `/admin/teachers`.
- **Supporting Evidence**: `docs/api/openapi.json` has `GET`/`POST /onboard_teacher.php` (initial onboarding only) and `GET`/`POST`/`DELETE /timetable.php` (period slots), but zero endpoints for teacher class-section assignment CRUD.
- **Severity**: `MEDIUM` (blocks Admin "Assign Classes" UI; Admin timetable allocation remains operational and Teacher Portal enforces strict class-section permissions from `GET /api/auth/me.php`).
- **Proposed Resolution**: Implement `docs/TEACHER_ASSIGNMENT_API_REQUIREMENTS.md` (`teacher_class_assignments` table, `/api/admin/teacher_assignments.php`, and server-side class-section content/timetable authorization).

### `GAP-014` — Missing Dynamic Class-Based Content Access Management API (`CLASS-ACCESS-001`)
- **Affected Feature**: School Admin **Content Access Management** (`/admin/enrollments` redesign with `Class Access`, `Teacher Access`, and `Individual Access`), assigning folders to entire classes (all sections, current & future students, optional assigned teachers) with automatic inheritance and revocation.
- **Supporting Evidence**: `docs/api/openapi.json` (`3.0.0`) only supports individual student grants (`POST /index.php?action=Student_access` and `POST /folder_access.php` with `{ student_id, folder_id }`), student-only validation (`GET/POST /ac.php`), and single implicit class folder sync (`PUT /student_manage.php` `promote_students`). There are no `class_folder_access` endpoints, no revocation (`DELETE`) endpoints, and no class-level teacher inheritance.
- **Severity**: `HIGH` (blocks dynamic class-based content access management; existing individual enrollment functionality in `AdminEnrollmentsPage.tsx` remains operational and preserved).
- **Proposed Resolution**: Implement `docs/CLASS_FOLDER_ACCESS_API_REQUIREMENTS.md` (`class_folder_access` table, `/class_folder_access.php` CRUD, `DELETE /folder_access.php`, server-side inheritance across `student_login`, `get_tree`, `ac.php`, `video`, `mcqs.php`, and integration with `GAP-013` teacher assignments).
- **Frontend Can Continue?**: No (`BLOCKED` at Backend Approval Gate — simulated class access via repeated `Student_access` calls is prohibited).

### `GAP-015` — Missing Class Update & Deletion APIs (`ADMIN-UI-003`)
- **Affected Feature**: School Admin **Edit Class** and **Delete Class** actions on `/admin/classes` three-dot menu and `/admin/classes/:classId`.
- **Supporting Evidence**: `docs/api/openapi.json` (`3.0.0`) documents `GET`/`POST /onboard_class.php` and `GET /index.php?action=list_classes`, with zero `PUT`/`PATCH` or `DELETE` operations for classes.
- **Severity**: `MEDIUM` (blocks live class editing and deletion; UI displays disabled actions with clear backend-pending explanation and prepares `ClassEditDialog.tsx` and `ClassDeleteDialog.tsx` without simulating mutations).
- **Proposed Resolution**: Implement `PUT /onboard_class.php` and `DELETE /onboard_class.php` per `docs/CLASS_MANAGEMENT_API_REQUIREMENTS.md` with school isolation and `409` dependency checks across students, sections, teacher assignments, timetable entries, and linked learning content.

---

### Consolidated Backend & Database Requirements (`2026-12-18`)
All documented API and database gaps (`GAP-001` through `GAP-015` plus Section Edit, Teacher/Student Edit & Deactivation, Individual Enrollment Revocation, Concurrent-Safe Auto ID Generation, Unique School Shortcodes, School Deactivation, Quiz Attempt Persistence, Student Learning Progress, and MariaDB FK Integrity) are consolidated in [docs/CONSOLIDATED_BACKEND_REQUIREMENTS.md](./CONSOLIDATED_BACKEND_REQUIREMENTS.md), with frontend readiness status tracked in [docs/REMAINING_IMPLEMENTATION_PLAN.md](./REMAINING_IMPLEMENTATION_PLAN.md).
