# Teacher API & Permission Audit (`TEACHER-PORTAL-001`)

> **Source**: `docs/api/openapi.json` (OpenAPI 3.0.3, API v3.0.0) & `docs/API_ROLE_MATRIX.md`  
> **Classification Legend**:
> - `SUPPORTED` — Documented as permitted for `teacher` (runtime behavior remains `UNVERIFIED` against live backend until staging test accounts exist).
> - `UNVERIFIED` — Documented conditionally (`teacher` permission depends on backend ownership/class assignment enforcement; runtime unverified).
> - `RESTRICTED` — Explicitly denied or undocumented for `teacher`; blocked in Teacher Portal UI.
> - `BLOCKED` — Required teacher-scoped capability is missing from the backend API.

---

## Teacher Capability Matrix

| Feature | Endpoint(s) | Classification | Notes & Security Guardrails |
| :--- | :--- | :--- | :--- |
| **Unified & Role-Locked Login** | `POST /api/auth/login.php`, `POST /api/auth/teacher_login.php`, `GET/POST /api/auth/verify_token.php` | `SUPPORTED` (`Runtime: UNVERIFIED`) | Redirects verified `teacher` role to `/teacher/dashboard`; preserves `choose_role` flow |
| **Teacher Profile & Assigned Classes** | `GET /api/auth/me.php` | `SUPPORTED` (`Runtime: UNVERIFIED`) | Returns teacher name, school, staff code/number, qualification, and assigned classes/sections |
| **Personal Timetable (Read-Only)** | `GET /timetable.php` | `SUPPORTED` (`Runtime: UNVERIFIED`) | Scoped to `school_id` & `teacher_id`; read-only (no slot creation, deletion, or config changes) |
| **Assigned Classes & Sections** | `GET /api/auth/me.php`, `GET /timetable.php`, `GET /index.php?action=list_classes` | `UNVERIFIED` | Display only verified assigned classes/sections; never allow manual reassignment |
| **Registered Student Directory (`My Students`)** | `GET /student_manage.php` (`DENIED`), `GET /index.php?action=list_students` (`school_id` only, no class/section filter) | **`BLOCKED`** | `student_manage.php` is Admin-only; `list_students` lacks teacher-scoped class/section filtering and exposes parent info. `My Students` nav is disabled and route shows unavailable state (`GAP-011`) |
| **Folder Browsing** | `GET /index.php?action=get_tree`, `GET /index.php?action=list_all_folders`, `GET /index.php?action=get_content_groups` | `UNVERIFIED` | Browse school/authorized folders; Shared Superadmin content remains read-only |
| **Folder Creation, Rename & Move** | `GET /index.php?action=create_folder_meta`, `POST /index.php?action=create_folder`, `PUT /index.php?action=update_folder`, `PUT /index.php?action=move_folder` | `UNVERIFIED` | Allowed only within non-shared school/authorized folders; backend `403` enforced on unauthorized owners |
| **Direct Folder Deletion** | `DELETE /index.php?action=folder`, `POST /index.php?action=approve_delete_folder`, `GET /index.php?action=list_delete_requests` | `RESTRICTED` | `Admin / Superadmin` only; hidden from Teacher UI |
| **Folder Deletion Request** | `POST /index.php?action=request_delete_folder` | `SUPPORTED` (`Runtime: UNVERIFIED`) | Submits deletion request with reason for Admin/Superadmin approval; no self-approval |
| **Video Creation, Edit & Move** | `POST /index.php?action=add_video`, `PUT /index.php?action=update_video`, `PUT /index.php?action=move_video` | `UNVERIFIED` | URL-based only; destination restricted to authorized non-shared folders; starts in `draft` until `>=1` MCQ |
| **Video Deletion** | `DELETE /index.php?action=video` | `RESTRICTED` | Undocumented for `teacher` in `openapi.json`; disabled in Teacher UI |
| **MCQ Authoring (Single CRUD + Preview)** | `GET /mcqs.php`, `POST /mcqs.php`, `PUT /mcqs.php`, `DELETE /mcqs.php?mcq_id=...` | `SUPPORTED` / `UNVERIFIED` | Topic MCQs on authorized videos; adding first MCQ auto-publishes video |
| **Bulk MCQ Deletion** | `DELETE /mcqs.php?video_id=...`, `POST /mcqs.php?action=delete_video_mcqs` | `RESTRICTED` | Explicitly `Admin / Superadmin Only`; disabled in Teacher UI |

---

## `TEACHER-ASSIGNMENT-001` Update (`2026-12-17`)
| Feature | Endpoint(s) | Classification | Notes |
| :--- | :--- | :--- | :--- |
| **Admin Teacher Class-Section Assignment CRUD** | None in `openapi.json` | **`BLOCKED`** (`GAP-013`) | No endpoint to assign/remove permanent `(class_id, section_id)` pairs on `/admin/teachers`; see `docs/TEACHER_ASSIGNMENT_API_REQUIREMENTS.md` (`NOT IMPLEMENTED`). |
| **Dynamic Teacher Assignment & Timetable Refresh** | `GET /api/auth/me.php`, `GET /timetable.php`, `GET /index.php?action=get_tree` | `SUPPORTED` (`Runtime: UNVERIFIED`) | Revalidates on mount, window focus, reconnect, and foreground interval (`60s`) without re-login. |
