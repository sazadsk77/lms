# Teacher Portal Extension Roadmap (`TEACHER-PORTAL-001`)

> **Workspace**: `C:\Projects\lms`  
> **Starting Checkpoint**: `5d77a7c`  
> **Scope**: Extend LMS v3 from 3 portals to 4 (`Superadmin`, `admin`, `teacher`, `student`) using the existing 63 documented OpenAPI operations. `parent` remains unsupported until separately authorized.

---

## Phase Overview (`T01`–`T08`)

| Phase | Title | Status | Notes |
| :--- | :--- | :--- | :--- |
| `T01` | API Audit & Teacher Permissions | `COMPLETED` | Audited 63 OpenAPI operations; created `docs/TEACHER_API_ROLE_MATRIX.md` & `GAP-011` (`My Students` blocked) |
| `T02` | Teacher Authentication & Routing | `VERIFIED` (Local) | Added `'teacher'` to `SUPPORTED_PORTAL_ROLES`, `ROLE_HOME_ROUTES`, `PORTAL_NAVIGATION`, `AppRoutes`, `TeacherRoutes.tsx`, `capabilities.ts` |
| `T03` | Teacher Dashboard | `VERIFIED` (Local) | Built `TeacherDashboardPage.tsx` with verified name, school, staff code, qualification, today's timetable preview & shortcuts |
| `T04` | Assigned Classes, Students & Timetable | `VERIFIED` (Local) | Built `TeacherClassesPage.tsx`, `TeacherClassDetailsPage.tsx`, read-only `TeacherTimetablePage.tsx`, and `BLOCKED` notice on `/teacher/students` |
| `T05` | Folder & Video Management | `VERIFIED` (Local) | Built `TeacherContentPage.tsx` reusing `FolderExplorer` + URL-based `add_video`/`update_video`/`move_video` (`delete_video` restricted) |
| `T06` | MCQ Authoring & Deletion Requests | `VERIFIED` (Local) | Enabled `useMcqBankQuery` for `teacher` (single CRUD + preview, no bulk delete) and `RequestDeleteFolderDialog.tsx` (`request_delete_folder`) |
| `T07` | Profile & Visual Refinement | `VERIFIED` (Local) | Built read-only `TeacherProfilePage.tsx` via `GET /api/auth/me.php` + Light/Dark/System semantic design system |
| `T08` | Security & Integration Testing | `VERIFIED` (Local) | `22/22` Vitest files (`113/113` tests), `39/39` Playwright E2E, desktop/mobile Light & Dark screenshots, `5.25s` build, `0` audit vulns |
