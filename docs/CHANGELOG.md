# Changelog — LMS v3

All notable project milestones and changes will be documented in this file.

## [Unreleased]
### Phase 00 — Project Governance & Persistent Memory (2026-12-13)
- Initialized local Git repository (`main`) with `.gitignore` excluding secrets, dependencies, builds, logs, and student/upload data.
- Created `AGENTS.md` and `.agent/rules/` & `.agent/workflows/` for session startup, checkpointing, security, and phase-gate governance.
- Created full `docs/` governance, roadmap (`MASTER_ROADMAP.md`), state tracking (`PROJECT_STATE.json`), logging, API contract/gap placeholders, architecture, design system, security checklist, and handover system.

### Phase 01 — OpenAPI Audit & Backend Capability Mapping (2026-12-13)
- Retrieved and validated `docs/api/openapi.json` (OpenAPI `3.0.3`, API `3.0.0`, `46` paths, `63` operations across `7` tags).
- Populated `docs/API_CONTRACT.md` and `docs/api/contracts/01..07*.md` with full parameter, schema, and business-rule details.
- Created `docs/API_ROLE_MATRIX.md`, `docs/API_ROUTE_MAPPING.md`, `docs/API_TEST_PLAN.md`, and `docs/BACKEND_EXTENSION_PROPOSAL.md` (`NOT IMPLEMENTED`).
- Updated `docs/API_GAP_REPORT.md` with confirmed gaps (`GAP-001` through `GAP-007`) and verified permissive CORS (`*`) via safe read-only checks.

### Scope Revision — Existing API Capabilities Only (2026-12-13)
- Created `docs/DEFERRED_FEATURES.md` documenting all 16 postponed features and their backend dependencies (`DEFERRED`, not implemented or resolved).
- Revised `docs/MASTER_ROADMAP.md` to 18 active phases (`Phase 00`–`Phase 17`), preserving the historical 20-phase roadmap reference and `DEC-007`.
- Updated `AGENTS.md`, `.agent/rules/01-api-and-architecture.md`, `docs/PROJECT_OVERVIEW.md`, `docs/API_ROUTE_MAPPING.md`, and `docs/API_GAP_REPORT.md` to strictly enforce existing 63-operation scope with zero placeholder UIs for deferred features.

### Phase 02 — Frontend Architecture & Initialization (2026-12-13)
- Initialized React 19 + Vite 7 + strict TypeScript + Tailwind CSS v4 + ESLint + Prettier + `@/` aliases with feature-based `src/` and `tests/` architecture.
- Implemented typed env validation (`env.ts`), centralized Axios client (`axiosClient.ts`, `errorNormalizer.ts`, `urlResolver.ts`, `tokenProvider.ts`), API contract foundations (`endpoints.ts`, `common.ts`), exact role adapter (`roleAdapter.ts`), fail-closed `ProtectedRoute`, lazy portal route shells (`Superadmin`, `admin`, `student`), `AppProviders` (`ErrorBoundary`, `ThemeProvider`, `QueryClientProvider`, `AuthProvider`), and `README.md`.
- Verified `format:check`, `typecheck`, `lint`, `16/16` Vitest tests (`72.11%` coverage), production `vite build`, and `2/2` Playwright smoke tests.

### Phase 03 — Premium UI/UX Design System (2026-12-13)
- Established semantic Light, Dark, and System design tokens (`src/styles/index.css`, zero-flash `index.html`, `ThemeProvider.tsx`) with `prefers-reduced-motion` support.
- Built full accessible UI primitive library (`Button`, `IconButton`, `Input`, `PasswordInput`, `Textarea`, `Select`, `Checkbox`, `RadioGroup`, `Switch`, `Badge`, `Card`, `Avatar`, `Separator`, `Tooltip`, `Dialog`, `ConfirmationDialog`, `DropdownMenu`, `Tabs`, `Breadcrumb`, `Pagination`, `Skeleton`, `Spinner`, `Alert`, `ToastProvider`, `EmptyState`, `ErrorState`), Form system, typed `DataTable`, `ApplicationStates`, and learning presentation components (`FolderCard`, `VideoCard`, `DraftStatusBadge`, `PublishedStatusBadge`, `MCQCard`, `QuizOption`, `TimetableGrid`).
- Upgraded `PortalShell`, `PORTAL_NAVIGATION` (`Superadmin`, `admin`, `student`), `AuthLayout`, `LoginPage`, `RoleSelectionDialog`, and dev-only `DesignSystemShowcase` (`import.meta.env.DEV`).
- Verified `format:check`, `typecheck`, `lint`, `23/23` Vitest tests, `vite build`, and `10/10` Playwright tests across 7 viewports.

