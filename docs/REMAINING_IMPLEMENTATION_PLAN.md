# LMS v3 — Remaining Implementation & Verification Plan

> **Date**: `2026-12-18`  
> **Workspace**: `C:\Projects\lms`  
> **Backend**: `https://lms.childinfo.in/lms_v3` (OpenAPI `3.0.3`, API `3.0.0`, `63` operations across `46` paths)

---

## Classification Legend
- **`IMPLEMENTED` (Verified Locally)**: Built and passing automated unit/Vitest + Playwright mocked E2E verification.
- **`FRONTEND-READY` (Backend Pending)**: Prepared UI/dialogs/contracts ready for activation once backend endpoints exist.
- **`BACKEND-BLOCKED`**: Cannot be activated without backend API/DB changes (see `docs/CONSOLIDATED_BACKEND_REQUIREMENTS.md`).
- **`AWAITING LIVE VERIFICATION`**: Implemented and mocked-verified; requires authorized production/staging credentials (`LIVE-AUDIT-001` Phase 3 gate).

---

## Portal & Feature Classification Matrix

| Portal / Area | Feature / Requirement | Classification | Reference / Notes |
| :--- | :--- | :--- | :--- |
| **Global UI/UX** | Semantic Light/Dark/System themes, responsive layouts, accessible tables/dialogs, real class/folder name resolution | `IMPLEMENTED` / `AWAITING LIVE VERIFICATION` | `UI-THEME-003`, `ADMIN-UI-001` |
| **Auth & Security** | Unified login, multi-role selector, JWT validation, `ProtectedRoute`, school cache isolation, `401` sanitization, logout cleanup | `IMPLEMENTED` / `AWAITING LIVE VERIFICATION` | `BUG-003` fixed; live check pending creds |
| **Auth (`GAP-010`, `GAP-012`)** | Persistent `HttpOnly` cookie sessions, refresh, server logout, Staff Code login | `BACKEND-BLOCKED` | `docs/PERSISTENT_SESSION_API_REQUIREMENTS.md` |
| **Superadmin Portal** | Dashboard, school directory/onboarding/edit/password reset/shared toggle, context switch, Master Library, URL videos, MCQs, delete approvals | `IMPLEMENTED` / `AWAITING LIVE VERIFICATION` | No fabricated stats; school delete/deactivation `BACKEND-BLOCKED` |
| **School Admin — Dashboard** | Real counts/previews, shortcuts, school lock | `IMPLEMENTED` / `AWAITING LIVE VERIFICATION` | `AdminDashboardPage.tsx` |
| **School Admin — Students** | Directory, filters, onboarding, parent link, reassign, promote, bulk Excel/CSV import, **CSV & Excel directory export** | `IMPLEMENTED` / `AWAITING LIVE VERIFICATION` | Export omits passwords/tokens/private parent data |
| **School Admin — Teachers** | Directory, onboarding, **Bulk Excel/CSV teacher import**, **CSV & Excel directory export** | `IMPLEMENTED` / `AWAITING LIVE VERIFICATION` | `BulkTeacherImportDialog.tsx`, `directoryExport.ts` |
| **School Admin — Classes & Sections** | `Classes -> Class -> Section -> Students` direct hierarchy, clickable section cards, preselected Add Student, section create/safe delete | `IMPLEMENTED` / `AWAITING LIVE VERIFICATION` | `ADMIN-UI-002` through `ADMIN-UI-005` |
| **School Admin — Class Edit/Delete (`GAP-015`)** | Three-dot card menu, `ClassEditDialog`, `ClassDeleteDialog` | `FRONTEND-READY` / `BACKEND-BLOCKED` | Disabled with backend-pending notice (`PUT/DELETE /onboard_class.php`) |
| **School Admin — Teacher Assignments (`GAP-013`)** | Admin CRUD for `teacher_classes` / `teacher_sections` | `BACKEND-BLOCKED` | `docs/TEACHER_ASSIGNMENT_API_REQUIREMENTS.md` |
| **School Admin — Content Library** | Grid/List, school vs read-only shared content, folders, URL videos, MCQs, delete requests | `IMPLEMENTED` / `AWAITING LIVE VERIFICATION` | `ADMIN-UI-001` |
| **School Admin — Content Access (`GAP-014`)** | Individual `Student_access` grants (`IMPLEMENTED`); Dynamic class-wide folder access & revocation (`BACKEND-BLOCKED`) | `IMPLEMENTED` (Individual) / `BACKEND-BLOCKED` (Class-wide) | `docs/CLASS_FOLDER_ACCESS_API_REQUIREMENTS.md` |
| **School Admin — Timetable** | Daily/Weekly views, period config, clash detection, **Print Timetable** (`@media print`) | `IMPLEMENTED` / `AWAITING LIVE VERIFICATION` | Subject-free allocation `BACKEND-BLOCKED` (`GAP-009`) |
| **Teacher Portal** | Dashboard, assigned classes, read-only Daily/Weekly timetable (`Free period`), School vs Shared content, URL videos, MCQs, folder delete requests, profile, focus/reconnect revalidation | `IMPLEMENTED` / `AWAITING LIVE VERIFICATION` | `TEACHER-PORTAL-001`, `TEACHER-UI-001` |
| **Teacher — My Students (`GAP-011`)** | Teacher-scoped student directory | `BACKEND-BLOCKED` | `/teacher/students` renders unavailable notice |
| **Student Portal** | 5 adaptive class themes + neutral fallback, Dashboard, My Learning, `ac.php` validation, published-only YouTube/HTTPS player, 5-Q MCQ practice, read-only timetable & profile | `IMPLEMENTED` / `AWAITING LIVE VERIFICATION` | `STUDENT-UI-001` through `STUDENT-UI-004` |
| **Parent Portal** | Explicitly out of scope for current release; auth/data compatibility preserved | `DEFERRED` | Preserved in `roles.ts` & `UnsupportedRolePage` |
