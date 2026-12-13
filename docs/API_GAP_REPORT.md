# API Gap Report — LMS v3

> **Audit Status**: `PENDING_PHASE_01_AUDIT`
>
> Purpose: Document every product requirement that is missing, partial, undocumented, or incompatible in the authoritative PHP REST API (`https://lms.childinfo.in/lms_v3/openapi.json`). Never pretend unsupported functionality works.

## 1. Known Pre-Audit Risks (From Master Directive)
| ID | Requirement Area | Risk / Concern | Verification Needed in Phase 01 | Status |
| :--- | :--- | :--- | :--- | :--- |
| `GAP-PRE-01` | Direct binary file uploads (videos, PDFs, Office docs, images, audio, text, code, ZIPs) | Directive notes direct binary uploads are not confirmed in the supplied summary | Inspect `openapi.json` for `multipart/form-data`, upload endpoints, max file size, and storage URLs | `OPEN_FOR_AUDIT` |
| `GAP-PRE-02` | General document & resource management (rename, move, preview metadata, permitted downloads) | Directive notes general document management is unconfirmed | Inspect `openapi.json` for document CRUD, folder move/rename, MIME/preview metadata, and download endpoints | `OPEN_FOR_AUDIT` |
| `GAP-PRE-03` | Student profile management | Directive specifies "where supported" | Inspect `openapi.json` for profile read/update endpoints for Student role | `OPEN_FOR_AUDIT` |
| `GAP-PRE-04` | Platform-wide & school analytics | Directive specifies "where supported by the API" | Inspect `openapi.json` for dashboard/aggregation endpoints vs client-computed metrics | `OPEN_FOR_AUDIT` |
| `GAP-PRE-05` | Superadmin school context switching / authorized impersonation | Requires explicit backend support via header, query param, or token exchange | Inspect `openapi.json` for impersonation or school-context switching endpoints/parameters | `OPEN_FOR_AUDIT` |

## 2. Confirmed Gaps (To Be Populated in Phase 01+)
_No confirmed gaps logged yet. Phase 01 will populate confirmed gaps with exact affected user stories, UI fallback behavior (e.g., disabled/hidden UI or informational notice), and backend change requests._