### Phase 04 — Unified Login & JWT Authentication (2026-12-13)
- Security preflight (`d9ddc95`): upgraded `zod@^4.6.7`, `vitest@^5.1.2`, `@vitest/coverage-v8@^5.1.2` (`0` vulnerabilities in `npm audit` and `npm audit --omit=dev`).
- Implemented centralized `authService` (`login.php`, `verify_token.php`, `me.php`, role-locked endpoints), `jwtUtils` (untrusted client structure/`exp` check), `AuthContext` state machine (in-memory JWT, monotonic epoch race guard, `401` expiry, `logout` cache clear, `SchoolContextState`), unified `LoginPage` + `RoleSelectionDialog` (`choose_role`), fail-closed `ProtectedRoute`, and `PortalShell` Sign Out.
- Verified `33/33` Vitest unit/integration tests and `12/12` Playwright browser tests (isolated mocks). `P04-T16` live backend verification remains `BLOCKED` pending test accounts.

### Phase 05 — Superadmin Portal (2026-12-13)
- Implemented `GET /school_onboard.php` and `GET /index.php?action=get_content_groups` contracts, services, and user/school-scoped TanStack Query hooks (`useSuperadminQueries.ts`), registering `AuthProvider` token provider on shared `apiClient`.
- Built `/superadmin/dashboard` (`SuperadminDashboardPage.tsx`) with authenticated welcome header, real-API KPI cards, `SchoolContextSelector` (with cache clear & query cancellation), `ContentSourceOverview`, and read-only `SchoolDirectoryPreview` (`DataTable`), enabling `Dashboard` in `PORTAL_NAVIGATION.Superadmin`.
- Verified `38/38` Vitest unit/integration tests and `14/14` Playwright browser tests (isolated mocks). `P04-T16` and `P05-T11` live backend verification remain `BLOCKED`.

### Phase 06 — School Onboarding & Management (2026-12-13)
- Implemented `/superadmin/schools` (`SchoolsManagementPage.tsx`) and enabled `Schools` in `PORTAL_NAVIGATION.Superadmin`.
- Added Zod schemas, service methods, and TanStack Query hooks for `GET /school_onboard.php?school_id=...`, `POST /school_onboard.php`, and `PUT /school_onboard.php` (school details, `new_password` reset, `include_superadmin_content` toggle) with targeted cache invalidation.
- Built `SchoolOnboardingDialog`, `SchoolDetailDialog`, `SchoolEditDialog`, `SchoolPasswordResetDialog` (with deliberate confirmation & password cleanup), and `SharedContentDialog`, plus scrollable `Dialog` (`max-h-[90vh] overflow-y-auto`).
- Added fail-closed Playwright production network guard (`42/42` Vitest, `14/14` Playwright passed). Live verification (`P04-T16`, `P05-T11`, `P06-T16`) remains `BLOCKED`.

### Phase 07 — School Admin Portal (2026-12-13)
- Implemented `admin.ts` contracts, `adminService.ts` (`student_manage.php`, `onboard_teacher.php`, `onboard_class.php`, `sections.php`, `list_delete_requests`, and reused `get_content_groups`), and school-scoped `useAdminDashboardQueries`.
- Built `/admin/dashboard` (`AdminDashboardPage.tsx`) with authenticated school identity lock, academic KPI cards (`Unavailable` when missing, never fabricated zeros), PII-minimized `AdminStudentPreview`, `AdminTeacherPreview`, `AdminAcademicOverview`, `AdminDeleteRequestsSummary`, and reused `ContentSourceOverview`, enabling `Dashboard` in `PORTAL_NAVIGATION.admin`.
- Verified `47/47` Vitest unit/integration tests and `16/16` fail-closed Playwright tests (`0` `npm audit` vulnerabilities). Live verification (`P07-T16`) remains `BLOCKED`.

## [0.1.0-phase08] — 2026-12-13
### Added
- School Admin Student Management (`/admin/students`) with class/section filtering, search, onboarding (`POST /onboard_student.php`), existing/new parent linking, read-only details, reassignment (`PUT /student_manage.php`), 3-mode promotion (`POST /student_manage.php?action=promote`), and bulk selection safety.
- School Admin Teacher Management (`/admin/teachers`) with subject filtering, search, onboarding (`POST /onboard_teacher.php`), and read-only details.
- Enabled `Students` and `Teachers` in `PORTAL_NAVIGATION.admin` and `AdminRoutes.tsx`.

