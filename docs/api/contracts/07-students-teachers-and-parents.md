# API Contract — Students, Teachers & Parents

> Source: `docs/api/openapi.json` (OpenAPI 3.0.3, API v3.0.0). `operationId` is omitted in source; logical IDs below are assigned deterministically for frontend service mapping.

Total operations in category: **11**

---
## `user.01` — `GET /onboard_student.php`
- **Summary**: Get Student Onboarding Metadata (Classes, Sections, Parents, Next Adm No.)
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: None
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Query / Path Parameters
| Name | In | Type | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `school_id` | `query` | `integer` | No | - |
| `class_id` | `query` | `integer` | No | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Onboarding dropdown metadata | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `user.02` — `POST /onboard_student.php`
- **Summary**: Onboard Student + Parent & Grant Implicit Class Access
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: `application/json`
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Request Body Schema (`application/json`)
| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `school_id` | `integer` | Yes | - |
| `name` | `string` | Yes | - |
| `adm_id` | `string` | No | Shortcode + numeric suffix (auto-generated if omitted) |
| `adm_number` | `string` | No | - |
| `class_id` | `integer` | Yes | - |
| `section_id` | `integer` | Yes | - |
| `password` | `string` | No | - |
| `existing_parent_id` | `integer` | No | - |
| `parent_name` | `string` | No | - |
| `parent_mobile` | `string` | No | - |
| `parent_address` | `string` | No | - |
| `parent_password` | `string` | No | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `201` | Student & parent onboarded | Not specified in OpenAPI (`UNVERIFIED`) |
| `409` | Duplicate admission ID | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `user.03` — `GET /Student_onbaording.php`
- **Summary**: Student Onboarding Metadata (Compatibility Alias for /onboard_student.php)
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: None
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Query / Path Parameters
| Name | In | Type | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `school_id` | `query` | `integer` | No | - |
| `class_id` | `query` | `integer` | No | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Same response as GET /onboard_student.php | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `user.04` — `POST /Student_onbaording.php`
- **Summary**: Onboard Student & Parent (Compatibility Alias for /onboard_student.php)
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: None
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `201` | Same response as POST /onboard_student.php | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `user.05` — `GET /onboard_teacher.php`
- **Summary**: List School Teachers, Subjects & Next Staff Code
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: None
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Query / Path Parameters
| Name | In | Type | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `school_id` | `query` | `integer` | No | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Subjects, next staff code, and registered teachers | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `user.06` — `POST /onboard_teacher.php`
- **Summary**: Onboard Teacher Faculty Member
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: `application/json`
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Request Body Schema (`application/json`)
| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `school_id` | `integer` | Yes | - |
| `name` | `string` | Yes | - |
| `mobile_no` | `string` | Yes | - |
| `subject_id` | `integer` | Yes | - |
| `qualification` | `string` | Yes | - |
| `sct_id` | `string` | No | - |
| `sct_number` | `string` | No | - |
| `password` | `string` | No | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `201` | Teacher onboarded | Not specified in OpenAPI (`UNVERIFIED`) |
| `409` | Duplicate mobile or staff code | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `user.07` — `GET /parent_api.php`
- **Summary**: Get Parent Linked Schools or School-Scoped Children
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: None
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Query / Path Parameters
| Name | In | Type | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `action` | `query` | `string` | Yes | - |
| `mobile_no` | `query` | `string` | No | - |
| `parent_id` | `query` | `integer` | No | - |
| `school_id` | `query` | `integer` | No | Required when `action=children` |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Schools or children array | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `user.08` — `GET /student_manage.php`
- **Summary**: List School Students, Target Classes & Sections for Promote / Reassign (Admin Only)
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: None
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Query / Path Parameters
| Name | In | Type | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `school_id` | `query` | `integer` | No | - |
| `class_id` | `query` | `integer` | No | - |
| `section_id` | `query` | `integer` | No | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Filtered students, classes, and sections | Not specified in OpenAPI (`UNVERIFIED`) |
| `403` | School Admin only | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `user.09` — `PUT /student_manage.php`
- **Summary**: Reassign / Correct Student Onboarding Details (Admin Only)
- **Description**: School Admin only. Fixes mistaken student onboarding: updates class, section, name, admission ID (synced to login_credentials), parent link, or password within the admin's school, and replaces stale implicit class folder access.
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: `application/json`
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Request Body Schema (`application/json`)
| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `student_id` | `integer` | Yes | - |
| `school_id` | `integer` | No | Optional (must match admin's own school) |
| `class_id` | `integer` | No | - |
| `section_id` | `integer` | No | - |
| `name` | `string` | No | - |
| `adm_id` | `string` | No | - |
| `parent_id` | `integer` | No | - |
| `password` | `string` | No | - |
| `keep_old_class_folder` | `boolean` | No | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Student reassigned cleanly | Not specified in OpenAPI (`UNVERIFIED`) |
| `400` | Validation error | Not specified in OpenAPI (`UNVERIFIED`) |
| `403` | Permission denied | Not specified in OpenAPI (`UNVERIFIED`) |
| `404` | Student/class/parent not found | Not specified in OpenAPI (`UNVERIFIED`) |
| `409` | Duplicate adm_id | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `user.10` — `POST /student_manage.php?action=promote`
- **Summary**: Promote Single Student, Selected Students, or Entire Class/Section (Admin Only)
- **Description**: School Admin only. Promotes students matched by `student_id`, `student_ids`, or `(from_class_id, optional from_section_id)` into `(to_class_id, to_section_id)` and syncs implicit class folder access.
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: `application/json`
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Request Body Schema (`application/json`)
| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `school_id` | `integer` | No | - |
| `student_id` | `integer` | No | Single student ID |
| `student_ids` | `array` | No | items: `integer`; Batch of student IDs |
| `from_class_id` | `integer` | No | Bulk-promote all students from this class |
| `from_section_id` | `integer` | No | Optional source section filter for bulk promote |
| `to_class_id` | `integer` | Yes | - |
| `to_section_id` | `integer` | Yes | - |
| `remove_old_class_folder` | `boolean` | No | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Promotion summary (`promoted_count`, `skipped_count`, `promoted`) | Not specified in OpenAPI (`UNVERIFIED`) |
| `400` | Invalid class/section | Not specified in OpenAPI (`UNVERIFIED`) |
| `403` | Permission denied | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `user.11` — `POST /student_manage.php?action=reassign`
- **Summary**: Reassign / Fix Wrong Student Onboarding (POST alias for PUT)
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: `application/json`
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Request Body Schema (`application/json`)
| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `student_id` | `integer` | Yes | - |
| `class_id` | `integer` | No | - |
| `section_id` | `integer` | No | - |
| `name` | `string` | No | - |
| `adm_id` | `string` | No | - |
| `parent_id` | `integer` | No | - |
| `password` | `string` | No | - |
| `keep_old_class_folder` | `boolean` | No | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Student reassigned | Not specified in OpenAPI (`UNVERIFIED`) |
