# Student Adaptive Class-Based Theme System (`STUDENT-UI-001`)

> **Status**: Implemented & locally verified (`2026-12-16`). Production build updated; live backend verification remains `BLOCKED` pending non-production staging credentials.

---

## 1. Architecture Overview
- **`src/features/student/themes/studentThemeResolver.ts`**:
  - Parses academic class levels (`1`–`10`) from `identity.className` (`Class 1`, `Grade 2`, `Std 3`, `Standard IV`, `5th`, `6`, `Class VII - B`, `8th Grade`, `Class IX`, `10`, etc.).
  - Never assumes database `class_id` equals the academic class number.
  - Falls back safely to `'neutral'` (`Student Workspace`) when the class level is missing, ambiguous, out of range (`<1` or `>10`), or malformed.
- **`src/features/student/themes/studentThemeTokens.ts`**:
  - Defines semantic Tailwind CSS token sets (`STUDENT_THEMES`) for all five class bands plus `neutral`, with light and dark theme compatibility, contrast-safe text/surface pairings, corner radii, touch target sizes, and subject card palettes.
- **`src/features/student/themes/StudentThemeProvider.tsx`**:
  - Wraps `StudentRoutes` only (zero theme leakage to Login, Admin, or Superadmin portals), recalculates automatically when `identity?.className` changes, and resets cleanly on logout.
- **`src/features/student/themes/StudentIllustrations.tsx`**:
  - Lightweight, original inline SVG hero illustrations (`StudentHeroIllustration`) per theme and deterministic subject glyphs (`SubjectIconGlyph`).
- **Reusable Layout & Presentation Components**:
  - `StudentDashboardLayout.tsx`: Adaptive Student Portal sidebar, mobile drawer (`Motion` with `useReducedMotion`), header, breadcrumbs, `ThemeToggle`, and user menu.
  - `StudentWelcomeBanner.tsx`: Hero banner displaying real student identity (`name`, `admId`, `schoolName`, `className`, `sectionName`), active theme badge, and `StudentHeroIllustration`.
  - `StudentSubjectCard.tsx` & `StudentChapterCard.tsx`: Subject and chapter cards passing verified folder name metadata via route state while preserving `StudentFolderPage` API breadcrumb resolution.

---

## 2. Class-to-Theme Mapping

| Academic Class | Theme ID | Display Name | Visual Highlights |
| :--- | :--- | :--- | :--- |
| Classes 1–2 | `little-explorers` | **Little Explorers** | Red, orange, yellow & violet palette; large typography & `min-h-11` touch targets; rounded `rounded-3xl` cards; playful storybook/sun SVG |
| Classes 3–4 | `curiosity-club` | **Curiosity Club** | Red, red-orange, teal & sky palette; teal-ocean sidebar with energetic orange active states; science/globe SVG |
| Classes 5–6 | `discovery-hub` | **Discovery Hub** | Green, yellow & blue palette; deep-green (`#14532D`) sidebar with sunlit yellow active pill; mountain/book SVG |
| Classes 7–8 | `knowledge-studio` | **Knowledge Studio** | Blue, ultramarine & orange palette; blue-ultramarine gradient sidebar; structured `rounded-xl` academic cards; atom/studio SVG |
| Classes 9–10 | `academic-pro` | **Academic Pro** | Deep navy, purple, black & royal blue palette; dark-first banner & sleek navy-violet sidebar with light/dark mode support |
| Unknown / Invalid | `neutral` | **Student Workspace** | Neutral indigo/slate LMS v3 fallback |

---

## 3. API & Security Guardrails
- Frontend enhancement only: uses exclusively existing documented endpoints (`POST /api/auth/login.php`, `GET /api/auth/me.php`, `GET /index.php?action=student_login`, `GET /ac.php`, `GET /index.php?action=get_tree`, `GET /mcqs.php`, `GET /timetable.php`).
- Zero fabricated progress bars, completed lesson counts, fake notifications, or unsupported modules.
- Preserves BUG-001 (`ef0e756`), Subject Audit (`15e81e6`), and BUG-002 (`d778f8d`) access validation & fail-closed published-only video guards.

