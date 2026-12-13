# Backend Extension Proposal — LMS v3 (`NOT IMPLEMENTED`)

> **CRITICAL NOTICE**: Every endpoint, schema, database change, and storage mechanism proposed in this document is **`NOT IMPLEMENTED`** in the current PHP REST API (`https://lms.childinfo.in/lms_v3`, API v3.0.0).
>
> Do NOT modify the production PHP backend without explicit authorization and backend source access. Do NOT misuse existing video endpoints (`POST /index.php?action=add_video`) to store documents, ZIPs, or unrelated binary files—doing so corrupts the video draft/MCQ auto-publish lifecycle.

---

## 1. Phase 01 Multimedia & File Storage Audit Findings (`P01-T05`)
Inspection of `docs/api/openapi.json` (46 paths, 63 operations) confirms:
- **Zero `multipart/form-data` endpoints** exist in the API.
- **Supported**:
  - YouTube & external video URL registration (`POST /index.php?action=add_video` via `application/json` `video_url` + optional `thumbnail_url`).
  - Video title/URL/thumbnail updates (`PUT /index.php?action=update_video`), move (`PUT /index.php?action=move_video`), delete (`DELETE /index.php?action=video`).
  - Folder create/rename/move/delete/approval workflow.
- **Not Supported (`MISSING`)**:
  - Direct binary video file uploads and thumbnail binary uploads.
  - Document/resource uploads & metadata CRUD (PDF, Word, PowerPoint, Excel, Images, Audio, Text, Programming files, ZIP archives, external educational links).
  - Generic file size/MIME validation, storage path management, authorized downloads, and HTTP `Range` streaming for uploaded videos.

---

## 2. Proposed Endpoints (`NOT IMPLEMENTED`)

### 2.1 Resource / Document & Binary Upload Endpoints
| Proposed Endpoint (`NOT IMPLEMENTED`) | Method | Purpose | Content-Type |
| :--- | :--- | :--- | :--- |
| `/api/resources/upload.php` | `POST` | Upload binary document/media file or uploaded video into a folder | `multipart/form-data` |
| `/api/resources/link.php` | `POST` | Register external educational URL resource (non-video) | `application/json` |
| `/api/resources/index.php` | `GET` | List resources in a folder (supports search, sort, type filter) | — |
| `/api/resources/index.php` | `PUT` | Rename, update metadata, or move resource to another folder | `application/json` |
| `/api/resources/index.php` | `DELETE` | Delete resource (Admin/Superadmin or approved request) | — |
| `/api/resources/download.php` | `GET` | Authorized inline preview or attachment download (`?resource_id=...&disposition=inline\|attachment`) | — |
| `/api/resources/stream.php` | `GET` | Authorized HTTP `206 Partial Content` (`Range`) video/audio streaming | — |

### 2.2 Proposed Request & Response Contracts (`NOT IMPLEMENTED`)
- **`POST /api/resources/upload.php`** (`multipart/form-data`, `BearerAuth`):
  - Fields: `folder_id` (required int), `title` (required string), `resource_type` (enum: `video_upload | pdf | doc | ppt | xls | image | audio | text | code | zip`), `file` (binary), `school_id` (optional int for Superadmin).
  - `201 Created`: `{ "success": true, "resource": { "id": 101, "folder_id": 12, "school_id": 3, "title": "...", "resource_type": "pdf", "mime_type": "application/pdf", "file_size": 245120, "original_name": "...", "is_published": true, "created_at": "..." } }`
  - `400` (missing fields), `403` (unauthorized folder/school), `413` (payload too large), `415` (disallowed MIME/extension).

---

## 3. Required Database Changes (`NOT IMPLEMENTED`)
Add a dedicated `resources` table (separate from `videos` so video MCQ auto-publish invariants remain intact):
- `id` (PK), `school_id` (nullable for Superadmin Master Library), `folder_id` (FK -> folders), `created_by_user_id`, `created_by_role`.
- `title`, `resource_type`, `external_url` (nullable), `storage_key` (server-side UUID path, never raw user filename), `original_filename`, `mime_type`, `file_size_bytes`, `sha256_hash`.
- `status` (`published | draft | archived`), `allow_download` (boolean), `created_at`, `updated_at`.

---

## 4. Security, Isolation & Storage Requirements (`NOT IMPLEMENTED`)
1. **Non-Public Storage**: Store uploaded files outside the Apache/web document root (or block direct HTTP access via `.htaccess`) so files are **only** served through `download.php` / `stream.php` after JWT + school + enrollment verification.
2. **School Isolation**: Enforce `school_id` ownership and student folder enrollment (`ac.php` rules) before returning metadata, streaming, or downloading.
3. **File Validation**: Enforce server-side MIME sniffing (`finfo_file`), extension allowlists, and per-type max file size limits; sanitize `Content-Disposition` filenames; serve untrusted files with `X-Content-Type-Options: nosniff`.
4. **HTTP Range Streaming & Upload Progress**:
   - `stream.php` must parse `Range: bytes=start-end` and return `206 Partial Content`, `Accept-Ranges: bytes`, `Content-Range`, and `Content-Length`.
   - `upload.php` must return standard JSON so frontend Axios `onUploadProgress` works natively.

---

## 5. Backward Compatibility, Migration & Testing (`NOT IMPLEMENTED`)
- **Backward Compatibility**: Existing `videos` table, `add_video`, and `mcqs.php` draft/publish workflow remain untouched.
- **Migration**: Additive SQL migration (`CREATE TABLE resources ...`) with zero destructive changes to existing tables.
- **Testing Requirements**: Role-isolation tests (`403` across schools/unenrolled students), MIME/size rejection tests (`415`/`413`), `206` Range seek tests, and safe cleanup of test fixtures in staging.
