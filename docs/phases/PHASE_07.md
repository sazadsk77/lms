# Phase 07 — School Admin Portal

- **Implementation Status**: `VERIFIED` (Automated unit, integration, fail-closed Playwright, typecheck, lint, build, and `npm audit` all `PASSED`)
- **Live API Verification (`P07-T16`)**: `BLOCKED` (Dedicated non-production `admin` credentials unavailable; preserves `P04-T16`, `P05-T11`, `P06-T16` blockers; not marked `COMPLETED` until live verification is performed).
- **Prerequisite**: Phases `00`–`03` (`COMPLETED`), Phases `04`–`06` (`4776e10`, `7529358`, `4590eab`, `VERIFIED` implementation / `P04-T16`, `P05-T11`, `P06-T16` live verification `BLOCKED`), explicit user authorization (granted).

## Objectives (`P07-T01` – `P07-T16`)
1. Review documented `admin` read contracts (`GET /api/auth/me.php`, `GET /student_manage.php`, `GET /onboard_teacher.php`, `GET /onboard_class.php`, `GET /sections.php`, `GET /index.php?action=get_content_groups`, `GET /index.php?action=list_delete_requests`) (`P07-T01`).
2. Create `src/api/contracts/admin.ts`, `src/api/services/adminService.ts`, and `src/features/admin/useAdminQueries.ts` reusing `apiClient`, `superadminService.getContentGroups` (avoiding duplication), conservative Zod parsers, and school-scoped query keys (`P07-T02`).
3. Implement `/admin/dashboard` with welcome header, verified school identity (locked to authenticated `admin` school), academic overview KPIs (never fabricating zeros), student directory preview (hiding mobile/parent PII), teaching staff preview, class & section overview, content source overview, and pending deletion request summary with independent loading/empty/error states (`P07-T03` – `P07-T09`).
4. Enable `Dashboard` in `PORTAL_NAVIGATION.admin` (`implemented: true`) while keeping Phase 08–14 items disabled (`P07-T10`).
5. Enforce `admin`-only route security, school cache isolation, responsive UI across `360x800`–`1920x1080`, unit/integration tests, and fail-closed Playwright E2E tests (`P07-T11` – `P07-T16`).
