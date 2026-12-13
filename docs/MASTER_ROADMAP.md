# Master Roadmap — LMS v3

This roadmap governs the 20-phase delivery lifecycle (Phase 00 through Phase 19). Phases must be executed sequentially and require explicit user authorization after each Phase Completion Gate.

| Phase | Title | Primary Objective | Status | Doc |
| :--- | :--- | :--- | :--- | :--- |
| **Phase 00** | Project governance, persistent memory and recovery | Workspace inspection, `AGENTS.md`, `docs/` governance suite, `.agent/` rules/workflows, `.gitignore`, initial Git checkpoint | `COMPLETED` | [PHASE_00.md](./phases/PHASE_00.md) |
| **Phase 01** | OpenAPI audit and backend capability mapping | Fetch and audit `openapi.json`, populate `API_CONTRACT.md` & `API_GAP_REPORT.md` | `NOT_STARTED` | [PHASE_01.md](./phases/PHASE_01.md) |
| **Phase 02** | Frontend architecture and initialization | Initialize React + Vite + TS strict app, tooling, folder structure, Axios/TanStack Query base | `NOT_STARTED` | `TBD` |
| **Phase 03** | Design system and reusable components | Tokens, typography, light/dark themes, shadcn/ui primitives, shells, tables, skeletons, empty/error states | `NOT_STARTED` | `TBD` |
| **Phase 04** | Unified authentication and role guards | Login page, JWT session lifecycle, Axios auth interceptor, 401/403 handling, role-based routing | `NOT_STARTED` | `TBD` |
| **Phase 05** | Superadmin dashboard | Platform KPIs, charts, recent activity, navigation shell | `NOT_STARTED` | `TBD` |
| **Phase 06** | School onboarding and management | School CRUD, school admin accounts, school context switching / authorized impersonation | `NOT_STARTED` | `TBD` |
| **Phase 07** | School Admin dashboard | School-level KPIs, quick actions, alerts/approvals overview | `NOT_STARTED` | `TBD` |
| **Phase 08** | Student, teacher, parent, class and section management | User onboarding, class/section CRUD, student promotion and reassignment | `NOT_STARTED` | `TBD` |
| **Phase 09** | Master Library and hierarchical folders | Shared Master Library, nested folders, search/sort, grid/list views, move/rename/delete | `NOT_STARTED` | `TBD` |
| **Phase 10** | YouTube and video management | YouTube links, external video links, uploaded video playback/management where supported | `NOT_STARTED` | `TBD` |
| **Phase 11** | Direct uploads and document management | Drag-and-drop uploads, progress, PDF/Office/image/audio/text/code/ZIP previews & downloads (subject to Phase 01 API audit) | `NOT_STARTED` | `TBD` |
| **Phase 12** | Content permissions, enrollments and approvals | Shared content configuration, student folder enrollment, folder deletion approval workflow | `NOT_STARTED` | `TBD` |
| **Phase 13** | MCQ management and quiz engine | MCQ authoring/management and non-repeating 5-question student quiz engine | `NOT_STARTED` | `TBD` |
| **Phase 14** | Timetable management | School Admin timetable scheduling and Student personal timetable view | `NOT_STARTED` | `TBD` |
| **Phase 15** | Student learning portal | Personalized student dashboard, subject/chapter navigation, lessons, docs, practice, profile | `NOT_STARTED` | `TBD` |
| **Phase 16** | Real-data analytics, search and UX improvements | Global search, analytics refinements, keyboard & mobile ergonomics, micro-interactions | `NOT_STARTED` | `TBD` |
| **Phase 17** | Security and performance | Security checklist verification, bundle splitting, query caching audit, accessibility pass | `NOT_STARTED` | `TBD` |
| **Phase 18** | Integration, end-to-end and regression testing | Vitest, React Testing Library, and Playwright E2E regression suite (safe non-destructive API strategy) | `NOT_STARTED` | `TBD` |
| **Phase 19** | Production deployment and documentation | Production build verification, environment config guide, final handover & release docs | `NOT_STARTED` | `TBD` |

## Cross-Cutting Rules
- **No Phase Skipping**: Complete all gate checks and obtain user authorization before transitioning phases.
- **API Honesty**: Features blocked by missing backend endpoints (identified in Phase 01) must be tracked in `docs/API_GAP_REPORT.md` and never simulated as live backend persistence.
