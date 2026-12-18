# Class Update & Deletion Backend Requirements (`ADMIN-UI-003` / `GAP-015`)

> **Status**: **NOT IMPLEMENTED** — Backend Approval Gate (`BLOCKED` pending PHP backend implementation)  
> **Date**: `2026-12-18`  
> **Target Backend**: LMS v3 PHP REST API (`https://lms.childinfo.in/lms_v3`, OpenAPI `3.0.0`)

---

## 1. OpenAPI Audit Summary
In `docs/api/openapi.json` (`OpenAPI 3.0.3`, `API v3.0.0`, `63` operations):
- `GET /index.php?action=list_classes` (`GET` only)
- `GET / POST /onboard_class.php` (`GET` and `POST` only)
- `GET / POST / DELETE /sections.php` (`DELETE` removes unused sections only; returns `409` if occupied)

Neither `PUT /onboard_class.php` (Edit Class) nor `DELETE /onboard_class.php` (Delete Class) exists in `docs/api/openapi.json`.

---

## 2. Proposed Backend Operations (`NOT IMPLEMENTED`)

### 2.1 `PUT /onboard_class.php` — Update Class Metadata
- **Auth**: `Authorization: Bearer <JWT>` (`role === 'admin'`, strictly scoped to authenticated `school_id`).
- **Request Body (`application/json`)**:
  ```json
  {
    "school_id": 2,
    "class_id": 1,
    "class_name": "Grade 6",
    "medium": "english"
  }
  ```
- **Validation**:
  - Verify `class_id` belongs to authenticated `school_id` (`403`/`404` otherwise).
  - Enforce unique `(school_id, class_name)` (`409 Conflict` on duplicate).
  - Preserve existing sections, students, timetable slots, and implicit/class folder links.

### 2.2 `DELETE /onboard_class.php` — Delete Unused Class
- **Auth**: `Authorization: Bearer <JWT>` (`role === 'admin'`, strictly scoped to authenticated `school_id`).
- **Query / Body**: `class_id` (and validated `school_id` from JWT).
- **Mandatory Dependency Guards (`409 Conflict` if any exist)**:
  1. Enrolled students (`students.class_id = class_id`)
  2. Existing sections (`sections.class_id = class_id`)
  3. Teacher assignments (`teacher_class_assignments` / section teacher links)
  4. Timetable entries (`timetable.class_id = class_id`)
  5. Linked learning content (`folders` / `class_folder_access` rows linked to `class_id`)
- **Behavior**: Delete the class record only when all five dependency checks pass with zero active references.
