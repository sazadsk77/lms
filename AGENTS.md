# AGENTS.md — LMS v3 Master Project Instructions

This file is the permanent, portable governance specification for **LMS v3**, a multi-school Learning Management System frontend connected to an existing PHP REST API backend. All agents and sessions MUST follow these instructions strictly.

---

## 1. Project Identity & Scope

- **Product**: LMS v3 (Multi-School Enterprise Learning Management System — **Frontend-Only Development Scope**)
- **Active Portals**: Superadmin Portal, School Admin Portal, Teacher Portal, Student Portal (unified login page)
- **Future Role Compatibility**: Preserve architectural compatibility for the **Parent** role supported by the backend, without developing the Parent Portal until explicitly requested.
- **Responsibility Boundary**: Work exclusively on the existing **React, TypeScript, Vite, and Tailwind CSS** frontend and its API integration. All PHP backend and MariaDB database modifications must be handled exclusively by the authorized backend development team.
- **Authoritative Backend**:
  - Base URL: `https://lms.childinfo.in/lms_v3`
  - Swagger Docs: `https://lms.childinfo.in/lms_v3/api-docs.html`
  - OpenAPI Spec: `https://lms.childinfo.in/lms_v3/openapi.json`
  - API Version: `3.0.0`
  - Auth: HS256 JWT via `POST /api/auth/login.php` (`username`: Admission ID or registered mobile number; `password`: user password). Protected endpoints require `Authorization: Bearer TOKEN`.

---

## 2. Non-Negotiable Engineering Constraints

1. **Frontend-Only Development Boundary**: Work exclusively on the existing React, TypeScript (`strict: true`), Vite, and Tailwind CSS frontend. Do NOT create or modify PHP backend source code, do NOT create, modify, or migrate database tables, and do NOT create a replacement backend, new database, Firebase project, Supabase project, or alternative auth service.
2. **Backend Authority & OpenAPI Contract**: The supplied OpenAPI specification (`docs/api/openapi.json`, `63` documented HTTP operations across `46` paths; `https://lms.childinfo.in/lms_v3/openapi.json`) is the authoritative API contract and sole source of truth for business logic and data.
3. **Strict Documented-API Scope & Resilience**: Integrate ONLY documented and supported API operations. Do NOT invent endpoints, payloads, or response schemas, do NOT fabricate data, permissions, or successful API responses, and do NOT create placeholder buttons or nonfunctional pages for deferred features (see `docs/DEFERRED_FEATURES.md`). Whenever a backend limitation is encountered, document the missing API functionality for the backend developer (in `docs/API_GAP_REPORT.md` / `docs/CONSOLIDATED_BACKEND_REQUIREMENTS.md`) and continue supported frontend development.
4. **Portal Scope & Preservation**: Maintain **Superadmin, School Admin, Teacher, and Student** portals only. Do NOT develop the **Parent Portal** until explicitly requested. Preserve all existing working functionality.
5. **Video Scope**: Implement ONLY URL-based video management (`POST /index.php?action=add_video`, `update_video`, `move_video`, `video`), preserving the draft -> MCQ auto-publish lifecycle. Do NOT implement binary video uploads, storage servers, or custom streaming endpoints.
6. **Production & Remote Safety**: Never modify the production PHP backend or database. Never execute destructive operations against the production backend during development or testing. Do NOT push to GitHub, synchronize with remotes, or deploy without explicit user authorization.
7. **Preferred Frontend Stack**: React, Vite, TypeScript (`strict: true`), Tailwind CSS, shadcn/ui, Framer Motion (or Motion), React Router, TanStack Query, Axios, React Hook Form, Zod, Lucide React, Recharts, Vitest, React Testing Library, Playwright.
8. **Architecture & Engineering Discipline**: Modular, feature-based architecture with reusable UI components, centralized typed API services, strict type safety, frontend testing, security controls, documentation, and clean local Git checkpoints (`18`-phase active roadmap: Phases `00`–`17` plus documented portal extensions).
9. **Development Workflow & Launchers**:
   - Use `Start-Development.bat`, `Stop-Development.bat`, and `Restart-Development.bat` (`localhost:5173`, Vite HMR + Fast Refresh) for day-to-day development; keep `Start-Website.bat`, `Start-Website-With-Tunnel.bat`, and `Stop-Website.bat` (`127.0.0.1:4173`) strictly for production preview.
   - Avoid unnecessary production builds during incremental development; run targeted unit tests, `tsc --noEmit`, ESLint, and live dev-server checks during development, and run the full verification suite + `npm run build` when final verification is requested.
   - Keep ongoing changes in the working tree without automatic Git commits, automatic Git bundles, GitHub pushes, or deployments until explicitly authorized.

