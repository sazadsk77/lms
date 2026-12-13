# Phase 04 — Unified Login & JWT Authentication

- **Implementation Status**: `VERIFIED` (Automated unit, integration, Playwright, typecheck, lint, build, and `npm audit` all `PASSED`)
- **Runtime Backend Verification (`P04-T16`)**: `BLOCKED` (No dedicated non-production test accounts or staging environment provided; do not mark Phase 04 `COMPLETED` until authorized runtime verification is performed or explicitly waived by user).
- **Security Preflight**: `COMPLETED` (`d9ddc95` — upgraded `zod@^4.6.7`, `vitest@^5.1.2`, `@vitest/coverage-v8@^5.1.2`; `0` vulnerabilities).

## Deliverables Completed
- [src/features/auth/jwtUtils.ts](../../src/features/auth/jwtUtils.ts) — Untrusted client JWT structure & `exp` check only (never verifies HS256 secrets or generates JWTs).
- [src/api/contracts/auth.ts](../../src/api/contracts/auth.ts) — Zod `LoginFormSchema`, `VerifyTokenResponseSchema`, `MeResponseSchema`, `extractRoleChoices`, `normalizeUserProfile`.
- [src/api/services/authService.ts](../../src/api/services/authService.ts) — Centralized service for `login.php`, `verify_token.php` (`GET`/`POST`), `me.php`, and typed role-locked login endpoints.
- [src/app/providers/AuthContext.tsx](../../src/app/providers/AuthContext.tsx) — Explicit state machine (`INITIALIZING`, `UNAUTHENTICATED`, `AUTHENTICATING`, `ROLE_SELECTION_REQUIRED`, `AUTHENTICATED`, `SESSION_EXPIRED`), in-memory token storage, monotonic `sessionEpochRef` + `AbortController` race protection, `401` `onUnauthorized` expiry, `logout` cache clearing, and `SchoolContextState`.
- [src/features/auth/LoginPage.tsx](../../src/features/auth/LoginPage.tsx) & [RoleSelectionDialog.tsx](../../src/features/auth/RoleSelectionDialog.tsx) — React Hook Form + Zod unified login + `choose_role` workflow.
- [src/app/router/ProtectedRoute.tsx](../../src/app/router/ProtectedRoute.tsx) & [src/layouts/PortalShell.tsx](../../src/layouts/PortalShell.tsx) — Role-based fail-closed routing, `me.php` user menu display, and Sign Out.
- [tests/unit/authPhase04.test.tsx](../../tests/unit/authPhase04.test.tsx) & [tests/e2e/smoke.spec.ts](../../tests/e2e/smoke.spec.ts) — `33/33` unit tests & `12/12` Playwright tests passing with isolated mocks.
