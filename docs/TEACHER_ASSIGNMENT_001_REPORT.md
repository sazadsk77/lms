# Teacher Assignment, Timetable & Content Authorization Report (`TEACHER-ASSIGNMENT-001`)

> **Date**: `2026-12-17`  
> **Workspace**: `C:\Projects\lms`  
> **Status**: Frontend strict section-level authorization & dynamic revalidation **`VERIFIED`** locally (`116/116` Vitest, `41/41` Playwright, `0` lint warnings, `0` audit vulns). Admin Class-Section Assignment CRUD remains **`BLOCKED`** (`GAP-013`) pending backend API support.

---

## 1. Existing API Capabilities
- **Supported**:
  - `GET /api/auth/me.php`: Returns teacher's current `assigned_classes` (`class_id`, `class_name`, `section_id`, `section_name`).
  - `GET /onboard_teacher.php` & `POST /onboard_teacher.php`: Lists school teachers and onboards faculty (with mandatory `subject_id` per `GAP-009`).
  - `GET /timetable.php`, `POST /timetable.php`, `DELETE /timetable.php`, `GET /timetable.php?action=available_teachers`: Admin timetable allocation with clash detection; Teacher read-only personal timetable.
- **Not Supported (`GAP-013` — `NOT IMPLEMENTED`)**:
  - No School Admin endpoint exists to add, update, or remove a teacher's permanent `(class_id, section_id)` assignments. Therefore, no nonfunctional "Assign Classes" button was added to `/admin/teachers`.

---

## 2. Implemented Frontend Hardening
1. **Strict Class-Section Content Authorization (`useTeacherQueries.ts`, `catalog.ts`)**:
   - Added `sectionId` parsing on `CatalogFolderItem` in `src/api/contracts/catalog.ts`.
   - Hardened `isTeacherWritableFolder(folder, identity)` so:
     - Empty `identity.assignedClasses` fails closed (`false`).
     - Folder ownership (`teacherId`) alone never overrides a missing/removed class assignment.
     - A section-only assignment (`Class 6 - Section A`) cannot mutate another section (`Section B`) or a class-shared folder (`sectionId === null`).
     - Shared Superadmin and cross-school folders are blocked.
2. **Dynamic Revalidation (`useTeacherQueries.ts`, Teacher pages)**:
   - Enabled `refetchOnMount: 'always'`, `refetchOnWindowFocus: true`, `refetchOnReconnect: true`, `staleTime: 30_000`, and `refetchInterval: 60_000` (foreground only) on `useTeacherProfileQuery` (`GET /api/auth/me.php`) and `useTeacherTimetableQuery` (`GET /timetable.php`), plus focus/reconnect/mount revalidation on `useTeacherCatalogTreeQuery`.
3. **Authoritative Class Views (`TeacherDashboardPage.tsx`, `TeacherClassesPage.tsx`, `TeacherClassDetailsPage.tsx`)**:
   - Classes are derived strictly from `identity.assignedClasses` (`GET /api/auth/me.php`) rather than promoting timetable slots into permanent class permissions.
   - `TeacherClassesPage.tsx` displays `"No classes assigned"` when empty.

---

## 3. Required Backend Changes
See [TEACHER_ASSIGNMENT_API_REQUIREMENTS.md](file:///C:/Projects/lms/docs/TEACHER_ASSIGNMENT_API_REQUIREMENTS.md) (all proposed endpoints marked **NOT IMPLEMENTED**).