## [0.1.0-phase09] — 2026-12-13
### Added
- School Admin Classes Management (`/admin/classes`) with medium filter, search, read-only details, View Sections navigation, and single-request class + initial section creation (`POST /onboard_class.php`).
- School Admin Sections Management (`/admin/sections`) with class filter (`?class_id=`), search, read-only details, section creation (`POST /sections.php`), and safe unused-section deletion (`DELETE /sections.php?section_id=...`).
- Enabled `Classes` and `Sections` in `PORTAL_NAVIGATION.admin` and `AdminRoutes.tsx`.

## [0.1.0-phase10] — 2026-12-13
### Added
- Superadmin Master Library (`/superadmin/library`) and School Admin Content Library (`/admin/content`) with cycle-safe tree normalization, ownership capability matrix, grid/list `FolderExplorer`, folder create/rename/move/delete, and deletion request approval/rejection.
- Enabled `Master Library` and `Content Library` in `PORTAL_NAVIGATION`, `SuperadminRoutes.tsx`, and `AdminRoutes.tsx`.

## [0.1.0-phase11] — 2026-12-13
### Added
- URL-based video management (`POST /index.php?action=add_video`, `PUT ?action=update_video`, `PUT ?action=move_video`, `DELETE ?action=video`) inside Superadmin Master Library and School Admin Content Library.
- Safe media URL validator (`src/utils/videoUrl.ts`) rejecting unsafe schemes, embedded credentials, and deceptive YouTube hostnames.
- `AddVideoDialog`, `VideoDetailsDialog`, `EditVideoDialog`, `MoveVideoDialog`, `DeleteVideoDialog`, thumbnail error fallback, and multi-folder cycle detection in `parseAllFoldersResponse`.

## [0.1.0-phase12] — 2026-12-13
### Added
- School Admin Student Enrollments & Access (`/admin/enrollments`) integrating `list_students`, `list_enrollments`, `folder_access.php`, and `POST /index.php?action=Student_access`.
- Reusable fail-closed access validation service (`src/api/services/accessService.ts` for `GET/POST /ac.php`) prepared for Phase 15.
- `FolderExplorer` Manage Access action on school-owned folders and `StudentManagementPage` Enrollments navigation; enabled `Enrollments` in `PORTAL_NAVIGATION.admin` and `AdminRoutes.tsx`.

## [0.1.0-phase13] — 2026-12-14
### Added
- MCQ management (`GET/POST/PUT/DELETE /mcqs.php`, `POST /mcqs.php?action=delete_video_mcqs`) integrated into `FolderExplorer` via `VideoMcqManagerDialog` and `McqFormDialog`.
- Reusable non-repeating random quiz service (`getRandomQuiz`), `quizSessionStore` (`exclude_ids`/`pool_reset` with logout cleanup), and `QuizRunner` presentation components (`Local Quiz Preview` mode for admins).

## [Phase 14] — 2026-12-14
### Added
- School Admin Timetable Management (`/admin/timetable`): Weekly Matrix & mobile-friendly Daily View, `TimetableConfigurationDialog` (1–12 periods + repeat mode with change confirmation), `AssignTimetableSlotDialog` (subject-first `available_teachers` & `409` conflict handling), `RemoveTimetableSlotDialog`, and reusable Student read-only timetable foundation (`useStudentTimetableQuery`, `TimetableDailySchedule`).

## [Phase 15] — 2026-12-14
### Added
- Student Learning Portal (`/student/dashboard`, `/student/learning`, `/student/learning/folders/:folderId`, `/student/learning/videos/:videoId`, `/student/timetable`, `/student/profile`): `student_login` learning discovery, `ac.php` fail-closed folder gating, published-only video filtering, `youtube-nocookie.com` embed + HTTPS media playback, non-repeating 5-question practice quizzes (`QuizRunner`), read-only timetable, and read-only profile with logout.

## [Phase 16] — 2026-12-14
### Security, QA & Performance
- Added fail-closed Vitest network guard (`tests/setup.ts`) and Phase 16 regression suite (`tests/unit/securityAuditPhase16.test.tsx`).
- Optimized Vite production chunks (`vite.config.ts` `manualChunks`), cutting build time to `6.44s` and largest chunk from `686.65 kB` to `316.81 kB`.
- Published `docs/phases/PHASE_16.md` and `docs/PRODUCTION_READINESS_REPORT.md` (`CONDITIONALLY READY`).

