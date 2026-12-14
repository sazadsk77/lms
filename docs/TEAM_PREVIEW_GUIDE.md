# Team Preview Guide — LMS v3 (`1.0.0-rc.1`)

> **Not a Production Deployment**: Temporary Cloudflare Quick Tunnel preview for visual demonstration.

---

## 1. Active Preview Configuration
- **Local Preview URL**: `http://127.0.0.1:4173/` (serving verified production `dist/` from `380299f`)
- **Temporary Remote HTTPS URL**: `https://cove-distance-friendship-men.trycloudflare.com`
- **Local Port**: `4173` (bound strictly to `127.0.0.1`; Vite dev server is NOT exposed)
- **Tunnel Provider & Version**: `cloudflared version 2026.12.0` (installed via `winget install --id Cloudflare.cloudflared --exact`)
- **Host Validation (`vite.config.ts`)**: Narrowly scoped `preview.allowedHosts` reads `process.env.PREVIEW_ALLOWED_HOST` (no global `allowedHosts: true` bypass).
- **CORS Verification Status**: `OPTIONS https://lms.childinfo.in/lms_v3/api/auth/login.php` with `Origin: https://cove-distance-friendship-men.trycloudflare.com` returned `HTTP 200` (`Access-Control-Allow-Origin: *`, `Access-Control-Allow-Methods: POST, OPTIONS`).

---

## 2. Startup & Shutdown Commands
- **Start Local Production Preview (Scoped Host)**:
  ```powershell
  $env:PREVIEW_ALLOWED_HOST = 'cove-distance-friendship-men.trycloudflare.com'
  npm run preview -- --host 127.0.0.1 --port 4173
  ```
- **Start Temporary Quick Tunnel**:
  ```powershell
  cloudflared tunnel --url http://127.0.0.1:4173
  ```
- **Stop Preview & Tunnel**: Press `Ctrl+C` in both terminals (or terminate the `vite preview` and `cloudflared` processes) to immediately revoke the temporary `trycloudflare.com` URL.

---

## 3. Security Precautions & Limitations
- **Public Quick Tunnel Warning**: Anyone who obtains `https://cove-distance-friendship-men.trycloudflare.com` can load the frontend UI while the tunnel is active; login still requires valid backend credentials.
- Use only authorized non-production test accounts for authenticated demonstrations; never perform live database mutations on production records.
- Live backend verification (`P04-T16`–`P17-T17`) and permanent public deployment (`P17-T25`) remain `BLOCKED`.
