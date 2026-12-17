# Persistent Authentication & Session Restoration Audit (`AUTH-SESSION-001`)

> **Date**: `2026-12-17`  
> **Workspace**: `C:\Projects\lms`  
> **Status**: **`BLOCKED` at Backend Approval Gate** (Frontend keeps compliant in-memory JWT storage; persistent session restoration requires backend `HttpOnly` cookie & refresh/logout support).

---

## 1. Confirmed Root Cause
In `src/app/providers/AuthContext.tsx`, `AuthProvider` stores the HS256 JWT exclusively in an in-memory React ref (`tokenRef = useRef<string | null>(null)`) and initializes `status` to `'UNAUTHENTICATED'` on mount. On any page reload, hard refresh, new browser tab, browser close/reopen, or computer restart, React unmounts and `tokenRef.current` is lost. There is no server-issued `HttpOnly` cookie or refresh endpoint to restore the session on startup.

---

## 2. Current Backend Authentication Capabilities (`docs/api/openapi.json` v3.0.0)
Inspected `docs/api/openapi.json` and `docs/api/contracts/01-authentication.md`:
- **Supported (9 operations)**:
  - `POST /api/auth/login.php` (returns a 7-day HS256 JWT in the JSON body, or `choose_role: true`)
  - `GET /api/auth/verify_token.php` & `POST /api/auth/verify_token.php` (stateless JWT signature, expiration, and optional claim verification)
  - `GET /api/auth/me.php` (returns authenticated user profile)
  - Role-locked logins: `student_login.php`, `teacher_login.php`, `admin_login.php`, `parent_login.php`, `superadmin_login.php`
- **Not Supported by Backend**:
  - Persistent `HttpOnly`, `Secure`, `SameSite` authentication cookies
  - Refresh tokens / rotating refresh tokens
  - Session renewal endpoint (`/api/auth/refresh.php`)
  - Server-side logout or token revocation (`/api/auth/logout.php`)
  - Credentialed CORS (`Access-Control-Allow-Credentials: true` + strict origin allowlist) and CSRF protection

---

## 3. Selected Strategy & Security Compliance
- **Retained Strategy**: Fail-closed **in-memory JWT storage** (`tokenRef` in `AuthContext.tsx`) with `ProtectedRoute` role/school guards and query-cache isolation (`clearPortalCache`, `clearAllQuizSessions`).
- **Rejected Alternatives**: Storing JWTs or passwords in `localStorage`, `sessionStorage`, URLs, logs, or plaintext cookies was explicitly rejected to prevent XSS token exfiltration and adhere to `AGENTS.md` and `AUTH-SESSION-001` security constraints.
- **Persistent Session Status**: **`BLOCKED`** pending implementation of `docs/PERSISTENT_SESSION_API_REQUIREMENTS.md` on the PHP backend.

---

## 4. Existing Session, Logout & Security Verification
- **Refresh / Browser Reopen**: Does **not** persist across full page reloads or browser restarts (expected fail-closed behavior with in-memory JWT storage).
- **Logout Behavior (`AuthContext.tsx`)**: Clears `tokenRef`, `pendingCredentialsRef`, `role`, `user`, `roleChoices`, `schoolContext`, aborts in-flight requests, clears TanStack Query cache (`clearPortalCache`), and clears student quiz sessions (`clearAllQuizSessions`). Cross-tab logout synchronization and server-side cookie revocation remain `BLOCKED` until backend cookie sessions are added.
- **Web Storage Hygiene**: Verified zero JWTs or passwords are written to `localStorage`, `sessionStorage`, or plaintext cookies.
- **ProtectedRoute & School Isolation**: Verified `ProtectedRoute` blocks unauthenticated, expired, unsupported (`teacher`, `parent`), and cross-role routes fail-closed; Admin/Student `schoolId` remains locked to authenticated profile.

---

## 5. Regression Test Coverage Status
- **Verified (Locally Isolated Mocks)**:
  - Unauthenticated `/superadmin/*`, `/admin/*`, `/student/*` redirect to `/login`
  - Unified login, multi-role selection, `401` handling, `403` / cross-role access denial, cross-school query key isolation, and manual logout clearing state + quiz sessions
- **Blocked Pending Backend Support**:
  - Real `HttpOnly` cookie session survival across normal/hard refresh, new tab, browser close/reopen, and OS restart
  - Real rotating refresh token renewal, token reuse detection, server-side logout revocation, and multi-tab cookie revocation sync

---

## 6. Required Backend Changes
See [PERSISTENT_SESSION_API_REQUIREMENTS.md](file:///C:/Projects/lms/docs/PERSISTENT_SESSION_API_REQUIREMENTS.md) (all proposed endpoints marked **NOT IMPLEMENTED**).
