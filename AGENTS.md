# AGENTS.md — LMS v3 Master Project Instructions

This file is the permanent, portable governance specification for **LMS v3**, a multi-school Learning Management System frontend connected to an existing PHP REST API backend. All agents and sessions MUST follow these instructions strictly.

---

## 1. Project Identity & Scope

- **Product**: LMS v3 (Multi-School Enterprise Learning Management System)
- **Initial Portals**: Superadmin Portal, School Admin Portal, Student Portal (unified login page)
- **Future Role Compatibility**: Preserve architectural compatibility for **Teacher** and **Parent** roles supported by the backend, without implementing their dedicated portals unless explicitly authorized.
- **Authoritative Backend**:
  - Base URL: `https://lms.childinfo.in/lms_v3`
  - Swagger Docs: `https://lms.childinfo.in/lms_v3/api-docs.html`
  - OpenAPI Spec: `https://lms.childinfo.in/lms_v3/openapi.json`
  - API Version: `3.0.0`
  - Auth: HS256 JWT via `POST /api/auth/login.php` (`username`: Admission ID or registered mobile number; `password`: user password). Protected endpoints require `Authorization: Bearer TOKEN`.

---

## 2. Non-Negotiable Engineering Constraints

1. **Backend Authority**: The existing PHP REST API (`63` documented HTTP operations across `46` paths in `docs/api/openapi.json`) is the sole source of truth for business logic and data. Do NOT create a replacement backend, new database, Firebase project, Supabase project, or alternative auth service.
2. **Strict Existing-API Scope**: Implement ONLY features supported by the `63` documented operations in `docs/api/openapi.json`. Do NOT invent endpoints, payloads, or response schemas, do NOT simulate successful API operations, and do NOT create placeholder buttons or nonfunctional pages for deferred features (see `docs/DEFERRED_FEATURES.md`).
3. **Video Scope**: Implement ONLY URL-based video management (`POST /index.php?action=add_video`, `update_video`, `move_video`, `video`), preserving the draft -> MCQ auto-publish lifecycle. Do NOT implement binary video uploads, storage servers, or custom streaming endpoints.
4. **Production Safety**: Never modify the production PHP backend without explicit authorization and source access. Never execute destructive operations against the production backend during development or testing.
5. **Preferred Frontend Stack**: React, Vite, TypeScript (`strict: true`), Tailwind CSS, shadcn/ui, Framer Motion (or Motion), React Router, TanStack Query, Axios, React Hook Form, Zod, Lucide React, Recharts, Vitest, React Testing Library, Playwright.
6. **Architecture**: Modular, feature-based architecture with reusable UI components, centralized typed API services, and strict type safety (`18`-phase active roadmap: Phases `00`–`17`).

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
  5. Local Git checkpoint when safe (never commit secrets, `.env`, JWTs, PII, `node_modules`, or build artifacts).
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
- Prefer `Authorization` headers over query-string tokens.
- Enforce role-based navigation and respect backend school isolation; treat HTTP `401` and `403` cleanly without pretending frontend guards replace backend authorization.
- Validate all forms and uploaded file metadata; never render untrusted HTML; never bypass CORS or browser security controls.
- Use conventional commits (`chore:`, `docs:`, `feat:`, `fix:`, `refactor:`, `test:`, `security:`).
- Never force-push, reset destructively, rewrite Git history, or push to a remote without explicit authorization.