## [1.0.0-rc.1 — Phase 17] — 2026-12-14
### Added
- Release preparation & handover suite: `docs/DEPLOYMENT_GUIDE.md`, `docs/ROLLBACK_GUIDE.md`, `docs/user-guides/{SUPERADMIN,ADMIN,STUDENT}_GUIDE.md`, `docs/API_INTEGRATION_HANDOVER.md`, `docs/FINAL_HANDOVER.md`, and local release candidate `release/lms-v3-1.0.0-rc.1/`.

## [BUG-001] — 2026-12-16
### Fixed
- Unwrapped nested `data` envelopes and config aliases (`periods_per_day`, `timetable_config`, entry-derived periods) in `parseTimetableResponse` (`src/api/contracts/timetable.ts`), unlocked `Configure Timetable` in `AdminTimetablePage.tsx` when `!timetableQuery.isError`, and forwarded `class_id`/`section_id` in `useStudentTimetableQuery`.

## [Subject Audit] — 2026-12-16
### Added
- Read-only School Admin `/admin/subjects` (`SubjectsPage.tsx`) with search, associated teachers, and `SubjectDetailsDialog`, plus `GAP-008` in `docs/API_GAP_REPORT.md` and `docs/DEFERRED_FEATURES.md`.
- Real-API `subjects` fallback from `GET /onboard_teacher.php` in `AdminTimetablePage.tsx` when `GET /timetable.php` omits subjects.

## [BUG-002] — 2026-12-16
### Fixed
- Extended `parseAccessValidationResponse` (`src/api/contracts/access.ts`) to unwrap `data` envelopes and recognize structured permission indicators (`1`, `'1'`, `'true'`, `'granted'`, `permission`, `granted`, `status: 'ok'`, `success`/`Success: true` without denial fields) while keeping contradictory and message-only responses fail-closed.
- Separated `403`/`BUSINESS_ERROR` access denial from network/5xx verification failures (`isError: true` -> retryable `ErrorState`) in `accessService.ts`, `StudentFolderPage.tsx`, and `StudentVideoLearningPage.tsx`.

## [STUDENT-UI-001] — 2026-12-16
### Added
- Adaptive class-based Student Portal theme system (`src/features/student/themes/`) supporting Classes 1–2 (`Little Explorers`), 3–4 (`Curiosity Club`), 5–6 (`Discovery Hub`), 7–8 (`Knowledge Studio`), 9–10 (`Academic Pro`), and `neutral` fallback, with original inline SVG illustrations and `StudentDashboardLayout`.
- Dedicated unit tests (`tests/unit/studentThemes.test.tsx`), Playwright theme/viewport tests (`tests/e2e/smoke.spec.ts`), `docs/screenshots/student-themes/`, and `docs/STUDENT_THEME_SYSTEM.md`.

### Changed
- Updated all Student Portal pages (`StudentDashboardPage`, `StudentLearningPage`, `StudentFolderPage`, `StudentVideoLearningPage`, `StudentTimetablePage`, `StudentProfilePage`) and `StudentRoutes.tsx` to use adaptive theme tokens and verified folder-name resolution without altering Admin/Superadmin portals or adding unsupported API features.

## [STUDENT-UI-002] — 2026-12-16
### Changed
- Refined all five Student Portal color palettes (`studentThemeTokens.ts`, `StudentIllustrations.tsx`), extracted `studentThemeContext.ts` to resolve the Fast Refresh warning, simplified Student UI headings/cards/profile (`My Subjects`, `Video Lessons`, `My Profile`), added `hideStatusBadge` for student video cards in `CatalogComponents.tsx`, and added a single friendly empty state for unassigned timetables in `StudentTimetablePage.tsx`.

## [RECOVERY-002] — 2026-12-17
### Added
- `docs/RECOVERY_REPORT.md` documenting `RECOVERY-001` / `RECOVERY-002`, historical lost commit references (`15e81e6`, `ef0e756`, `d778f8d`, `1e011a2`, `2827bc5`), and workspace migration to `C:\Projects\lms`.
- Recreated safe local launcher scripts (`Start-Website.bat`, `Start-Website-With-Tunnel.bat`, `Stop-Website.bat`, `scripts/start-website.ps1`, `scripts/stop-website.ps1`) with `.run/` excluded in `.gitignore`.

## [RECOVERY-003] — 2026-12-17
### Verified & Backed Up
- Pushed verified recovery baseline (`adbc34d`) to `https://github.com/sazadsk77/lms.git` (`main`) after full security scan and explicit user authorization for public repository visibility; queued `ACADEMIC-UI-001` as the next pending enhancement.

