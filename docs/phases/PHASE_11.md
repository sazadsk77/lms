# Phase 11 — URL-Based Video Management

- **Phase**: Phase 11
- **Status**: `VERIFIED` (Implementation & automated verification; `P11-T22` live backend verification `BLOCKED`)
- **Authorization**: Authorized by user while `P04-T16`–`P10-T25` live backend verification blockers remain documented.
- **Completed**: `2026-12-13 23:39 +05:30`

## Operation-Permission Matrix (`docs/api/contracts/03-videos-and-access-control.md`)
| Operation | Superadmin | School Admin (`admin`) | Teacher | Student | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST /index.php?action=add_video` | `ALLOWED` (Master Library) | `ALLOWED` (own school only) | `ALLOWED` | `DENIED` | Starts in `draft` until >= 1 MCQ added |
| `PUT /index.php?action=update_video` | `ALLOWED` (Master Library) | `ALLOWED` (own school only) | `CONDITIONAL` | `DENIED` | `video_id` in body; optional `folder_id` in query |
| `PUT /index.php?action=move_video` | `ALLOWED` (Master Library) | `ALLOWED` (own school only) | `CONDITIONAL` | `DENIED` | `video_id` & `target_folder_id` in body |
| `DELETE /index.php?action=video` | `ALLOWED` (Master Library) | `ALLOWED` (own school only) | `DENIED` | `DENIED` | Query params: `vid` (required), `folder_id` (optional) |

## Phase 10 Safety Checkpoint (`P11-T02`)
- Verified `catalogService.ts` uses Axios `{ params: { folder_id } }` so URLs serialize cleanly as `/index.php?action=update_folder&folder_id=...`.
- Enhanced `parseAllFoldersResponse` in `src/api/contracts/catalog.ts` to detect multi-folder circular parent chains (in addition to self-cycles).
- Fixed `MasterLibraryPage.tsx` deep-link `?folder_id=` preservation on initial mount using `prevSchoolIdRef`.

## Tasks
| Task ID | Description | Status |
| :--- | :--- | :--- |
| `P11-T01`–`P11-T21` | Video contracts/services, safe URL validation (`videoUrl.ts`), multi-folder cycle check, video capability evaluation, Add/Details/Edit/Move/Delete dialogs, thumbnail fallback, draft/published badges, FolderExplorer integration, unit & Playwright E2E tests | `VERIFIED` |
| `P11-T22` | Live backend verification (requires non-production Superadmin & Admin accounts) | `BLOCKED` |
