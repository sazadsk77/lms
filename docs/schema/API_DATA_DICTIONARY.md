# API Data Dictionary — LMS v3

> **Authoritative Source**: `docs/api/openapi.json` (API v3.0.0, OpenAPI 3.0.3) and typed frontend contracts under `src/api/contracts/`.  
> **Database Boundary Notice**: Underlying MySQL/PHP database table names and column schemas are **UNKNOWN** (backend source and SQL DDL are not part of this repository). Where `openapi.json` mentions internal entities (e.g., `login_credentials`, `sct_id`, `adm_id`, `Student_access`), they are noted as **OpenAPI-referenced hints**, not verified DB DDL.

---

## 1. New Student Registration (`POST /onboard_student.php`)

- **Frontend Service / Contract**: `studentService.onboardStudent` / `OnboardStudentPayload` (`src/api/contracts/students.ts`)
- **Bulk Template Support**: Yes — Mode B (`lms-bulk-register-students-template`)

| Excel/CSV Heading | Exact API Field | Data Type | Required | Default | Accepted Values | Example | Validation Rules |
|---|---|---|---|---|---|---|---|
| *(App Context)* | `school_id` | `integer` | **Mandatory** | Auth `schoolId` | Positive integer | `2` | Must be admin's authorized school ID |
| `Student Name` | `name` | `string` | **Mandatory** | — | Non-empty string | `"Aarav Sharma"` | Required; non-empty |
| `Class` *(resolved)* | `class_id` | `integer` | **Mandatory** | — | Valid class ID in `school_id` | `1` | Must belong to `school_id` |
| `Section` *(resolved)* | `section_id` | `integer` | **Mandatory** | — | Valid section ID in `class_id` | `11` | Must belong to `class_id` |
| `Admission ID` | `adm_id` | `string` | Optional | Auto-generated | Unique string (shortcode + numeric suffix) | `"SA0042"` | `409` on duplicate |
| `Admission Number` | `adm_number` | `string` | Optional | — | String | `"ADM-0042"` | Optional |
| `Password` | `password` | `string` | Optional | `"Lms@123"` | String | `"Lms@123"` | Defaults to `"Lms@123"` if omitted |
| *(Parent fields)* | *(See Section 3)* | — | — | — | — | — | Embedded in `POST /onboard_student.php` |

- **Unknown DB Columns**: Underlying `students` / `login_credentials` / `Student_access` column names and lengths are **UNKNOWN** outside `openapi.json`.

---

## 2. Existing Student Reassignment (`PUT /student_manage.php` & `POST /student_manage.php?action=reassign`)

- **Frontend Service / Contract**: `studentService.reassignStudent` / `ReassignStudentPayload` (`src/api/contracts/students.ts`)
- **Bulk Template Support**: Partial — Mode A (`lms-bulk-assign-students-template`) maps `Admission ID`, `Class`, `Section` only.

| Excel/CSV Heading | Exact API Field | Data Type | Required | Default | Accepted Values | Example | Validation Rules |
|---|---|---|---|---|---|---|---|
| `Admission ID` *(resolved)* | `student_id` | `integer` | **Mandatory** | — | Existing student ID in school | `101` | Must exist in admin's school (`404` if missing) |
| *(App Context)* | `school_id` | `integer` | Optional (`PUT` only) | Auth `schoolId` | Must match admin's school | `2` | Cross-school rejected (`403`) |
| `Class` *(resolved)* | `class_id` | `integer` | Optional (Mandatory in Mode A) | — | Valid class ID | `2` | `404`/`400` if invalid |
| `Section` *(resolved)* | `section_id` | `integer` | Optional (Mandatory in Mode A) | — | Valid section ID in `class_id` | `21` | `404`/`400` if invalid |
| *(Not in Mode A template)* | `name` | `string` | Optional | — | Non-empty string | `"Aarav Sharma"` | Updates student name |
| *(Not in Mode A template)* | `adm_id` | `string` | Optional | — | Unique admission ID | `"SA0042"` | Synced to `login_credentials`; `409` on duplicate |
| *(Not in Mode A template)* | `parent_id` | `integer` | Optional | — | Existing parent ID | `50` | `404` if parent not found |
| *(Not in Mode A template)* | `password` | `string` | Optional | — | String | `"NewPass@123"` | Updates student password |
| *(Not in Mode A template)* | `keep_old_class_folder` | `boolean` | Optional | `false` | `true` \| `false` | `false` | Controls stale implicit class folder retention |

