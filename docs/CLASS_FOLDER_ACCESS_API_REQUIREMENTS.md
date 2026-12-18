# Class-Based Content Access Management Backend Requirements (`CLASS-ACCESS-001` / `GAP-014`)

> **Status**: **NOT IMPLEMENTED** — Backend Approval Gate (`BLOCKED` pending PHP backend implementation)  
> **Date**: `2026-12-18`  
> **Target Backend**: LMS v3 PHP REST API (`https://lms.childinfo.in/lms_v3`, OpenAPI `3.0.0`)

---

## 1. OpenAPI & Contract Audit Summary

An audit of `docs/api/openapi.json` (`OpenAPI 3.0.3`, `API v3.0.0`, `63` operations) and frontend contracts (`src/api/contracts/enrollments.ts`, `src/api/contracts/access.ts`, `src/api/contracts/catalog.ts`) confirms the following:

| Endpoint / Capability | Current OpenAPI Behavior | Gap for Dynamic Class-Based Access |
| :--- | :--- | :--- |
| `POST /index.php?action=Student_access` | Requires `{ student_id, folder_id }`; grants explicit access to a single student only. | No `class_id`, no multi-folder/multi-class mapping, no teacher inheritance, no revocation (`DELETE`). |
| `GET/POST /folder_access.php` | `GET` lists students (`action=list_students`); `POST` assigns `{ student_id, folder_id }` only. | No class-folder mapping CRUD, no teacher access, no revocation, no effective-access breakdown (`class` vs `individual` vs `teacher`). |
| `GET/POST /ac.php` | Validates `{ student_id, folder_id }` (`200 Allowed` / `403 Denied`). | Evaluates student access only; does not expose or enforce dynamic `class_folder_access` inheritance or teacher class-access rules. |
| `GET /index.php?action=student_login` | Returns student's single implicit class folder + explicit `Student_access` rows. | Does not resolve many-to-many `class_folder_access` assignments across all sections, newly registered students, or multi-folder class grants. |
| `GET /index.php?action=get_tree` | Lists folders/videos by `folder_id`, `school_id`, `teacher_id`, `stu_id`, `owner`. | Does not enforce or return class-level inherited folder grants, nested folder inheritance, or revocation state. |
| `PUT /student_manage.php` (`promote_students`) | Syncs a single implicit class folder (`remove_old_class_folder`). | Does not dynamically inherit/revoke multi-folder `class_folder_access` mappings on promotion or transfer. |
| Teacher Class Assignments (`GAP-013`) | `GET /api/auth/me.php` returns `assigned_classes` (read-only); no Admin CRUD exists. | No `teacher_class_assignments` CRUD (`docs/TEACHER_ASSIGNMENT_API_REQUIREMENTS.md`) and no class-folder teacher inheritance flag. |

**Audit Conclusion**: Persistent class-folder mappings, automatic student/teacher inheritance, and access revocation are **NOT IMPLEMENTED** in the backend. Per project constraints, the frontend **must not** simulate class access via repeated `Student_access` calls and **must not** expose nonfunctional UI controls. Existing `AdminEnrollmentsPage` functionality remains preserved until backend approval and implementation.

---

## 2. Proposed Database Schema (`NOT IMPLEMENTED`)

### 2.1 `class_folder_access` (New Table)
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | Primary Key, Auto Increment |
| `school_id` | `BIGINT UNSIGNED` | NOT NULL, FK -> schools (`school_id` isolation) |
| `class_id` | `BIGINT UNSIGNED` | NOT NULL, FK -> classes |
| `folder_id` | `BIGINT UNSIGNED` | NOT NULL, FK -> folders |
| `folder_owner` | `VARCHAR(64)` | Nullable (`'Superadmin'` or school owner; validated against `include_superadmin_content`) |
| `include_assigned_teachers` | `TINYINT(1)` | NOT NULL DEFAULT `0` (optional read/view access for permanently assigned class teachers) |
| `granted_by_user_id` | `BIGINT UNSIGNED` | NOT NULL (School Admin user ID) |
| `created_at` | `DATETIME` | NOT NULL DEFAULT `CURRENT_TIMESTAMP` |
| `revoked_at` | `DATETIME` | NULL when active; set on revocation for auditability |
| `revoked_by_user_id` | `BIGINT UNSIGNED` | NULL when active |