## [ACADEMIC-UI-001] — 2026-12-17
### Removed
- `/admin/subjects` (`SubjectsPage.tsx`), `Subjects` sidebar navigation (`navigation.ts`), teacher directory `Filter by Subject` dropdown and `Subject` column (`TeacherManagementPage.tsx`), `Subject` row in `TeacherDetailsDialog.tsx`, and subject label in `AdminTeacherPreview.tsx`.

### Added
- `docs/SUBJECT_REMOVAL_API_REQUIREMENTS.md` (`GAP-009`) detailing backend changes required for complete subject-free teacher onboarding and timetable allocation; `tests/unit/academicCleanup.test.tsx`.

### Synchronized
- Pushed `ACADEMIC-UI-001` (`b7b8d52`) to `https://github.com/sazadsk77/lms.git` (`main`); `ACADEMIC-API-001` recorded as `PROPOSED ONLY`, `GAP-009` & live verification `BLOCKED`, permanent deployment `PAUSED`.

## [UI-THEME-003] — 2026-12-17
### Fixed & Improved
- Added `@custom-variant dark (&:where(.dark, .dark *));` in `src/styles/index.css` and refined global Light/Dark semantic tokens (`--surface-elevated`, `--popover`, `--foreground-secondary`, `--border-interactive`, `--input-bg`, `--primary-accent`, `--destructive-text`) and `Typography.tsx`.
- Replaced hardcoded `slate`/`red`/`white` classes in `ErrorFallback`, `LoadingFallback`, `NotFoundPage`, `UnauthorizedPage`, `UnsupportedRolePage`, `StudentWelcomeBanner`, and `StudentProfilePage`, and added Light/Dark parity to `academic-pro` in `studentThemeTokens.ts`.
- Added `tests/unit/themeSystem003.test.tsx`, `UI-THEME-003` Playwright Light/Dark tests, `docs/screenshots/ui-theme-003/`, and `docs/UI_THEME_003_REPORT.md`.

### `2026-12-17` — `UI-THEME-003` Additional Student Interface Cleanup
- **Changed**: Replaced Student Portal sidebar theme names and class-range subtitles with `Student Portal`, removed visible theme name badges from `StudentWelcomeBanner` and `StudentProfilePage`, replaced `Folder #<id>` fallbacks in `StudentFolderPage` with `Lesson Folder`, and replaced video back-link folder IDs in `StudentVideoLearningPage` with `Back to Lessons`.
- **Preserved**: All 5 adaptive class-based palettes, illustrations, Light/Dark modes, neutral fallback, actual student class/section badges, and fail-closed API/security guards.

### `2026-12-17` — `STUDENT-UI-004` Student Subject List Cleanup
- **Changed**: Removed redundant `"Assigned Class"` subtitle from Student Learning List View (`StudentLearningPage.tsx`), added `showChevron` and full-row interactive hover/focus-visible styling to `FolderListItem` (`CatalogComponents.tsx`), and enabled `showChevron` in `StudentFolderPage.tsx`.
- **Preserved**: Backend-provided subject/folder names, Grid/List view switching, search filtering, access validation (`ac.php`), all 5 adaptive student themes, and Light/Dark/System mode compatibility.

### `2026-12-17` — `AUTH-SESSION-001` Persistent Authentication Audit
- **Documented**: Created `docs/PERSISTENT_SESSION_API_REQUIREMENTS.md` (`NOT IMPLEMENTED` backend spec for `HttpOnly` cookies, rotating refresh tokens, credentialed CORS, CSRF protection, and server-side logout) and `docs/AUTH_SESSION_001_REPORT.md`.
- **Security**: Retained in-memory JWT storage (`tokenRef`) with zero web-storage token persistence; marked persistent session restoration `BLOCKED` pending backend support.

### `2026-12-17` — `TEACHER-PORTAL-001` Dedicated Teacher Portal
- **Added**: Teacher Portal routes (`/teacher/dashboard`, `/teacher/classes`, `/teacher/classes/:classId`, `/teacher/students` unavailable notice, `/teacher/timetable`, `/teacher/content`, `/teacher/profile`), `evaluateTeacherCapabilities`, `RequestDeleteFolderDialog`, `docs/TEACHER_PORTAL_ROADMAP.md`, `docs/TEACHER_API_ROLE_MATRIX.md`, `docs/TEACHER_PORTAL_REPORT.md`, and `docs/user-guides/TEACHER_GUIDE.md`.
- **Updated**: `SUPPORTED_PORTAL_ROLES`, `ROLE_HOME_ROUTES`, `PORTAL_NAVIGATION`, `AppRoutes`, `evaluateCatalogCapabilities` (`teacher` branch), `FolderExplorer` (`canRequestDelete`), `useMcqBankQuery` (`teacher` enabled), and `getTodayTimetableDay()` in `timetable.ts`.

