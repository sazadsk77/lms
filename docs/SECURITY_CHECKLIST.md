# Security Checklist — LMS v3

This checklist is enforced across every phase and verified formally in Phase 17 and at each Phase Completion Gate.

## 1. Authentication & Token Hygiene
- [ ] JWT signing secret is never present, referenced, or exposed in frontend code or docs.
- [ ] Authentication tokens are never written to `console.*`, `DEVELOPMENT_LOG.md`, `SESSION_LOG.md`, `ERROR_LOG.md`, or Git commits.
- [ ] `Authorization: Bearer <TOKEN>` header is used instead of query-string tokens.
- [ ] HTTP `401` clears invalid session state cleanly and redirects to the unified login page without redirect loops.
- [ ] HTTP `403` displays an explicit permission denied state without crashing or bypassing guards.

## 2. Authorization & Multi-Tenant Isolation
- [ ] Role-based route guards enforce `Superadmin`, `School Admin`, and `Student` portal boundaries.
- [ ] Frontend guards are treated strictly as UX routing, never as a substitute for backend authorization.
- [ ] TanStack Query cache keys scope data by user/role and `schoolId` (clearing or scoping cache on logout and Superadmin school context switch).

## 3. Input, Content & File Safety
- [ ] All forms validate client-side via Zod schemas aligned with OpenAPI constraints.
- [ ] Untrusted HTML is never rendered (`dangerouslySetInnerHTML` prohibited unless explicitly sanitized for verified safe content).
- [ ] External links (`YouTube`, educational URLs) validate protocol (`https:`/`http:`) and use `rel="noopener noreferrer"`.
- [ ] File upload metadata (extension, MIME type, size) is validated before submission (where upload endpoints exist).
- [ ] File previews and downloads use safe blob/URL handling without executing active content in-origin.

## 4. Environment, Build & Operational Safety
- [ ] `.env` files, production credentials, student PII, and uploaded documents are excluded via `.gitignore` and never committed.
- [ ] CORS and browser security controls are respected (no proxy/security bypass hacks).
- [ ] No destructive requests are executed against the production backend (`https://lms.childinfo.in/lms_v3`) during development or automated testing.

---

## Phase 02 Security & Dependency Audit (`2026-12-13`)
- **Env Hygiene**: `.env.example` contains only `VITE_API_BASE_URL` and `VITE_API_TIMEOUT_MS`; `.env*` remains ignored by `.gitignore`; no secrets or JWT signing keys exist in `src/`.
- **Fail-Closed Routing**: `ProtectedRoute` fails closed (`isAuthenticated: false`) until Phase 04 implements JWT auth; `teacher` and `parent` roles route to `/unsupported-role`.
- **Cross-School Cache Isolation**: `queryKeys.scoped` keys every query by `role`, `userId`, and `schoolId`, and `clearPortalCache(queryClient)` is provided for logout/context-switch.
- **No Unsafe HTML / Deferred UI**: Zero `dangerouslySetInnerHTML` usages; zero upload/document placeholder UIs.
- **Dependency Audit (`npm audit`)**: `8` advisories (`5` moderate, `1` high, `2` critical):
  - Production/Runtime (`1` high): `zod <4.6.6` (installed `3.25.76`; upgrade to `4.6.7` is a breaking major change, deferred per `DEC-008`).
  - Dev-only (`2` critical, `5` moderate): `vitest@3.2.7`, `@vitest/coverage-v8`, `tinypool`, `@vitest/mocker`, `glob`, `minimatch`, `test-exclude` (upgrade requires breaking `vitest` v4).

---

## Phase 03 Design System Security Review (`2026-12-13`)
- **Theme Persistence**: `lms-v3-theme` stores only `'light' | 'dark' | 'system'` in `localStorage`; zero auth tokens or PII stored.
- **Dev-Only Showcase**: `/dev/design-system` is gated behind `import.meta.env.DEV` in `src/app/router/routes.tsx` and verified excluded (`Page Not Found`) in production `vite preview` via Playwright.
- **Fail-Closed Auth Preserved**: `LoginPage` and `RoleSelectionDialog` are presentation-only in Phase 03; `ProtectedRoute` continues to fail closed.
- **No Deferred Feature UI**: Zero upload buttons, document cards, or fake analytics widgets added.

---

## Phase 04 Security Preflight Remediation (`2026-12-13`)
- Upgraded `zod` from `3.25.76` to `^4.6.7` (with `@hookform/resolvers@5.9.2` supporting `^4.0.0`, migrating `z.record(z.unknown())` -> `z.record(z.string(), z.unknown())` in `src/api/contracts/common.ts`).
- Upgraded `vitest` and `@vitest/coverage-v8` from `3.2.7` to `^5.1.2`.
- Verified `npm audit`: **`0` vulnerabilities**; `npm audit --omit=dev`: **`0` vulnerabilities**.
- Regression checks: `typecheck` (`0`), `lint` (`0`), `test` (`23/23` passed), `build` (`0`).

---

## Phase 04 Authentication Security Review (`2026-12-13`)
- **In-Memory Token Storage**: JWTs are stored strictly in React `useRef` memory (`tokenRef`)—never in `localStorage`, `sessionStorage`, URLs, or logs (`DEC-011`). Reloading the browser cleanly resets to `UNAUTHENTICATED`.
- **Transient Role-Selection Credentials**: `pendingCredentialsRef` holds credentials in memory only during `ROLE_SELECTION_REQUIRED` and is cleared on success, cancellation, error, or unmount.
- **No Frontend Secret / No HS256 Verification**: `jwtUtils.ts` checks only 3-part structure and `exp`; server `GET /api/auth/verify_token.php` is authoritative.
- **Race Condition & Cache Isolation**: Monotonic `sessionEpochRef` + `AbortController` discards stale in-flight auth responses; `logout()` and `setSuperadminSchoolContext()` call `clearPortalCache(queryClient)`.
- **Safe Redirects**: Redirect targets derive exclusively from `getRouteForRole(verifiedRole)` (`Superadmin` -> `/superadmin/dashboard`, `admin` -> `/admin/dashboard`, `student` -> `/student/dashboard`, `teacher`/`parent` -> `/unsupported-role`). No open redirect query param is followed.
- **Remaining Backend Limitations**: No server-side logout/token revocation, no refresh-token endpoint, and `student_manage.php` remains `Admin Only` (`403` for Superadmin).

