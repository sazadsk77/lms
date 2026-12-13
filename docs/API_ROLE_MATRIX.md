# API Role & Permission Matrix — LMS v3

> **Verification Distinction**: All classifications below are **`DOCUMENTED`** (derived from `docs/api/openapi.json` descriptions, security schemes, and parameters). Runtime enforcement is **`UNVERIFIED`** until tested with approved role-scoped test accounts.

## 1. Authoritative Role Identifiers
- `Superadmin` — Platform-wide governance, school onboarding, impersonation (`?school_id=...`), Master Library (`?owner=Superadmin` or `?owner=<school_name>`).
- `admin` — School Admin; school-isolated management of classes, sections, timetable, student/teacher onboarding, promotions/reassignments, enrollments, folder approvals, catalog & MCQ CRUD.
- `teacher` — Class/section content authoring, topic MCQs, folder delete requests, personal timetable (portal deferred per project scope).
- `parent` — School-isolated view of linked children, child courses, MCQs, timetable (portal deferred per project scope).
- `student` — Class & enrolled folders, published video lectures, non-repeating 5-question MCQ practice, personal timetable.

**Legend**:
- `ALLOWED` — Explicitly permitted for this role per OpenAPI documentation.
- `DENIED` — Explicitly restricted/forbidden for this role per OpenAPI documentation.
- `CONDITIONAL` — Permitted under school-isolation, ownership, enrollment, or published-status constraints.
- `UNDOCUMENTED` — OpenAPI spec does not explicitly state whether this role may call the endpoint.

---

## 2. Permission Matrix

### A. Authentication (Public & Self-Service)
| Operation | `Superadmin` | `admin` | `teacher` | `parent` | `student` | Notes / Isolation |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `POST /api/auth/login.php` | `ALLOWED` | `ALLOWED` | `ALLOWED` | `ALLOWED` | `ALLOWED` | Public; returns `choose_role: true` on multi-role mobile match |
| `POST /api/auth/superadmin_login.php` | `ALLOWED` | `DENIED` | `DENIED` | `DENIED` | `DENIED` | Role-locked |
| `POST /api/auth/admin_login.php` | `DENIED` | `ALLOWED` | `DENIED` | `DENIED` | `DENIED` | Role-locked |
| `POST /api/auth/teacher_login.php` | `DENIED` | `DENIED` | `ALLOWED` | `DENIED` | `DENIED` | Role-locked |
| `POST /api/auth/parent_login.php` | `DENIED` | `DENIED` | `DENIED` | `ALLOWED` | `DENIED` | Role-locked |
| `POST /api/auth/student_login.php` | `DENIED` | `DENIED` | `DENIED` | `DENIED` | `ALLOWED` | Role-locked |
| `GET` / `POST /api/auth/verify_token.php` | `ALLOWED` | `ALLOWED` | `ALLOWED` | `ALLOWED` | `ALLOWED` | Validates HS256 JWT + optional expected claim checks |
| `GET /api/auth/me.php` | `ALLOWED` | `ALLOWED` | `ALLOWED` | `ALLOWED` | `ALLOWED` | Returns caller's fresh role-specific profile |

