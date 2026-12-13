# API Contract — MCQs & Quizzes

> Source: `docs/api/openapi.json` (OpenAPI 3.0.3, API v3.0.0). `operationId` is omitted in source; logical IDs below are assigned deterministically for frontend service mapping.

Total operations in category: **5**

---
## `mcq.01` — `GET /mcqs.php`
- **Summary**: List MCQs or Draw Random Non-Repeating 5-Question Quiz
- **Description**: Students (or `mode=quiz`) receive up to `limit` (default 5) unique random MCQs for `video_id`, excluding `exclude_ids` until the pool wraps. Teachers/Admins receive the full bank with `correct_option` and `can_manage: true`.
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: None
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Query / Path Parameters
| Name | In | Type | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `video_id` | `query` | `integer` | Yes | - |
| `mode` | `query` | `string` | No | - |
| `limit` | `query` | `integer` | No | - |
| `exclude_ids` | `query` | `string` | No | Comma-separated MCQ IDs already seen in prior windows |
| `school_id` | `query` | `integer` | No | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Random quiz slice or full MCQ bank (`mcqs`, `question_ids`, `total_bank_count`, `pool_reset`) | Not specified in OpenAPI (`UNVERIFIED`) |
| `403` | Draft video inaccessible to student | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `mcq.02` — `POST /mcqs.php`
- **Summary**: Add MCQ(s) to Video (Auto-Publishes Video)
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: `application/json`
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Request Body Schema (`application/json`)
| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `video_id` | `integer` | Yes | - |
| `question` | `string` | Yes | - |
| `option_a` | `string` | Yes | - |
| `option_b` | `string` | Yes | - |
| `option_c` | `string` | No | - |
| `option_d` | `string` | No | - |
| `correct_option` | `string` | Yes | enum: `A`, `B`, `C`, `D` |
| `explanation` | `string` | No | - |
| `school_id` | `integer` | No | - |
| `teacher_id` | `integer` | No | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `201` | MCQ created & video published | Not specified in OpenAPI (`UNVERIFIED`) |
| `400` | Validation error | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `mcq.03` — `PUT /mcqs.php`
- **Summary**: Update Existing MCQ
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: `application/json`
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Request Body Schema (`application/json`)
| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `mcq_id` | `integer` | Yes | - |
| `question` | `string` | Yes | - |
| `option_a` | `string` | Yes | - |
| `option_b` | `string` | Yes | - |
| `option_c` | `string` | No | - |
| `option_d` | `string` | No | - |
| `correct_option` | `string` | Yes | enum: `A`, `B`, `C`, `D` |
| `explanation` | `string` | No | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | MCQ updated | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `mcq.04` — `DELETE /mcqs.php`
- **Summary**: Delete Single MCQ or All MCQs for a Video
- **Description**: Pass `mcq_id` to delete a single MCQ, or pass `video_id` (and optional `mcq_ids` CSV/array) as School Admin or Superadmin to bulk-delete MCQs for that video (reverts video to `draft` if 0 MCQs remain).
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: None
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Query / Path Parameters
| Name | In | Type | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `mcq_id` | `query` | `integer` | No | - |
| `video_id` | `query` | `integer` | No | - |
| `mcq_ids` | `query` | `string` | No | Optional comma-separated MCQ IDs when using video_id |
| `school_id` | `query` | `integer` | No | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | MCQ(s) deleted & synced `video_status` | Not specified in OpenAPI (`UNVERIFIED`) |
| `403` | Admin or Superadmin only for video-level delete | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `mcq.05` — `POST /mcqs.php?action=delete_video_mcqs`
- **Summary**: Bulk Delete Selected or All MCQs for a Video (Admin / Superadmin Only)
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: `application/json`
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Request Body Schema (`application/json`)
| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `video_id` | `integer` | Yes | - |
| `mcq_ids` | `array` | No | items: `integer`; Omit or leave empty to delete all MCQs for this video |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Deleted count, remaining MCQ count, and updated `video_status` | Not specified in OpenAPI (`UNVERIFIED`) |
| `403` | School Admin or Superadmin only | Not specified in OpenAPI (`UNVERIFIED`) |
