# Decision Log — LMS v3

> Append-only Architecture & Governance Decision Records (ADRs). Never erase prior decisions; record superseding decisions as new entries.

---

## DEC-001: Portable `AGENTS.md` + `docs/` Paired with `.agent/` Workflows
- **Date**: `2026-12-13`
- **Phase**: `Phase 00`
- **Decision**: Maintain `AGENTS.md` and `docs/` as the portable source of truth, and mirror core rules and recovery workflows in `.agent/rules/` and `.agent/workflows/`.
- **Rationale**: Antigravity automatically discovers `AGENTS.md` and `.agent/`/`.agents/` workspace customizations while keeping documentation portable across tools and future sessions.
- **Impact**: Every session can recover deterministically via `AGENTS.md` + `docs/` regardless of runtime discovery behavior.

## DEC-002: Strict OpenAPI-First Integration & Pre-Audit Gap Tracking
- **Date**: `2026-12-13`
- **Phase**: `Phase 00`
- **Decision**: Defer all endpoint/schema definitions in `docs/API_CONTRACT.md` until Phase 01 inspection of `https://lms.childinfo.in/lms_v3/openapi.json`, and pre-register unconfirmed capabilities (direct binary uploads, general document CRUD, profile updates, analytics, impersonation) in `docs/API_GAP_REPORT.md`.
- **Rationale**: Prevents hallucinated contracts or fake functionality against the authoritative PHP REST API.
- **Impact**: Phase 02+ implementation plans will strictly reflect verified backend capabilities.

## DEC-003: Local Git `user.name` Scoping
- **Date**: `2026-12-13`
- **Phase**: `Phase 00`
- **Decision**: Set `git config user.name "roushadsk"` locally within the repository instead of altering global Git configuration.
- **Rationale**: Global `user.email` was already set while `user.name` was unset; local repo config enables clean commits without unintended global side effects.

## DEC-004: Assign Deterministic Logical Operation IDs in `API_CONTRACT.md`
- **Date**: `2026-12-13`
- **Phase**: `Phase 01`
- **Decision**: Assign deterministic logical IDs (`auth.01`, `catalog.01`, etc.) in `docs/api/contracts/*.md` because `operationId` is omitted in `openapi.json`.
- **Rationale**: Enables unambiguous traceability between frontend services, route mappings, and PHP action endpoints.

## DEC-005: Separate Video Lifecycle from Missing Document/Resource Capabilities
- **Date**: `2026-12-13`
- **Phase**: `Phase 01`
- **Decision**: Do not map or overload `POST /index.php?action=add_video` for documents, PDFs, Office files, or ZIPs. Document the missing resource/upload endpoints in `docs/BACKEND_EXTENSION_PROPOSAL.md` (`NOT IMPLEMENTED`).
- **Rationale**: `add_video` creates videos in `draft` state tied to MCQ auto-publishing; overloading it would corrupt domain invariants.

## DEC-006: Defensive Error Parsing (`success ?? Success`) & Runtime Verification Gate
- **Date**: `2026-12-13`
- **Phase**: `Phase 01`
- **Decision**: Parse API errors defensively (`data?.message`, `data?.success ?? data?.Success`) and require dedicated non-production test accounts before runtime-verifying response schemas.
- **Rationale**: `ErrorResponse` contains both `Success` and `success`, and most OpenAPI responses omit formal JSON schemas (`schema=null`).

## DEC-007: Mandatory Scope Revision — Restrict LMS v3 to Existing 63 API Operations & 18-Phase Roadmap
- **Date**: `2026-12-13`
- **Phase**: `Post-Phase 01 Scope Revision`
- **Decision**: Restrict active LMS v3 development strictly to the `63` existing documented HTTP operations (`46` paths) in `docs/api/openapi.json`, consolidate the active roadmap from 20 phases (`Phase 00`–`Phase 19`) to **18 active phases (`Phase 00`–`Phase 17`)**, and defer all unsupported capabilities (binary video/document uploads, document management, storage/download/streaming endpoints, self-service profile updates, dedicated analytics, unsupported delete/revoke operations) to `docs/DEFERRED_FEATURES.md`.
- **Rationale**: User directive confirmed that no new backend endpoints or PHP modifications will be performed in this cycle. Consolidating the roadmap ensures zero fake/placeholder UIs, preserves `docs/BACKEND_EXTENSION_PROPOSAL.md` as future reference (`NOT IMPLEMENTED`), and keeps Phase 00–01 audit evidence intact.
- **Impact**: Phases `00` and `01` remain `COMPLETED`. Phase `02` onward will implement strictly supported features (`Superadmin`, `School Admin`, and `Student` portals, unified login, URL-based video management, MCQs, timetable, classes/sections, onboarding/promotions).

