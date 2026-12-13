# Project Overview — LMS v3

## 1. Executive Summary
**LMS v3** is a multi-school, enterprise-grade Learning Management System frontend built as a responsive web application connected to an existing authoritative PHP REST API backend (`https://lms.childinfo.in/lms_v3`, OpenAPI `3.0.0`).

## 2. Portals & Role Scope
- **Unified Authentication**: Single login page (`POST /api/auth/login.php`) accepting `username` (Admission ID or registered mobile number) and `password`, returning an HS256 JWT.
- **Initial Portals**:
  1. **Superadmin Portal**: Platform-wide dashboard, school onboarding/management, school admin account management, school context switching / authorized impersonation, Master Library, shared content config, folder/video/MCQ management.
  2. **School Admin Portal**: School-specific dashboard, student/teacher/parent onboarding, class/section management, student promotion/reassignment, student folder enrollment, hierarchical content library, folder deletion approval workflow, video/document/MCQ management, timetable configuration.
  3. **Student Portal**: Personalized dashboard, assigned class & enrolled folders, subject/chapter navigation, published video lessons (YouTube & uploaded playback), document previews & permitted downloads, non-repeating 5-question MCQ practice, personal timetable, and profile management (where supported by API).
- **Future Role Compatibility**: Architectural hooks, route guards, and role enums preserve compatibility for **Teacher** and **Parent** portals without implementing those portals unless explicitly authorized.

## 3. Authoritative Backend
- **Base URL**: `https://lms.childinfo.in/lms_v3`
- **Swagger UI**: `https://lms.childinfo.in/lms_v3/api-docs.html`
- **OpenAPI Spec**: `https://lms.childinfo.in/lms_v3/openapi.json`
- **Constraint**: Do not build a replacement backend, duplicate DB, or alternate auth provider. All capability claims must be verified against `openapi.json` during Phase 01.

## 4. Preferred Frontend Technology Stack
- **Core**: React, Vite, TypeScript (`strict: true`)
- **Styling & UI**: Tailwind CSS, shadcn/ui, Lucide React, Framer Motion / Motion
- **Routing & State**: React Router, TanStack Query, Axios
- **Forms & Validation**: React Hook Form, Zod
- **Data Visualization**: Recharts
- **Testing**: Vitest, React Testing Library, Playwright

## 5. Governance & Source of Truth
All permanent rules, state tracking, logs, API audits, architecture decisions, and handover records live under `AGENTS.md` and `docs/`.
