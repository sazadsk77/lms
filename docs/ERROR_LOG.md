# Error Log — LMS v3

> Append-only log of operational errors, build/test failures, API discrepancies, and resolutions. Never erase historical entries.

---

## ERR-001: Secondary Workspace Path Missing During Initial Inspection
- **Date**: `2026-12-13 21:31 +05:30`
- **Phase / Task**: `Phase 00` / `P00-T01`
- **Context**: `Get-ChildItem -Path "c:\Users\roush\Desktop\ai" -Force`
- **Error**: `ItemNotFoundException: Cannot find path 'C:\Users\roush\Desktop\ai' because it does not exist.`
- **Impact**: None on LMS v3 project; primary working directory `C:\Users\roush\OneDrive\Desktop\lms` exists and was confirmed empty prior to initialization.
- **Resolution**: Scoped all Phase 00 work strictly to `C:\Users\roush\OneDrive\Desktop\lms`.

---

## ERR-002: PowerShell `ConvertFrom-Json` Case-Insensitive Key Collision on `openapi.json`
- **Date**: `2026-12-13 21:37 +05:30`
- **Phase / Task**: `Phase 01` / `P01-T01`
- **Context**: Parsing `https://lms.childinfo.in/lms_v3/openapi.json` with PowerShell `ConvertFrom-Json`.
- **Error**: `DuplicateKeysInJsonString: Cannot convert the JSON string because a dictionary that was converted from the string contains the duplicated keys 'Success' and 'success'.`
- **Impact**: PowerShell's default dictionary conversion fails on `components.schemas.ErrorResponse.properties` which defines both `"Success"` and `"success"`.
- **Resolution**: Parsed `docs/api/openapi.json` with Node.js (`JSON.parse`, case-sensitive), confirmed valid JSON (`OpenAPI 3.0.3`, `46` paths, `63` operations), and logged defensive client parsing rule (`DEC-006`).

---

## ERR-003: `npm install` Failed on `globals@^26.1.0` (`ETARGET`)
- **Date**: `2026-12-13 22:07 +05:30`
- **Phase / Task**: `Phase 02` / `P02-T03`
- **Error**: `npm error code ETARGET: No matching version found for globals@^26.1.0`
- **Resolution**: Updated `devDependencies.globals` to `^16.1.0` in `package.json` and re-ran `npm install`.

---

## ERR-004: Playwright Bundled Chromium Download Stalled at 10%
- **Date**: `2026-12-13 22:12 +05:30`
- **Phase / Task**: `Phase 02` / `P02-T12`
- **Context**: `npx playwright install chromium` (`chrome-win64.zip`, `314 MiB`)
- **Error**: Download stalled at `10%` with no progress for `1m54s` (exceeded 180s).
- **Resolution**: Terminated stalled download task, verified system Google Chrome (`C:\Program Files\Google\Chrome\Application\chrome.exe`) is installed, and configured `channel: 'chrome'` in `playwright.config.ts`.

---

## ERR-005: Playwright Cross-Origin `POST`/`PUT` Hung on Unhandled `OPTIONS` Preflight
- **Date**: `2026-12-13 22:43 +05:30`
- **Phase / Task**: `Phase 06` / `P06-T15`
- **Context**: Playwright `page.route('**/lms_v3/school_onboard.php*')` only handled `GET`, `POST`, `PUT` while Chromium issued an `OPTIONS` preflight for cross-origin JSON requests with `Authorization` header.
- **Resolution**: Added explicit `OPTIONS` CORS preflight fulfillment (`200`, `Access-Control-Allow-*`) in the route mock and verified all `14/14` Playwright tests pass with the fail-closed `https://lms.childinfo.in/lms_v3/**` guard active.


---

## ERR-006: Quota Interruption During Phase 15 Implementation
- **Date**: `2026-12-14 00:42 +05:30`
- **Phase / Task**: `Phase 15` / `P15-T25`
- **Context**: Antigravity individual quota was reached after completing Phase 15 contracts, services, capabilities, hooks, pages, routes, and navigation.
- **Impact**: Phase 15 unit/browser tests, verification suite, and Git checkpoint remained pending.
- **Resolution**: Resumed at `2026-12-14 14:27 +05:30`, reconciled `git status` against `PHASE_15.md`, preserved all valid uncommitted files, and continued to testing and verification.


---

