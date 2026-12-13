# Phase 04 — Unified Login & JWT Authentication

- **Status**: `IN_PROGRESS`
- **Prerequisite**: Phases `00`–`03` (`cf8535e`, `COMPLETED`), explicit user authorization (granted).

## Objectives
1. Mandatory Security Preflight: audit & safely remediate `zod` / `vitest` advisories where compatible, run regression tests, and create a security remediation commit if packages change.
2. Auth contract review (`P04-T01`) & centralized auth service (`P04-T02`).
3. Unified `LoginPage` (`P04-T03`) + `RoleSelectionDialog` (`choose_role: true`, `P04-T04`).
4. Extended `AuthContext` / `AuthProvider` state machine (`P04-T05`) + in-memory JWT session management (`P04-T06`).
5. Exact role-based routing (`P04-T07`) + `ProtectedRoute` (`P04-T08`) + read-only `/api/auth/me.php` integration (`P04-T09`).
6. Logout, `onUnauthorized` 401 session-expiry handling, race-condition guards, school context foundation (`P04-T10`–`P04-T13`).
7. Comprehensive unit & Playwright tests (`P04-T14`, `P04-T15`) + authenticated API verification status (`P04-T16`).