- **Note**: `POST /student_manage.php?action=reassign` omits `school_id` in its OpenAPI schema (`required: ["student_id"]`); the frontend uses `PUT /student_manage.php`.
- **Unknown DB Columns**: Exact column mappings in student & folder access tables are **UNKNOWN**.

---

## 3. Parent Registration and Linking (`POST /onboard_student.php`, `PUT /student_manage.php`, `GET /parent_api.php`)

- **Standalone Endpoint**: None in `openapi.json` (parent creation/linking is embedded in `POST /onboard_student.php`; re-linking via `PUT /student_manage.php` `parent_id`; read via `GET /parent_api.php`).
- **Bulk Template Support**: Yes — Mode B (`lms-bulk-register-students-template`).

| Excel/CSV Heading | Exact API Field | Data Type | Required | Default | Accepted Values | Example | Validation Rules |
|---|---|---|---|---|---|---|---|
| `Existing Parent ID` | `existing_parent_id` (`POST /onboard_student.php`) | `integer` | Optional | `0` | `0` or positive parent ID | `50` | Frontend checks positive integer when non-empty |
| *(Not in bulk template)* | `parent_id` (`PUT /student_manage.php`) | `integer` | Optional | — | Existing parent ID | `50` | Used when reassigning an existing student's parent |
| `Parent Name` | `parent_name` | `string` | Optional | — | String | `"Rajesh Sharma"` | Used when registering a new parent |
| `Parent Mobile` | `parent_mobile` | `string` | Optional | — | Mobile number string | `"9876543210"` | Stored as text; used for parent login |
| `Parent Address` | `parent_address` | `string` | Optional | — | String | `"12 MG Road"` | Optional address |
| `Parent Password` | `parent_password` | `string` | Optional | `"Lms@123"` | String | `"Lms@123"` | Backend default `"Lms@123"` if omitted |

- **Unknown DB Columns**: Exact parent table columns and uniqueness constraints are **UNKNOWN**.

---

## 4. Teacher Registration (`POST /onboard_teacher.php`)

- **Frontend Service / Contract**: `teacherService.onboardTeacher` / `OnboardTeacherPayload` (`src/api/contracts/teachers.ts`)
- **Bulk Template Support**: None (`N/A`).

| Excel/CSV Heading | Exact API Field | Data Type | Required | Default | Accepted Values | Example | Validation Rules |
|---|---|---|---|---|---|---|---|
| `N/A` | `school_id` | `integer` | **Mandatory** | — | Positive integer | `2` | Must belong to authorized school |
| `N/A` | `name` | `string` | **Mandatory** | — | Non-empty string | `"Ms. Priya Nair"` | Required |
| `N/A` | `mobile_no` | `string` | **Mandatory** | — | Unique mobile string | `"9876543211"` | `409` on duplicate mobile |
| `N/A` | `subject_id` | `integer` | **Mandatory** | — | Valid subject ID from `GET /onboard_teacher.php` | `1` | Required by current API (`GAP-009` tracks making it optional) |
| `N/A` | `qualification` | `string` | **Mandatory** | — | Non-empty string | `"M.Sc., B.Ed."` | Required |
| `N/A` | `sct_id` | `string` | Optional | Auto-generated if omitted | Unique staff ID | `"RCM123"` | `409` on duplicate staff code |
| `N/A` | `sct_number` | `string` | Optional | — | String | `"STF-012"` | Optional staff number |
| `N/A` | `password` | `string` | Optional | `"Lms@123"` | String | `"Lms@123"` | Backend default `"Lms@123"` |

- **Unknown DB Columns**: Exact teacher table columns beyond `sct_id`/`sct_number` are **UNKNOWN**.

---

## 5. School Registration (`POST /school_onboard.php` & `PUT /school_onboard.php`)