## DEC-008: Phase 02 Dependency Versions, Audit Advisories & Playwright Chrome Channel
- **Date**: `2026-12-13`
- **Phase**: `Phase 02`
- **Decision**:
  1. Keep `zod@3.25.76` and `vitest@3.2.7` rather than running breaking major upgrades (`npm audit fix --force` -> `zod@4.x` / `vitest@4.x`), and record the `8` `npm audit` advisories (`1` high runtime `zod` DoS on oversized constrained collections; `7` dev-only `vitest`/tooling advisories).
  2. Configure Playwright `chromium` project to use `channel: 'chrome'` after the standalone `chrome-win64.zip` CDN download stalled at `10%` (`ERR-004`).
- **Rationale**: Preserves stable compatibility with `@hookform/resolvers` and Vite/React 19 while enabling real browser smoke testing in the local Windows environment.

## DEC-009: Phase 03 Accessibility Contrast Adjustments & Dev Showcase Gating
- **Date**: `2026-12-13`
- **Phase**: `Phase 03`
- **Decision**:
  1. Keep `--success: #10B981` and `--warning: #F59E0B` for semantic accents while pairing tinted badge/alert backgrounds with `#047857` / `#92400E` text (`#DC2626` for solid destructive buttons) to guarantee WCAG AA text contrast.
  2. Gate `DesignSystemShowcase` strictly behind `import.meta.env.DEV` in `src/app/router/routes.tsx` so Vite tree-shakes it out of production builds.
- **Rationale**: Ensures accessible contrast across both themes and guarantees no dev-only fixtures leak into production bundles.

## DEC-010: Phase 04 Security Preflight — Upgrade `zod` to `^4.6.7` & `vitest` to `^5.1.2`
- **Date**: `2026-12-13`
- **Phase**: `Phase 04 Security Preflight`
- **Decision**: Safely upgraded `zod` (`^4.6.7`), `vitest` (`^5.1.2`), and `@vitest/coverage-v8` (`^5.1.2`) and updated `z.record(z.string(), z.unknown())` in `src/api/contracts/common.ts`.
- **Rationale**: Eliminated all 8 `npm audit` advisories (`0` vulnerabilities in both `npm audit` and `npm audit --omit=dev`) while maintaining full `@hookform/resolvers` and Vite 7 compatibility.

## DEC-011: In-Memory JWT Storage & Fail-Closed Session Policy
- **Date**: `2026-12-13`
- **Phase**: `Phase 04`
- **Decision**: Store the backend-issued HS256 JWT strictly in in-memory React refs (`tokenRef`) rather than `localStorage` or `sessionStorage`.
- **Rationale**: Eliminates persistent XSS token-theft exposure across browser reloads in the absence of backend `HttpOnly` cookie support. Page refresh returns to `UNAUTHENTICATED` cleanly.

## DEC-012: Shared `activeTokenProvider` Registration for Feature API Services
- **Date**: `2026-12-13`
- **Phase**: `Phase 05`
- **Decision**: Register `AuthProvider`'s in-memory `TokenProvider` via `setActiveTokenProvider` so the singleton `apiClient` and all feature services (`superadminService`, etc.) share Bearer injection and `401` `onUnauthorized` handling without creating duplicate Axios instances.
- **Rationale**: Keeps feature services clean, testable via `createSuperadminService(mockClient)`, and fail-closed (`nullTokenProvider`) outside `AuthProvider`.

## DEC-013: Fail-Closed Playwright Production Network Guard & Scrollable Dialogs
- **Date**: `2026-12-13`
- **Phase**: `Phase 06`
- **Decision**:
  1. Enforce a `beforeEach` fail-closed `page.route('https://lms.childinfo.in/lms_v3/**', ...)` guard in `tests/e2e/smoke.spec.ts` so any unmocked production API request aborts and fails the test immediately, while fulfilling CORS `OPTIONS` preflight in route mocks.
  2. Add `max-h-[90vh] overflow-y-auto` to `Dialog.tsx` so multi-section forms (`SchoolOnboardingDialog`) remain usable on mobile (`360x800`) and laptop viewports.
