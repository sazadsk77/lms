# API Contract — Timetable

> Source: `docs/api/openapi.json` (OpenAPI 3.0.3, API v3.0.0). `operationId` is omitted in source; logical IDs below are assigned deterministically for frontend service mapping.

Total operations in category: **5**

---
## `timetable.01` — `GET /timetable.php`
- **Summary**: Get Timetable Matrix & School Metadata
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: None
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Query / Path Parameters
| Name | In | Type | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `school_id` | `query` | `integer` | No | - |
| `class_id` | `query` | `integer` | No | - |
| `section_id` | `query` | `integer` | No | - |
| `teacher_id` | `query` | `integer` | No | - |
| `num_periods` | `query` | `integer` | No | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | School timetable config, subjects, classes, sections, teachers, entries, and matrix | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `timetable.02` — `POST /timetable.php`
- **Summary**: Assign Period Slot (Clash-Free Validation)
- **Description**: Books a period for either a single day or all 6 weekdays (`same_for_all_days: true`). Enforces teacher subject specialization and prevents double-booking.
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: `application/json`
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Request Body Schema (`application/json`)
| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `school_id` | `integer` | Yes | - |
| `num_periods` | `integer` | No | - |
| `same_for_all_days` | `boolean` | No | - |
| `day_of_week` | `string` | No | enum: `Monday`, `Tuesday`, `Wednesday`, `Thursday`, `Friday`, `Saturday` |
| `period_no` | `integer` | Yes | - |
| `subject_id` | `integer` | Yes | - |
| `class_id` | `integer` | Yes | - |
| `section_id` | `integer` | Yes | - |
| `teacher_id` | `integer` | Yes | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `201` | Slot(s) booked | Not specified in OpenAPI (`UNVERIFIED`) |
| `409` | Teacher or class/section conflict | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `timetable.03` — `DELETE /timetable.php`
- **Summary**: Remove Timetable Slot
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: None
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Query / Path Parameters
| Name | In | Type | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `query` | `integer` | Yes | - |
| `school_id` | `query` | `integer` | No | - |
| `all_days` | `query` | `integer` | No | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Slot removed | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `timetable.04` — `GET /timetable.php?action=available_teachers`
- **Summary**: Get Free Subject-Specialized Teachers for a Period/Day
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: None
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Query / Path Parameters
| Name | In | Type | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `school_id` | `query` | `integer` | Yes | - |
| `period_no` | `query` | `integer` | Yes | - |
| `subject_id` | `query` | `integer` | Yes | - |
| `same_for_all_days` | `query` | `integer` | No | - |
| `day_of_week` | `query` | `string` | No | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | `available_teachers` and `booked_count` | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `timetable.05` — `POST /timetable.php?action=save_config`
- **Summary**: Save School Periods-Per-Day & Repeat Mode
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: `application/json`
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Request Body Schema (`application/json`)
| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `school_id` | `integer` | Yes | - |
| `num_periods` | `integer` | Yes | - |
| `same_for_all_days` | `boolean` | No | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Config saved | Not specified in OpenAPI (`UNVERIFIED`) |