---

## Phase 05 Superadmin Security & Isolation Review (`2026-12-13`)
- **Superadmin-Only Route**: `/superadmin/dashboard` is guarded by `ProtectedRoute allowedRoles={['Superadmin']}`; verified `student` role is denied (`/unauthorized`) in both unit and Playwright tests.
- **No `Admin Only` API Usage**: `student_manage.php` is not called in the Superadmin portal.
- **Context Isolation**: `setSuperadminSchoolContext` cancels in-flight queries (`queryClient.cancelQueries()`) and clears cached queries (`clearPortalCache(queryClient)`); `useSuperadminContentGroupsQuery` keys cache by `{ role, userId, schoolId }`.
- **No Impersonation Simulation**: Selecting a school only passes documented `school_id` query parameters to supported Superadmin read endpoints and never alters `Superadmin` role or generates school JWTs.

---

## Phase 06 Mutation & Network Isolation Security Review (`2026-12-13`)
- **Fail-Closed Playwright Network Guard**: `tests/e2e/smoke.spec.ts` intercepts `https://lms.childinfo.in/lms_v3/**` in `beforeEach` and aborts/fails on any unexpected unmocked production API request.
- **Password & Form Cleanup**: `SchoolOnboardingDialog` and `SchoolPasswordResetDialog` clear password fields on close, cancel, success, and disposal, never log/persist passwords, and disable automatic mutation retries (`retry: false`).
- **Deliberate Confirmation**: `SchoolPasswordResetDialog` requires explicit checkbox confirmation before enabling submission.
- **No Unsupported Mutations**: School deletion, suspension, and Admin Only endpoints are excluded.

---

## Phase 07 School Admin Security & PII Review (`2026-12-13`)
- **Strict School Lock**: `AdminDashboardPage` uses only authenticated `AuthContext.schoolId`, shows no school context selector, ignores URL school params, and fails safely without running queries when `schoolId === null`.
- **PII Minimization**: `AdminStudentPreview` displays only student name, admission number, class, and section—omitting mobile numbers, parent records, and sensitive personal details.
- **Role Isolation**: `/admin/dashboard` requires exact role `admin`; verified `Superadmin` and `student` are denied (`/unauthorized`) in both unit and Playwright tests.
- **Cache Isolation**: All 6 Admin queries key by `{ role: 'admin', userId, schoolId }` and clear on `logout()`.

---

## `AUTH-SESSION-001` Persistent Session Security Review (`2026-12-17`)
- **No Web-Storage Token Persistence**: Confirmed `AuthContext.tsx` retains in-memory `tokenRef` and never writes JWTs or passwords to `localStorage`, `sessionStorage`, URLs, logs, or plaintext cookies.
- **Fail-Closed Restoration Gate**: Persistent session restoration is `BLOCKED` (`GAP-010`) until the backend implements `HttpOnly`, `Secure`, `SameSite` cookie sessions, rotating refresh tokens, CSRF checks, credentialed CORS allowlisting, and `/api/auth/logout.php` revocation (`docs/PERSISTENT_SESSION_API_REQUIREMENTS.md`).

---

## `TEACHER-PORTAL-001` Teacher Portal Security Review (`2026-12-17`)
- **Centralized Fail-Closed Capabilities**: `src/features/teacher/capabilities.ts` (`evaluateTeacherCapabilities`) and `src/features/catalog/capabilities.ts` (`role === 'teacher'`) fail closed when `schoolId` or `userId` is missing, block mutations on Shared Superadmin content, and disable direct folder delete, video delete, bulk MCQ delete, timetable edits, and student roster access.
- **No Admin-Only Endpoints**: Verified Teacher Portal never calls `student_manage.php`, `approve_delete_folder`, `reject_delete_folder`, or bulk `delete_video_mcqs`.
- **Cache Isolation**: All Teacher queries key by `{ role: 'teacher', userId, schoolId, ... }` via `queryKeys.scoped` and clear on `logout()`.

## 2026-12-17 — STUDENT-BULK-001 Spreadsheet & CSV Security Controls
- [x] Reject `.xlsm`, `.xlsb`, and executable extensions (`.exe`, `.bat`, `.cmd`, `.ps1`, `.sh`, `.js`, `.vbs`); enforce 2 MB and 500-row limits locally.
- [x] Parse `.xlsx` locally via `read-excel-file/browser` (`readSheet`) without formula evaluation or macro execution.
- [x] Neutralize CSV formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`) via `sanitizeCsvCell` / `buildSafeCsv` on template and error-report exports.
- [x] Maintain `0` known dependency vulnerabilities (`npm audit` and `npm audit --omit=dev`).
- [x] Do not persist imported student PII or passwords in `localStorage`, logs, or Git.

## 2026-12-18 — STUDENT-BULK-002 Additional Security Controls
- [x] Disallow silent shared default password (`Lms@123`) in bulk Mode B student and new parent creation; require unique `>= 6`-char passwords.
- [x] Enforce mutually exclusive parent linking and validate `Existing Parent ID` against school-scoped `authorizedParents`.
- [x] Keep automatic password generation disabled until backend provides an authorized credential delivery and forced password-change workflow.