- **Rationale**: Prevents accidental live backend requests during automated tests (addressing the Phase 05 finding) and ensures accessible small-screen dialog scrolling.

## DEC-014: Reuse `superadminService.getContentGroups` & `ContentSourceOverview` in School Admin Portal
- **Date**: `2026-12-13`
- **Phase**: `Phase 07`
- **Decision**: Delegate `adminService.getContentGroups(schoolId)` to `superadminService.getContentGroups({ schoolId })` and reuse `ContentSourceOverview` on `/admin/dashboard` instead of duplicating content-group services or UI.
- **Rationale**: Eliminates code duplication while preserving school-scoped query keys (`{ role: 'admin', userId, schoolId }`) and read-only Superadmin Master Library boundaries.

## DEC-014: Phase 16 Vitest Network Guard, Vendor Chunking & Conditional Readiness (`2026-12-14`)
- Added fail-closed `apiClient` + `fetch` network guard in `tests/setup.ts` so unit/integration tests cannot accidentally hit `https://lms.childinfo.in/lms_v3/**`.
- Added `manualChunks` in `vite.config.ts` (`react-vendor`, `query-vendor`, `form-vendor`, `motion-vendor`) reducing largest chunk by `53.9%` (`686.65 kB` -> `316.81 kB`) and eliminating Vite chunk warnings.
- Classified application `CONDITIONALLY READY` in `docs/PRODUCTION_READINESS_REPORT.md` (`NOT READY` for unrestricted production release until `P04-T16`–`P16-T28` live staging verification completes).

## DEC-015: RECOVERY-003 Public GitHub Backup & Workspace Relocation (`2026-12-17`)
- **Date**: `2026-12-17`
- **Decision**: Moved active workspace outside OneDrive to `C:\Projects\lms` and pushed verified baseline `adbc34d` to `https://github.com/sazadsk77/lms.git` (`main`, `visibility: public`) after explicit user authorization and full secret/JWT/PII verification.
- **Rationale**: Prevents OneDrive file-eviction corruption while preserving remote Git backup prior to resuming `ACADEMIC-UI-001`.

## DEC-016: ACADEMIC-UI-001 Academic Subject UI Removal & Mandatory Backend Retention (`2026-12-17`)
- **Date**: `2026-12-17`
- **Decision**: Removed `/admin/subjects` (`SubjectsPage.tsx`), `Subjects` sidebar navigation, teacher directory subject column/filter, `TeacherDetailsDialog` subject row, and `AdminTeacherPreview` subject label while retaining mandatory `subject_id` in `TeacherOnboardingDialog` and `AssignTimetableSlotDialog` (`POST /onboard_teacher.php`, `GET /timetable.php?action=available_teachers`, `POST /timetable.php`).
- **Rationale**: Eliminates redundant academic subject management UI without breaking backend API validation or fabricating subject IDs. Complete subject-free allocation is documented in `docs/SUBJECT_REMOVAL_API_REQUIREMENTS.md` and marked `BLOCKED` on backend updates.

## DEC-017: UI-THEME-003 Tailwind v4 `@custom-variant dark` & Semantic Surface Hierarchy (`2026-12-17`)
- **Date**: `2026-12-17`
- **Decision**: Added `@custom-variant dark (&:where(.dark, .dark *));` in `src/styles/index.css`, separated `--surface` (`#151E2E`), `--surface-elevated` (`#1A2436`), `--input-bg` (`#0F172A`), `--border` (`#334155`), and `--primary-accent` (`#818CF8`), and unified `academic-pro` Light/Dark banner tokens.
- **Rationale**: Eliminates OS-vs-toggle theme drift across all portals and ensures >= 4.5:1 text contrast on all semantic surfaces.

## DEC-018: AUTH-SESSION-001 Retain In-Memory JWT & Stop at Backend Approval Gate (`2026-12-17`)
- **Date**: `2026-12-17`
- **Decision**: Retain in-memory `tokenRef` storage in `AuthContext.tsx` and mark persistent session restoration `BLOCKED` (`GAP-010`) rather than storing JWTs in `localStorage`/`sessionStorage`/plaintext cookies or inventing undocumented refresh/logout endpoints.
- **Rationale**: The current PHP backend (`docs/api/openapi.json` v3.0.0) has no `HttpOnly` cookie issuance, refresh token rotation, or server-side logout revocation. Storing JWTs in web storage violates LMS v3 XSS/security guardrails. Backend requirements are specified in `docs/PERSISTENT_SESSION_API_REQUIREMENTS.md`.

