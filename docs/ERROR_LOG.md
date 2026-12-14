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