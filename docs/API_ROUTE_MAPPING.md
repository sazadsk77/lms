# Frontend Route-to-API Mapping — LMS v3

> Maps every active frontend route strictly to the `63` documented operations in [docs/api/openapi.json](./api/openapi.json) (`docs/API_CONTRACT.md`).
>
> **Scope Rule**: Deferred features in [docs/DEFERRED_FEATURES.md](./DEFERRED_FEATURES.md) (such as `/admin/documents`, `/student/resources`, binary uploads, or self-service profile editing) are **excluded** from the active application—no placeholder buttons or nonfunctional pages will be created.

---

## 1. Shared Routes

| Route | Purpose | Required API Operations | Roles | Notes & Constraints | Empty & Error States |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `/login` | Unified multi-role login | `POST /api/auth/login.php` | Public | Supports `choose_role: true` multi-role mobile disambiguation; preserves `teacher`/`parent` enum compatibility | `400` validation error; `401` invalid credentials; role selector prompt |
| `/session-expired` (or modal/redirect) | Session validation & expiry | `GET /api/auth/verify_token.php`, `GET /api/auth/me.php` | All authenticated | No refresh endpoint; `401` clears session and redirects to `/login` | Redirect to `/login` with session-expired notice |
| `/profile` | Read-only authenticated user profile | `GET /api/auth/me.php` | `Superadmin`, `admin`, `student` | Strictly read-only (self-service profile updates are `DEFERRED`) | `401`/`404` error state |

---

## 2. Superadmin Portal (`/superadmin/*`)

| Route | Purpose | Required API Operations | Loading Dependencies | Notes & Constraints | Empty & Error States |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `/superadmin` | Platform dashboard | `GET /school_onboard.php`, `GET /index.php?action=get_content_groups`, `GET /index.php?action=list_delete_requests` | `me.php` -> schools & groups | Summary KPIs derived strictly from existing list endpoints | Zero-schools onboarding CTA; retryable `401`/`500` banner |
| `/superadmin/schools` | School list & onboarding | `GET /school_onboard.php`, `POST /school_onboard.php` | None | No school delete endpoint in API | Empty school catalog + "Onboard School" CTA; `409` conflict |
| `/superadmin/schools/:schoolId` | School details, settings & admin password reset | `GET /school_onboard.php?school_id=...`, `PUT /school_onboard.php` | `schoolId` param | Supports `include_superadmin_content` toggle & `new_password` | `404` school not found; form validation errors |
| `/superadmin/context` | School context switcher | `GET /school_onboard.php` + `?school_id=...` on supported scoped endpoints | Active school list | `student_manage.php` is `Admin Only` (`403` handled cleanly) | Banner showing active school context; exit-context action |
| `/superadmin/library` | Master Library & hierarchical folders | `GET /index.php?action=get_tree` (`owner=Superadmin` or `<SchoolName>`), `list_all_folders`, `create_folder_meta`, `create_folder`, `update_folder`, `move_folder`, `DELETE /index.php?action=folder` | `get_content_groups` | Folders + URL-based videos only | Empty folder state with "Create Folder" / "Add Video URL" |
| `/superadmin/videos` | URL-based video management | `POST /index.php?action=add_video`, `PUT /index.php?action=update_video`, `PUT /index.php?action=move_video`, `DELETE /index.php?action=video` | Target `folder_id` | YouTube & compatible video URLs only; draft until `>=1` MCQ | Draft vs Published badge; `404`/`400` feedback |
| `/superadmin/mcqs` | MCQ management | `GET /mcqs.php`, `POST /mcqs.php`, `PUT /mcqs.php`, `DELETE /mcqs.php`, `POST /mcqs.php?action=delete_video_mcqs` | `video_id` | Adding MCQ auto-publishes video; 0 MCQs reverts to draft | Empty MCQ bank notice |

---

## 3. School Admin Portal (`/admin/*`)