## BUG-001: School Admin & Student Timetable Configuration / Loading Discrepancy
- **Date**: `2026-12-16 19:25 +05:30`
- **Affected Files**: `src/api/contracts/timetable.ts`, `src/features/timetable/hooks/useTimetableQueries.ts`, `src/features/admin/AdminTimetablePage.tsx`
- **Root Cause**:
  1. `parseTimetableResponse` did not unwrap nested `root.data` object envelopes or recognize config aliases (`periods_per_day`, `total_periods`, `period_count`, `timetable_config`, `school_config`, `same_for_all`, `all_days`), nor did it derive `numPeriods` from valid `entries` when `config.num_periods` was omitted.
  2. `AdminTimetablePage.tsx` hid the `Configure Timetable` button and `TimetableConfigurationDialog` unless `timetableQuery.data` was already loaded (preventing initial configuration before a class/section response returned).
  3. `useStudentTimetableQuery` previously omitted `class_id` and `section_id` from `GET /timetable.php`.
- **Resolution**: Added `data` envelope unwrapping and config alias/entry period inference in `timetable.ts`, enabled `Configure Timetable` whenever `capabilities.canSaveConfig && !timetableQuery.isError`, and forwarded `class_id`/`section_id` in `useStudentTimetableQuery`.
- **Verification**: `98/98` Vitest unit tests, `26/26` Playwright browser tests, `npm run build` (`6.54s`), `npm audit` (`0` vulns). Live backend verification remains `BLOCKED` pending non-production credentials.

---

## BUG-002: Student Folder Access Validation Error ("Folder Access Denied" / "Permission granted")
- **Date**: `2026-12-16 22:18 +05:30`
- **Affected Files**: `src/api/contracts/access.ts`, `src/api/services/accessService.ts`, `src/features/student/pages/StudentFolderPage.tsx`, `src/features/student/pages/StudentVideoLearningPage.tsx`
- **Root Cause**: `parseAccessValidationResponse` only accepted `allowed === true`, `access === true || 1`, `has_access === true`, and `status === 'allowed'`. When `/ac.php` returned HTTP 200 with `message: "Permission granted"` alongside `Success: true` / `success: true`, `allowed: 1`, `permission`, `granted`, or `data` nesting, `parseAccessValidationResponse` evaluated `allowed: false` while forwarding `message` as `reason`, causing `"Folder Access Denied"` with `"Permission granted"`.
- **Resolution**: Extended `parseAccessValidationResponse` to unwrap `root.data`, accept documented structured permission indicators (`true`, `1`, `'1'`, `'true'`, `'allowed'`, `'granted'`, `permission`, `granted`, `status: 'ok'`, and `success`/`Success: true` when no explicit denial field is present), and keep contradictory or message-only responses fail-closed (`allowed: false`). Updated `accessService.ts` (`toFailedAccessResult`), `StudentFolderPage.tsx`, and `StudentVideoLearningPage.tsx` to distinguish `isError: true` (network/timeout/5xx -> retryable `ErrorState`) from `403` / `BUSINESS_ERROR` (`isError: false` -> Access Denied).
- **Verification**: `19/19` Vitest unit files (`101/101` tests, `68.92%` stmts / `71.86%` lines), `26/26` Playwright browser tests (`21.9s`), `npm run build` (`10.00s`), `npm audit` (`0` vulns). Live backend verification remains `BLOCKED` pending non-production credentials.

---

## RECOVERY-001: Emergency Workspace Recovery (`C:\Projects\lms`)
- **Date**: `2026-12-17 16:15 +05:30`
- **Suspected Cause**: Active OneDrive sync (`OneDrive.exe`) in `C:\Users\roush\OneDrive\Desktop\lms` removed top-level files, `.git/refs/heads/main`, `.git/objects/pack/`, and loose Git objects while leaving subdirectories (`src/`, `tests/`, `docs/`) partially intact.
- **Original Workspace**: Preserved untouched at `C:\Users\roush\OneDrive\Desktop\lms`; timestamped non-destructive backup created at `C:\Projects\lms-recovery-20261217-1608` (`400` files, `6.98 MB`, `0` failures).
- **Recovery Source**: Combined GitHub remote `https://github.com/sazadsk77/lms.git` (clean history through `9fc1652`, plus `AGENTS.md`/`.agent` restored from `9fc1652`), all surviving `src/`, `tests/`, and `docs/` files from `C:\Projects\lms-recovery-20261217-1608` (including `STUDENT-UI-001`, `STUDENT-UI-002`, and `SubjectsPage.tsx`), and surgical re-restoration of `access.ts`, `accessService.ts`, `timetable.ts`, `AdminRoutes.tsx`, `navigation.ts`, `CatalogComponents.tsx`, and `AdminTimetablePage.tsx`.
- **Missing Unrecoverable Items**: Untracked local launcher scripts (`Start-Website.bat`, `Start-Website-With-Tunnel.bat`, `Stop-Website.bat`, `scripts/`) and intermediate Git commit objects (`15e81e6`, `ef0e756`, `d778f8d`, `1e011a2`, `2827bc5` not yet pushed to GitHub).
- **Resolution**: Healthy workspace restored at `C:\Projects\lms` outside OneDrive; `git fsck --full` clean, `npm ci` (`0` vulns), `106/106` Vitest, `31/31` Playwright, `npm run build` (`6.79s`). `ACADEMIC-UI-001` remains `BLOCKED` pending explicit approval to resume.

