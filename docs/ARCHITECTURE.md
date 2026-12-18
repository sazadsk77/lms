# System Architecture — LMS v3

> **Lifecycle Status**: Phase 02 frontend architecture initialized (`2026-12-13`).

## 1. High-Level Architecture
LMS v3 is a single-page application (SPA) built with React 19, Vite, and strict TypeScript (`strict: true`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`), communicating exclusively with the authoritative PHP REST API at `https://lms.childinfo.in/lms_v3` (`63` documented operations across `46` paths).

```text
Browser (React SPA)
 ├── Presentation & Layouts (Tailwind CSS v4 + Lucide + Motion + PortalShell / AuthLayout)
 ├── Routing & Fail-Closed Guards (React Router v7: /login, /superadmin/*, /admin/*, /teacher/*, /student/*)
 ├── Server State & Caching (TanStack Query v5 + school/user-scoped queryKeys)
 ├── API Contracts & Adapters (Zod schemas + exact PHP action endpoints + roleAdapter)
 └── Centralized HTTP Client (Axios + Bearer tokenProvider + AbortSignal + errorNormalizer)
         │
         ▼ HTTPS REST + HS256 JWT
Authoritative Backend: https://lms.childinfo.in/lms_v3 (PHP REST API v3.0.0)
```

## 2. Implemented Feature-Based Structure (Phase 02)
```text
src/
 ├── app/
 │    ├── config/         # Typed env validation & URL normalization, queryClient, scoped queryKeys
 │    ├── providers/      # AppProviders, AuthContext (fail-closed), ErrorBoundary, ThemeProvider
 │    └── router/         # Lazy-loaded AppRoutes, fail-closed ProtectedRoute
 ├── api/
 │    ├── adapters/       # Exact role capitalization & route mapping (roleAdapter)
 │    ├── client/         # createApiClient, resolveApiUrl (/lms_v3 safe), errorNormalizer, tokenProvider
 │    └── contracts/      # API_ENDPOINTS (63 ops), LoginRequest/Response & ErrorResponse Zod schemas
 ├── components/
 │    ├── ui/             # Base UI primitives (Button; expanded in Phase 03)
 │    └── shared/         # LoadingFallback, ErrorFallback
 ├── features/
 │    ├── auth/           # LoginPage, UnauthorizedPage, UnsupportedRolePage, NotFoundPage
 │    ├── superadmin/     # SuperadminRoutes shell
 │    ├── admin/          # AdminRoutes shell
 │    └── student/        # StudentRoutes shell
 ├── layouts/             # AuthLayout, PortalShell
 ├── styles/              # Tailwind v4 entry CSS
 ├── types/               # BackendRole, SupportedPortalRole, SchoolContextState, AuthSessionSnapshot
 ├── utils/               # cn utility
 ├── App.tsx
 └── main.tsx
tests/
 ├── setup.ts
 ├── unit/                # Vitest + RTL unit tests
 └── e2e/                 # Playwright smoke tests
```

## 3. Architectural Principles
1. **Strict Role Isolation & Future Compatibility**:
   - Portals: `Superadmin`, `admin`, `teacher`, and `student` implemented; `parent` preserved in `BACKEND_ROLES` and routed to `/unsupported-role` without developing the Parent Portal until explicitly requested.
   - Frontend-only boundary: Work is restricted exclusively to the React, TypeScript, Vite, and Tailwind CSS frontend; all PHP and MariaDB changes are handled by the authorized backend team.
2. **Fail-Closed Security & Cache Isolation**:
   - `ProtectedRoute` fails closed until Phase 04 implements JWT authentication.
   - `queryKeys.scoped` includes `role`, `userId`, and `schoolId`; `clearPortalCache(queryClient)` wipes cache on logout or Superadmin school context switch.
3. **Subpath & PHP Quirk Resilience**:
   - `resolveApiUrl` preserves `/lms_v3` and raw `?action=...` query parameters.
   - `axiosClient` treats HTTP `200` with `success: false` or `Success: false` as `ApiError('BUSINESS_ERROR')`.

## 4. Phase 03 Design System & Presentation Layers (`2026-12-13`)
- `src/styles/index.css` & `index.html`: Semantic Light/Dark CSS variables, Tailwind v4 `@theme inline`, reduced-motion rules, and zero-flash pre-hydration theme script.
- `src/components/ui/*`: Accessible primitive library, Form system (`Form.tsx`), `Dialog`/`ConfirmationDialog` (`motion/react` + `useReducedMotion`), `ToastProvider`.
- `src/components/shared/*`: Typed `DataTable`, `ApplicationStates`, `ThemeToggle`.
- `src/components/learning/*`: Catalog (`FolderCard`, `VideoCard`, `DraftStatusBadge`/`PublishedStatusBadge`), `MCQCard`/`QuizOption`, `TimetableGrid`/`TimetableCell`.
- `src/app/config/navigation.ts` & `src/layouts/PortalShell.tsx`: Role-scoped navigation configs (`implemented` gated) + responsive collapsible sidebar & mobile drawer.
- `src/features/dev/DesignSystemShowcase.tsx`: Strictly `import.meta.env.DEV`-gated visual showcase.

## 5. Phase 04 Authentication & Session Architecture (`2026-12-13`)
- `src/api/services/authService.ts`: Typed boundary for `login.php`, `verify_token.php`, `me.php`, and role-locked login endpoints.
- `src/features/auth/jwtUtils.ts`: Client-side structural & `exp` check only; backend `verify_token.php` remains authoritative.
- `src/app/providers/AuthContext.tsx`: In-memory JWT storage (`tokenRef`), monotonic `sessionEpochRef` + `AbortController` concurrency guard, transient `pendingCredentialsRef` cleared on completion/cancellation/unmount, `401` `SESSION_EXPIRED` handling, `logout()` cache wipe (`clearPortalCache`), and `SchoolContextState` foundation.

## 6. Phase 05 Superadmin Portal & Shared Token Provider (`2026-12-13`)
- `src/api/client/tokenProvider.ts` & `axiosClient.ts`: Shared `apiClient` now resolves `getActiveTokenProvider()` registered by `AuthProvider`, so all feature services inherit Bearer JWT injection and `401` expiry handling cleanly.
- `src/api/contracts/superadmin.ts` & `src/api/services/superadminService.ts`: Conservative parsers & typed read services for `GET /school_onboard.php` and `GET /index.php?action=get_content_groups` (never treating missing counts as zero).
- `src/features/superadmin/*`: `SuperadminDashboardPage`, `SchoolContextSelector`, `ContentSourceOverview`, `SchoolDirectoryPreview`, and `useSuperadminQueries` with user/school-scoped query keys and query cancellation on context change.

## 7. Phase 06 School Onboarding & Management (`2026-12-13`)
- `src/api/contracts/superadmin.ts` & `superadminService.ts`: Added `OnboardSchoolRequestSchema`, `UpdateSchoolRequestSchema`, `ResetSchoolAdminPasswordSchema`, `ToggleSharedContentSchema`, `getSchoolById`, `onboardSchool`, `updateSchool`, `resetSchoolAdminPassword`, and `updateSharedContent`.
- `src/features/superadmin/useSuperadminQueries.ts`: Added `useSuperadminSchoolDetailQuery` and mutation hooks (`retry: false`) with targeted invalidation of `superadmin-schools`, `superadmin-school-detail`, and `superadmin-content-groups` only after confirmed API success.
- `src/features/superadmin/SchoolsManagementPage.tsx` & `components/{SchoolOnboardingDialog,SchoolDetailDialog,SchoolEditDialog,SchoolPasswordResetDialog,SharedContentDialog}.tsx`: Implemented `/superadmin/schools` and enabled `Schools` in `PORTAL_NAVIGATION.Superadmin`.

## 8. Phase 07 School Admin Portal (`2026-12-13`)
- `src/api/contracts/admin.ts` & `src/api/services/adminService.ts`: Conservative read adapters & service methods for `GET /student_manage.php`, `GET /onboard_teacher.php`, `GET /onboard_class.php`, `GET /sections.php`, `GET /index.php?action=list_delete_requests`, and reused `superadminService.getContentGroups` (`get_content_groups`).
- `src/features/admin/useAdminQueries.ts`: Independent school-scoped TanStack Query hooks keyed by `{ role: 'admin', userId, schoolId }` (disabled when `schoolId === null`).
- `src/features/admin/AdminDashboardPage.tsx` & `components/{AdminStudentPreview,AdminTeacherPreview,AdminAcademicOverview,AdminDeleteRequestsSummary}.tsx`: Read-only School Admin overview reusing `ContentSourceOverview` and enabling `Dashboard` in `PORTAL_NAVIGATION.admin`.
