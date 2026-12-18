# Consolidated Backend & Database Requirements (`LMS v3`)

> **Date**: `2026-12-18`  
> **Target Backend**: `https://lms.childinfo.in/lms_v3` (PHP REST API + MariaDB, OpenAPI `3.0.0`)  
> **Status**: **NOT IMPLEMENTED** — Proposed Backend Specification Only (Frontend does not invent or simulate missing endpoints).

---

## 1. Prioritized Core Gaps (`GAP-009` – `GAP-015`)

| Gap ID | Capability | Existing API Limitation | Relevant DB Tables | Proposed Endpoint(s) & Rules | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`GAP-009`** | Subject-free teacher onboarding & timetable allocation | `POST /onboard_teacher.php`, `GET /timetable.php?action=available_teachers`, `POST /timetable.php` require `subject_id` | `teachers`, `timetable`, `subjects` | Make `subject_id` nullable/optional in request schemas & DB constraints; preserve clash detection without requiring subject specialization (`docs/SUBJECT_REMOVAL_API_REQUIREMENTS.md`) | `HIGH` |
| **`GAP-010`** | Persistent `HttpOnly` cookie sessions & server logout | `POST /api/auth/login.php` returns 7-day JWT in JSON body only; no refresh or revocation | `users`, new `user_sessions` | `POST /api/auth/login.php` (set `HttpOnly; Secure; SameSite` refresh cookie), `POST /api/auth/refresh.php` (rotation + reuse detection), `GET /api/auth/session.php`, `POST /api/auth/logout.php`, credentialed CORS allowlist & CSRF (`docs/PERSISTENT_SESSION_API_REQUIREMENTS.md`) | `HIGH` |
| **`GAP-011`** | Teacher-scoped student directory (`My Students`) | `student_manage.php` is Admin-only; `list_students` is school-wide without class/section authorization | `students`, `teacher_classes`, `teacher_sections` | `GET /api/teacher/students.php?class_id=&section_id=&search=&page=&limit=` deriving `teacher_id` & `school_id` from JWT; return `403` for unassigned class/section; omit hashes & unnecessary parent contact info | `MEDIUM` |
| **`GAP-012`** | Teacher login by Staff Code (`sct_id`) | `POST /api/auth/login.php` & `teacher_login.php` accept `adm_id` or `mobile_no` only; `401` leaks account existence | `teachers`, `users` | Support `sct_id` lookup for `teacher` role (scoped or unique) and return generic `401 Invalid credentials.` | `LOW` |
| **`GAP-013`** | Admin teacher class-section assignment CRUD | `onboard_teacher.php` has no class/section assignment update/remove; `me.php` is read-only | Existing `teacher_classes`, `teacher_sections` (reuse directly; avoid duplicate tables) | `GET/POST/DELETE /api/admin/teacher_assignments.php` scoped to authenticated `school_id`; enforce server-side class/section permissions on teacher content/timetable endpoints (`docs/TEACHER_ASSIGNMENT_API_REQUIREMENTS.md`) | `HIGH` |
| **`GAP-014`** | Dynamic class-based folder access & revocation | `Student_access` & `folder_access.php` grant `{ student_id, folder_id }` only; no class inheritance or `DELETE` | New `class_folder_access`, `student_access`, `teacher_classes`, `teacher_sections` | `GET/POST/DELETE /class_folder_access.php`, `DELETE /folder_access.php`, server-side inheritance in `student_login`, `get_tree`, `ac.php`, `video`, `mcqs.php` (`docs/CLASS_FOLDER_ACCESS_API_REQUIREMENTS.md`) | `HIGH` |
| **`GAP-015`** | Class editing & safe deletion | `/onboard_class.php` supports `GET` & `POST` only | `classes`, `sections`, `students`, `teacher_classes`, `timetable`, `folders` | `PUT /onboard_class.php` (rename/medium update) & `DELETE /onboard_class.php` (`409 Conflict` if students, sections, teacher assignments, timetable slots, or linked folders exist) (`docs/CLASS_MANAGEMENT_API_REQUIREMENTS.md`) | `MEDIUM` |

---

## 2. Additional Audited Capabilities (`NOT SUPPORTED` in OpenAPI `3.0.0`)

| Capability | Existing Limitation | Proposed Endpoint & Rules | Validation, Security & Error Codes | Priority |
| :--- | :--- | :--- | :--- | :--- |
| **Section Editing** | `/sections.php` supports `GET`, `POST`, `DELETE` only | `PUT /sections.php` (`school_id`, `section_id`, `name`, `teacher_id`, `medium`) | Verify `school_id` from JWT; unique `(class_id, name)` (`409` on duplicate); validate `teacher_id` belongs to same school | `MEDIUM` |
| **Teacher Editing & Deactivation** | `/onboard_teacher.php` has `GET`, `POST` only | `PUT /onboard_teacher.php` & `PATCH /onboard_teacher.php?action=status` (`active`/`inactive`) | Verify `school_id`; prevent deactivated teacher login (`401`/`403`); revoke active `user_sessions` (`GAP-010`) | `MEDIUM` |
| **Student Editing & Deactivation** | `PUT /student_manage.php` exists for basic edits; no soft-delete/deactivation | `PATCH /student_manage.php?action=status` (`active`/`inactive`) | School Admin only; preserve historical records; revoke active sessions on deactivation | `MEDIUM` |
| **Individual Enrollment Revocation** | `POST /index.php?action=Student_access` & `POST /folder_access.php` grant only | `DELETE /folder_access.php` (`student_id`, `folder_id`) | School Admin only; must not remove `class_folder_access` inherited access | `MEDIUM` |
| **Concurrent-Safe Auto ID Generation** | `nextAdmId` / `nextSctId` read-then-insert can collide under concurrent bulk imports | Server-side atomic sequence / `SELECT ... FOR UPDATE` or DB sequence inside `POST /onboard_student.php` & `POST /onboard_teacher.php` | Guarantee uniqueness even when multiple rows are submitted concurrently; return `409` only on explicit caller-supplied duplicate ID | `HIGH` |
| **Unique School Shortcodes** | `school_onboard.php` shortcode uniqueness not enforced in OpenAPI schema | `UNIQUE KEY` on `schools.shortcode` + `409 Conflict` validation in `POST/PUT /school_onboard.php` | Superadmin only; case-insensitive normalized uniqueness check | `MEDIUM` |
| **School Deactivation** | `school_onboard.php` has `GET`, `POST`, `PUT` only; no status toggle | `PATCH /school_onboard.php?action=status` (`active`/`inactive`) | Superadmin only; block logins for deactivated school's users (`403`) | `LOW` |
| **Quiz Attempt Persistence & Analytics** | `GET /mcqs.php` returns random 5-question quiz; no `POST /quiz_attempts.php` | `POST /api/student/quiz_attempts.php` & `GET /api/teacher/analytics.php` | Server-side answer grading (never trust client score); teacher analytics scoped to `teacher_classes`/`teacher_sections` | `LOW` |
| **Student Learning Progress** | No video completion / progress endpoint in `openapi.json` | `POST/GET /api/student/progress.php` (`video_id`, `completed`) | Student-scoped (`stu_id` from JWT); verify published video & folder access (`ac.php`) before recording | `LOW` |
| **DB Relationship Integrity** | Mixed `class_id`/`section_id` nullable links across tables | Enforce foreign keys with `ON DELETE RESTRICT` on `students`, `sections`, `teacher_classes`, `teacher_sections`, `timetable`, `class_folder_access` | Prevents orphaned records and enforces `409` dependency blocks at DB + API layers | `HIGH` |
