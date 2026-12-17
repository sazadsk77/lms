# Current Task — LMS v3

- **Task Identifier**: `STUDENT-BULK-001` (`VERIFIED` locally); `P04-T16`–`P17-T17` & `P17-T25` (`BLOCKED`)
- **Phase**: Post-RC1 Enhancement — School Admin Bulk Student Import & Class Assignment
- **Status**: `VERIFIED` locally (`BLOCKED` on live backend verification and public deployment)

## Summary
- Implemented `BulkStudentImportDialog` (`src/features/admin/students/BulkStudentImportDialog.tsx`), local CSV/XLSX validation (`bulkImportUtils.ts`), and local `.xlsx`/`.csv` template generation & parsing (`bulkSpreadsheet.ts`) using `read-excel-file/browser` + `fflate`.
- Added **Bulk Import** button beside **Add Student** in `StudentManagementPage.tsx` supporting Mode A (`PUT /student_manage.php`) and Mode B (`POST /onboard_student.php`).
- Automated verification passed: `format:check` (`0`), `typecheck` (`0`), `lint` (`0`), `npx vitest run --coverage --testTimeout=20000 --maxWorkers=4` (`23/23` files, `125/125`, `71.99%` stmts / `74.85%` lines), `build` (`5.10s`), `npx playwright test --workers=2` (`42/42`, `33.1s`), `npm audit` & `npm audit --omit=dev` (`0`).

## Recovery Instructions
`STUDENT-BULK-001` is locally `VERIFIED` in `C:\Projects\lms` (see `docs/STUDENT_BULK_001_REPORT.md`). Live backend verification (`P04-T16`–`P17-T17`), `GAP-009`–`GAP-013`, and permanent deployment (`P17-T25`) remain `BLOCKED`/`PAUSED`. Do not push to GitHub without explicit authorization.