## DEC-019: TEACHER-PORTAL-001 Dedicated Teacher Portal & Fail-Closed Boundaries (`2026-12-17`)
- **Date**: `2026-12-17`
- **Decision**: Enabled `teacher` as the 4th supported portal (`SUPPORTED_PORTAL_ROLES = ['Superadmin', 'admin', 'teacher', 'student']`), keeping `parent` at `/unsupported-role`. Disabled `My Students` (`GAP-011`), direct folder deletion (`canDelete: false`, replaced by `request_delete_folder`), video deletion (`canDeleteVideo: false`), and bulk MCQ deletion (`canBulkDeleteMcqs: false`).
- **Rationale**: Reuses verified `PortalShell`, `FolderExplorer`, `TimetableScheduleViews`, and `VideoMcqManagerDialog` while strictly respecting OpenAPI teacher permissions and school isolation.

## DEC-024 — 2026-12-17 — Spreadsheet Library Selection for STUDENT-BULK-001
- **Decision**: Use `read-excel-file/browser` (`readSheet`) + `fflate` (`zipSync`) instead of `write-excel-file` or `xlsx`.
- **Rationale**: `write-excel-file` introduced 4 moderate `minimatch` dependency advisories; `read-excel-file` + `fflate` provides safe local `.xlsx` parsing and multi-sheet `.xlsx` generation (`inlineStr` preserving leading zeros) with `0` reported vulnerabilities.


## DEC-025: Frontend-Only Development Boundary Enforcement (`2026-12-18`)
- **Date**: `2026-12-18`
- **Decision**: Permanently enforce frontend-only development in `AGENTS.md`, `.agent/rules/00-governance-and-security.md`, `.agent/rules/01-api-and-architecture.md`, and `docs/ARCHITECTURE.md`:
  1. Work exclusively on the existing React, TypeScript, Vite, and Tailwind CSS frontend (`Superadmin`, `School Admin`, `Teacher`, and `Student` portals only; `Parent` Portal deferred until explicitly requested).
  2. Treat `docs/api/openapi.json` (`https://lms.childinfo.in/lms_v3/openapi.json`) as the authoritative API contract and integrate only documented, supported API operations.
  3. Never create or modify PHP backend source code, never create/modify/migrate database tables, and never create a replacement backend or database. All PHP and database modifications are handled exclusively by the authorized backend development team.
  4. Whenever a backend limitation is encountered, document the missing API functionality for the backend developer (`docs/API_GAP_REPORT.md` / `docs/CONSOLIDATED_BACKEND_REQUIREMENTS.md`) and continue supported frontend development without fabricating data, permissions, or successful API responses.
  5. Preserve all existing working functionality, maintain frontend testing, security, documentation, and local Git checkpoints, and never push to GitHub, synchronize, or deploy without explicit authorization.
- **Rationale**: Establishes a clear, unambiguous separation of responsibilities between frontend API integration and backend PHP/MariaDB development.


## DEC-026: Authorized Temporary `localStorage` JWT Persistence (`AUTH-SESSION-002`, `2026-12-19`)
- **Date**: `2026-12-19`
- **Decision**: Per explicit user authorization (`AUTH-SESSION-002`), store ONLY the raw JWT string in `localStorage` under `lms_v3_auth_token` (`src/features/auth/authStorage.ts`), validate it on startup (`INITIALIZING` -> `isJwtClientValid` -> `verify_token.php` -> `me.php`) in `AuthContext.tsx`, synchronize logout across tabs via `storage` events, preserve requested protected routes in `ProtectedRoute.tsx` / `LoginPage.tsx`, and provide retry UI on transient network failures without exposing protected content.
- **Security Trade-Off & Migration Path**: `localStorage` tokens remain readable by same-origin scripts in the event of XSS. Passwords, full user profiles, student PII, and Superadmin impersonation state are never stored. `GAP-010` (`docs/PERSISTENT_SESSION_API_REQUIREMENTS.md`) remains open for future migration to `HttpOnly` cookie-backed sessions.
