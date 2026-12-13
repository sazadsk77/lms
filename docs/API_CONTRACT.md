# API Contract — LMS v3

> **Audit Status**: `PENDING_PHASE_01_AUDIT`
>
> Per `AGENTS.md`, no endpoint paths, request payloads, or response schemas may be assumed or invented prior to inspecting the live OpenAPI specification in Phase 01.

## 1. Known Authoritative Metadata (From Master Directive)
- **Base URL**: `https://lms.childinfo.in/lms_v3`
- **Swagger UI**: `https://lms.childinfo.in/lms_v3/api-docs.html`
- **OpenAPI Specification**: `https://lms.childinfo.in/lms_v3/openapi.json`
- **API Version**: `3.0.0`
- **Authentication Scheme**: HS256 JWT via `Authorization: Bearer <TOKEN>`
- **Unified Login Endpoint**: `POST /api/auth/login.php`
  - Documented credential fields: `username` (Admission ID or registered mobile number), `password`.
  - Exact response schema, token claims, refresh behavior (if any), and error shapes: **To be verified in Phase 01**.

## 2. Endpoint Inventory (To Be Populated in Phase 01)
During Phase 01, all endpoints from `openapi.json` will be cataloged here across:
1. Authentication & Session / Profile
2. Superadmin & Platform Management (Schools, School Admins, Context Switching / Impersonation)
3. Classes, Sections, Users (Students, Teachers, Parents), Promotions & Reassignments
4. Master Library & Hierarchical Folders
5. Videos, Documents & Multimedia Resources
6. Enrollments, Permissions & Deletion Approvals
7. MCQs & Quiz Engine
8. Timetables & Schedules
9. Analytics / Dashboards (if provided)

## 3. Contract Verification Rules
- Every service method in the future frontend (`src/services/` or `src/features/*/api/`) must trace directly to an entry verified in this document.
- Any discrepancy between Swagger docs, `openapi.json`, and observed responses must be logged in `docs/ERROR_LOG.md` and `docs/API_GAP_REPORT.md`.
