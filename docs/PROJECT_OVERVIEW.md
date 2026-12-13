# Project Overview — LMS v3

## 1. Executive Summary
**LMS v3** is a multi-school, enterprise-grade Learning Management System frontend built as a responsive web application connected strictly to the existing authoritative PHP REST API backend (`https://lms.childinfo.in/lms_v3`, OpenAPI `3.0.3`, API `3.0.0`, `46` paths, `63` documented operations).

## 2. Portals & Approved Scope
- **Unified Authentication**: Single login page (`POST /api/auth/login.php`) accepting `username` (Admission ID or registered mobile number) and `password` (with multi-role `choose_role` handling), returning an HS256 JWT.
- **Initial Portals**:
  1. **Superadmin Portal**: School onboarding & management (`school_onboard.php`), school admin password reset, `include_superadmin_content` toggle, school context switching (`?school_id=...` where supported), Master Library & hierarchical folders (`index.php`), URL-based video management, MCQ management (`mcqs.php`), and folder deletion approvals.
  2. **School Admin Portal**: Student onboarding (`onboard_student.php`), teacher onboarding (`onboard_teacher.php`), class & section management (`onboard_class.php`, `sections.php`), student promotion & reassignment (`student_manage.php`), student folder enrollment (`Student_access`, `folder_access.php`), hierarchical content library, teacher folder deletion approval workflow, URL-based video management, MCQ management, and timetable configuration & scheduling (`timetable.php`).
  3. **Student Portal**: Personalized dashboard, assigned class & enrolled folders (`student_login`, `get_tree`, `ac.php`), published URL-based video lessons (YouTube & browser-compatible video URLs), non-repeating 5-question MCQ practice (`mcqs.php`), personal timetable (`timetable.php`), and read-only profile (`GET /api/auth/me.php`).
- **Future Role Compatibility**: Architectural hooks, route guards, and role enums preserve compatibility for `teacher` and `parent` roles without implementing their dedicated portals yet.
- **Deferred Features**: Binary uploads, document management, custom downloads/streaming, self-service profile updates, dedicated analytics endpoints, and unsupported delete/revoke operations are postponed and tracked in [docs/DEFERRED_FEATURES.md](./DEFERRED_FEATURES.md).

## 3. Authoritative Backend
- **Base URL**: `https://lms.childinfo.in/lms_v3`
- **Swagger UI**: `https://lms.childinfo.in/lms_v3/api-docs.html`
- **Verified Local OpenAPI Spec**: [docs/api/openapi.json](./api/openapi.json)
- **Constraint**: Use only the `63` documented operations. Do not build a new backend, database, Firebase, Supabase, or modify the PHP backend.

## 4. Preferred Frontend Technology Stack
- **Core**: React, Vite, TypeScript (`strict: true`)
- **Styling & UI**: Tailwind CSS, shadcn/ui, Lucide React, Framer Motion / Motion
- **Routing & State**: React Router, TanStack Query, Axios
- **Forms & Validation**: React Hook Form, Zod
- **Data Visualization**: Recharts
- **Testing**: Vitest, React Testing Library, Playwright

## 5. Governance & Source of Truth
All permanent rules, state tracking, logs, API contracts, deferred features, architecture decisions, and handover records live under `AGENTS.md` and `docs/`.