- **Unique Active Constraint**: Unique index on active `(school_id, class_id, folder_id)` where `revoked_at IS NULL`.
- **Supporting Indexes**: `(school_id, class_id, revoked_at)`, `(school_id, folder_id, revoked_at)`.

### 2.2 Integration with Existing & Proposed Tables
- **Students**: Resolved dynamically at query/authorization time via `students.school_id` + `students.class_id` (covering **all sections** of `class_id`), merged with existing individual `Student_access` grants.
- **Teachers**: Resolved dynamically via `teacher_class_assignments` (`GAP-013`, `docs/TEACHER_ASSIGNMENT_API_REQUIREMENTS.md`) where `include_assigned_teachers = 1` and `revoked_at IS NULL`.

---

## 3. Proposed API Operations (`NOT IMPLEMENTED`)

All endpoints require `Authorization: Bearer <JWT>`, enforce `role === 'admin'` (or `Superadmin` for read-only audit if authorized), and strictly scope all reads/writes to the authenticated `school_id`.

### 3.1 `GET /class_folder_access.php` (or `/index.php?action=list_class_folder_access`)
- **Query Params**: `school_id` (validated against JWT `school_id`), optional `class_id`, optional `folder_id`, optional `include_revoked` (`0|1`, default `0`).
- **Response (`200 OK`)**:
  ```json
  {
    "assignments": [
      {
        "id": 42,
        "school_id": 2,
        "class_id": 1,
        "class_name": "Grade 6",
        "folder_id": 10,
        "folder_name": "Mathematics",
        "folder_owner": null,
        "is_shared_superadmin": false,
        "include_assigned_teachers": true,
        "granted_at": "2026-12-18T10:00:00Z"
      }
    ]
  }
  ```

### 3.2 `POST /class_folder_access.php` (Assign Classes <-> Folders)
- **Supports**: Multiple folders per class and multiple classes per folder in a single atomic transaction.
- **Request Body**:
  ```json
  {
    "school_id": 2,
    "class_ids": [1, 2],
    "folder_ids": [10, 15],
    "include_assigned_teachers": true
  }
  ```
- **Validation**:
  - Every `class_id` must belong to authenticated `school_id`.
  - Every `folder_id` must either belong to authenticated `school_id` OR be a `Superadmin` shared folder when the school has `include_superadmin_content = 1`.
  - Reject cross-school `class_id` or unauthorized `folder_id` with `403 Forbidden` / `404 Not Found`.
- **Response (`200 OK` / `201 Created`)**: Returns created/updated active assignments (idempotent for already-active pairs).

### 3.3 `DELETE /class_folder_access.php` (Revoke Class-Folder Access)
- **Query Params / Body**: `id` (assignment ID) OR `{ school_id, class_id, folder_id }`.
- **Behavior**:
  - Sets `revoked_at = NOW()`, `revoked_by_user_id = <admin_id>`.
  - Immediately revokes inherited class access for students and teachers of `class_id`, **without** deleting or altering any independent individual `Student_access` grants.

### 3.4 `DELETE /folder_access.php` (Revoke Individual Student Access — Gap Fix)
- Allows revoking an individual `Student_access` grant (`{ student_id, folder_id }`) independently of `class_folder_access`.

### 3.5 `GET /class_folder_access.php?action=effective_access`
- **Query Params**: `school_id`, optional `class_id`, `folder_id`, `student_id`, `teacher_id`.
- **Response**: Returns effective access source (`class_inherited`, `individual`, `teacher_class_inherited`, or `multiple`) so the UI never fabricates inheritance status.

---

## 4. Inheritance & Lifecycle Rules

1. **All Sections Included**: Assigning a folder to `class_id` grants access to **all** students in every section of `class_id` within `school_id`.
2. **Automatic Future Student Inheritance**: Newly registered students (`POST /onboard_student.php`) assigned to `class_id` automatically inherit all active `class_folder_access` grants for `class_id` with zero extra enrollment calls.
3. **Promotions & Transfers**:
   - When a student is promoted or reassigned (`PUT /student_manage.php`) from `old_class_id` to `new_class_id`, their inherited access automatically drops `old_class_id` folders and gains `new_class_id` folders.
   - Any independent individual `Student_access` grants remain intact unless explicitly revoked.