---

## 3. Mandatory Session Startup Protocol

At the beginning of **every** new session, before modifying code or documents:

1. Read `AGENTS.md`.
2. Read `docs/PROJECT_STATE.json`.
3. Read `docs/CURRENT_TASK.md`.
4. Read `docs/HANDOVER.md`.
5. Read `docs/MASTER_ROADMAP.md`.
6. Read the relevant phase doc under `docs/phases/`.
7. Inspect `git status` and recent `git log` commits.
8. Reconcile documentation against the actual workspace files.
9. Identify incomplete or interrupted work.
10. Resume from the last verified checkpoint.

Never restart the project because conversation context was lost. Never trust documentation over actual workspace state when they conflict—investigate and reconcile the discrepancy first.

---

## 4. State, Logging & Recovery Discipline

- **Single Source of Truth**: `AGENTS.md` and `docs/` are the portable source of truth. Workspace rules and workflows under `.agent/rules/` and `.agent/workflows/` mirror and operationalize these rules.
- **Allowed Task Statuses** (`docs/PROJECT_STATE.json`): `NOT_STARTED`, `IN_PROGRESS`, `BLOCKED`, `FAILED`, `VERIFIED`, `COMPLETED`.
- **Verification Before Completion**: Never mark a task `COMPLETED` merely because code was generated. Completion requires implementation and appropriate verification.
- **Pre-Change Protocol**: Before beginning any significant task, update `docs/CURRENT_TASK.md` (task ID, intent, expected files, acceptance criteria, progress, dependencies, recovery instructions) and `docs/PROJECT_STATE.json`.
- **Checkpoint Protocol**: After every meaningful checkpoint, update:
  1. `docs/PROJECT_STATE.json`
  2. `docs/DEVELOPMENT_LOG.md` (append-only)
  3. `docs/CURRENT_TASK.md`
  4. `docs/HANDOVER.md`
  5. Do **NOT** create Git commits or Git bundles automatically; keep modifications in the working tree until the user explicitly authorizes a commit (never commit secrets, `.env`, JWTs, PII, `node_modules`, or build artifacts).
- **Append-Only Logs**: Never erase historical entries, errors, or decisions in `docs/DEVELOPMENT_LOG.md`, `docs/SESSION_LOG.md`, `docs/DECISION_LOG.md`, or `docs/ERROR_LOG.md`. Record corrections as new entries.
- **Log Redaction**: NEVER log passwords, JWTs, API secrets, student PII, or sensitive request payloads.

---

## 5. Phase Completion Gate

Do **NOT** proceed automatically to the next phase. Before marking any phase complete:

1. Verify all acceptance criteria.
2. Inspect changed files.
3. Run relevant tests.
4. Run lint and type checks when available.
5. Run a production build when applicable.
6. Record actual command results in `docs/TEST_REPORT.md` and `docs/DEVELOPMENT_LOG.md`.
7. Document remaining blockers.
8. Update all relevant project logs (`PROJECT_STATE.json`, `SESSION_LOG.md`, `CHANGELOG.md`, `HANDOVER.md`).
9. Update the recovery checkpoint and create a clean local Git commit.
10. Produce a concise phase completion report and **wait for explicit user authorization** before starting the next phase.

If a required test cannot be performed, record it explicitly as unverified. Never fabricate test results.

---

## 6. Security & Git Guardrails

- Never expose JWT signing secrets, hardcode production credentials, or log auth tokens.
- **Temporary Exception (`AUTH-SESSION-002`, Authorized `2026-12-19`)**: Until the backend implements `HttpOnly` cookie-backed sessions (`GAP-010`), the frontend is explicitly authorized to store ONLY the raw JWT string in the namespaced `localStorage` key `lms_v3_auth_token` (`src/features/auth/authStorage.ts`), paired with mandatory `verify_token.php` + `me.php` validation on startup, cross-tab `storage` logout sync, and strict prohibition against storing passwords, complete user profiles, student PII, or Superadmin impersonation state in web storage. Note: `localStorage` carries XSS exposure risk; migrate to `HttpOnly` cookies once `GAP-010` is implemented on the PHP backend.
- Prefer `Authorization` headers over query-string tokens.
- Enforce role-based navigation and respect backend school isolation; treat HTTP `401` and `403` cleanly without pretending frontend guards replace backend authorization.
- Validate all forms and uploaded file metadata; never render untrusted HTML; never bypass CORS or browser security controls.
- Use conventional commits (`chore:`, `docs:`, `feat:`, `fix:`, `refactor:`, `test:`, `security:`).
- Never force-push, reset destructively, rewrite Git history, or push to a remote without explicit authorization.
