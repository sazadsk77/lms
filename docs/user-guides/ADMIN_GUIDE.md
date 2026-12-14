# School Admin User Guide — LMS v3

- **Portal URL**: `/admin/dashboard` (school-locked to your authenticated `school_id`)
- **Available Capabilities**:
  - **Dashboard**: View school identity, student/teacher/class/section counts, content sources, and pending deletion requests.
  - **Students (`/admin/students`) & Teachers (`/admin/teachers`)**: Onboard students (preserving leading-zero Admission IDs, linking existing or new parents), onboard teachers, reassign students, and execute confirmed single/selected/class promotions.
  - **Classes (`/admin/classes`) & Sections (`/admin/sections`)**: Create classes (with optional initial sections), create sections, and delete unused sections (occupied sections are rejected by backend).
  - **Content Library (`/admin/content`)**: Manage school-owned folders, URL-based videos, and MCQs (`draft` -> `Published`); Superadmin shared content is strictly read-only.
  - **Enrollments (`/admin/enrollments`)**: View students and folder enrollments; assign explicit folder access (`Student_access`).
  - **Timetable (`/admin/timetable`)**: Configure periods/day (`1–12`) and repeat mode (with change confirmation), check subject-specialized `available_teachers`, assign clash-free slots, switch Weekly Matrix / Daily View, and remove slots (`all_days` option).
- **Sign Out**: Always sign out via the user menu to clear your in-memory JWT and query caches.
