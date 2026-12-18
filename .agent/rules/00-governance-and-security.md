# Governance & Security Rules (LMS v3)

- Follow `AGENTS.md` as the authoritative project governance document.
- Always run the 10-step Mandatory Session Startup Protocol before starting work.
- Update `docs/CURRENT_TASK.md` and `docs/PROJECT_STATE.json` before starting any significant task, and update all state/log/handover files at every verified checkpoint.
- Never mark any task `COMPLETED` without actual verification; record unverified checks honestly.
- Maintain append-only history in `docs/DEVELOPMENT_LOG.md`, `docs/SESSION_LOG.md`, `docs/DECISION_LOG.md`, and `docs/ERROR_LOG.md`.
- Security invariants:
  - Never log passwords, JWTs, API secrets, or student PII.
  - Never commit `.env*`, credentials, tokens, uploaded documents, `node_modules/`, or `dist/`.
  - Never execute destructive requests against `https://lms.childinfo.in/lms_v3`.
  - Never bypass CORS, browser security controls, or backend authorization.
  - Never render untrusted HTML.
- Phase discipline: Execute only the explicitly authorized phase; stop at the Phase Completion Gate and wait for user approval.
- Frontend-only scope: Work exclusively on the existing React, TypeScript, Vite, and Tailwind CSS frontend; never create or modify PHP backend code or database tables, and never push to GitHub, synchronize, or deploy without explicit authorization.
