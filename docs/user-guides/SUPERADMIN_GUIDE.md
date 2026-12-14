# Superadmin User Guide — LMS v3

- **Portal URL**: `/superadmin/dashboard` (via unified `/login`)
- **Available Capabilities**:
  - **Dashboard**: View registered school count, content source groups (`get_content_groups`), school directory preview, and switch active school context.
  - **Schools Management (`/superadmin/schools`)**: Onboard a new school + School Admin account (confirmation required), inspect school details, edit school info, reset School Admin password, and toggle shared Superadmin content visibility.
  - **Master Library (`/superadmin/library`)**: Browse, create, rename, move (cycle-safe), and delete folders; add, edit, move, and delete URL-based videos (`draft` -> `Published` via MCQ); manage video MCQs and local preview; approve or reject School Admin folder deletion requests.
- **Limitations**: School deletion/suspension, binary video/document uploads, and Teacher/Parent portals are not supported by the current API.
- **Sign Out**: Use the top-right user menu (`Sign out`) to clear the memory-only JWT and all cached queries.
