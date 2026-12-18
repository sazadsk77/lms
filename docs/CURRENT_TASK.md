# Current Task — LMS v3

- **Task Identifier**: `ADMIN-UI-001` (`VERIFIED` locally); `P04-T16`–`P17-T17` & `P17-T25` (`BLOCKED`)
- **Phase**: Post-RC1 Enhancement — School Admin Content Library Folder Card Cleanup
- **Status**: `VERIFIED` locally (`BLOCKED` on live backend verification and public deployment)

## Summary
- Enabled `hideFolderSubtitle` on `FolderExplorer` in `AdminContentLibraryPage.tsx`, removing redundant numeric subtitles (`1`, `2`, ..., `10`, `#12`) across Grid View, List View, root folders, nested folders, School Content, and Shared Library.
- Added metadata-backed fallback title resolution (`resolveFolderDisplayName` in `FolderExplorer.tsx`) for generated fallback titles like `Class #12` without inventing class names, while preserving real folder names (`Class 1`, `Class 2`, `Mathematics`, `Python`).
- Vertically centered folder card title, folder icon, and action icons in `FolderCard` (`CatalogComponents.tsx`) when subtitles are hidden, preserving View, Manage Access, Rename, Move, and Delete actions, Light/Dark modes, IDs, relationships, API contracts, and authorization checks.
- Automated verification passed: `format:check` (`0`), `typecheck` (`0`), `lint` (`0`), `npx vitest run --testTimeout=20000 --maxWorkers=4` (`23/23` files, `128/128`), `build` (`6.83s`), `npx playwright test --workers=2` (`43/43`, `37.9s`).

## Recovery Instructions
`ADMIN-UI-001` is locally `VERIFIED` in `C:\Projects\lms`. Live backend verification (`P04-T16`–`P17-T17`), `GAP-009`–`GAP-013`, and permanent deployment (`P17-T25`) remain `BLOCKED`/`PAUSED`. Do not push to GitHub or deploy without explicit authorization.
