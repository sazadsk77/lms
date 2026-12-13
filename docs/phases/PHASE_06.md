# Phase 06 — School Onboarding & Management

- **Implementation Status**: `VERIFIED` (Automated unit, integration, fail-closed Playwright, typecheck, lint, build, and `npm audit` all `PASSED`)
- **Live API Verification (`P06-T16`)**: `BLOCKED` (Dedicated non-production Superadmin credentials / staging environment unavailable; preserves `P04-T16` and `P05-T11` blockers; do not execute mutations on live schools without explicit authorization).
- **Prerequisite**: Phases `00`–`03` (`COMPLETED`), Phases `04` & `05` (`4776e10`, `7529358`, `VERIFIED` implementation / `P04-T16` & `P05-T11` live verification `BLOCKED`), explicit user authorization (granted).

## Objectives (`P06-T01` – `P06-T16`)
1. Review exact `GET`, `POST`, `PUT /school_onboard.php` contracts (`P06-T01`).
2. Extend `superadminService` / `superadmin.ts` with typed school detail, onboarding (`POST`), update (`PUT`), admin password reset (`PUT`), and `include_superadmin_content` (`PUT`) operations (`P06-T02`).
3. Create TanStack Query hooks for school detail + mutations with targeted cache invalidation (`P06-T03`).
4. Implement `/superadmin/schools` page (`P06-T04`), School Onboarding Form (`P06-T05`), School Details View (`P06-T06`), Edit School Dialog (`P06-T07`), Admin Password Reset Dialog (`P06-T08`), Shared Content Configuration Dialog (`P06-T09`), and School Context Integration (`P06-T10`).
5. Enable `Schools` in `PORTAL_NAVIGATION.Superadmin` (`implemented: true`), keeping `Master Library` disabled (`P06-T11`).
6. Enforce responsive design, mutation security, fail-closed network isolation in automated tests, and full unit + Playwright coverage (`P06-T12` – `P06-T16`).