---

## 4. Screenshots & Safe Preview
- Captured automated desktop (`1440x900`) and mobile (`360x800`) screenshots in `docs/screenshots/student-themes/`:
  - `little-explorers-{desktop,mobile}.png`
  - `curiosity-club-{desktop,mobile}.png`
  - `discovery-hub-{desktop,mobile}.png`
  - `knowledge-studio-{desktop,mobile}.png`
  - `academic-pro-{desktop,mobile}.png`
- To preview locally: run `npm run preview -- --host 127.0.0.1 --port 4173` and sign in with an authorized student account whose `class_name` belongs to the target class band.

---

## 5. `STUDENT-UI-002` Visual Refinement & Copy Cleanup (`2026-12-16`)
- **Refined Palettes**:
  - `little-explorers`: `#E85D75` / `#FF9F43` / `#FFD66B` / `#9B7EDE` on `#FFF8F0`
  - `curiosity-club`: `#087F8C` / `#FF7867` / `#FFB86B` / `#80CBC4` on `#F0FAFA`
  - `discovery-hub`: `#146C43` / `#36B37E` / `#F5C451` / `#5B9FE8` on `#F4FAF6`
  - `knowledge-studio`: `#243B80` / `#535ACF` / `#729CF5` / `#FFAB70` on `#F3F6FF`
  - `academic-pro`: `#101828` / `#1E293B` / `#8B7CF6` / `#60A5FA` / `#E2E8F0`
- **Fast Refresh Fix**: Moved `StudentThemeContext` and `useStudentTheme` to `src/features/student/themes/studentThemeContext.ts`.
- **Interface Cleanup**: Removed `Role: student`, `Read-only ...`, `Subject View`, `Published` / `Video URL` badges on student video cards (`hideStatusBadge`), internal `Student ID` clutter, and repetitive `Assigned Class` badges. Standardized `My Subjects` and `Video Lessons` headings, redesigned `StudentProfilePage`, and replaced repeated `Empty slot` cells in unassigned student timetables with one friendly `No Classes Scheduled Yet` empty state.
- **Screenshots**: Updated 20 screenshots (`*-desktop.png`, `*-learning-desktop.png`, `*-profile-desktop.png`, `*-mobile.png`) in `docs/screenshots/student-themes/`.

---

## 6. `UI-THEME-003` Light & Dark Mode Compatibility (`2026-12-17`)
- Fixed Tailwind v4 `dark:` variant selector (`@custom-variant dark`) so all 5 Student class themes and `neutral` fallback respond immediately to `ThemeToggle` (`light` / `dark` / `system`) without following OS mismatches.
- Updated `academic-pro` in `studentThemeTokens.ts` with a dedicated Light banner (`#EEF2FF`/`#F1F5F9`/`#E0E7FF` + `#0F172A` text) and Dark banner (`#101828`/`#1E293B`/`#272252` + `#F8FAFC` text), removing hardcoded `text-white` overrides in `StudentWelcomeBanner.tsx` and `StudentProfilePage.tsx`.
- Captured Light & Dark screenshots for all 5 themes + neutral fallback in `docs/screenshots/ui-theme-003/`.

---

## 6. `UI-THEME-003` Additional Student Interface Cleanup (`2026-12-17`)
- Theme display names (`Little Explorers`, `Curiosity Club`, `Discovery Hub`, `Knowledge Studio`, `Academic Pro`) and class-range subtitles (`Classes 5–6`, etc.) are now strictly internal identifiers and are no longer rendered in the Student Portal UI (`StudentDashboardLayout`, `StudentWelcomeBanner`, `StudentProfilePage`).
- The Student Portal sidebar consistently displays `Student Portal` while preserving all five adaptive class-based palettes, illustrations, Light/Dark mode compatibility, and actual student class/section badges.
- Internal folder IDs (`Folder #<id>`) are no longer exposed to students: `StudentFolderPage` falls back to `Lesson Folder` when a folder title is unavailable, and `StudentVideoLearningPage` displays `Back to Lessons` while preserving parent-folder navigation.
