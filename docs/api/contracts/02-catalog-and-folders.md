# API Contract — Catalog & Folders

> Source: `docs/api/openapi.json` (OpenAPI 3.0.3, API v3.0.0). `operationId` is omitted in source; logical IDs below are assigned deterministically for frontend service mapping.

Total operations in category: **14**

---
## `catalog.01` — `GET /index.php?action=get_content_groups`
- **Summary**: List Content Source Groups (Superadmin & Schools)
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: None
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Query / Path Parameters
| Name | In | Type | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `school_id` | `query` | `integer` | No | Optional school filter (Superadmin impersonation) |
| `stu_id` | `query` | `integer` | No | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Content group cards with counts | Not specified in OpenAPI (`UNVERIFIED`) |
| `401` | Unauthorized | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `catalog.02` — `GET /index.php?action=get_tree`
- **Summary**: Browse Folders & Videos inside a Folder
- **Description**: Use `folder_id=0` for root folders/classes. Pass `owner=Superadmin` or `owner=<SchoolName>` inside Superadmin Master Library to keep Superadmin and school trees isolated.
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: None
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Query / Path Parameters
| Name | In | Type | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `folder_id` | `query` | `integer` | Yes | - |
| `school_id` | `query` | `integer` | No | - |
| `teacher_id` | `query` | `integer` | No | - |
| `stu_id` | `query` | `integer` | No | - |
| `owner` | `query` | `string` | No | Superadmin or School Name |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Subfolders (`folders`) and videos (`videos`) filtered for caller scope | Not specified in OpenAPI (`UNVERIFIED`) |
| `401` | Unauthorized | Not specified in OpenAPI (`UNVERIFIED`) |
| `403` | Student folder access denied | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `catalog.03` — `GET /index.php?action=student_login`
- **Summary**: Get Student Assigned Class & Enrolled Folders
- **Description**: Returns the student's implicit class folder + any extra enrolled courses. If only the student's single class folder is assigned, returns `expanded_single_class: true` with subject folders directly.
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: None
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Query / Path Parameters
| Name | In | Type | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `stu_id` | `query` | `integer` | Yes | - |
| `owner` | `query` | `string` | No | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Assigned folders & top-level videos | Not specified in OpenAPI (`UNVERIFIED`) |
| `401` | Unauthorized | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `catalog.04` — `GET /index.php?action=list_all_folders`
- **Summary**: List All Hierarchical Folder Paths (Dropdowns)
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: None
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Query / Path Parameters
| Name | In | Type | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `root_only` | `query` | `integer` | No | - |
| `school_only` | `query` | `integer` | No | - |
| `school_id` | `query` | `integer` | No | - |
| `teacher_id` | `query` | `integer` | No | - |
| `owner` | `query` | `string` | No | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Flattened folder list with `full_path` | Not specified in OpenAPI (`UNVERIFIED`) |
| `401` | Unauthorized | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `catalog.05` — `GET /index.php?action=list_classes`
- **Summary**: List Classes (Optionally Filtered by School)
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
| `200` | Array of classes (`id`, `class`, `folder_id`, `School_id`) | Not specified in OpenAPI (`UNVERIFIED`) |
| `401` | Unauthorized | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `catalog.06` — `GET /index.php?action=create_folder_meta`
- **Summary**: Get Classes & Teachers Metadata for Folder Modal
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: None
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Query / Path Parameters
| Name | In | Type | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `school_id` | `query` | `integer` | No | - |
| `teacher_id` | `query` | `integer` | No | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Available classes & teachers | Not specified in OpenAPI (`UNVERIFIED`) |
| `401` | Unauthorized | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `catalog.07` — `POST /index.php?action=create_folder`
- **Summary**: Create Folder
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: `application/json`
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Request Body Schema (`application/json`)
| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `folder_name` | `string` | Yes | - |
| `parent_folder_id` | `integer` | No | nullable |
| `thumbnail_url` | `string` | No | nullable |
| `class_id` | `integer` | No | - |
| `school_id` | `integer` | No | - |
| `teacher_id` | `integer` | No | - |
| `created_by` | `string` | No | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Folder created | Not specified in OpenAPI (`UNVERIFIED`) |
| `401` | Unauthorized | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `catalog.08` — `PUT /index.php?action=update_folder`
- **Summary**: Rename Folder
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: `application/json`
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Query / Path Parameters
| Name | In | Type | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `folder_id` | `query` | `integer` | Yes | - |

### Request Body Schema (`application/json`)
| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `folder_name` | `string` | Yes | - |
| `school_id` | `integer` | No | - |
| `teacher_id` | `integer` | No | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Folder renamed | Not specified in OpenAPI (`UNVERIFIED`) |
| `401` | Unauthorized | Not specified in OpenAPI (`UNVERIFIED`) |
| `403` | Permission denied | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `catalog.09` — `PUT /index.php?action=move_folder`
- **Summary**: Move Folder to Another Parent
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: `application/json`
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Query / Path Parameters
| Name | In | Type | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `folder_id` | `query` | `integer` | Yes | - |

### Request Body Schema (`application/json`)
| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `parent_folder_id` | `integer` | No | nullable |
| `school_id` | `integer` | No | - |
| `teacher_id` | `integer` | No | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Folder moved | Not specified in OpenAPI (`UNVERIFIED`) |
| `401` | Unauthorized | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `catalog.10` — `DELETE /index.php?action=folder`
- **Summary**: Delete Folder (Admin / Superadmin)
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: None
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Query / Path Parameters
| Name | In | Type | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `folder_id` | `query` | `integer` | Yes | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Folder deleted | Not specified in OpenAPI (`UNVERIFIED`) |
| `401` | Unauthorized | Not specified in OpenAPI (`UNVERIFIED`) |
| `403` | Permission denied | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `catalog.11` — `POST /index.php?action=request_delete_folder`
- **Summary**: Submit Teacher Folder Deletion Request
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: `application/json`
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Request Body Schema (`application/json`)
| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `folder_id` | `integer` | Yes | - |
| `teacher_id` | `integer` | No | - |
| `teacher_name` | `string` | No | - |
| `school_id` | `integer` | No | - |
| `reason` | `string` | No | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `201` | Request created | Not specified in OpenAPI (`UNVERIFIED`) |
| `409` | Already pending | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `catalog.12` — `GET /index.php?action=list_delete_requests`
- **Summary**: List Teacher Deletion Requests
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
| `200` | Deletion request rows | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `catalog.13` — `POST /index.php?action=approve_delete_folder`
- **Summary**: Approve Folder Deletion Request & Permanently Delete
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: `application/json`
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Request Body Schema (`application/json`)
| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `request_id` | `integer` | Yes | - |
| `school_id` | `integer` | No | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Approved and deleted | Not specified in OpenAPI (`UNVERIFIED`) |
| `404` | Request not found | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `catalog.14` — `POST /index.php?action=reject_delete_folder`
- **Summary**: Reject Folder Deletion Request
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: `application/json`
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Request Body Schema (`application/json`)
| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `request_id` | `integer` | Yes | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Request rejected | Not specified in OpenAPI (`UNVERIFIED`) |
