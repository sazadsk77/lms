# API Contract — LMS v3

> **Audit Status**: `OPENAPI_AUDITED` (`2026-12-13 21:38 +05:30`)
>
> **Runtime Status**: `UNVERIFIED` (Safe read-only spec retrieval & CORS preflight verified; authenticated runtime payloads require dedicated test accounts per `docs/API_TEST_PLAN.md`).

---

## 1. OpenAPI Specification Metadata (`P01-T01`)
- **Source URL**: `https://lms.childinfo.in/lms_v3/openapi.json`
- **Local Verified Copy**: [docs/api/openapi.json](./api/openapi.json)
- **Retrieval Timestamp**: `2026-12-13 21:37 +05:30` (HTTP `200 OK`, `Content-Type: application/json; charset=UTF-8`)
- **API Title & Version**: `LMS v3 Multi-School Platform API` (`3.0.0`)
- **OpenAPI Version**: `3.0.3`
- **File Size**: `52,642` bytes
- **SHA-256 Checksum**: `CEEEBE0FEDFC50EC11F7D2A3E70DE0AD12B6CE8B21890E711F2A68DC93D0D974`
- **Total Unique Paths**: `46` (note: PHP action-based endpoints share physical `.php` files differentiated by `?action=...`)
- **Total Documented HTTP Operations**: `63`
- **Tags (7)**: `Authentication`, `Catalog & Folders`, `Videos & Access Control`, `MCQs & Quizzes`, `Timetable`, `Schools, Classes & Sections`, `Students, Teachers & Parents`
- **Security Scheme**: `BearerAuth` (`type: http`, `scheme: bearer`, `bearerFormat: JWT`, HS256)
- **Sensitive Example Audit**: `0` JWTs (`eyJ...`) and `0` secrets found in `openapi.json`; `password` appears only in schema definitions and example placeholder `"Lms@123"`.
- **Quirk Observed**: `ErrorResponse` defines both `"Success"` (capital S) and `"success"` (lowercase s), which causes case-insensitive JSON parsers (e.g., Windows PowerShell `ConvertFrom-Json`) to fail. Standard `JSON.parse` / Axios / Zod handle case-sensitive keys cleanly, and frontend error parsing should check `data?.message` and `data?.success ?? data?.Success`.

---

## 2. Category Contract Documents
Every operation's full query/path parameters, `application/json` request body schema, required/optional fields, and documented response codes are cataloged in:
1. [01-authentication.md](./api/contracts/01-authentication.md) (`9` ops)
2. [02-catalog-and-folders.md](./api/contracts/02-catalog-and-folders.md) (`14` ops)
3. [03-videos-and-access-control.md](./api/contracts/03-videos-and-access-control.md) (`11` ops)
4. [04-mcqs-and-quizzes.md](./api/contracts/04-mcqs-and-quizzes.md) (`5` ops)
5. [05-timetable.md](./api/contracts/05-timetable.md) (`5` ops)
6. [06-schools-classes-and-sections.md](./api/contracts/06-schools-classes-and-sections.md) (`8` ops)
7. [07-students-teachers-and-parents.md](./api/contracts/07-students-teachers-and-parents.md) (`11` ops)

---

## 3. Authentication Audit (`P01-T03`)

### 3.1 Endpoints
- **Unified Login**: `POST /api/auth/login.php` (Public)
  - **Request Fields** (`LoginRequest`): `username` (required string: Student Admission ID or registered mobile number), `password` (required string), `role` (optional enum: `"student" | "parent" | "teacher" | "admin" | "Superadmin"`).
  - **Success Response (`200`)** (`LoginSuccessResponse`): `success` (boolean), `token` (string — HS256 JWT valid for **7 days**), `role` (string), `user` (object), `schools` (array of objects, populated for `parent` accounts).
  - **Multi-Role Disambiguation**: If one mobile number matches multiple roles with the same password, the endpoint returns `200` with `choose_role: true` (per operation description) so the client can re-submit with an explicit `role`.
  - **Failure Responses**: `400` (missing credentials or invalid role), `401` (account not found or incorrect password).
