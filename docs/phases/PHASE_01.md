# Phase 01 — OpenAPI Audit & Backend Capability Mapping

- **Status**: `NOT_STARTED` (Blocked pending Phase 00 completion and explicit user authorization)
- **Prerequisite**: Phase 00 `COMPLETED` + explicit user authorization to begin Phase 01.

## Objectives
1. Fetch and inspect `https://lms.childinfo.in/lms_v3/openapi.json` (and reference `api-docs.html` if needed).
2. Catalog every authenticated and public endpoint, HTTP method, query/path/body parameters, request schemas, response schemas, pagination/filtering, and role permissions in `docs/API_CONTRACT.md`.
3. Verify login flow schema (`POST /api/auth/login.php`), JWT structure/claims (without logging live tokens), and school-context switching / impersonation support.
4. Audit multimedia/document management, direct binary uploads, profile updates, and analytics endpoints against Section 4 & Section 5 requirements.
5. Document all missing, partial, or ambiguous backend capabilities in `docs/API_GAP_REPORT.md`.

## Safety Constraints
- Read-only inspection of OpenAPI specification.
- Never execute destructive API requests against the production backend.
- Do not install frontend framework yet unless authorized as Phase 02.
