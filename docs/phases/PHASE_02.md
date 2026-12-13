# Phase 02 — Frontend Architecture & Initialization

- **Status**: `COMPLETED` (verified and committed at Phase 02 Git checkpoint; awaiting explicit user authorization for Phase 03)
- **Prerequisite**: Phase 00 (`COMPLETED`), Phase 01 (`COMPLETED`), Scope Revision `9b083f3` (`COMPLETED`), explicit user authorization (granted).

## Objectives (`P02-T01` – `P02-T14`)
1. Verify OS, Node.js, npm, Git, and disk space (`P02-T01`).
2. Initialize React + Vite + strict TypeScript + Tailwind CSS + ESLint + Prettier + `@/` aliases (`P02-T02`).
3. Install compatible stable dependencies (`react-router-dom`, `@tanstack/react-query`, `axios`, `zod`, `react-hook-form`, `@hookform/resolvers`, `lucide-react`, `motion`, `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, `jsdom`, `@playwright/test`) without unnecessary/deferred packages (`P02-T03`).
4. Establish feature-based `src/` + `tests/` architecture (`P02-T04`).
5. Configure `.env.example` + typed env validation + base URL normalization (`P02-T05`).
6. Implement centralized Axios API client with Bearer injection, `AbortSignal`, error normalization, `success`/`Success` handling, and auth-expiry hook (`P02-T06`).
7. Establish API contract foundations preserving exact PHP action paths, capitalization (`Student_access`, `Student_onbaording.php`, `Superadmin`), and `unknown` for undocumented responses (`P02-T07`).
8. Implement role architecture (`Superadmin`, `admin`, `teacher`, `parent`, `student`) and portal roles (`Superadmin`, `admin`, `student`) (`P02-T08`).
9. Configure React Router with public routes, portal route shells (lazy-loaded), and fail-closed protected-route guards (`P02-T09`).
10. Configure TanStack Query provider, school-scoped & user-scoped query-key factories, global error boundary, and theme foundation (`P02-T10`).
11. Build minimal structural shells for Auth, Superadmin, School Admin, and Student without fake data or deferred UI (`P02-T11`).
12. Configure Vitest, React Testing Library, and Playwright smoke tests (`P02-T12`).
13. Configure all required npm scripts and update `README.md` (`P02-T13`).
14. Run security/dependency audit (`npm audit`) and complete Phase 02 Gate (`P02-T14`).