### B. Schools, Classes & Sections
| Operation | `Superadmin` | `admin` | `teacher` | `parent` | `student` | Notes / Isolation |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET /school_onboard.php` | `ALLOWED` | `CONDITIONAL` | `UNDOCUMENTED` | `UNDOCUMENTED` | `UNDOCUMENTED` | Superadmin lists all schools; school-level isolation expected |
| `POST /school_onboard.php` | `ALLOWED` | `DENIED` | `DENIED` | `DENIED` | `DENIED` | Superadmin school + admin onboarding |
| `PUT /school_onboard.php` | `ALLOWED` | `UNDOCUMENTED` | `DENIED` | `DENIED` | `DENIED` | Update school, reset admin password, toggle `include_superadmin_content` |
| `GET /onboard_class.php` | `CONDITIONAL` | `ALLOWED` | `UNDOCUMENTED` | `UNDOCUMENTED` | `UNDOCUMENTED` | School-isolated (`school_id` for Superadmin impersonation) |
| `POST /onboard_class.php` | `CONDITIONAL` | `ALLOWED` | `DENIED` | `DENIED` | `DENIED` | School-isolated |
| `GET /sections.php` | `CONDITIONAL` | `ALLOWED` | `UNDOCUMENTED` | `UNDOCUMENTED` | `UNDOCUMENTED` | School-isolated |
| `POST /sections.php` | `CONDITIONAL` | `ALLOWED` | `DENIED` | `DENIED` | `DENIED` | School-isolated |
| `DELETE /sections.php` | `CONDITIONAL` | `ALLOWED` | `DENIED` | `DENIED` | `DENIED` | Deletes unused section only (`409` if in use) |

### C. Students, Teachers & Parents
| Operation | `Superadmin` | `admin` | `teacher` | `parent` | `student` | Notes / Isolation |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET/POST /onboard_student.php` (& `/Student_onbaording.php`) | `CONDITIONAL` | `ALLOWED` | `UNDOCUMENTED` | `DENIED` | `DENIED` | School-isolated; grants implicit class folder access |
| `GET/POST /onboard_teacher.php` | `CONDITIONAL` | `ALLOWED` | `DENIED` | `DENIED` | `DENIED` | School-isolated |
| `GET /parent_api.php` | `UNDOCUMENTED` | `UNDOCUMENTED` | `UNDOCUMENTED` | `ALLOWED` | `DENIED` | School-isolated view of linked children |
| `GET /student_manage.php` | `DENIED` | `ALLOWED` | `DENIED` | `DENIED` | `DENIED` | Explicitly documented `Admin Only` |
| `PUT /student_manage.php` | `DENIED` | `ALLOWED` | `DENIED` | `DENIED` | `DENIED` | Explicitly documented `School Admin only` |
| `POST /student_manage.php?action=promote` | `DENIED` | `ALLOWED` | `DENIED` | `DENIED` | `DENIED` | Explicitly documented `School Admin only` |
| `POST /student_manage.php?action=reassign` | `DENIED` | `ALLOWED` | `DENIED` | `DENIED` | `DENIED` | Explicitly documented `Admin Only` |

