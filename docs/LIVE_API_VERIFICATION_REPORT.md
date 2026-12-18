# Live API Verification Report (`LIVE-AUDIT-001`)

> **Date**: `2026-12-18`  
> **Workspace**: `C:\Projects\lms` (Checkpoint: `1e062ad`)  
> **Backend**: `https://lms.childinfo.in/lms_v3`  
> **Status**: **Phase 1 & Phase 2 `VERIFIED`; Phases 3–11 `BLOCKED` at Test Account & Mutation Approval Gate**

---

## 1. Phase 1 — Project Recovery & Baseline
- **Git Integrity**: `git fsck --full --no-progress` exited `0`; working tree clean at `1e062ad` (`ADMIN-UI-004`).
- **Pre-Audit Backup**: `C:\Projects\lms-pre-live-audit-20261218-1957.bundle` (verified `okay`).
- **Automated Mocked Baseline**: `23/23` Vitest files (`132/132` tests), `43/43` fail-closed Playwright E2E tests, `0` ESLint warnings, production `vite build` passed.

---

## 2. Phase 2 — Live OpenAPI Contract Audit
- **Retrieval**: `GET https://lms.childinfo.in/lms_v3/openapi.json` returned **`HTTP 200`**.
- **Comparison vs `docs/api/openapi.json`**:
  - Live: OpenAPI `3.0.3`, API `3.0.0`, `46` paths, `63` HTTP operations.
  - Local: OpenAPI `3.0.3`, API `3.0.0`, `46` paths, `63` HTTP operations.
  - Added operations: `0`
  - Removed operations: `0`
  - Modified operations: `0`
  - Component schemas match: `true`
- **Audit Conclusion**: Zero OpenAPI drift. All 63 operations are documented, and **all previously recorded backend gaps (`GAP-009` through `GAP-015`) remain `NOT SUPPORTED` on the live backend**.

---

## 3. Phase 3 — Environment & Test Account Safety Gate
- **Staging URL**: Not configured (`.env.example` targets `https://lms.childinfo.in/lms_v3`).
- **Test Accounts**: No Superadmin, School Admin, Teacher, or Student test credentials are stored in the repository (in accordance with security rules).
- **Gate**: Authenticated read-only verification (Phases 4–9) is **`BLOCKED — TEST ACCOUNT REQUIRED`**. Non-production mutation verification (Phase 10) is **`BLOCKED — MUTATION APPROVAL REQUIRED`**.

---

## 4. Consolidated Backend Changes Required (`GAP-009` – `GAP-015`)
1. **`GAP-009` (`ACADEMIC-API-001`)**: Make `subject_id` optional in `POST /onboard_teacher.php`, `GET /timetable.php?action=available_teachers`, and `POST /timetable.php` (`docs/SUBJECT_REMOVAL_API_REQUIREMENTS.md`).
2. **`GAP-010` (`AUTH-SESSION-001`)**: Implement `HttpOnly`/`Secure`/`SameSite` cookie sessions, rotating refresh tokens (`/api/auth/refresh.php`), `/api/auth/session.php`, `/api/auth/logout.php`, credentialed CORS allowlist, and CSRF protection (`docs/PERSISTENT_SESSION_API_REQUIREMENTS.md`).
3. **`GAP-011` (`TEACHER-PORTAL-001`)**: Add `GET /api/teacher/students.php` scoped strictly to the authenticated teacher's school, assigned classes, and assigned sections.
4. **`GAP-012` (`BUG-003`)**: Optionally support Staff ID (`sct_id`) lookup in `POST /api/auth/login.php` and `teacher_login.php`, and return non-enumerating `401` messages.
5. **`GAP-013` (`TEACHER-ASSIGNMENT-001`)**: Add `teacher_class_assignments` CRUD (`/api/admin/teacher_assignments.php`) and server-side class-section authorization (`docs/TEACHER_ASSIGNMENT_API_REQUIREMENTS.md`).
6. **`GAP-014` (`CLASS-ACCESS-001`)**: Add `class_folder_access` mappings, automatic student/teacher inheritance, independent revocation, and nested folder/video/MCQ enforcement (`docs/CLASS_FOLDER_ACCESS_API_REQUIREMENTS.md`).
7. **`GAP-015` (`ADMIN-UI-003`)**: Add `PUT /onboard_class.php` and `DELETE /onboard_class.php` with dependency guards across students, sections, teacher assignments, timetable entries, and linked learning content (`docs/CLASS_MANAGEMENT_API_REQUIREMENTS.md`).