### `2026-12-17` — `BUG-003` Teacher Login Identifier Clarification & `401` Error Sanitization
- **Fixed**: Clarified on `LoginPage.tsx` that Teachers, School Admins, and Superadmin sign in using their registered Mobile Number (Admission ID is for Students), and sanitized backend account-enumeration `401` messages in `AuthContext.tsx`.
- **Documented**: Logged `BUG-003` in `docs/ERROR_LOG.md` and `GAP-012` in `docs/API_GAP_REPORT.md` (`sct_id` / `sct_number` unsupported on backend).

### `2026-12-17` — `TEACHER-UI-001` Premium Professional Teacher Portal Redesign
- **Added**: `TeacherPortalLayout.tsx` (scoped navy sidebar & mobile drawer), `[data-teacher-portal='true']` Light/Dark tokens in `src/styles/index.css`, `isTeacherWritableFolder` / `filterTeacherAuthorizedFolders` authorization helpers, and `docs/TEACHER_UI_001_REPORT.md`.
- **Changed**: Redesigned `TeacherDashboardPage.tsx` (compact navy banner, 3 metric cards, `Today's Schedule`, `Teaching Workspace` with fail-closed `Add Video` state) and enforced authorized root folder scoping in `TeacherContentPage.tsx`.

### `2026-12-17` — `TEACHER-UI-002` Teacher Daily Timetable Cleanup
- **Fixed**: Removed duplicate weekday selector row in `TeacherTimetablePage.tsx` Daily View and replaced `"Empty slot"` with `"Free period"` for Teacher Portal via `emptySlotLabel` in `TimetableScheduleViews.tsx`.

### `2026-12-17` — `TEACHER-ASSIGNMENT-001` Class-Section Authorization & Dynamic Revalidation
- **Hardened**: Added `sectionId` to `CatalogFolderItem` (`catalog.ts`), enforced strict `(classId, sectionId)` matching in `isTeacherWritableFolder`, derived Teacher class lists strictly from `GET /api/auth/me.php`, and enabled dynamic mount/focus/reconnect revalidation in `useTeacherQueries.ts`.
- **Documented**: Created `docs/TEACHER_ASSIGNMENT_API_REQUIREMENTS.md` (`NOT IMPLEMENTED`, `GAP-013`) and `docs/TEACHER_ASSIGNMENT_001_REPORT.md`.

### `2026-12-17` — `TEACHER-UI-003` Teacher Content Folder Subtitle Cleanup
- **Fixed**: Added `hideFolderSubtitle` to `FolderExplorer.tsx` and enabled it in `TeacherContentPage.tsx` to remove redundant numeric `className` subtitles (`1`, `2`, `3`, `4`) in Teacher Content & Shared Library Grid/List views while preserving internal IDs and Admin/Superadmin behavior.

## [Unreleased] — STUDENT-BULK-001 (2026-12-17)
### Added
- School Admin **Bulk Import** workflow (`BulkStudentImportDialog`) on `/admin/students` supporting `.csv` and `.xlsx` bulk student registration (`POST /onboard_student.php`) and bulk class/section reassignment (`PUT /student_manage.php`), downloadable `.xlsx` (with Instructions sheet) & `.csv` templates, validation preview, sequential execution with `Cancel Remaining`, `uncertain` row reconciliation, and formula-safe CSV error export.
- Unit tests (`tests/unit/studentBulkImport.test.tsx`) and Playwright E2E regression test (`STUDENT-BULK-001`).

## [Unreleased] — STUDENT-BULK-002 (2026-12-18)
### Fixed & Improved
- Enforced unique non-default passwords (`>= 6` chars, disallowing `Lms@123`), mutually exclusive parent linking with school-scoped parent verification, 7–15 digit string mobile validation, school-derived sample Admission IDs, and paginated class-slice student lookup with fail-closed incomplete-directory guard.

