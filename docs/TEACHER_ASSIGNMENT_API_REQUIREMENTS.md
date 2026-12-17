# Teacher Class-Section Assignment Backend Requirements (`TEACHER-ASSIGNMENT-001`)

> **Status**: **NOT IMPLEMENTED** — Proposed Backend Specification Only  
> **Date**: `2026-12-17`  
> **Target Backend**: LMS v3 PHP REST API (`https://lms.childinfo.in/lms_v3`, OpenAPI `3.0.0`)

---

## 1. Purpose
Currently, `docs/api/openapi.json` (`3.0.0`) provides `GET /api/auth/me.php` (which returns `assigned_classes` for teachers) and `GET`/`POST`/`DELETE /timetable.php` (for timetable slot booking), but provides **no School Admin endpoint** to create, list, update, or remove a teacher's permanent class-section assignments (`onboard_teacher.php` only supports initial onboarding `GET`/`POST` with `subject_id`). All endpoints and database changes below are **NOT IMPLEMENTED**.

---

## 2. Proposed Database & API Support (`NOT IMPLEMENTED`)

1. **Relationship Table (`teacher_class_assignments` — NOT IMPLEMENTED)**:
   - Columns: `id`, `school_id`, `teacher_id`, `class_id`, `section_id` (nullable for whole-class assignment), `assigned_by`, `created_at`, `revoked_at`.
   - Unique constraint on active `(school_id, teacher_id, class_id, section_id)`.

2. **`GET /api/admin/teacher_assignments.php` (NOT IMPLEMENTED)**:
   - Auth: `admin` or `Superadmin` (school-isolated to authenticated `school_id`).
   - Query params: `teacher_id` (optional).
   - Response: active class-section assignments (`class_id`, `class_name`, `section_id`, `section_name`) + available school classes/sections.

3. **`PUT /api/admin/teacher_assignments.php` or `POST`/`DELETE` (NOT IMPLEMENTED)**:
   - Auth: `admin` only (rejects cross-school `teacher_id`, `class_id`, or `section_id` with `403`/`404`).
   - Replaces or adds/removes `(class_id, section_id)` assignments for a teacher without deleting existing videos, MCQs, or folders.
   - Immediately revokes future content-management access for removed `(class_id, section_id)` pairs.
   - Validates/flags conflicting future timetable allocations when an assignment is removed.

4. **`GET /api/auth/me.php` & `GET /api/teacher/assignments.php` (NOT IMPLEMENTED for standalone endpoint)**:
   - Return current active `(class_id, class_name, section_id, section_name)` records from `teacher_class_assignments` so frontend revalidation reflects Admin changes without re-login.

5. **Server-Side Content & Timetable Authorization (NOT IMPLEMENTED)**:
   - Enforce active `(school_id, teacher_id, class_id, section_id)` checks on `create_folder`, `update_folder`, `move_folder`, `add_video`, `update_video`, `move_video`, `mcqs.php`, and `request_delete_folder` (rejecting unauthorized class/section mutations with `403 Forbidden`).
   - Validate `timetable.php?action=available_teachers` and `POST /timetable.php` against active teacher class-section eligibility.
