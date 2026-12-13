# API & Architecture Rules (LMS v3)

- Backend API base URL: `https://lms.childinfo.in/lms_v3` (OpenAPI `3.0.3`, API `3.0.0`, `46` paths, `63` operations verified in `docs/api/openapi.json`).
- Never create a new backend, new database, Firebase, Supabase, or custom auth service. Never modify the existing PHP backend.
- Use ONLY the `63` existing documented API operations. Never invent endpoints, payloads, or response structures, never simulate successful API operations, and never fabricate production data.
- Deferred features listed in `docs/DEFERRED_FEATURES.md` (binary uploads, document uploads/management, custom downloads/streaming, self-service profile updates, dedicated analytics, unsupported delete/revoke actions) are OUT OF SCOPE: do not create placeholder buttons or nonfunctional pages for them.
- Video management is strictly URL-based (`add_video`, `update_video`, `move_video`, `video`), preserving draft -> MCQ auto-publish.
- Preserve architectural compatibility for `teacher` and `parent` authentication roles without building their dedicated portals unless authorized.
- Active roadmap is 18 phases (`Phase 00` through `Phase 17` in `docs/MASTER_ROADMAP.md`).
- Frontend stack: React, Vite, TypeScript (`strict: true`), Tailwind CSS, shadcn/ui, Framer Motion / Motion, React Router, TanStack Query, Axios, React Hook Form, Zod, Lucide React, Recharts, Vitest, React Testing Library, Playwright.