## [Unreleased] — ADMIN-UI-001 (2026-12-18)
### Fixed & Improved
- Removed redundant numeric folder subtitles (`1`, `2`, ..., `10`, `#12`) in School Admin Content Library (`/admin/content`) across Grid View, List View, root folders, nested folders, School Content, and Shared Library via `hideFolderSubtitle`.
- Resolved generated fallback folder titles like `Class #12` using available backend metadata without inventing class names, while preserving real folder names (`Class 1`, `Class 2`, `Mathematics`, `Python`).
- Vertically centered folder card title and icons when subtitles are hidden, preserving all folder actions and Light/Dark theme consistency.

## [Unreleased] — ADMIN-UI-002 (2026-12-18)
### Changed & Improved
- Unified School Admin Classes and Sections management into a hierarchical flow (`/admin/classes` clickable class cards -> `/admin/classes/:classId` class details & sections).
- Removed the standalone `Sections` sidebar item while preserving `/admin/sections` deep links via redirect.
- Added preselected `Add Section`, `View Students` deep-link filtering on `/admin/students`, breadcrumb + `Back to Classes` navigation, and preserved occupied-section deletion protection.

## [Unreleased] — CLASS-ACCESS-001 (2026-12-18)
### Audited & Documented (`BLOCKED` at Backend Approval Gate)
- Audited `Student_access`, `folder_access.php`, `student_login`, `get_tree`, `ac.php`, `student_manage.php`, and teacher class assignments against `docs/api/openapi.json`.
- Documented `GAP-014` in `docs/API_GAP_REPORT.md` and created `docs/CLASS_FOLDER_ACCESS_API_REQUIREMENTS.md` specifying the proposed `class_folder_access` schema, API operations, inheritance/revocation rules, security enforcement, and regression scenarios.

### `2026-12-18` — `ADMIN-UI-003` School Admin Classes Management Enhancements
- **Added**: Three-dot `DropdownMenu` (`View Sections`, disabled `Edit Class`, disabled `Delete Class`) on class cards (`ClassesManagementPage.tsx`), disabled `Edit Class` and `Delete Class` header buttons with backend-pending notice on `ClassDetailsPage.tsx`, `ClassEditDialog.tsx`, `ClassDeleteDialog.tsx`, and `docs/CLASS_MANAGEMENT_API_REQUIREMENTS.md` (`GAP-015`).

### `2026-12-18` — `ADMIN-UI-004` Classes → Class → Section → Students Hierarchy
- **Added**: `SectionDetailsPage.tsx` at `/admin/classes/:classId/sections/:sectionId` displaying section metadata, class teacher, actual student count, `DataTable` of section students (`GET /student_manage.php` scoped by `school_id`, `class_id`, `section_id`), student actions, breadcrumbs, and `Back to Sections`.
- **Updated**: Made section cards clickable in `ClassDetailsPage.tsx` and added `initialClassId` / `initialSectionId` preselection to `StudentOnboardingDialog.tsx`.

### `2026-12-18` — `ADMIN-UI-005` Direct Section Card Navigation
- **Changed**: Removed the separate `View Students` button from section cards in `ClassDetailsPage.tsx` and added a subtle navigation chevron; clicking any section card directly opens `SectionDetailsPage.tsx` and immediately renders the section's student directory.


### `2026-12-18` — `LMS-COMPLETION-AUDIT-001` Supported Frontend Completion & Gap Consolidation
- **Added**: `src/features/admin/shared/directoryExport.ts` (formula-injection-hardened CSV & Excel `.xlsx` directory exports), `src/features/admin/teachers/BulkTeacherImportDialog.tsx` (CSV/XLSX bulk teacher registration via `POST /onboard_teacher.php`), `@media print` timetable stylesheet in `src/styles/index.css`, `docs/CONSOLIDATED_BACKEND_REQUIREMENTS.md`, `docs/REMAINING_IMPLEMENTATION_PLAN.md`, and `tests/unit/teacherBulkAndExport.test.tsx`.
- **Updated**: `StudentManagementPage.tsx` (**Export CSV** / **Export Excel**), `TeacherManagementPage.tsx` (**Export CSV** / **Export Excel** / **Bulk Import**), and `AdminTimetablePage.tsx` (**Print Timetable**).


### `2026-12-18` — `GOVERNANCE-001` Frontend-Only Governance Enforcement
- **Updated**: `AGENTS.md`, `.agent/rules/00-governance-and-security.md`, `.agent/rules/01-api-and-architecture.md`, `docs/ARCHITECTURE.md`, `docs/DECISION_LOG.md` (`DEC-025`), and project state/handover logs to enforce strict frontend-only development (React, TypeScript, Vite, Tailwind CSS), 4 active portals (`Superadmin`, `School Admin`, `Teacher`, `Student`; `Parent` deferred until explicitly requested), zero PHP/database modifications, and local-only Git checkpoints.


