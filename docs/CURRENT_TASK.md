# Current Task — LMS v3

- **Task ID**: `AUTH-SESSION-001` (Persistent Authentication Across Refresh / Browser Restart)
- **Status**: `BLOCKED` (`GAP-010` — Backend Support Missing)
- **Workspace**: `C:\Projects\lms`
- **Previous Commit**: `d907bcc`

## Live Audit Findings (`2026-12-19`)
- Audited `https://lms.childinfo.in/lms_v3/openapi.json` (`HTTP 200`, `46` paths, `BearerAuth` JWT scheme only).
- **Missing Backend Capabilities**:
  - No `HttpOnly`, `Secure`, `SameSite` cookie-backed session issuance on `POST /api/auth/login.php`.
  - No `POST /api/auth/refresh.php` for rotating refresh tokens.
  - No `GET /api/auth/session.php` (or cookie-backed `verify_token.php`) for restoring sessions on page refresh / new tab / browser reopen.
  - No `POST /api/auth/logout.php` for server-side session revocation and cookie clearing.
- Per strict security and frontend-only rules, tokens/passwords are **not** stored in `localStorage`, `sessionStorage`, or JS-readable cookies. Full backend requirements are documented in [PERSISTENT_SESSION_API_REQUIREMENTS.md](./PERSISTENT_SESSION_API_REQUIREMENTS.md).
