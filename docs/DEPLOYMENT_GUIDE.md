# Deployment Guide — LMS v3 (`1.0.0-rc.1`)

- **Release Candidate Version**: `1.0.0-rc.1`
- **Architecture**: `Browser SPA (React/Vite) -> HTTPS REST API -> Original PHP Backend -> Original Database`
- **Status**: **STOP AT DEPLOYMENT GATE** (`CONDITIONALLY READY` — public deployment blocked until staging/live verification `P04-T16`–`P17-T17` and explicit deployment authorization).

---

## 1. Prerequisites & Build Environment
- **Verified Toolchain**: Node.js `v24.22.1`, npm `11.19.1`, Git `2.55.0`.
- **Clean Install**: `npm ci` (uses committed `package-lock.json`).
- **Build-Time Environment Variables** (`.env.example`):
  - `VITE_API_BASE_URL=https://lms.childinfo.in/lms_v3` (production MUST use `https://` and preserve `/lms_v3`; changing this requires rebuilding `dist/`).
  - `VITE_API_TIMEOUT_MS=15000`
  - **Never** place secrets, JWT signing keys, or credentials in `VITE_*` variables.
  - **Staging URL**: Currently unavailable (`BLOCKED` pending provisioning).

## 2. Build & Local Production Preview
1. Run verification: `npm run format:check`, `npm run typecheck`, `npm run lint`, `npx vitest run --coverage --testTimeout=15000`, `npm audit`, `npm audit --omit=dev`.
2. Build production bundle: `npm run build` (`dist/` output: `1,031,269` bytes across `13` files).
3. Local preview: `npm run preview -- --host 127.0.0.1 --port 4173` (or `npm run test:e2e`).

## 3. Static Hosting & SPA Routing Requirements
- Serve `dist/` over **HTTPS** with correct MIME types (`application/javascript`, `text/css`, `text/html`).
- Configure **SPA fallback**: return `/index.html` (`HTTP 200`) for frontend routes (`/login`, `/superadmin/*`, `/admin/*`, `/student/*`, `/unauthorized`, `/unsupported-role`).
- **Do NOT** rewrite missing `/assets/*.js` or `/assets/*.css` requests to `index.html` (return `404` for missing static assets).

## 4. Recommended Security & Caching Headers
- `Strict-Transport-Security: max-age=31536000; includeSubDomains`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `X-Frame-Options: DENY`
- `Content-Security-Policy`: allow `default-src 'self'`, `connect-src 'self' https://lms.childinfo.in`, `frame-src https://www.youtube-nocookie.com`, `img-src 'self' https: data:`, `media-src 'self' https:` (no `'unsafe-eval'`).
- **Caching**:
  - `dist/assets/*`: `Cache-Control: public, max-age=31536000, immutable`
  - `dist/index.html`: `Cache-Control: no-cache, no-store, must-revalidate`
  - Never cache authenticated API responses in shared/service-worker caches.

## 5. Post-Deployment Smoke Verification
1. Verify `/login` loads without console or CORS errors.
2. Verify deep links (`/admin/dashboard`, `/student/learning`) redirect unauthenticated users to `/login`.
3. Confirm `/dev/design-system` returns `NotFound` (`404` UI) in production builds.