### `2026-12-18` — `CLASS-ACCESS-002` Class-Based Content Assignment
- **Added**: `CatalogClassRecord` / `parseCatalogClassesResponse` (`catalog.ts`), `catalogService.listClasses`, `src/features/enrollments/classFolderUtils.ts`, `src/features/enrollments/components/ClassContentAssignmentPanel.tsx`, and `tests/unit/classContentAssignment.test.tsx`.
- **Updated**: `AcademicClassSummary.folderId` (`academics.ts`), `ClassDetailsPage.tsx` (Assigned Content Folders & verified section teachers), and `AdminEnrollmentsPage.tsx` (`Class Content` tab with `?class_id=` support and `Individual Access (Exception)` tab).


### `2026-12-18` — `BUG-004` Folder Access Fix & Enrollment Tab Isolation
- **Fixed**: `enrollmentService.getFolderAccess` now sends `GET /folder_access.php?action=list_students&school_id=...`; `enrollments.ts` unwraps nested `data` envelopes and string boolean flags; `errorNormalizer.ts` provides distinct messages for `401`, `403`, `5xx`, and non-JSON responses.
- **Improved**: `AdminEnrollmentsPage.tsx` & `useEnrollmentQueries.ts` isolate queries, filters, and Refresh/Retry per active tab, default to `Class Content`, rename `Folder ID Filter` to `Filter by Folder`, and enrich `Folder Access` with actual `enrollments` records.


### `2026-12-19` — `AUTH-SESSION-002` Persistent Authentication Across Refresh & Browser Restart
- **Added**: `src/features/auth/authStorage.ts` (`lms_v3_auth_token`), `tests/unit/authSession002.test.tsx`, `tests/e2e/authPersistence.spec.ts`.
- **Updated**: `AuthContext.tsx` (`INITIALIZING` startup restoration via `verify_token.php` + `me.php`, `retrySessionRestore`, cross-tab `storage` logout sync), `ProtectedRoute.tsx`, `LoginPage.tsx` (post-login `from` restoration & no login flash), `AGENTS.md`, and `DECISION_LOG.md` (`DEC-026`).


### `2026-12-19` — `SUPERADMIN-UI-001` Superadmin Portal Redesign (Uncommitted)
- **Added**: `SuperadminPortalLayout.tsx`, `SuperadminProfilePage.tsx` (`/superadmin/profile`), `[data-superadmin-portal='true']` Light/Dark tokens in `src/styles/index.css`, `tests/e2e/superadminVisual.spec.ts`, and `docs/screenshots/superadmin-ui-001/`.
- **Redesigned**: `SuperadminDashboardPage.tsx` (4 API-backed KPI cards, Add School & Manage Master Library quick actions), `SchoolsManagementPage.tsx` (Grid/List toggle, Search, Master Library filter, Switch Context cards), `MasterLibraryPage.tsx`, `SchoolContextSelector.tsx`, `ContentSourceOverview.tsx`, and `SchoolDirectoryPreview.tsx`.


### `2026-12-19` — `DEV-ENV-001` Development Environment Launchers (Uncommitted)
- **Added**: `Start-Development.bat`, `Stop-Development.bat`, `Restart-Development.bat`, `scripts/start-dev.ps1`, `scripts/stop-dev.ps1` (`localhost:5173`, Vite HMR + Fast Refresh, `.run/dev-pids.json`).
- **Updated**: `AGENTS.md` with permanent development launcher, no-unnecessary-build, and manual-commit rules.


### `2026-12-19` — `ADMIN-UI-006` School Admin Portal Redesign & Classes Cleanup
- **Added**: `src/features/admin/components/AdminPortalLayout.tsx` and `[data-admin-portal='true']` Light/Dark tokens in `src/styles/index.css`.
- **Updated**: `AdminRoutes.tsx`, `AdminDashboardPage.tsx`, `AdminAcademicOverview.tsx`, `AdminStudentPreview.tsx`, `AdminTeacherPreview.tsx`, `AdminContentLibraryPage.tsx`, `ClassesManagementPage.tsx`, and `ClassDetailsPage.tsx`.
- **Removed**: `ClassEditDialog.tsx` and `ClassDeleteDialog.tsx` (along with `"Backend pending"` notices and three-dot menus on class cards).
