# Persistent Session & Refresh Token Backend Requirements (`AUTH-SESSION-001`)

> **Status**: **NOT IMPLEMENTED** — Proposed Backend Specification Only  
> **Date**: `2026-12-17`  
> **Target Backend**: LMS v3 PHP REST API (`https://lms.childinfo.in/lms_v3`, OpenAPI `3.0.0`)

---

## 1. Purpose
The current LMS v3 backend issues a single 7-day HS256 JWT in the JSON response body of `POST /api/auth/login.php` and does not provide `HttpOnly` authentication cookies, refresh tokens, session renewal, or server-side logout/revocation. Because storing JWTs or credentials in `localStorage`, `sessionStorage`, or plaintext cookies violates LMS v3 security policy, persistent browser sessions across page reloads, new tabs, browser restarts, and system reboots **cannot be enabled safely** until the backend implements the requirements below.

All endpoints, cookies, headers, and database tables described in this document are **NOT IMPLEMENTED** in the current production backend.

---

## 2. Proposed Endpoints & Capabilities (`NOT IMPLEMENTED`)

### 2.1 `POST /api/auth/login.php` (Cookie-Backed Session Issuance — **NOT IMPLEMENTED**)
- **Required Change**:
  - Issue a short-lived access token (recommended `15 minutes`) in the response body (or `HttpOnly` access cookie) **and** set a rotating refresh token in a persistent `HttpOnly`, `Secure`, `SameSite=Lax` (or `SameSite=None; Secure` if cross-site SPA origin requires credentialed CORS) cookie scoped to `/lms_v3/api/auth/`.
  - Preserve `choose_role: true` multi-role selection without issuing session cookies until a specific role is selected.
  - Preserve exact role identifiers (`Superadmin`, `admin`, `student`, `teacher`, `parent`) and school isolation (`school_id`).

### 2.2 `POST /api/auth/refresh.php` (Rotating Refresh & Session Renewal — **NOT IMPLEMENTED**)
- **Required Change**:
  - Accept the `HttpOnly` refresh cookie (`withCredentials: true`) + CSRF validation header/token.
  - Validate the refresh token hash against server-side session storage (`user_sessions`), verify idle and absolute expiration, and verify the user account is still active and school/role claims still match.
  - **Rotate** the refresh token on every successful refresh (`Set-Cookie` with new refresh token, invalidate previous token).
  - **Reuse Detection**: If an already-rotated/revoked refresh token is presented, revoke the entire token family for that session immediately and return `401 Unauthorized`.
  - Return `200 OK` with a fresh short-lived access token + role + user profile, or `401 Unauthorized` if missing, expired, or revoked.

### 2.3 `GET /api/auth/session.php` or `GET /api/auth/verify_token.php` (Cookie Session Restoration — **NOT IMPLEMENTED**)
- **Required Change**:
  - Support session restoration on SPA startup (`INITIALIZING` state) via credentialed request (`withCredentials: true`) without requiring the browser to hold a token in `localStorage` or `sessionStorage`.
  - Return `200 OK` with `{ authenticated: true, role, user }` (or issue a fresh short-lived access token) when the cookie session is valid, or `401 Unauthorized` when unauthenticated/expired.

### 2.4 `POST /api/auth/logout.php` (Server-Side Session Revocation — **NOT IMPLEMENTED**)
- **Required Change**:
  - Revoke the active refresh token / session record in server-side storage (`revoked_at = NOW()`).
  - Optionally support `all_sessions: true` to revoke all active sessions for the user.
  - Clear the `HttpOnly` refresh/session cookies via `Set-Cookie` with `Max-Age=0` / past `Expires`.
  - Return `200 OK` (`{ success: true }`) even if the cookie was already expired so client logout completes cleanly.

---

## 3. Security, CORS & Lifecycle Requirements (`NOT IMPLEMENTED`)

1. **Cookie Attributes**:
   - `HttpOnly`: Mandatory (prevents JavaScript / XSS access).
   - `Secure`: Mandatory over HTTPS.
   - `SameSite`: `Lax` (same-site) or `None; Secure` (cross-origin SPA) paired with strict origin allowlisting and CSRF protection.
2. **Credentialed CORS Restrictions**:
   - Replace wildcard `Access-Control-Allow-Origin: *` on auth endpoints with an explicit origin allowlist (exact frontend origin(s)).
   - Set `Access-Control-Allow-Credentials: true` on auth endpoints.
   - Reject unapproved `Origin` / `Referer` headers on state-changing auth requests (`login.php`, `refresh.php`, `logout.php`).
3. **CSRF Protection**:
   - Require a custom anti-CSRF header (e.g., `X-Requested-With` or double-submit `X-CSRF-Token` verified server-side) on cookie-authenticated `POST` endpoints (`refresh.php`, `logout.php`).
4. **Idle & Absolute Expiration**:
   - Access JWT lifetime: `15 minutes`.
   - Refresh session idle timeout: e.g. `7 days` without activity.
   - Refresh session absolute maximum lifetime: e.g. `30 days` from initial login.
5. **Automatic Revocation Triggers**:
   - Revoke all active refresh sessions for a user immediately on:
     - Password reset (e.g., `school_onboard.php` admin password reset or student/teacher password change).
     - Role or school reassignment (e.g., student promotion/reassignment).
     - Account deactivation or deletion.
6. **Database Storage**:
   - Store only a cryptographic hash (`SHA-256` or `HMAC-SHA256`) of each refresh token in a dedicated `user_sessions` table (`session_id`, `family_id`, `user_id`, `role`, `school_id`, `token_hash`, `expires_at`, `idle_expires_at`, `revoked_at`, `created_at`, `last_used_at`)—never plaintext tokens.
