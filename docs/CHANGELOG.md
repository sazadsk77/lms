# Changelog — LMS v3

All notable project milestones and changes will be documented in this file.

## [Unreleased]
### Phase 00 — Project Governance & Persistent Memory (2026-12-13)
- Initialized local Git repository (`main`) with `.gitignore` excluding secrets, dependencies, builds, logs, and student/upload data.
- Created `AGENTS.md` and `.agent/rules/` & `.agent/workflows/` for session startup, checkpointing, security, and phase-gate governance.
- Created full `docs/` governance, roadmap (`MASTER_ROADMAP.md`), state tracking (`PROJECT_STATE.json`), logging, API contract/gap placeholders, architecture, design system, security checklist, and handover system.

### Phase 01 — OpenAPI Audit & Backend Capability Mapping (2026-12-13)
- Retrieved and validated `docs/api/openapi.json` (OpenAPI `3.0.3`, API `3.0.0`, `46` paths, `63` operations across `7` tags).
- Populated `docs/API_CONTRACT.md` and `docs/api/contracts/01..07*.md` with full parameter, schema, and business-rule details.
- Created `docs/API_ROLE_MATRIX.md`, `docs/API_ROUTE_MAPPING.md`, `docs/API_TEST_PLAN.md`, and `docs/BACKEND_EXTENSION_PROPOSAL.md` (`NOT IMPLEMENTED`).
- Updated `docs/API_GAP_REPORT.md` with confirmed gaps (`GAP-001` through `GAP-007`) and verified permissive CORS (`*`) via safe read-only checks.

### Scope Revision — Existing API Capabilities Only (2026-12-13)
- Created `docs/DEFERRED_FEATURES.md` documenting all 16 postponed features and their backend dependencies (`DEFERRED`, not implemented or resolved).
- Revised `docs/MASTER_ROADMAP.md` to 18 active phases (`Phase 00`–`Phase 17`), preserving the historical 20-phase roadmap reference and `DEC-007`.
- Updated `AGENTS.md`, `.agent/rules/01-api-and-architecture.md`, `docs/PROJECT_OVERVIEW.md`, `docs/API_ROUTE_MAPPING.md`, and `docs/API_GAP_REPORT.md` to strictly enforce existing 63-operation scope with zero placeholder UIs for deferred features.
