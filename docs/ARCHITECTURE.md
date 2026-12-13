# System Architecture — LMS v3

> **Lifecycle Status**: Baseline architectural blueprint established in Phase 00. Implementation begins in Phase 02 after Phase 01 OpenAPI audit.

## 1. High-Level Architecture
LMS v3 is a single-page application (SPA) built with React, Vite, and TypeScript (`strict: true`), communicating exclusively with the authoritative PHP REST API at `https://lms.childinfo.in/lms_v3`.

```text
Browser (React SPA)
 ├── Presentation & UI (Tailwind CSS + shadcn/ui + Lucide + Recharts + Motion)
 ├── Routing & Role Guards (React Router: Unified Login -> Superadmin | School Admin | Student)
 ├── Server State & Caching (TanStack Query + Zod schema validation)
 └── Centralized HTTP Client (Axios + Bearer JWT interceptor + 401/403 handling)
         │
         ▼ HTTPS REST + HS256 JWT
Authoritative Backend: https://lms.childinfo.in/lms_v3 (PHP REST API v3.0.0)
```

## 2. Planned Modular Feature-Based Structure (Phase 02)
```text
src/
 ├── app/                 # App shell, router, providers (QueryClient, Theme, Auth, Toast)
 ├── components/
 │    ├── ui/             # shadcn/ui base primitives
 │    ├── layout/         # Collapsible sidebars, topbars, breadcrumbs, portal shells
 │    └── feedback/       # Skeletons, empty states, error boundaries, confirm dialogs
 ├── config/              # Env config, role constants, navigation maps
 ├── lib/                 # Axios instance, query keys, formatters, validators
 ├── services/            # Shared API client helpers & auth/session services
 ├── types/               # Shared domain & OpenAPI-derived TypeScript types
 └── features/
      ├── auth/           # Unified login, session hydration, role redirect
      ├── superadmin/     # Platform dashboard, schools, school admins, context switch
      ├── school-admin/   # School dashboard, users, classes, sections, promotions
      ├── library/        # Master library, hierarchical folders, videos, documents, approvals
      ├── mcq/            # MCQ authoring & 5-question non-repeating quiz engine
      ├── timetable/      # Scheduling & student personal timetable
      └── student/        # Student dashboard, learning workspace, profile
```

## 3. Architectural Principles
1. **Strict Role Isolation & Future Compatibility**:
   - Portals: `SUPERADMIN`, `SCHOOL_ADMIN`, `STUDENT` implemented on schedule.
   - Future roles (`TEACHER`, `PARENT`): Defined in role union types and route configuration placeholders so adding their portals later requires zero core refactoring.
2. **Backend-Driven Validation & Typing**:
   - Zod schemas and TypeScript interfaces will be derived strictly from verified `openapi.json` schemas.
3. **Resilience & UX States**:
   - Every async view implements explicit `loading` (skeleton), `empty`, `error` (retryable), and `unauthorized/forbidden` states.
4. **School Context Isolation**:
   - Query keys include role and active `schoolId` context (especially when Superadmin switches school context) to prevent cross-school cache leakage.
