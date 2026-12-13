# Frontend Route-to-API Mapping — LMS v3

> Maps every planned frontend route to verified OpenAPI operations (`docs/API_CONTRACT.md`), required roles, loading dependencies, backend gaps, and expected empty/error states. Routes blocked by missing backend APIs are explicitly flagged.

---

## 1. Shared Routes

| Route | Purpose | Required API Operations | Roles | Missing Capabilities / Notes | Empty & Error States |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `/login` | Unified multi-role login | `POST /api/auth/login.php` | Public | Multi-role mobile disambiguation (`choose_role: true`) | `400` validation error; `401` invalid credentials; role selector prompt |
| `/session-expired` (or modal/redirect) | Session expiration & token check | `GET /api/auth/verify_token.php`, `GET /api/auth/me.php` | All authenticated | No refresh token endpoint; must re-authenticate on `401` | Redirect to `/login` with return notice |
| `/profile` (Shared) | View authenticated user profile | `GET /api/auth/me.php` | `Superadmin`, `admin`, `student` | **GAP**: No self-service profile update endpoint (`GAP-PRE-03`) | Read-only profile view; `401`/`404` error state |

---

## 2. Superadmin Portal (`/superadmin/*`)

| Route | Purpose | Required API Operations | Loading Dependencies | Missing Capabilities | Empty & Error States |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `/superadmin` | Platform dashboard | `GET /school_onboard.php`, `GET /index.php?action=get_content_groups`, `GET /index.php?action=list_delete_requests` | `me.php` -> schools & groups | **GAP**: No dedicated platform analytics endpoint (`GAP-PRE-04`); KPIs must be derived from list endpoints | Zero-schools onboarding CTA; retryable `401`/`500` banner |
| `/superadmin/schools` | School list & onboarding | `GET /school_onboard.php`, `POST /school_onboard.php` | None | None | Empty school catalog + "Onboard School" CTA; `409` duplicate shortcode/mobile |
| `/superadmin/schools/:schoolId` | School details, settings & admin password reset | `GET /school_onboard.php?school_id=...`, `PUT /school_onboard.php` | `schoolId` param | None | `404` school not found; form validation errors |
| `/superadmin/context` | School context switcher (impersonation) | `GET /school_onboard.php` + passing `school_id` query/body param on scoped endpoints | Active school list | **PARTIAL**: `info.description` documents `?school_id=...` impersonation, but `student_manage.php` is `Admin Only` (`GAP-PRE-05`) | Banner showing active impersonated school; exit-context action |
| `/superadmin/library` | Master Library & hierarchical folders | `GET /index.php?action=get_tree` (`owner=Superadmin` or `<SchoolName>`), `list_all_folders`, `create_folder_meta`, `create_folder`, `update_folder`, `move_folder`, `DELETE /index.php?action=folder` | `get_content_groups` | **GAP**: No general document/binary file support (`GAP-PRE-01`, `GAP-PRE-02`) | Empty folder state with "Create Folder" / "Add Video" |
| `/superadmin/videos` | Video management | `POST /index.php?action=add_video`, `PUT /index.php?action=update_video`, `PUT /index.php?action=move_video`, `DELETE /index.php?action=video` | Target `folder_id` | **GAP**: URL-only (`video_url`), no direct video upload (`GAP-PRE-01`) | Draft vs Published badge; `404`/`400` feedback |
| `/superadmin/mcqs` | MCQ management | `GET /mcqs.php`, `POST /mcqs.php`, `PUT /mcqs.php`, `DELETE /mcqs.php`, `POST /mcqs.php?action=delete_video_mcqs` | `video_id` | None | Empty MCQ bank warning ("Video remains draft until >= 1 MCQ added") |

---

## 3. School Admin Portal (`/admin/*`)

