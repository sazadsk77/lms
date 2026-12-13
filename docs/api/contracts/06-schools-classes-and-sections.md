# API Contract — Schools, Classes & Sections

> Source: `docs/api/openapi.json` (OpenAPI 3.0.3, API v3.0.0). `operationId` is omitted in source; logical IDs below are assigned deterministically for frontend service mapping.

Total operations in category: **8**

---
## `school.01` — `GET /school_onboard.php`
- **Summary**: List Registered Schools (or Fetch Single School)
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
| `200` | Schools list + user counts | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `school.02` — `POST /school_onboard.php`
- **Summary**: Onboard New School + School Admin Account
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: `application/json`
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Request Body Schema (`application/json`)
| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `school_name` | `string` | Yes | - |
| `shortcode` | `string` | Yes | - |
| `managed_by` | `string` | Yes | - |
| `mobile_no` | `string` | Yes | - |
| `address` | `string` | Yes | - |
| `password` | `string` | No | - |
| `include_superadmin_content` | `integer` | No | enum: `0`, `1` |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `201` | School created | Not specified in OpenAPI (`UNVERIFIED`) |
| `409` | Duplicate school/shortcode/mobile | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `school.03` — `PUT /school_onboard.php`
- **Summary**: Update School Details, Reset Admin Password, or Toggle Shared Content
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: `application/json`
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Request Body Schema (`application/json`)
| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `school_id` | `integer` | Yes | - |
| `new_password` | `string` | No | Pass alone to reset School Admin password |
| `include_superadmin_content` | `integer` | No | enum: `0`, `1`; Pass to toggle Superadmin content visibility |
| `school_name` | `string` | No | - |
| `shortcode` | `string` | No | - |
| `managed_by` | `string` | No | - |
| `mobile_no` | `string` | No | - |
| `address` | `string` | No | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Updated | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `school.04` — `GET /onboard_class.php`
- **Summary**: List Classes with Sections Summary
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
| `200` | Classes & sections | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `school.05` — `POST /onboard_class.php`
- **Summary**: Onboard Class & Optionally Auto-Create Sections
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: `application/json`
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Request Body Schema (`application/json`)
| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `school_id` | `integer` | Yes | - |
| `class_name` | `string` | Yes | - |
| `create_sections` | `integer` | No | enum: `0`, `1` |
| `num_sections` | `integer` | No | - |
| `section_names` | `array` | No | items: `string` |
| `medium` | `string` | No | enum: `english`, `telugu` |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `201` | Class and sections created | Not specified in OpenAPI (`UNVERIFIED`) |
| `409` | Duplicate section name | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `school.06` — `GET /sections.php`
- **Summary**: List Sections with Student Strength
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
| `200` | Sections, classes, and teachers | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `school.07` — `POST /sections.php`
- **Summary**: Create Class Section
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: `application/json`
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Request Body Schema (`application/json`)
| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `school_id` | `integer` | Yes | - |
| `class_id` | `integer` | Yes | - |
| `name` | `string` | Yes | - |
| `teacher_id` | `string` | No | Optional class teacher sct_id |
| `medium` | `string` | No | enum: `english`, `telugu` |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `201` | Section created | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `school.08` — `DELETE /sections.php`
- **Summary**: Delete Unused Section
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: None
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Query / Path Parameters
| Name | In | Type | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `section_id` | `query` | `integer` | Yes | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Section deleted | Not specified in OpenAPI (`UNVERIFIED`) |
| `409` | Students still enrolled in section | Not specified in OpenAPI (`UNVERIFIED`) |
