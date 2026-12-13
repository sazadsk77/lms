# API & Architecture Rules (LMS v3)

- Backend API base URL: `https://lms.childinfo.in/lms_v3` (OpenAPI 3.0.0 at `/openapi.json`, Swagger at `/api-docs.html`).
- Never create a replacement backend, duplicate database, or custom auth service.
- Never invent endpoints, request payloads, or response fields. Verify everything against `docs/API_CONTRACT.md` and the live `openapi.json` audit.
- Any requested capability absent from the backend API (such as unconfirmed direct binary upload or general document endpoints) must be recorded in `docs/API_GAP_REPORT.md` and never faked.
- Preserve architectural compatibility for `Teacher` and `Parent` roles without implementing their portals unless authorized.
- Frontend stack: React, Vite, TypeScript (`strict: true`), Tailwind CSS, shadcn/ui, Framer Motion / Motion, React Router, TanStack Query, Axios, React Hook Form, Zod, Lucide React, Recharts, Vitest, React Testing Library, Playwright.
- UI/UX standards: enterprise educational SaaS quality, light/dark themes, collapsible responsive sidebars, accessible contrast, keyboard navigation, loading skeletons, empty/error states, confirmation dialogs, toast notifications, breadcrumbs, and mobile-friendly layouts. Avoid generic templates and unnecessary gradients or clutter.