- **Role-Locked Logins**: `POST /api/auth/student_login.php`, `teacher_login.php`, `admin_login.php`, `parent_login.php`, `superadmin_login.php` (all Public, same `LoginRequest` schema).
- **Token Verification**: `GET /api/auth/verify_token.php` and `POST /api/auth/verify_token.php` (`BearerAuth`). Validates HS256 JWT signature, expiration, and optional expected claims (`expected_id`, `expected_role`, `expected_username`, `expected_school_id`). Returns `401` on missing/expired/mismatched token.
- **Current User Profile**: `GET /api/auth/me.php` (`BearerAuth`). Decodes Bearer JWT and returns fresh role-specific profile fields (including assigned classes/sections for teachers). Returns `401` (invalid/expired token) or `404` (user record not found).

### 3.2 Exact Role Identifiers
Documented verbatim in `LoginRequest.properties.role` and `info.description`:
- `Superadmin` (capital `S`)
- `admin` (lowercase — School Admin)
- `teacher` (lowercase)
- `parent` (lowercase)
- `student` (lowercase)

### 3.3 Unsupported Authentication Features (Confirmed Absent in OpenAPI)
- **No Refresh Token Endpoint**: JWTs expire after 7 days; no refresh endpoint exists.
- **No Logout / Token Revocation Endpoint**: Logout is strictly client-side token disposal.
- **No Self-Service Profile Update Endpoint**: `GET /api/auth/me.php` is read-only; no `PUT`/`PATCH` profile endpoint exists for students or other users (except School Admin updating student onboarding details via `PUT /student_manage.php`, or Superadmin resetting School Admin password via `PUT /school_onboard.php`).
- **Response `user` Object Fields**: `LoginSuccessResponse.user` is typed as generic `object` without nested property definitions in `openapi.json`; exact field names (`id`, `school_id`, `adm_id`, etc.) are `UNVERIFIED` until runtime test-account inspection.

---

## 4. Academic & Administration Business Rules (`P01-T06`)

1. **School Onboarding & Shared Content**:
   - `POST /school_onboard.php` creates a school and its initial School Admin account (`school_name`, `shortcode`, `managed_by`, `mobile_no`, `address`, optional `password`, optional `include_superadmin_content`).
   - `PUT /school_onboard.php` updates school details, resets School Admin password (`new_password`), or toggles `include_superadmin_content`.
2. **Classes & Sections**:
   - `POST /onboard_class.php` creates a class and optionally auto-creates sections (`create_sections`, `num_sections`, `section_names`, `medium`).
   - `DELETE /sections.php?section_id=...` only deletes unused sections (`409` on conflict if in use).
3. **Student, Teacher & Parent Onboarding + Promotion/Reassignment**:
   - `POST /onboard_student.php` (alias: `/Student_onbaording.php`) onboards a student + links/creates parent (`existing_parent_id` or `parent_name`/`parent_mobile`) and grants implicit class folder access.
   - `PUT /student_manage.php` (and `POST /student_manage.php?action=reassign`) is **School Admin only**; fixes mistaken onboarding (`class_id`, `section_id`, `name`, `adm_id`, `parent_id`, `password`, `keep_old_class_folder`) and syncs `adm_id` to `login_credentials`.
   - `POST /student_manage.php?action=promote` is **School Admin only**; promotes single (`student_id`), selected (`student_ids`), or bulk (`from_class_id`, optional `from_section_id`) students to `(to_class_id, to_section_id)` and syncs implicit class folder access (`remove_old_class_folder`).
4. **Hierarchical Folders & Teacher Deletion Approval**:
   - `GET /index.php?action=get_tree` uses `folder_id=0` for root folders/classes, and supports `owner=Superadmin` or `owner=<SchoolName>` inside Superadmin Master Library.
   - `DELETE /index.php?action=folder` is restricted to **Admin / Superadmin**.
   - Teachers cannot delete folders directly; they submit `POST /index.php?action=request_delete_folder` (`201`, `409` duplicate). School Admin/Superadmin lists (`list_delete_requests`), approves (`approve_delete_folder` — permanently deletes), or rejects (`reject_delete_folder`).
5. **Video Publishing & Non-Repeating 5-Question Quiz Lifecycle**:
   - `POST /index.php?action=add_video` creates a video in **`draft`** state until `>= 1` MCQ is added.
   - `POST /mcqs.php` creates an MCQ and **auto-publishes** the video.
   - `DELETE /mcqs.php` or `POST /mcqs.php?action=delete_video_mcqs` (bulk delete: **Admin / Superadmin only**) reverts `video_status` to `draft` if `0` MCQs remain.
   - `GET /mcqs.php` supports `mode`, `limit`, `exclude_ids` to draw non-repeating random quiz slices (default 5-question practice), returning `mcqs`, `question_ids`, `total_bank_count`, and `pool_reset`. Students receive `403` on `draft` videos.