- **Frontend Contract**: `OnboardSchoolRequestSchema` (`src/api/contracts/superadmin.ts`)
- **Bulk Template Support**: None (`N/A`).

| Excel/CSV Heading | Exact API Field | Data Type | Required | Default | Accepted Values | Example | Validation Rules |
|---|---|---|---|---|---|---|---|
| `N/A` | `school_name` | `string` | **Mandatory** (`POST`) | — | Unique school name | `"Sunrise Academy"` | `409` on duplicate school |
| `N/A` | `shortcode` | `string` | **Mandatory** (`POST`) | — | `maxLength: 5` | `"SA"` | Max 5 chars; `409` on duplicate shortcode |
| `N/A` | `managed_by` | `string` | **Mandatory** (`POST`) | — | Non-empty string | `"Sunrise Trust"` | Required |
| `N/A` | `mobile_no` | `string` | **Mandatory** (`POST`) | — | Unique mobile string | `"9876500001"` | `409` on duplicate mobile |
| `N/A` | `address` | `string` | **Mandatory** (`POST`) | — | Non-empty string | `"10 Park Street"` | Required |
| `N/A` | `password` | `string` | Optional (`POST`) | `"Lms@123"` | String | `"Lms@123"` | Initial School Admin password |
| `N/A` | `include_superadmin_content` | `integer` | Optional | `1` | `0` \| `1` | `1` | `1` = share Superadmin content, `0` = isolated |
| `N/A` | `school_id` (`PUT` only) | `integer` | **Mandatory** (`PUT`) | — | Existing school ID | `2` | Target school for update/password reset/toggle |
| `N/A` | `new_password` (`PUT` only) | `string` | Optional (`PUT`) | — | Non-empty string | `"NewAdmin@123"` | Pass alone with `school_id` to reset School Admin password |

- **Unknown DB Columns**: Exact school table columns are **UNKNOWN**.

---

## 6. Class and Section Creation (`POST /onboard_class.php` & `POST /sections.php`)

- **Frontend Contract**: `CreateClassPayload`, `CreateSectionPayload` (`src/api/contracts/academics.ts`)
- **Bulk Template Support**: None (`N/A`).

### 6A. Class Creation (`POST /onboard_class.php`)

| Excel/CSV Heading | Exact API Field | Data Type | Required | Default | Accepted Values | Example | Validation Rules |
|---|---|---|---|---|---|---|---|
| `N/A` | `school_id` | `integer` | **Mandatory** | — | Positive integer | `2` | Target school |
| `N/A` | `class_name` | `string` | **Mandatory** | — | Non-empty string | `"10"` / `"Class 6"` | Required |
| `N/A` | `create_sections` | `integer` | Optional | `1` | `0` \| `1` | `1` | Auto-create sections on class creation |
| `N/A` | `num_sections` | `integer` | Optional | — | `1` to `26` | `3` | `minimum: 1, maximum: 26` |
| `N/A` | `section_names` | `string[]` | Optional | — | Array of non-empty strings | `["Rose", "Lotus"]` | `409` on duplicate section name |
| `N/A` | `medium` | `string` | Optional | `"english"` | `"english"` \| `"telugu"` | `"english"` | Enum restricted |

### 6B. Section Creation (`POST /sections.php`)

| Excel/CSV Heading | Exact API Field | Data Type | Required | Default | Accepted Values | Example | Validation Rules |
|---|---|---|---|---|---|---|---|
| `N/A` | `school_id` | `integer` | **Mandatory** | — | Positive integer | `2` | Target school |
| `N/A` | `class_id` | `integer` | **Mandatory** | — | Valid class ID | `1` | Target class |
| `N/A` | `name` | `string` | **Mandatory** | — | Non-empty string | `"A"` | Section name |
| `N/A` | `teacher_id` | `string` | Optional | — | Teacher `sct_id` string | `"RCM123"` | Optional class teacher `sct_id` |
| `N/A` | `medium` | `string` | Optional | `"english"` | `"english"` \| `"telugu"` | `"english"` | Enum restricted |

- **Unknown DB Columns**: Exact class/section table columns (e.g., `Class_id`, `School_id`, `folder_id` seen in GET summaries) are **UNKNOWN** at the DDL level.
