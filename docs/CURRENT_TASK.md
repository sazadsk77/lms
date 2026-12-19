# Current Task — LMS v3

- **Task ID**: `AUTH-SESSION-002` (Authorized Temporary `localStorage` JWT Persistence)
- **Status**: `VERIFIED` (`GAP-010` Retained for Future `HttpOnly` Cookie Migration)
- **Workspace**: `C:\Projects\lms`
- **Previous Commit**: `feeffd4`

## Implemented Scope
- `src/features/auth/authStorage.ts`: Namespaced `lms_v3_auth_token` persistence (raw JWT only; never stores passwords, full profiles, PII, or Superadmin impersonation state).
- `src/app/providers/AuthContext.tsx`: Startup `INITIALIZING` validation (`isJwtClientValid` -> `verify_token.php` -> `me.php`), `retrySessionRestore`, `sessionEpochRef` race protection, and cross-tab `storage` logout synchronization.
- `src/app/router/ProtectedRoute.tsx` & `src/features/auth/LoginPage.tsx`: Preserves requested protected URL (`state.from`), prevents `/login` flash during `INITIALIZING`, and renders retryable error UI on temporary network failure.
- `AGENTS.md` & `docs/DECISION_LOG.md` (`DEC-026`): Recorded the explicitly authorized temporary exception and XSS trade-off while retaining `GAP-010` (`docs/PERSISTENT_SESSION_API_REQUIREMENTS.md`).
