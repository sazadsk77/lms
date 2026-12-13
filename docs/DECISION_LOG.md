# Decision Log — LMS v3

> Append-only Architecture & Governance Decision Records (ADRs). Never erase prior decisions; record superseding decisions as new entries.

---

## DEC-001: Portable `AGENTS.md` + `docs/` Paired with `.agent/` Workflows
- **Date**: `2026-12-13`
- **Phase**: `Phase 00`
- **Decision**: Maintain `AGENTS.md` and `docs/` as the portable source of truth, and mirror core rules and recovery workflows in `.agent/rules/` and `.agent/workflows/`.
- **Rationale**: Antigravity automatically discovers `AGENTS.md` and `.agent/`/`.agents/` workspace customizations while keeping documentation portable across tools and future sessions.
- **Impact**: Every session can recover deterministically via `AGENTS.md` + `docs/` regardless of runtime discovery behavior.

## DEC-002: Strict OpenAPI-First Integration & Pre-Audit Gap Tracking
- **Date**: `2026-12-13`
- **Phase**: `Phase 00`
- **Decision**: Defer all endpoint/schema definitions in `docs/API_CONTRACT.md` until Phase 01 inspection of `https://lms.childinfo.in/lms_v3/openapi.json`, and pre-register unconfirmed capabilities (direct binary uploads, general document CRUD, profile updates, analytics, impersonation) in `docs/API_GAP_REPORT.md`.
- **Rationale**: Prevents hallucinated contracts or fake functionality against the authoritative PHP REST API.
- **Impact**: Phase 02+ implementation plans will strictly reflect verified backend capabilities.

## DEC-003: Local Git `user.name` Scoping
- **Date**: `2026-12-13`
- **Phase**: `Phase 00`
- **Decision**: Set `git config user.name "roushadsk"` locally within the repository instead of altering global Git configuration.
- **Rationale**: Global `user.email` was already set while `user.name` was unset; local repo config enables clean commits without unintended global side effects.
