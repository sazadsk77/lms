# Backend API Requirements for Complete Subject-Free Teacher & Timetable Allocation (`ACADEMIC-UI-001`)

> **Status**: Proposal only (`2026-12-17`). No backend PHP files or database tables have been modified.
> **Authoritative OpenAPI Spec**: `docs/api/openapi.json` (`API v3.0.0`, `63` operations)

---

## 1. Executive Summary
All user-facing academic subject management interfaces (`/admin/subjects` page, sidebar navigation, teacher directory subject column/filter, teacher details subject row, and dashboard preview subject label) have been removed from the frontend.

However, **complete subject-free teacher onboarding and timetable allocation are currently `BLOCKED` by mandatory `subject_id` validation in the existing PHP REST API**. Until the backend administrator updates the endpoints below, the frontend preserves the minimum mandatory `subject_id` selection in `TeacherOnboardingDialog` and `AssignTimetableSlotDialog` without fabricating IDs or bypassing API validation.

---

## 2. Mandatory Backend Subject Dependencies

### A. `POST /onboard_teacher.php`
- **Current Required Fields**: `school_id`, `name`, `mobile_no`, `subject_id`, `qualification`
- **Current Validation Dependency**: Rejects requests missing a valid `subject_id`.
- **Desired Teacher-Only Behavior**: Allow onboarding a teacher with `school_id`, `name`, `mobile_no`, `qualification` (and optional `sct_id`, `sct_number`, `password`) without requiring `subject_id`.
- **Required Backend Contract Change**:
  - Make `subject_id` optional (nullable) in `POST /onboard_teacher.php` request validation.
  - Database inspection: verify whether the `teachers` / `sct` table column `subject_id` has a `NOT NULL` or foreign-key constraint and update it to allow `NULL` if subject-free onboarding is desired.
- **Backward Compatibility**: Existing clients sending `subject_id` continue to work if `subject_id` remains optional.

### B. `GET /timetable.php?action=available_teachers`
- **Current Required Query Parameters**: `school_id`, `period_no`, `subject_id` (optional: `day_of_week`, `same_for_all_days`)
- **Current Validation Dependency**: Filters available teachers by `subject_id` specialization and rejects requests omitting `subject_id`.
- **Desired Teacher-Only Behavior**: Return all clash-free teachers in `school_id` for the requested `day_of_week` (or all weekdays when `same_for_all_days=1`) and `period_no`, regardless of subject.
- **Required Backend Contract Change**:
  - Make `subject_id` optional in `GET /timetable.php?action=available_teachers`. When omitted, check only school membership and period/day booking conflicts.
- **Backward Compatibility**: Preserve optional `subject_id` filtering for legacy callers if needed.

### C. `POST /timetable.php`
- **Current Required Fields**: `school_id`, `period_no`, `subject_id`, `class_id`, `section_id`, `teacher_id`
- **Current Validation Dependency**: Enforces teacher subject specialization and requires `subject_id`.
- **Desired Teacher-Only Allocation Workflow**:
  1. Select class (`class_id`)
  2. Select section (`section_id`)
  3. Select day (`day_of_week` or `same_for_all_days`)
  4. Select period (`period_no`)
  5. Select available teacher (`teacher_id`)
  6. Confirm assignment
- **Required Backend Contract Change**:
  - Make `subject_id` optional (nullable) in `POST /timetable.php` and relax the teacher-subject specialization check when `subject_id` is omitted, while **preserving** school isolation and class/section/teacher clash detection.
  - Database inspection: verify whether the `timetable` table `subject_id` column allows `NULL` and whether `GET /timetable.php` returns `teacher_name` cleanly when `subject_id` is `NULL`.

---

## 3. Preserved Entities
- **Student Learning Content Folders** (`GET /index.php?action=student_login`, `GET /index.php?action=get_tree`, `GET/POST /ac.php`) are catalog folders, NOT academic subject allocation records, and remain completely unchanged.