---

## RECOVERY-002: Secured Recovered Baseline (`C:\Projects\lms`)
- **Date**: `2026-12-17 16:30 +05:30`
- **Historical Lost Commit Hashes (not present as Git objects)**: `15e81e6`, `ef0e756`, `d778f8d`, `1e011a2`, `2827bc5`.
- **Actions**: Recreated safe relative-path launcher scripts (`Start-Website.bat`, `Start-Website-With-Tunnel.bat`, `Stop-Website.bat`, `scripts/start-website.ps1`, `scripts/stop-website.ps1`) with `.run/` ignored in `.gitignore`, verified local start/stop & port-conflict safety, and prepared clean Git baseline commit + external Git bundle backup.

---

### `BUG-003` (`2026-12-17`) — Teacher Login Failure with Staff ID (`sct_id`)
- **Symptom**: Signing in as a teacher with Staff ID `RCM123` displayed `"No account found for 'RCM123'. Please check your Admission ID or Mobile Number."`
- **Root Cause**: Backend `POST /api/auth/login.php` and `POST /api/auth/teacher_login.php` accept only Student Admission ID (`adm_id`) or registered Mobile Number (`LoginRequest.username`), not Staff ID (`sct_id`) or Staff Number (`sct_number`). The backend also returned an account-enumerating `401` message.
- **Resolution**: Clarified login identifier instructions in `LoginPage.tsx`, sanitized enumerating `401` messages in `AuthContext.tsx`, added `BUG-003` regression test in `tests/unit/authPhase04.test.tsx`, and logged `GAP-012`.


---

### `LMS-COMPLETION-AUDIT-001` (`2026-12-18`) — Verification Fixes During Bulk Teacher Import & Export Rollout
- **Issue 1**: `BulkTeacherImportDialog.tsx` destructured `onboardMutation` instead of `onboardTeacherMutation` from `useTeacherMutations()`, and passed unsupported `size="lg"` to `Dialog` (caught by `tsc -b`).
- **Issue 2**: `tests/unit/teacherBulkAndExport.test.tsx` asserted `URL.revokeObjectURL` immediately after `triggerFileDownload`, before the `1000ms` cleanup timer fired.
- **Resolution**: Switched to `onboardTeacherMutation`, used `className="max-w-3xl"` on `Dialog`, and added `vi.useFakeTimers()` + `vi.runAllTimers()` in `teacherBulkAndExport.test.tsx`. Re-verified `135/135` Vitest tests, `build` (`7.59s`), and `43/43` Playwright tests passing.


---

### `BUG-004` (`2026-12-18`) — School Admin → Enrollments → Folder Access `"Unable to load data. Unable to reach the server..."`
- **Root Cause**:
  1. `enrollmentService.getFolderAccess` sent `GET /folder_access.php?school_id=...` **without** the documented `action=list_students` query parameter (`docs/api/openapi.json` documents `GET /folder_access.php?action=list_students&school_id=...`).
  2. `useEnrollmentQueries` previously enabled `studentsQuery`, `enrollmentsQuery`, and `folderAccessQuery` simultaneously regardless of the active tab.
  3. `parseFolderAccessResponse` / `extractArray` did not unwrap nested `data` envelopes or string boolean flags (`'1'`/`'0'`/`'true'`/`'false'`), and `errorNormalizer.ts` lacked specific fallback messages for `401`, `403`, `5xx`, and non-JSON responses.
  4. `AdminEnrollmentsPage` rendered `Unavailable` badges instead of enriching the `folder_access.php` student directory with actual enrollment records from `list_enrollments`.
- **Resolution**:
  - Updated `enrollmentService.getFolderAccess` to pass `action: 'list_students'`.
  - Updated `enrollments.ts` (`extractArray`, `computeTotal`, `parseFolderAccessResponse`) and `errorNormalizer.ts`.
  - Scoped `useEnrollmentQueries` and `useClassContentQueries` to the active tab, made **Class Content** the default tab, renamed `Folder ID Filter` to `Filter by Folder`, hid irrelevant filters per tab, isolated Refresh/Retry per tab, and enriched `Folder Access` with actual `enrollments` records.
  - Note: `.env.audit.local` contains only empty credential placeholders, so live authenticated verification against `https://lms.childinfo.in/lms_v3` remains `BLOCKED`.
- **Verification**: `25/25` Vitest files (`138/138` tests, `72.92%` stmts / `75.58%` lines), `43/43` Playwright (`38.0s`), `npm run build` (`7.04s`), `npm audit` (`0` vulns).
