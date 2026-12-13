# API Contract — Videos & Access Control

> Source: `docs/api/openapi.json` (OpenAPI 3.0.3, API v3.0.0). `operationId` is omitted in source; logical IDs below are assigned deterministically for frontend service mapping.

Total operations in category: **11**

---
## `video.01` — `POST /index.php?action=add_video`
- **Summary**: Add Video Lecture (Starts in Draft Until >= 1 MCQ Added)
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: `application/json`
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Request Body Schema (`application/json`)
| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `title` | `string` | Yes | - |
| `video_url` | `string` | Yes | - |
| `folder_id` | `integer` | Yes | - |
| `thumbnail_url` | `string` | No | nullable |
| `school_id` | `integer` | No | - |
| `teacher_id` | `integer` | No | - |
| `created_by` | `string` | No | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Video created in draft state (`video_id` returned) | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `video.02` — `PUT /index.php?action=update_video`
- **Summary**: Update Video Title, URL, and/or Thumbnail
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: `application/json`
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Query / Path Parameters
| Name | In | Type | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `folder_id` | `query` | `integer` | No | - |

### Request Body Schema (`application/json`)
| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `video_id` | `integer` | Yes | - |
| `title` | `string` | No | - |
| `video_url` | `string` | No | - |
| `thumbnail_url` | `string` | No | - |
| `school_id` | `integer` | No | - |
| `teacher_id` | `integer` | No | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Video updated | Not specified in OpenAPI (`UNVERIFIED`) |
| `400` | Validation error | Not specified in OpenAPI (`UNVERIFIED`) |
| `404` | Video not found | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `video.03` — `PUT /index.php?action=move_video`
- **Summary**: Move Video to Another Folder
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: `application/json`
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Query / Path Parameters
| Name | In | Type | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `target_folder_id` | `query` | `integer` | No | - |

### Request Body Schema (`application/json`)
| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `video_id` | `integer` | Yes | - |
| `target_folder_id` | `integer` | Yes | - |
| `school_id` | `integer` | No | - |
| `teacher_id` | `integer` | No | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Video moved | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `video.04` — `DELETE /index.php?action=video`
- **Summary**: Delete Video
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: None
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Query / Path Parameters
| Name | In | Type | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `vid` | `query` | `integer` | Yes | - |
| `folder_id` | `query` | `integer` | No | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Video deleted | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `video.05` — `GET /index.php?action=list_students`
- **Summary**: List Registered Students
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
| `200` | Student list with class, section, parent info | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `video.06` — `GET /index.php?action=list_enrollments`
- **Summary**: List Explicit Student Folder Enrollments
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
| `200` | Enrollment rows | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `video.07` — `POST /index.php?action=Student_access`
- **Summary**: Grant Student Explicit Access to a Folder
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: `application/json`
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Request Body Schema (`application/json`)
| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `student_id` | `integer` | Yes | - |
| `folder_id` | `integer` | Yes | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Access granted | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `video.08` — `GET /folder_access.php`
- **Summary**: List Students (folder_access API)
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: None
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Query / Path Parameters
| Name | In | Type | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `action` | `query` | `string` | No | - |
| `school_id` | `query` | `integer` | No | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Student list | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `video.09` — `POST /folder_access.php`
- **Summary**: Assign Folder Access to Student
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: `application/json`
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Request Body Schema (`application/json`)
| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `student_id` | `integer` | Yes | - |
| `folder_id` | `integer` | Yes | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Assigned | Not specified in OpenAPI (`UNVERIFIED`) |
| `404` | Invalid student or folder | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `video.10` — `GET /ac.php`
- **Summary**: Validate Student Folder Access
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: None
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Query / Path Parameters
| Name | In | Type | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `student_id` | `query` | `integer` | Yes | - |
| `folder_id` | `query` | `integer` | Yes | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Access allowed | Not specified in OpenAPI (`UNVERIFIED`) |
| `403` | Access denied | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `video.11` — `POST /ac.php`
- **Summary**: Validate Student Folder Access (POST)
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: `application/json`
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Request Body Schema (`application/json`)
| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `student_id` | `integer` | Yes | - |
| `folder_id` | `integer` | Yes | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Allowed | Not specified in OpenAPI (`UNVERIFIED`) |
| `403` | Denied | Not specified in OpenAPI (`UNVERIFIED`) |
