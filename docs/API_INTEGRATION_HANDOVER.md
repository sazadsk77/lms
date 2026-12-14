# API Integration Handover — LMS v3

- **Original API Base URL**: `https://lms.childinfo.in/lms_v3`
- **Swagger Documentation**: `https://lms.childinfo.in/lms_v3/api-docs.html`
- **OpenAPI Specification**: `docs/api/openapi.json` (OpenAPI 3.0.3, API v3.0.0, 46 paths, 63 operations, SHA-256 `ceeebe0fedfc50ec11f7d2a3e70de0ad12b6ce8b21890e711f2a68dc93d0d974`, verified 0 drift on 2026-12-14).
- **Database Architecture**: No new database was created. Authorized frontend mutations write directly to the original PHP backend and original database.

## 1. Service Mapping
- `authService` (`POST /api/auth/login.php`, `GET/POST /api/auth/verify_token.php`, `GET /api/auth/me.php`, role-locked endpoints)
- `superadminService` (`GET/POST/PUT /school_onboard.php`)
- `adminService`, `studentService`, `teacherService` (`onboard_student.php`, `Student_onbaording.php`, `onboard_teacher.php`, `parent_api.php`, `student_manage.php`, `promote`, `reassign`)
- `academicService` (`GET/POST /onboard_class.php`, `GET/POST/DELETE /sections.php`)
- `catalogService` (`index.php?action=get_content_groups|get_tree|list_all_folders|list_classes|create_folder_meta|create_folder|update_folder|move_folder|folder|request_delete_folder|list_delete_requests|approve_delete_folder|reject_delete_folder`)
- `videoService` (`index.php?action=add_video|update_video|move_video|video`)
- `enrollmentService` & `accessService` (`list_students`, `list_enrollments`, `Student_access`, `folder_access.php`, `ac.php`)
- `mcqService` (`GET/POST/PUT/DELETE /mcqs.php`, `delete_video_mcqs`)
- `timetableService` (`GET/POST/DELETE /timetable.php`, `available_teachers`, `save_config`)
- `studentLearningService` (`GET /index.php?action=student_login`)

## 2. Unverified Live Behaviors & Backend Questions
All `13` live verification tasks (`P04-T16`–`P16-T28` + `P17-T17`) remain `BLOCKED` awaiting non-production staging credentials. Key backend questions for staging verification:
1. Exact `ac.php` descendant inheritance vs explicit per-folder checks.
2. Whether `GET /mcqs.php?mode=quiz` omits `correct_option` for `student` tokens.
3. Exact impact of `save_config` (`num_periods` reduction / `same_for_all_days` toggle) on existing timetable slots.
4. Deletion cascade semantics for `DELETE /index.php?action=folder` and `DELETE /index.php?action=video`.
5. Deferred proposals (binary uploads, document management, profile updates) remain documented in `docs/DEFERRED_FEATURES.md`.
