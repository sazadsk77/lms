# Phase 05 — Superadmin Portal

- **Implementation Status**: `VERIFIED` (Automated unit, integration, Playwright, typecheck, lint, build, and `npm audit` all `PASSED`)
- **Live API Verification (`P05-T11`)**: `BLOCKED` (Dedicated non-production Superadmin test credentials unavailable; preserves `P04-T16` blocker; not marked `COMPLETED` until live read verification is executed).
- **Prerequisite**: Phases `00`–`03` (`COMPLETED`), Phase `04` (`4776e10`, `VERIFIED` implementation / `P04-T16` live backend verification `BLOCKED`), explicit user authorization (granted).

## Objectives (`P05-T01` – `P05-T11`)
1. Review Superadmin read contracts (`GET /school_onboard.php`, `GET /index.php?action=get_content_groups`, `GET /api/auth/me.php`) (`P05-T01`).
2. Create typed Superadmin API services & TanStack Query hooks with `AbortSignal`, error normalization, and user/school-scoped query keys (`P05-T02`).
3. Implement operational `/superadmin/dashboard` with welcome header, verified school count (only when complete list/total is returned), content source overview, school directory preview, active context indicator, and real loading/empty/error states (`P05-T03`).
4. Implement School Directory Preview (`GET /school_onboard.php`) with client-side search & missing-field resilience (`P05-T04`).
5. Implement Content Source Overview (`GET /index.php?action=get_content_groups`) distinguishing Superadmin vs school-owned groups where supported (`P05-T05`).
6. Implement Superadmin School Context Selector with query cache clearing & cancellation (`P05-T06`).
7. Enable `/superadmin/dashboard` in `PORTAL_NAVIGATION.Superadmin` (`implemented: true`) while keeping `/superadmin/schools` and `/superadmin/library` disabled until Phases 06 and 10 (`P05-T07`).
8. Maintain responsive Design System, Light/Dark/System themes, Superadmin-only security, and zero `Admin Only` API usage (`P05-T08`, `P05-T09`).
9. Add comprehensive unit/integration + Playwright tests (`P05-T10`) and document live API verification status (`P05-T11`).