6. **Timetable Configuration & Clash-Free Scheduling**:
   - `POST /timetable.php?action=save_config` stores `num_periods` and `same_for_all_days` per `school_id`.
   - `GET /timetable.php?action=available_teachers` returns free subject-specialized teachers for `(school_id, period_no, subject_id, same_for_all_days, day_of_week)`.
   - `POST /timetable.php` books a period for one day or all 6 weekdays (`same_for_all_days: true`), enforcing teacher subject specialization and preventing double-booking (`409` on conflict).

---

## 5. CORS & Connectivity Audit (`P01-T07`)

Safe non-destructive HTTP checks executed on `2026-12-13` from `Origin: http://localhost:5173`:

| Check | Status | `Access-Control-Allow-Origin` | `Access-Control-Allow-Methods` | `Access-Control-Allow-Headers` | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET /openapi.json` | `200` | *(not set on static file)* | — | — | `Content-Type: application/json; charset=UTF-8`, CDN `hcdn` (`x-hcdn-cache-status: DYNAMIC`) |
| `OPTIONS /api/auth/login.php` | `200` | `*` | `POST, OPTIONS` | `Content-Type, Authorization` | Preflight passes cleanly |
| `GET /api/auth/me.php` (no token) | `401` | `*` | `GET, OPTIONS` | `Content-Type, Authorization` | Returns clean JSON `401` with CORS headers |
| `OPTIONS /index.php` (`DELETE`) | `200` | `*` | `GET, POST, PUT, DELETE, OPTIONS` | `Content-Type, Authorization` | Full CRUD preflight supported |
| `OPTIONS /mcqs.php` (`DELETE`) | `200` | `*` | `GET, POST, PUT, DELETE, OPTIONS` | `Content-Type, Authorization` | Full CRUD preflight supported |
| `OPTIONS /timetable.php` (`DELETE`) | `200` | `*` | `GET, POST, DELETE, OPTIONS` | `Content-Type, Authorization` | Preflight supported |
| `OPTIONS /school_onboard.php` (`DELETE`) | `200` | `*` | `GET, POST, PUT, OPTIONS` | `Content-Type, Authorization` | Preflight supported |

- **Local Development**: Vite can call `https://lms.childinfo.in/lms_v3` directly (CORS allows `*` and `Authorization`), or optionally use a Vite dev proxy if desired.
- **Production Deployment**: No CORS proxy is needed because the PHP backend already emits `Access-Control-Allow-Origin: *` and allows `Authorization` and `Content-Type`. Note: if production later restricts `Access-Control-Allow-Origin` to specific domains, the deployed frontend origin must be whitelisted server-side.

---

## 6. Phase 04 Authentication Contract Notes (`2026-12-13`)
- Frontend implementation in `src/api/contracts/auth.ts` and `src/api/services/authService.ts` strictly uses `POST /api/auth/login.php`, `GET`/`POST /api/auth/verify_token.php`, and `GET /api/auth/me.php` (never passing JWTs in URL query strings).
- `choose_role: true` role list fields (`roles` / `available_roles` / `options`) and nested `user` object fields (`id`, `school_id`, `adm_id`, `name`, `username`) remain defensively parsed via Zod `.passthrough()` and `unknown` because formal response schemas are omitted in `openapi.json` (`P04-T16` runtime verification `BLOCKED` pending test accounts).

---

## 7. Phase 06 School Onboarding Contract Notes (`2026-12-13`)
- `GET /school_onboard.php?school_id=...`, `POST /school_onboard.php`, and `PUT /school_onboard.php` (details update, `new_password` reset, `include_superadmin_content` toggle) are integrated in `superadminService.ts`.
- Omitted/blank optional fields in `SchoolEditDialog` are excluded from the `PUT` payload rather than overwriting with empty strings or `null` (`P06-T16` live mutation verification `BLOCKED`).

---

## 8. Phase 07 School Admin Read Contract Notes (`2026-12-13`)
- Integrated `GET /student_manage.php`, `GET /onboard_teacher.php`, `GET /onboard_class.php`, `GET /sections.php`, `GET /index.php?action=get_content_groups`, and `GET /index.php?action=list_delete_requests` scoped strictly by authenticated `school_id` (`P07-T16` runtime payloads remain `UNVERIFIED`).
