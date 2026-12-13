# Master Roadmap — LMS v3

> **Scope Revision (`2026-12-13`)**: Revised to **18 active phases (`Phase 00`–`Phase 17`)** strictly scoped to the `63` existing documented operations in `docs/api/openapi.json`. Unsupported features are postponed to [DEFERRED_FEATURES.md](./DEFERRED_FEATURES.md).

## 1. Active Development Roadmap (18 Phases)

| Phase | Title | Primary Objective | Status | Doc |
| :--- | :--- | :--- | :--- | :--- |
| **Phase 00** | Project governance and recovery | Workspace inspection, `AGENTS.md`, `docs/` governance suite, `.agent/` rules/workflows, `.gitignore`, initial Git checkpoint | `COMPLETED` | [PHASE_00.md](./phases/PHASE_00.md) |
| **Phase 01** | API audit and capability mapping | Retrieve & audit `openapi.json` (`46` paths, `63` ops), `API_CONTRACT.md`, `API_ROLE_MATRIX.md`, `API_GAP_REPORT.md`, `API_TEST_PLAN.md` | `COMPLETED` | [PHASE_01.md](./phases/PHASE_01.md) |
| **Phase 02** | Frontend architecture and initialization | Initialize React + Vite + TS strict app, tooling, feature-based folder structure, Axios/TanStack Query base | `COMPLETED` | [PHASE_02.md](./phases/PHASE_02.md) |
| **Phase 03** | Premium UI/UX design system | Tokens, typography, light/dark themes, shadcn/ui primitives, shells, tables, skeletons, empty/error states | `COMPLETED` | [PHASE_03.md](./phases/PHASE_03.md) |
| **Phase 04** | Unified login and JWT authentication | Unified login page (`choose_role` support), HS256 JWT lifecycle, `verify_token`/`me`, 401/403 handling, role guards | `BLOCKED` | [PHASE_04.md](./phases/PHASE_04.md) |
| **Phase 05** | Superadmin portal | Superadmin shell, platform dashboard (derived from existing list APIs), Master Library navigation, context switching | `BLOCKED` | [PHASE_05.md](./phases/PHASE_05.md) |
| **Phase 06** | School onboarding and management | School list, onboarding + School Admin creation, details/settings, password reset, `include_superadmin_content` toggle | `BLOCKED` | [PHASE_06.md](./phases/PHASE_06.md) |
| **Phase 07** | School Admin portal | School Admin shell, school dashboard (derived from existing list APIs), folder deletion approval requests overview | `BLOCKED` | [PHASE_07.md](./phases/PHASE_07.md) |
| **Phase 08** | Student, teacher and parent management | Student & teacher onboarding, parent linking metadata, student promotion and reassignment (`student_manage.php`) | `NOT_STARTED` | `TBD` |
| **Phase 09** | Classes and sections | Class onboarding & listing (`onboard_class.php`), section creation & unused section deletion (`sections.php`) | `NOT_STARTED` | `TBD` |
| **Phase 10** | Catalog and folder management | Content groups, hierarchical tree (`get_tree`), folder create/rename/move/delete, teacher deletion approval/rejection | `NOT_STARTED` | `TBD` |
| **Phase 11** | URL-based video management | YouTube & compatible video URL CRUD (`add_video`, `update_video`, `move_video`, `video`), draft-to-publish indicator | `NOT_STARTED` | `TBD` |
| **Phase 12** | Student access and enrollments | Registered student listing, explicit folder enrollments (`Student_access`, `folder_access.php`), access validation (`ac.php`) | `NOT_STARTED` | `TBD` |
| **Phase 13** | MCQs and quizzes | Video MCQ CRUD + bulk delete (`mcqs.php`), auto-publish/revert lifecycle, non-repeating 5-question quiz engine | `NOT_STARTED` | `TBD` |
| **Phase 14** | Timetable management | Timetable matrix (`timetable.php`), periods/repeat config (`save_config`), available teachers lookup, clash-free slot booking/removal | `NOT_STARTED` | `TBD` |
| **Phase 15** | Student learning portal | Personalized student dashboard, assigned class & enrolled folders, published URL video player, 5-Q quiz, timetable, read-only profile | `NOT_STARTED` | `TBD` |
| **Phase 16** | Security, performance and integration testing | Security checklist verification, bundle/query optimization, accessibility, Vitest + RTL + Playwright tests (mocked/safe) | `NOT_STARTED` | `TBD` |
| **Phase 17** | Production build and deployment | Production Vite build verification, environment configuration guide, final handover & release documentation | `NOT_STARTED` | `TBD` |

## Cross-Cutting Rules
- **No Phase Skipping**: Complete all gate checks and obtain explicit user authorization before transitioning phases.
- **Strict Existing-API Scope**: Implement only the `63` documented operations in `docs/api/openapi.json`. Do not build placeholder UIs or simulated backends for [DEFERRED_FEATURES.md](./DEFERRED_FEATURES.md).

---

## 2. Historical Roadmap Reference (Pre-Revision 20-Phase Baseline — Superseded)
<details>
<summary>Preserved historical 20-phase roadmap (Phases 00–19) prior to 2026-12-13 scope revision (`DEC-007`)</summary>

The initial Phase 00 roadmap defined 20 phases (`Phase 00`–`Phase 19`), including *Phase 11: Direct uploads and document management* and dedicated analytics/UX expansion phases. Following the Phase 01 OpenAPI audit (`5a389e8`), the user directed that LMS v3 strictly use existing backend API capabilities (`DEC-007`), consolidating active delivery into the 18-phase roadmap above and deferring unimplemented backend features to `docs/DEFERRED_FEATURES.md`.

</details>