### D. Catalog, Folders & Deletion Approvals
| Operation | `Superadmin` | `admin` | `teacher` | `parent` | `student` | Notes / Isolation |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET /index.php?action=get_content_groups` | `ALLOWED` | `ALLOWED` | `UNDOCUMENTED` | `UNDOCUMENTED` | `CONDITIONAL` | Lists Superadmin & school content groups |
| `GET /index.php?action=get_tree` | `ALLOWED` | `CONDITIONAL` | `CONDITIONAL` | `CONDITIONAL` | `CONDITIONAL` | Master Library uses `owner=Superadmin` or `owner=<SchoolName>`; school/enrollment isolated |
| `GET /index.php?action=student_login` | `UNDOCUMENTED` | `UNDOCUMENTED` | `UNDOCUMENTED` | `CONDITIONAL` | `ALLOWED` | Student's implicit class folder + enrolled folders |
| `GET /index.php?action=list_all_folders` | `ALLOWED` | `CONDITIONAL` | `CONDITIONAL` | `DENIED` | `DENIED` | Dropdown paths scoped by `school_id`/`owner`/`teacher_id` |
| `GET /index.php?action=list_classes` | `ALLOWED` | `ALLOWED` | `UNDOCUMENTED` | `UNDOCUMENTED` | `UNDOCUMENTED` | Optionally filtered by `school_id` |
| `GET /index.php?action=create_folder_meta` | `ALLOWED` | `ALLOWED` | `CONDITIONAL` | `DENIED` | `DENIED` | Metadata for folder modal |
| `POST /index.php?action=create_folder` | `ALLOWED` | `ALLOWED` | `CONDITIONAL` | `DENIED` | `DENIED` | Creates Master or School folder |
| `PUT /index.php?action=update_folder` | `ALLOWED` | `CONDITIONAL` | `CONDITIONAL` | `DENIED` | `DENIED` | Rename folder (`403` on unauthorized owner) |
| `PUT /index.php?action=move_folder` | `ALLOWED` | `CONDITIONAL` | `CONDITIONAL` | `DENIED` | `DENIED` | Move folder to new parent |
| `DELETE /index.php?action=folder` | `ALLOWED` | `ALLOWED` | `DENIED` | `DENIED` | `DENIED` | Explicitly documented `Admin / Superadmin` |
| `POST /index.php?action=request_delete_folder` | `UNDOCUMENTED` | `UNDOCUMENTED` | `ALLOWED` | `DENIED` | `DENIED` | Teacher deletion request workflow |
| `GET /index.php?action=list_delete_requests` | `ALLOWED` | `ALLOWED` | `UNDOCUMENTED` | `DENIED` | `DENIED` | Scoped by `school_id` |
| `POST /index.php?action=approve_delete_folder` | `ALLOWED` | `ALLOWED` | `DENIED` | `DENIED` | `DENIED` | Approves & permanently deletes folder |
| `POST /index.php?action=reject_delete_folder` | `ALLOWED` | `ALLOWED` | `DENIED` | `DENIED` | `DENIED` | Rejects deletion request |

### E. Videos, Access Control & MCQs
| Operation | `Superadmin` | `admin` | `teacher` | `parent` | `student` | Notes / Isolation |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `POST /index.php?action=add_video` | `ALLOWED` | `ALLOWED` | `CONDITIONAL` | `DENIED` | `DENIED` | Starts in `draft` until `>=1` MCQ added |
| `PUT /index.php?action=update_video` | `ALLOWED` | `ALLOWED` | `CONDITIONAL` | `DENIED` | `DENIED` | Updates title, URL, thumbnail |
| `PUT /index.php?action=move_video` | `ALLOWED` | `ALLOWED` | `CONDITIONAL` | `DENIED` | `DENIED` | Moves video between folders |
| `DELETE /index.php?action=video` | `ALLOWED` | `ALLOWED` | `UNDOCUMENTED` | `DENIED` | `DENIED` | Deletes video |
| `GET /index.php?action=list_students` | `CONDITIONAL` | `ALLOWED` | `UNDOCUMENTED` | `DENIED` | `DENIED` | Scoped by `school_id` |
| `GET /index.php?action=list_enrollments` | `CONDITIONAL` | `ALLOWED` | `UNDOCUMENTED` | `DENIED` | `DENIED` | Explicit folder enrollments |
| `POST /index.php?action=Student_access` & `POST /folder_access.php` | `CONDITIONAL` | `ALLOWED` | `DENIED` | `DENIED` | `DENIED` | Grants student explicit folder access |
| `GET /folder_access.php` | `CONDITIONAL` | `ALLOWED` | `DENIED` | `DENIED` | `DENIED` | Lists students for folder access |
| `GET` / `POST /ac.php` | `ALLOWED` | `ALLOWED` | `UNDOCUMENTED` | `CONDITIONAL` | `CONDITIONAL` | Validates student folder access (`200` / `403`) |
| `GET /mcqs.php` | `ALLOWED` | `ALLOWED` | `ALLOWED` | `CONDITIONAL` | `CONDITIONAL` | Students receive `403` on `draft` videos |
| `POST /mcqs.php` | `ALLOWED` | `ALLOWED` | `CONDITIONAL` | `DENIED` | `DENIED` | Adds MCQ & auto-publishes video |
| `PUT /mcqs.php` | `ALLOWED` | `ALLOWED` | `CONDITIONAL` | `DENIED` | `DENIED` | Updates MCQ |
| `DELETE /mcqs.php` (single `mcq_id`) | `ALLOWED` | `ALLOWED` | `CONDITIONAL` | `DENIED` | `DENIED` | Reverts video to `draft` if 0 MCQs remain |
| `DELETE /mcqs.php` (bulk `video_id`) & `POST /mcqs.php?action=delete_video_mcqs` | `ALLOWED` | `ALLOWED` | `DENIED` | `DENIED` | `DENIED` | Explicitly `Admin / Superadmin Only` |

### F. Timetable
| Operation | `Superadmin` | `admin` | `teacher` | `parent` | `student` | Notes / Isolation |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET /timetable.php` | `CONDITIONAL` | `ALLOWED` | `CONDITIONAL` | `CONDITIONAL` | `CONDITIONAL` | Matrix filtered by `school_id`, `class_id`, `section_id`, `teacher_id` |
| `POST /timetable.php` | `CONDITIONAL` | `ALLOWED` | `DENIED` | `DENIED` | `DENIED` | Clash-free period booking |
| `DELETE /timetable.php` | `CONDITIONAL` | `ALLOWED` | `DENIED` | `DENIED` | `DENIED` | Remove slot (`all_days` optional) |
| `GET /timetable.php?action=available_teachers` | `CONDITIONAL` | `ALLOWED` | `DENIED` | `DENIED` | `DENIED` | Free subject-specialized teachers |
| `POST /timetable.php?action=save_config` | `CONDITIONAL` | `ALLOWED` | `DENIED` | `DENIED` | `DENIED` | Periods-per-day & repeat mode |
