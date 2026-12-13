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