4. **Teacher Inheritance & Revocation**:
   - When `include_assigned_teachers = 1`, teachers permanently assigned to `class_id` (`teacher_class_assignments`) gain read/view access to the assigned folder and its contents.
   - Removing a teacher's class assignment (`GAP-013`) immediately revokes inherited folder access for that class.
   - **Strict Upload Authorization**: Class-folder assignment **never** bypasses strict teacher upload/mutation rules; teachers may only create/edit/delete content in folders/classes they are explicitly authorized to manage.
5. **Independent Individual Access**: Revoking a class-folder assignment must **not** remove explicit `Student_access` grants, and revoking an individual grant must **not** remove active `class_folder_access` inheritance.
6. **Shared Superadmin Content**: Assigning a `Superadmin` shared folder to a class preserves its **read-only** status (`School Admin` and `Teacher` cannot edit/move/delete shared folders, videos, or MCQs).

---

## 5. Security & Backend Enforcement Requirements

1. **Server-Side Enforcement Across All Content Endpoints**:
   - `GET /index.php?action=student_login`: Return union of active `class_folder_access` folders for student's `class_id` and active `Student_access` folders.
   - `GET /index.php?action=get_tree`: Enforce access on **root and nested subfolders** (recursive ancestor check: if a student/teacher has access to an ancestor folder, nested subfolders and videos inherit read access; if neither the folder nor any ancestor is granted, return `403 Forbidden`).
   - `GET/POST /ac.php`: Evaluate `(class_folder_access OR ancestor class_folder_access OR Student_access)` and return `403` when unauthorized.
   - `GET /index.php?action=video` & `GET /mcqs.php`: Verify caller has effective folder access (for students/teachers) before returning video URLs or MCQ quiz questions; reject unauthorized cross-class/cross-school access with `403 Forbidden`.
2. **School Isolation**: Enforce `school_id` from verified JWT claims on every query and mutation. Never trust client-supplied `school_id` alone.
3. **Auditability**: Record `granted_by_user_id`, `created_at`, `revoked_by_user_id`, and `revoked_at` on all class-folder access changes.

---

## 6. Proposed Frontend Architecture (`BLOCKED` at Backend Approval Gate)

Once the backend implements Section 2–5:
- Redesign `AdminEnrollmentsPage` (`/admin/enrollments`) into **Content Access Management** with 3 tabs:
  1. **Class Access**: School-scoped multi-class and hierarchical folder selector, optional `Include permanently assigned class teachers` toggle, active class-folder matrix, and one-click revocation.
  2. **Teacher Access**: Read/audit view of teacher inherited class-folder permissions (linked to `GAP-013`).
  3. **Individual Access**: Existing explicit `Student_access` grants + individual revocation, clearly distinguishing `Class Inherited` vs `Individual` access badges.

---

## 7. Regression & Verification Scenarios (Post-Backend Implementation)

1. **Multi-Class / Multi-Folder Grant**: Assign 2 folders to 2 classes in one action; verify all students across all sections of both classes receive access in `student_login`, `get_tree`, and `ac.php`.
2. **Nested Content Enforcement**: Verify student with class access to parent folder can open nested subfolders, videos, and 5-question MCQ quizzes, while ungranted students receive `403`.
3. **New Student Auto-Inheritance**: Onboard a new student into `class_id`; verify immediate access to all active `class_folder_access` folders without calling `Student_access`.
4. **Promotion / Reassignment Sync**: Promote a student from Class A to Class B; verify Class A inherited folders are removed, Class B inherited folders are gained, and independent individual grants persist.
5. **Teacher Assignment Sync & Read-Only Shared Guard**: Verify `include_assigned_teachers=1` grants view access to assigned teachers, revokes on teacher unassignment, blocks teacher uploads on read-only/unassigned folders, and keeps `Superadmin` shared folders read-only.
6. **Independent Revocation**: Revoke a `class_folder_access` row; verify class-inherited students lose access while a student with an independent `Student_access` row retains access.
7. **Cross-School Isolation**: Attempt to assign another school's `class_id` or private `folder_id`; verify `403`/`404` rejection.
