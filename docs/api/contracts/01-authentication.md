# API Contract — Authentication

> Source: `docs/api/openapi.json` (OpenAPI 3.0.3, API v3.0.0). `operationId` is omitted in source; logical IDs below are assigned deterministically for frontend service mapping.

Total operations in category: **9**

---
## `auth.01` — `POST /api/auth/login.php`
- **Summary**: Unified Multi-Role Login
- **Description**: Authenticates Student (`adm_id`), Parent, Teacher, School Admin, or Superadmin. Returns either a JWT + user profile OR `choose_role: true` if one mobile number matches multiple roles with the same password.
- **Authentication**: Public (No JWT required)
- **Request Content-Type**: `application/json`
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Request Body Schema (`application/json`)
| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `username` | `string` | Yes | Student Admission ID or Mobile Number |
| `password` | `string` | Yes | format: `password` |
| `role` | `string` | No | enum: `student`, `parent`, `teacher`, `admin`, `Superadmin`; Optional explicit role filter (used when a mobile belongs to multiple roles) |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Authenticated or role-chooser response | Object (success, token, role, user, schools) |
| `400` | Missing credentials or invalid role | Not specified in OpenAPI (`UNVERIFIED`) |
| `401` | Account not found or incorrect password | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `auth.02` — `GET /api/auth/verify_token.php`
- **Summary**: Verify JWT Token & Optional Claims
- **Description**: Validates HS256 JWT signature and expiration. Also checks optional expected claims (`expected_id`, `expected_role`, `expected_username`, `expected_school_id`). Exits with `401` on mismatch.
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: None
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Query / Path Parameters
| Name | In | Type | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `token` | `query` | `string` | No | Optional JWT if not sent in Authorization header |
| `expected_id` | `query` | `integer` | No | - |
| `expected_role` | `query` | `string` | No | - |
| `expected_username` | `query` | `string` | No | - |
| `expected_school_id` | `query` | `integer` | No | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Token valid | Not specified in OpenAPI (`UNVERIFIED`) |
| `401` | Token missing, expired, signature mismatch, or claim mismatch | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `auth.03` — `POST /api/auth/verify_token.php`
- **Summary**: Verify JWT Token via JSON Body
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: `application/json`
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Request Body Schema (`application/json`)
| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `token` | `string` | No | - |
| `expected_id` | `integer` | No | - |
| `expected_role` | `string` | No | - |
| `expected_username` | `string` | No | - |
| `expected_school_id` | `integer` | No | - |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Token verified | Not specified in OpenAPI (`UNVERIFIED`) |
| `401` | Missing, invalid, expired, or mismatched token | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `auth.04` — `GET /api/auth/me.php`
- **Summary**: Get Current Authenticated User Profile
- **Description**: Decodes Bearer JWT and returns fresh role-specific profile fields (including assigned classes/sections for teachers).
- **Authentication**: `BearerAuth` (HS256 JWT)
- **Request Content-Type**: None
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | User profile returned | Not specified in OpenAPI (`UNVERIFIED`) |
| `401` | Invalid or expired token | Not specified in OpenAPI (`UNVERIFIED`) |
| `404` | User record not found | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `auth.05` — `POST /api/auth/student_login.php`
- **Summary**: Role-Locked Student Login
- **Authentication**: Public (No JWT required)
- **Request Content-Type**: `application/json`
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Request Body Schema (`application/json`)
| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `username` | `string` | Yes | Student Admission ID or Mobile Number |
| `password` | `string` | Yes | format: `password` |
| `role` | `string` | No | enum: `student`, `parent`, `teacher`, `admin`, `Superadmin`; Optional explicit role filter (used when a mobile belongs to multiple roles) |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Student JWT + profile | Not specified in OpenAPI (`UNVERIFIED`) |
| `401` | Unauthorized | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `auth.06` — `POST /api/auth/teacher_login.php`
- **Summary**: Role-Locked Teacher Login
- **Authentication**: Public (No JWT required)
- **Request Content-Type**: `application/json`
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Request Body Schema (`application/json`)
| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `username` | `string` | Yes | Student Admission ID or Mobile Number |
| `password` | `string` | Yes | format: `password` |
| `role` | `string` | No | enum: `student`, `parent`, `teacher`, `admin`, `Superadmin`; Optional explicit role filter (used when a mobile belongs to multiple roles) |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Teacher JWT + profile | Not specified in OpenAPI (`UNVERIFIED`) |
| `401` | Unauthorized | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `auth.07` — `POST /api/auth/admin_login.php`
- **Summary**: Role-Locked School Admin Login
- **Authentication**: Public (No JWT required)
- **Request Content-Type**: `application/json`
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Request Body Schema (`application/json`)
| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `username` | `string` | Yes | Student Admission ID or Mobile Number |
| `password` | `string` | Yes | format: `password` |
| `role` | `string` | No | enum: `student`, `parent`, `teacher`, `admin`, `Superadmin`; Optional explicit role filter (used when a mobile belongs to multiple roles) |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Admin JWT + profile | Not specified in OpenAPI (`UNVERIFIED`) |
| `401` | Unauthorized | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `auth.08` — `POST /api/auth/parent_login.php`
- **Summary**: Role-Locked Parent Login
- **Authentication**: Public (No JWT required)
- **Request Content-Type**: `application/json`
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Request Body Schema (`application/json`)
| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `username` | `string` | Yes | Student Admission ID or Mobile Number |
| `password` | `string` | Yes | format: `password` |
| `role` | `string` | No | enum: `student`, `parent`, `teacher`, `admin`, `Superadmin`; Optional explicit role filter (used when a mobile belongs to multiple roles) |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Parent JWT + linked schools | Not specified in OpenAPI (`UNVERIFIED`) |
| `401` | Unauthorized | Not specified in OpenAPI (`UNVERIFIED`) |

---
## `auth.09` — `POST /api/auth/superadmin_login.php`
- **Summary**: Role-Locked Superadmin Login
- **Authentication**: Public (No JWT required)
- **Request Content-Type**: `application/json`
- **Verification Status**: `DOCUMENTED` (Runtime: `UNVERIFIED`)

### Request Body Schema (`application/json`)
| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `username` | `string` | Yes | Student Admission ID or Mobile Number |
| `password` | `string` | Yes | format: `password` |
| `role` | `string` | No | enum: `student`, `parent`, `teacher`, `admin`, `Superadmin`; Optional explicit role filter (used when a mobile belongs to multiple roles) |

### Documented Responses
| Status | Description | Schema |
| :--- | :--- | :--- |
| `200` | Superadmin JWT + profile | Not specified in OpenAPI (`UNVERIFIED`) |
| `401` | Unauthorized | Not specified in OpenAPI (`UNVERIFIED`) |