| Route | Purpose | Required API Operations | Loading Dependencies | Notes & Constraints | Empty & Error States |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `/admin` | School Admin dashboard | `GET /onboard_class.php`, `GET /index.php?action=list_students`, `GET /onboard_teacher.php`, `GET /index.php?action=list_delete_requests` | `me.php` (`school_id`) | Summary KPIs derived strictly from existing list endpoints | Empty onboarding checklist; `401`/`403` guard |
| `/admin/students` & `/admin/students/onboard` | Student management & onboarding | `GET /index.php?action=list_students`, `GET /onboard_student.php`, `POST /onboard_student.php` | Classes & sections | Canonical `onboard_student.php`; no student delete endpoint | Empty student table + "Onboard Student" CTA; `409` duplicate `adm_id` |
| `/admin/students/promote` | Student promotion & reassignment | `GET /student_manage.php`, `PUT /student_manage.php`, `POST /student_manage.php?action=promote`, `POST /student_manage.php?action=reassign` | Classes & sections | `Admin Only` | Empty class/section filter result; `400`/`403`/`409` feedback |
| `/admin/teachers` & `/admin/teachers/onboard` | Teacher management & onboarding | `GET /onboard_teacher.php`, `POST /onboard_teacher.php` | Subjects list | No teacher edit/delete endpoint in API | Empty faculty table + "Onboard Teacher" CTA; `409` conflict |
| `/admin/parents` | Linked parent directory | `GET /onboard_student.php` (existing `parents` metadata), `GET /index.php?action=list_students` | School context | Read-only parent linkage overview (parents are created during student onboarding) | Empty state explaining parent linking via student onboarding |
| `/admin/classes` & `/admin/sections` | Class & section management | `GET /onboard_class.php`, `POST /onboard_class.php`, `GET /sections.php`, `POST /sections.php`, `DELETE /sections.php` | School context | Only unused sections can be deleted (`409` if in use) | Empty classes/sections state; `409` conflict feedback |
| `/admin/library` | School content library & folders | `GET /index.php?action=get_tree`, `list_all_folders`, `create_folder_meta`, `create_folder`, `update_folder`, `move_folder`, `DELETE /index.php?action=folder` | Root `folder_id=0` | Folders + URL-based videos only | Empty folder state |
| `/admin/folder-permissions` | Student folder enrollments | `GET /index.php?action=list_enrollments`, `GET /folder_access.php`, `POST /index.php?action=Student_access`, `POST /folder_access.php` | Students & folders | Grant access only (no revoke endpoint in API) | Empty enrollment table |
| `/admin/approvals` | Teacher folder deletion requests | `GET /index.php?action=list_delete_requests`, `POST /index.php?action=approve_delete_folder`, `POST /index.php?action=reject_delete_folder` | School context | Permanent deletion on approval | "No pending deletion requests" empty state; `404` already processed |
| `/admin/videos` | URL-based video management | `POST /index.php?action=add_video`, `PUT /index.php?action=update_video`, `PUT /index.php?action=move_video`, `DELETE /index.php?action=video` | Folder ID | YouTube & compatible video URLs only | Draft/published indicator |
| `/admin/mcqs` | MCQ management | `GET /mcqs.php`, `POST /mcqs.php`, `PUT /mcqs.php`, `DELETE /mcqs.php`, `POST /mcqs.php?action=delete_video_mcqs` | `video_id` | Bulk delete restricted to Admin/Superadmin | Empty bank state |
| `/admin/timetable` | Timetable configuration & scheduling | `GET /timetable.php`, `POST /timetable.php?action=save_config`, `GET /timetable.php?action=available_teachers`, `POST /timetable.php`, `DELETE /timetable.php` | Classes, sections, subjects | Clash-free validation (`409` on conflict) | Empty timetable grid |

---

## 4. Student Portal (`/student/*`)

| Route | Purpose | Required API Operations | Loading Dependencies | Notes & Constraints | Empty & Error States |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `/student` | Personalized dashboard | `GET /api/auth/me.php`, `GET /index.php?action=student_login`, `GET /timetable.php` | `me.php` (`stu_id`, `class_id`, `section_id`) | Derived from enrolled folders & personal timetable | Empty enrolled courses / timetable states |
| `/student/courses` & `/student/courses/:folderId` | Assigned class, enrolled folders & course browser | `GET /index.php?action=student_login`, `GET /index.php?action=get_tree`, `GET /ac.php` | `stu_id`, `folder_id` | Handles `expanded_single_class: true` | `403` access denied if unenrolled; empty folder state |
| `/student/lesson/:videoId` | URL-based video lesson player | `GET /index.php?action=get_tree` (video metadata), `GET /ac.php` | `folder_id`, `student_id` | Plays YouTube & browser-compatible external video URLs | `403` for draft/unauthorized video |
| `/student/quiz/:videoId` | Non-repeating 5-question MCQ practice | `GET /mcqs.php?video_id=...&mode=quiz&limit=5&exclude_ids=...` | `video_id` (published) | Tracks `exclude_ids` & handles `pool_reset` | `403` on draft video; `pool_reset` notification |
| `/student/timetable` | Personal timetable | `GET /timetable.php` (scoped by `school_id`, `class_id`, `section_id`) | `me.php` | Read-only class/section schedule | Empty timetable state |
| `/student/profile` | Student profile | `GET /api/auth/me.php` | JWT session | Strictly read-only | `401`/`404` error state |

---

## Teacher Portal Route Mapping (`TEACHER-PORTAL-001`)
- `/teacher/dashboard` -> `TeacherDashboardPage` (`GET /api/auth/me.php`, `GET /timetable.php`, `GET /index.php?action=get_tree`)
- `/teacher/classes` & `/teacher/classes/:classId` -> `TeacherClassesPage`, `TeacherClassDetailsPage` (`GET /api/auth/me.php`, `GET /timetable.php`)
- `/teacher/students` -> `TeacherStudentsUnavailablePage` (`BLOCKED` — `GAP-011`, no API call)
- `/teacher/timetable` -> `TeacherTimetablePage` (`GET /timetable.php`, read-only)
- `/teacher/content` -> `TeacherContentPage` (`get_tree`, `create_folder`, `update_folder`, `move_folder`, `request_delete_folder`, `add_video`, `update_video`, `move_video`, single `mcqs.php`)
- `/teacher/profile` -> `TeacherProfilePage` (`GET /api/auth/me.php`)
