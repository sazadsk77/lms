# Phase 14 — Timetable Management

- **Phase ID**: `Phase 14`
- **Status**: `VERIFIED` (Implementation & automated tests verified; `P14-T26` live backend verification `BLOCKED` pending staging/test accounts)
- **Git Baseline**: `89df2d7` (`main`, clean working tree)
- **Authoritative Spec**: `docs/api/openapi.json` (v3.0.0, 46 paths, 63 operations), `docs/api/contracts/05-timetable.md`

---

## 1. Operation-Permission & Timetable-Semantics Matrix

| Operation | Method & Path | `Superadmin` | `admin` | `teacher` | `parent` | `student` | Key Contract Semantics |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `timetable.01` | `GET /timetable.php` | `CONDITIONAL` | `ALLOWED` | `CONDITIONAL` | `CONDITIONAL` | `CONDITIONAL` | Optional query: `school_id`, `class_id`, `section_id`, `teacher_id`, `num_periods` (`1..12`). Returns config, subjects, classes, sections, teachers, entries, and matrix. |
| `timetable.02` | `POST /timetable.php` | `CONDITIONAL` | `ALLOWED` | `DENIED` | `DENIED` | `DENIED` | Required JSON: `school_id`, `period_no`, `subject_id`, `class_id`, `section_id`, `teacher_id`. Optional: `num_periods`, `same_for_all_days`, `day_of_week` (`Monday`–`Saturday`). `201` booked; `409` teacher or class/section conflict. |
| `timetable.03` | `DELETE /timetable.php` | `CONDITIONAL` | `ALLOWED` | `DENIED` | `DENIED` | `DENIED` | Required query: `id`. Optional: `school_id`, `all_days` (`0` or `1`). Returns `200` slot removed. |
| `timetable.04` | `GET /timetable.php?action=available_teachers` | `CONDITIONAL` | `ALLOWED` | `DENIED` | `DENIED` | `DENIED` | Required query: `school_id`, `period_no`, `subject_id`. Optional: `same_for_all_days` (`0` \| `1`), `day_of_week` (default `Monday`). Returns `available_teachers` & `booked_count`. |
| `timetable.05` | `POST /timetable.php?action=save_config` | `CONDITIONAL` | `ALLOWED` | `DENIED` | `DENIED` | `DENIED` | Required JSON: `school_id`, `num_periods` (`1..12`). Optional: `same_for_all_days` (boolean). Returns `200` config saved. |

### Documented Semantics & Ambiguities
1. **Days of Week**: Documented enum is 6 weekdays: `Monday`, `Tuesday`, `Wednesday`, `Thursday`, `Friday`, `Saturday`.
2. **Configuration Scope**: Only `num_periods` (`1..12`) and `same_for_all_days` (`boolean`) are documented in `save_config`. Period start/end times, break slots, and custom working days are **not** configurable in `save_config` (rendered only if returned by backend metadata).
3. **Subject–Teacher Relationship**: `available_teachers` requires `subject_id` and returns free **subject-specialized** teachers. Therefore Subject selection precedes Teacher selection.
4. **Occupied Slot Replacement**: `POST /timetable.php` documents `409` ("Teacher or class/section conflict") and does **not** document slot replacement/update. Occupied slots must not expose a fake Edit/Replace action or silently execute `DELETE` + `POST`. Removal uses `DELETE /timetable.php?id=...` with explicit confirmation.
5. **Superadmin Scope**: Timetable mutations and School Admin academic operations remain scoped to the School Admin Portal (`/admin/timetable`). Typed service functions preserve `school_id` compatibility, while Superadmin UI is not exposed for timetable mutations without explicit justification.
6. **Student Foundation**: Read-only `GET /timetable.php` service and daily/weekly presentation components are prepared for Phase 15 without exposing `/student/timetable` or any mutation/availability controls.

---

## 2. Targeted Previous-Phase Safety Checkpoint (Phase 08, 09, 13)

- **Phase 08 & 09 Academic Integration**:
  - `src/api/contracts/academics.ts` & `src/api/services/academicService.ts`: Class (`id`) and section (`id`, `classId`) identifiers remain numeric and school-scoped (`school_id`). Deleted sections are invalidated from `sections` queries and cleared when incompatible with the selected class.
  - `src/api/contracts/teachers.ts`: Teacher `id` (integer) and `sctId` (string) remain distinct; `POST /timetable.php` uses integer `teacher_id`.
  - School Admin context (`auth.schoolId`) remains locked for all School Admin queries/mutations.
- **Phase 13 Unresolved Live Verification Scenarios Preserved for Phase 16 Backlog**:
  - MCQ `correct_option` runtime representation, final-question deletion auto-drafting, bulk deletion scope, `exclude_ids` & `pool_reset` behavior, admin/student answer isolation, quiz state cleanup, and ambiguous mutation reconciliation.

---

## 3. Task Checklist

- `P14-T01`–`P14-T02`: Contract review, semantics matrix, and Phase 08/09/13 safety checkpoint (`VERIFIED`)
- `P14-T03`–`P14-T04`: Timetable contracts (`src/api/contracts/timetable.ts`), service (`src/api/services/timetableService.ts`), hooks (`src/features/timetable/hooks/useTimetableQueries.ts`), and conservative normalization (`VERIFIED`)
- `P14-T05`–`P14-T19`: School Admin Timetable page (`/admin/timetable`), class/section selection, weekly matrix, daily view, configuration dialog & change safety, teacher availability, slot assignment, clash prevention, slot removal, cache isolation, and capabilities (`VERIFIED`)
- `P14-T20`–`P14-T23`: Student read-only timetable foundation, navigation & academic integration, mutation safety, and responsive/accessible UI (`VERIFIED`)
- `P14-T24`–`P14-T25`: Unit/integration tests (`81/81`) & fail-closed Playwright browser tests (`25/25`) (`VERIFIED`)
- `P14-T26`: Live backend verification (`BLOCKED` awaiting non-production test accounts / staging environment)

---

## 4. BUG-001 Regression Update (`2026-12-16`)
- Unwrapped `root.data` envelopes and config aliases (`periods_per_day`, `timetable_config`, entry-derived periods) in `src/api/contracts/timetable.ts`.
- Allowed `Configure Timetable` in `AdminTimetablePage.tsx` whenever `capabilities.canSaveConfig && !timetableQuery.isError`.
- Forwarded `school_id`, `class_id`, and `section_id` in `useStudentTimetableQuery`.
- Verified `98/98` Vitest unit tests and `26/26` Playwright browser tests; live backend verification (`P14-T26`) remains `BLOCKED` pending non-production credentials.
