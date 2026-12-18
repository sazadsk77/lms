# Current Task — LMS v3

- **Task Identifier**: `ADMIN-UI-002` (`VERIFIED` locally); `P04-T16`–`P17-T17` & `P17-T25` (`BLOCKED`)
- **Phase**: Post-RC1 Enhancement — Unified School Admin Classes & Sections Management
- **Status**: `VERIFIED` locally (`BLOCKED` on live backend verification and public deployment)

## Summary
- Removed standalone `Sections` item from `PORTAL_NAVIGATION.admin` (`src/app/config/navigation.ts`).
- Redesigned `ClassesManagementPage.tsx` to display clickable, responsive class cards with actual class names, medium badges, section counts, and student strength.
- Added `ClassDetailsPage.tsx` (`/admin/classes/:classId`) with `Class breadcrumb` navigation, `Back to Classes`, class-filtered sections, `Add Section` (preselecting current class), section details, `View Students` (`/admin/students?class_id=...&section_id=...` with URL filter sync in `StudentManagementPage.tsx`), and safe section deletion (`SectionDeleteDialog`).
- Preserved `/admin/sections` deep links via `AdminSectionsRedirect` in `AdminRoutes.tsx` and updated `AdminTimetablePage.tsx`.
- Automated verification passed: `format:check` (`0`), `typecheck` (`0`), `lint` (`0`), `npx vitest run --testTimeout=20000 --maxWorkers=4` (`23/23` files, `129/129`), `build` (`6.89s`), `npx playwright test --workers=2` (`43/43`, `37.4s`).

## Recovery Instructions
`ADMIN-UI-002` is locally `VERIFIED` in `C:\Projects\lms`. Live backend verification (`P04-T16`–`P17-T17`), `GAP-009`–`GAP-013`, and permanent deployment (`P17-T25`) remain `BLOCKED`/`PAUSED`. Do not push to GitHub or deploy without explicit authorization.
