# API & Architecture Rules (LMS v3)

- Backend API base URL: `https://lms.childinfo.in/lms_v3` (OpenAPI `3.0.3`, API `3.0.0`, `46` paths, `63` operations verified in `docs/api/openapi.json`).
- Work exclusively on the existing React, TypeScript (`strict: true`), Vite, and Tailwind CSS frontend. Never create or modify PHP backend source code, never create, modify, or migrate database tables, and never create a replacement backend, new database, Firebase, Supabase, or custom auth service. All PHP and database changes must be handled by the authorized backend development team.
- Integrate ONLY documented and supported API operations from the supplied OpenAPI specification (`docs/api/openapi.json`). Never invent endpoints, payloads, or response structures, and never fabricate data, permissions, or successful API responses.
- When a backend limitation is encountered, document the missing API functionality for the backend developer (`docs/API_GAP_REPORT.md` / `docs/CONSOLIDATED_BACKEND_REQUIREMENTS.md`) and continue supported frontend development while preserving all existing working functionality.
- Deferred features listed in `docs/DEFERRED_FEATURES.md` (binary uploads, document uploads/management, custom downloads/streaming, self-service profile updates, dedicated analytics, unsupported delete/revoke actions) are OUT OF SCOPE: do not create placeholder buttons or nonfunctional pages for them.
- Video management is strictly URL-based (`add_video`, `update_video`, `move_video`, `video`), preserving draft -> MCQ auto-publish.
- Maintain **Superadmin, School Admin, Teacher, and Student** portals only. Preserve architectural compatibility for the `parent` role without developing the Parent Portal until explicitly requested.
- Active roadmap is 18 phases (`Phase 00` through `Phase 17` in `docs/MASTER_ROADMAP.md`).
- Frontend stack: React, Vite, TypeScript (`strict: true`), Tailwind CSS, shadcn/ui, Framer Motion / Motion, React Router, TanStack Query, Axios, React Hook Form, Zod, Lucide React, Recharts, Vitest, React Testing Library, Playwright.
