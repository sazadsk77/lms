# Deferred Features — LMS v3

> **Status**: **`DEFERRED`** (Out of scope for the current 18-phase development cycle. Not implemented and not resolved.)
>
> **Authoritative Directive**: Current LMS v3 development strictly uses the existing 63 documented HTTP operations in [docs/api/openapi.json](./api/openapi.json). No placeholder buttons, stubbed UIs, simulated API responses, or nonfunctional pages may be created for these features.

---

## 1. Postponed Features & Backend Dependencies

| Deferred Feature | Existing Backend Dependency / Gap | Current API Status | Future Reference |
| :--- | :--- | :--- | :--- |
| **Direct binary video uploads** | Requires `multipart/form-data` upload endpoint, file validation, and private storage (`GAP-001`) | `MISSING` (`add_video` is URL-only JSON) | [BACKEND_EXTENSION_PROPOSAL.md](./BACKEND_EXTENSION_PROPOSAL.md) (`NOT IMPLEMENTED`) |
| **PDF uploads** | Requires generic resource upload & metadata CRUD (`GAP-002`) | `MISSING` | [BACKEND_EXTENSION_PROPOSAL.md](./BACKEND_EXTENSION_PROPOSAL.md) (`NOT IMPLEMENTED`) |
| **Word document uploads** | Requires generic resource upload & metadata CRUD (`GAP-002`) | `MISSING` | [BACKEND_EXTENSION_PROPOSAL.md](./BACKEND_EXTENSION_PROPOSAL.md) (`NOT IMPLEMENTED`) |
| **Excel spreadsheet uploads** | Requires generic resource upload & metadata CRUD (`GAP-002`) | `MISSING` | [BACKEND_EXTENSION_PROPOSAL.md](./BACKEND_EXTENSION_PROPOSAL.md) (`NOT IMPLEMENTED`) |
| **PowerPoint uploads** | Requires generic resource upload & metadata CRUD (`GAP-002`) | `MISSING` | [BACKEND_EXTENSION_PROPOSAL.md](./BACKEND_EXTENSION_PROPOSAL.md) (`NOT IMPLEMENTED`) |
| **Image uploads** | Requires generic resource/thumbnail binary upload (`GAP-001`, `GAP-002`) | `MISSING` (`thumbnail_url` is URL string only) | [BACKEND_EXTENSION_PROPOSAL.md](./BACKEND_EXTENSION_PROPOSAL.md) (`NOT IMPLEMENTED`) |
| **Audio uploads** | Requires generic resource upload & streaming (`GAP-002`) | `MISSING` | [BACKEND_EXTENSION_PROPOSAL.md](./BACKEND_EXTENSION_PROPOSAL.md) (`NOT IMPLEMENTED`) |
| **ZIP uploads** | Requires generic resource upload & download (`GAP-002`) | `MISSING` | [BACKEND_EXTENSION_PROPOSAL.md](./BACKEND_EXTENSION_PROPOSAL.md) (`NOT IMPLEMENTED`) |
| **General document management** | Requires `resources` table, list/rename/move/delete/preview metadata (`GAP-002`) | `MISSING` | [BACKEND_EXTENSION_PROPOSAL.md](./BACKEND_EXTENSION_PROPOSAL.md) (`NOT IMPLEMENTED`) |
| **File storage services** | Requires non-public server storage & school-isolated access checks (`GAP-001`, `GAP-002`) | `MISSING` | [BACKEND_EXTENSION_PROPOSAL.md](./BACKEND_EXTENSION_PROPOSAL.md) (`NOT IMPLEMENTED`) |
| **Custom download endpoints** | Requires authorized `download.php` with `Content-Disposition` (`GAP-002`) | `MISSING` | [BACKEND_EXTENSION_PROPOSAL.md](./BACKEND_EXTENSION_PROPOSAL.md) (`NOT IMPLEMENTED`) |
| **Custom video streaming endpoints** | Requires authorized HTTP `206 Partial Content` `Range` streaming (`GAP-001`) | `MISSING` | [BACKEND_EXTENSION_PROPOSAL.md](./BACKEND_EXTENSION_PROPOSAL.md) (`NOT IMPLEMENTED`) |
| **Self-service profile updates** | `GET /api/auth/me.php` is read-only; no `PUT`/`PATCH` profile endpoint (`GAP-003`) | `MISSING` | Profile remains read-only in Student/Admin/Superadmin portals |
| **Additional analytics endpoints** | No `/analytics` or `/dashboard` aggregation endpoints (`GAP-004`) | `MISSING` | Dashboards derive KPIs strictly from existing list endpoints |
| **Unsupported deletion & revocation** | No `DELETE` for schools, classes, teachers, students, or folder access revocation (`GAP-007`) | `MISSING` | UI exposes only documented create/read/update/promote/reassign actions |
| **Any additional backend endpoints** | Production PHP backend must not be modified in this cycle | `OUT_OF_SCOPE` | Re-evaluate only when explicitly authorized in a future cycle |
| **Subject CRUD & class-subject mapping** | No endpoints to create, update, or delete subjects or modify existing teacher-subject associations (`GAP-008`) | `MISSING` (`onboard_teacher.php` & `timetable.php` return read-only `subjects`) | Admin `/admin/subjects` removed in `ACADEMIC-UI-001`; teacher-subject is set at onboarding only |
| **Subject-free teacher & timetable allocation** | `POST /onboard_teacher.php`, `GET /timetable.php?action=available_teachers`, and `POST /timetable.php` still require `subject_id` (`GAP-009`) | `BLOCKED_BY_BACKEND` | See `docs/SUBJECT_REMOVAL_API_REQUIREMENTS.md` and `docs/CONSOLIDATED_BACKEND_REQUIREMENTS.md` |
| **Persistent cookie sessions, Teacher Students API, Class-Folder Access, Class/Section/Teacher/Student Edit & Delete, Quiz Persistence, Learning Progress** | Missing backend endpoints & MariaDB schema extensions (`GAP-010`–`GAP-015` + consolidated gaps) | `BLOCKED_BY_BACKEND` | Consolidated specification in `docs/CONSOLIDATED_BACKEND_REQUIREMENTS.md` |
