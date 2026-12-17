# Current Task — LMS v3

- **Task Identifier**: `STUDENT-BULK-002` (`VERIFIED` locally); `P04-T16`–`P17-T17` & `P17-T25` (`BLOCKED`)
- **Phase**: Post-RC1 Enhancement — Bulk Import Schema Validation & Security Refinement
- **Status**: `VERIFIED` locally (`BLOCKED` on live backend verification and public deployment)

## Summary
- Resolved `SCHEMA-AUDIT-001` discrepancies in `bulkImportUtils.ts`, `bulkSpreadsheet.ts`, and `BulkStudentImportDialog.tsx`: school-derived sample Admission IDs (no `RCM` assumption), mutually exclusive parent linking + authorized parent validation, mandatory unique non-default passwords (blocking `Lms@123`), 7–15 digit string mobile validation, and paginated class-slice student directory aggregation with fail-closed incomplete-directory guard.
- Automated verification passed: `format:check` (`0`), `typecheck` (`0`), `lint` (`0`), `npx vitest run --coverage --testTimeout=20000 --maxWorkers=4` (`23/23` files, `127/127`, `72.2%` stmts / `75.06%` lines), `build` (`6.08s`), `npx playwright test --workers=2` (`42/42`, `33.3s`), `npm audit` & `npm audit --omit=dev` (`0`).

## Recovery Instructions
`STUDENT-BULK-002` is locally `VERIFIED` in `C:\Projects\lms` (see `docs/schema/BULK_IMPORT_FIELDS.md`). Live backend verification (`P04-T16`–`P17-T17`), `GAP-009`–`GAP-013`, and permanent deployment (`P17-T25`) remain `BLOCKED`/`PAUSED`. Do not push to GitHub without explicit authorization.
