# API Verification & Test Plan — LMS v3

> **Safety Rule**: Never execute `POST`, `PUT`, or `DELETE` requests against the production backend (`https://lms.childinfo.in/lms_v3`) during development or automated testing. Never attempt random credentials or expose real student data.

---

## 1. Operation Classification Summary
All **63** HTTP operations in `docs/api/openapi.json` are currently classified as:
- **`DOCUMENTED` (Runtime: `UNVERIFIED`)**: `63` operations (present in `openapi.json`, not yet runtime-tested with authenticated test accounts).
- **Safe Read-Only Probes `VERIFIED` in Phase 01**:
  - `GET /openapi.json` -> `200 OK`
  - `OPTIONS /api/auth/login.php`, `/index.php`, `/mcqs.php`, `/timetable.php`, `/school_onboard.php` -> `200 OK` with `Access-Control-Allow-Origin: *`
  - `GET /api/auth/me.php` (unauthenticated) -> `401 Unauthorized` with JSON content type and CORS headers.
- **`MISSING` (from API)**: Direct binary video/document uploads, generic document CRUD, HTTP `Range` video streaming, self-service profile update, analytics aggregation, refresh/logout endpoints (tracked in `docs/API_GAP_REPORT.md`).

---

## 2. Safe Verification Strategy

### Stage A — Public & Unauthenticated Contract Checks (Safe on Production)
- Verify `401` JSON response shape on protected `GET` endpoints when `Authorization` header is absent.
- Verify CORS `OPTIONS` preflight headers for all physical PHP endpoints (`/api/auth/login.php`, `/index.php`, `/mcqs.php`, `/timetable.php`, `/school_onboard.php`, `/onboard_class.php`, `/sections.php`, `/onboard_student.php`, `/onboard_teacher.php`, `/student_manage.php`, `/folder_access.php`, `/ac.php`).

### Stage B — Authenticated Read-Only Verification (Requires Dedicated Test Accounts)
Before Phase 04+ integration, request dedicated non-production test accounts (one each for `Superadmin`, `admin`, `student` — ideally on a staging clone of `lms_v3`):
1. Authenticate via `POST /api/auth/login.php` and capture exact `LoginSuccessResponse.user` shape (redact token/PII from all logs).
2. Call `GET /api/auth/verify_token.php` and `GET /api/auth/me.php` to confirm JWT claims and profile schema.
3. Execute read-only `GET` requests per role (`school_onboard.php`, `get_content_groups`, `get_tree`, `student_login`, `list_classes`, `onboard_class.php`, `sections.php`, `list_students`, `onboard_teacher.php`, `student_manage.php`, `mcqs.php`, `timetable.php`) to capture exact response JSON shapes for TypeScript/Zod definitions.
4. Verify `403` isolation boundaries (e.g., `student` calling `student_manage.php` or draft video `mcqs.php`).

### Stage C — Write & E2E Mutation Testing (Staging / Mocked Only)
- Execute `POST`/`PUT`/`DELETE` tests **only** against a dedicated staging environment or deterministic MSW/Playwright network mocks—never against production data.

---

## 3. Phase 04 Status Update (`2026-12-13`)
- **Stage A (Unauthenticated / CORS)**: `VERIFIED` (Phase 01).
- **Isolated Automated Auth Tests**: `PASSED` (`33/33` Vitest unit/integration tests, `12/12` Playwright tests with mocked `/api/auth/*` responses).
- **Stage B (`P04-T16` Authenticated Runtime Verification)**: **`BLOCKED`** — Dedicated non-production test accounts (`Superadmin`, `admin`, `student`) or staging environment have not been provided yet.

---

## 4. Phase 06 Status Update (`2026-12-13`)
- **Automated Isolated Tests**: `PASSED` (`42/42` Vitest tests, `14/14` Playwright tests with fail-closed `https://lms.childinfo.in/lms_v3/**` guard + CORS `OPTIONS` mock handling).
- **Stage C (`P06-T16` Live School Mutations)**: **`BLOCKED`** — School onboarding, edit, password reset, and shared content toggle must NOT run against production schools without a dedicated staging environment or explicit authorization.

---

## 5. Phase 07 Status Update (`2026-12-13`)
- **Automated Isolated Tests**: `PASSED` (`47/47` Vitest tests, `16/16` Playwright tests with fail-closed production network guard).
- **Stage B (`P07-T16` Live Admin Read Verification)**: **`BLOCKED`** — Dedicated non-production `admin` credentials unavailable.