| Route | Purpose | Required API Operations | Loading Dependencies | Missing Capabilities | Empty & Error States |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `/admin` | School Admin dashboard | `GET /onboard_class.php`, `GET /index.php?action=list_students`, `GET /onboard_teacher.php`, `GET /index.php?action=list_delete_requests` | `me.php` (`school_id`) | **GAP**: No dedicated school analytics endpoint (`GAP-PRE-04`); KPIs derived from list endpoints | Empty onboarding checklist; `401`/`403` guard |
| `/admin/students` & `/admin/students/onboard` | Student management & onboarding | `GET /index.php?action=list_students`, `GET /onboard_student.php`, `POST /onboard_student.php` | Classes & sections | No student delete endpoint in OpenAPI | Empty student table + "Onboard Student" CTA; `409` duplicate `adm_id` |
| `/admin/students/promote` | Student promotion & reassignment | `GET /student_manage.php`, `PUT /student_manage.php`, `POST /student_manage.php?action=promote`, `POST /student_manage.php?action=reassign` | Classes & sections | None (`Admin Only`) | Empty class/section filter result; `400`/`403`/`409` error feedback |
| `/admin/teachers` & `/admin/teachers/onboard` | Teacher management & onboarding | `GET /onboard_teacher.php`, `POST /onboard_teacher.php` | Subjects list from `onboard_teacher.php` | No teacher edit/delete endpoint in OpenAPI | Empty faculty table + "Onboard Teacher" CTA; `409` conflict |
| `/admin/parents` | Parent management | `GET /onboard_student.php` (returns existing `parents` metadata), `GET /index.php?action=list_students` | School context | **PARTIAL**: Parents are created during student onboarding; no standalone parent list/CRUD endpoint beyond `parent_api.php` (`parent` role) | Empty state explaining parents are linked via student onboarding |
| `/admin/classes` & `/admin/sections` | Class & section management | `GET /onboard_class.php`, `POST /onboard_class.php`, `GET /sections.php`, `POST /sections.php`, `DELETE /sections.php` | School context | No class edit/delete endpoint in OpenAPI | Empty classes/sections state; `409` when deleting in-use section |
| `/admin/library` | School content library & folders | `GET /index.php?action=get_tree`, `list_all_folders`, `create_folder_meta`, `create_folder`, `update_folder`, `move_folder`, `DELETE /index.php?action=folder` | Root `folder_id=0` | Same folder capabilities; no binary documents (`GAP-PRE-02`) | Empty folder state |
| `/admin/folder-permissions` | Student folder enrollments | `GET /index.php?action=list_enrollments`, `GET /folder_access.php`, `POST /index.php?action=Student_access`, `POST /folder_access.php` | Students & folders | No explicit unenroll/revoke endpoint documented | Empty enrollment table |
| `/admin/approvals` | Teacher folder deletion requests | `GET /index.php?action=list_delete_requests`, `POST /index.php?action=approve_delete_folder`, `POST /index.php?action=reject_delete_folder` | School context | None | "No pending deletion requests" empty state; `404` already processed |
| `/admin/videos` | Video management | `POST /index.php?action=add_video`, `PUT /index.php?action=update_video`, `PUT /index.php?action=move_video`, `DELETE /index.php?action=video` | Folder ID | **GAP**: No direct video file upload (`GAP-PRE-01`) | Draft/published indicator |
| `/admin/documents` | Document & resource management | *(None in API)* | — | **BLOCKED (`GAP-PRE-02`)**: Backend has no document/binary endpoints (`docs/BACKEND_EXTENSION_PROPOSAL.md`) | Explicit "Backend capability not yet implemented" state |
| `/admin/mcqs` | MCQ management | `GET /mcqs.php`, `POST /mcqs.php`, `PUT /mcqs.php`, `DELETE /mcqs.php`, `POST /mcqs.php?action=delete_video_mcqs` | `video_id` | None | Empty bank state |
| `/admin/timetable` | Timetable configuration & scheduling | `GET /timetable.php`, `POST /timetable.php?action=save_config`, `GET /timetable.php?action=available_teachers`, `POST /timetable.php`, `DELETE /timetable.php` | Classes, sections, subjects | None | Empty timetable grid; `409` clash error |

---

## 4. Student Portal (`/student/*`)

| Route | Purpose | Required API Operations | Loading Dependencies | Missing Capabilities | Empty & Error States |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `/student` | Personalized dashboard | `GET /api/auth/me.php`, `GET /index.php?action=student_login`, `GET /timetable.php` | `me.php` (`stu_id`, `class_id`, `section_id`) | No student progress/analytics endpoint (`GAP-PRE-04`) | Empty enrolled courses / timetable states |
| `/student/courses` & `/student/courses/:folderId` | Assigned class, enrolled folders & course browser | `GET /index.php?action=student_login`, `GET /index.php?action=get_tree`, `GET /ac.php` | `stu_id`, `folder_id` | Handles `expanded_single_class: true` | `403` access denied if unenrolled; empty folder state |
| `/student/lesson/:videoId` | Video lesson player | `GET /index.php?action=get_tree` (video metadata), `GET /ac.php` | `folder_id`, `student_id` | YouTube & external video URLs supported; direct uploaded video streaming (`Range`) not confirmed (`GAP-PRE-01`) | `403` for draft/unauthorized video |
| `/student/resources` | Learning documents & downloads | *(None in API)* | — | **BLOCKED (`GAP-PRE-02`)**: No document preview/download endpoints | Explicit "Document resources unavailable pending backend support" state |
| `/student/quiz/:videoId` | Non-repeating 5-question MCQ practice | `GET /mcqs.php?video_id=...&mode=quiz&limit=5&exclude_ids=...` | `video_id` (published) | None | `403` on draft video; `pool_reset` notification when bank cycles |
| `/student/timetable` | Personal timetable | `GET /timetable.php` (scoped by `school_id`, `class_id`, `section_id`) | `me.php` | None | Empty timetable state |
| `/student/profile` | Student profile | `GET /api/auth/me.php` | JWT session | **PARTIAL (`GAP-PRE-03`)**: Read-only; no self-service profile edit endpoint | Read-only profile view with notice |
