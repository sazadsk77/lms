# Phase 10 — Catalog and Folder Management

- **Phase**: Phase 10
- **Status**: `VERIFIED` (Implementation & automated verification; `P10-T25` live backend verification `BLOCKED`)
- **Authorization**: Authorized by user while `P04-T16`–`P09-T19` live backend verification blockers remain documented.
- **Completed**: `2026-12-13 23:22 +05:30`

## Operation-Permission Matrix (`docs/api/contracts/02-catalog-and-folders.md`)
| Operation | Superadmin | School Admin (`admin`) | Teacher | Student | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET /index.php?action=get_content_groups` | `ALLOWED` | `ALLOWED` | `ALLOWED` | `CONDITIONAL` | Superadmin supports `school_id` context |
| `GET /index.php?action=get_tree` | `ALLOWED` | `ALLOWED` | `ALLOWED` | `CONDITIONAL` | `folder_id=0` is root; `owner` isolates Master vs School |
| `GET /index.php?action=list_all_folders` | `ALLOWED` | `ALLOWED` | `ALLOWED` | `DENIED` | Used for Move destination dropdowns |
| `GET /index.php?action=list_classes` | `ALLOWED` | `ALLOWED` | `ALLOWED` | `DENIED` | Optional `school_id` |
| `GET /index.php?action=create_folder_meta` | `ALLOWED` | `ALLOWED` | `ALLOWED` | `DENIED` | Returns classes & teachers metadata |
| `POST /index.php?action=create_folder` | `ALLOWED` (owned context) | `ALLOWED` (own school only) | `ALLOWED` | `DENIED` | Shared Superadmin content is read-only to Admin |
| `PUT /index.php?action=update_folder` | `ALLOWED` (owned context) | `ALLOWED` (own school only) | `CONDITIONAL` | `DENIED` | Rename only (`folder_name`); move via `move_folder` |
| `PUT /index.php?action=move_folder` | `ALLOWED` (owned context) | `ALLOWED` (own school only) | `CONDITIONAL` | `DENIED` | Rejects self/descendant & cross-owner moves |
| `DELETE /index.php?action=folder` | `ALLOWED` (owned context) | `ALLOWED` (own school only) | `DENIED` | `DENIED` | Direct deletion requires deliberate confirmation |
| `POST /index.php?action=request_delete_folder` | `NOT EXPOSED` | `NOT EXPOSED` | `ALLOWED` | `DENIED` | Teacher-only workflow; typed contract preserved |
| `GET /index.php?action=list_delete_requests` | `ALLOWED` | `ALLOWED` (own school) | `CONDITIONAL` | `DENIED` | Lists deletion requests |
| `POST /index.php?action=approve_delete_folder` | `ALLOWED` | `ALLOWED` (own school) | `DENIED` | `DENIED` | Permanently deletes folder on approval |
| `POST /index.php?action=reject_delete_folder` | `ALLOWED` | `ALLOWED` (own school) | `DENIED` | `DENIED` | Rejects pending deletion request |

## Tasks
| Task ID | Description | Status |
| :--- | :--- | :--- |
| `P10-T01`–`P10-T24` | Catalog contracts/services, cycle-safe tree normalization, ownership capability matrix, Master Library (`/superadmin/library`), Admin Content Library (`/admin/content`), FolderExplorer, folder CRUD/move/delete, deletion request approval/rejection, unit & Playwright E2E tests | `VERIFIED` |
| `P10-T25` | Live backend verification (requires non-production Superadmin & Admin accounts) | `BLOCKED` |
