# Design System Specification — LMS v3

> **Lifecycle Status**: **Phase 03 COMPLETED (`2026-12-13`)**. Design tokens, themes, core UI primitives, form system, typed `DataTable`, `PortalShell`, role navigation config, auth presentation, learning content components, and feedback states are implemented and verified.

---

## 1. Semantic Design Tokens (`src/styles/index.css` & `index.html`)
- **Light Theme (`:root`)**:
  - `--primary`: `#4F46E5` (`--primary-hover`: `#4338CA`, `--primary-foreground`: `#FFFFFF`)
  - `--background`: `#F8FAFC`, `--surface`: `#FFFFFF`, `--surface-muted`: `#F1F5F9`
  - `--foreground`: `#0F172A`, `--muted-foreground`: `#64748B`, `--border`: `#E2E8F0`
  - `--success`: `#10B981` (`--success-text`: `#047857`, `--success-bg`: `#ECFDF5` for WCAG AA text contrast)
  - `--warning`: `#F59E0B` (`--warning-text`: `#92400E`, `--warning-bg`: `#FFFBEB`)
  - `--destructive`: `#DC2626` (`--destructive-hover`: `#B91C1C`, `--destructive-bg`: `#FEF2F2`)
- **Dark Theme (`.dark`)**:
  - `--background`: `#0B1120`, `--surface`: `#111827`, `--surface-muted`: `#1E293B`
  - `--foreground`: `#F8FAFC`, `--muted-foreground`: `#94A3B8`, `--border`: `#1E293B`
  - `--primary`: `#6366F1` (`--primary-hover`: `#818CF8`), `--destructive`: `#EF4444`
- **Scale & Motion**: Radii (`--radius-sm`..`xl`), shadows (`--shadow-sm/md`), z-index layers (`--z-header: 30`..`--z-toast: 60`), durations (`150ms`/`220ms`), global `:focus-visible` ring, and `@media (prefers-reduced-motion: reduce)` override.
- **Zero-Flash Theme Initialization**: Pre-hydration inline script in `index.html` applies `.dark` before React mounts; `ThemeProvider` supports `'light' | 'dark' | 'system'` persisted to `localStorage` (`lms-v3-theme`).

## 2. Typography & Iconography
- `src/components/ui/Typography.tsx`: `PageTitle`, `SectionHeading`, `CardTitleText`, `BodyText`, `CaptionText` using `Inter` + high-quality system sans stack (no external font requests).
- Consistent `lucide-react` icons; `IconButton` requires `aria-label` at the TypeScript type level.

## 3. Component Inventory
- **Core UI (`src/components/ui/`)**:
  - `Button.tsx`: `Button` (`primary | secondary | outline | ghost | destructive`, `sm | md | lg`, `isLoading`), `IconButton`
  - `Input.tsx`: `Input`, `PasswordInput` (show/hide toggle with `aria-pressed`), `Textarea`
  - `SelectionControls.tsx`: `Select`, `Checkbox`, `RadioGroup`, `Switch`
  - `DataDisplay.tsx`: `Badge`, `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`, `Avatar`, `Separator`
  - `Tooltip.tsx`: `Tooltip`
  - `Dialog.tsx`: `Dialog` (focus management, `Escape` close, `Motion` transition), `ConfirmationDialog`
  - `DropdownMenu.tsx`: `DropdownMenu`, `DropdownMenuItem`
  - `NavigationPrimitives.tsx`: `Tabs`, `TabsList`, `TabsTrigger`, `TabsContent`, `Breadcrumb`, `Pagination`
  - `Feedback.tsx`: `Skeleton`, `Spinner`, `Alert`, `ToastProvider`, `useToast`, `EmptyState`, `ErrorState`
  - `Form.tsx`: `FormField`, `FormLabel`, `FormDescription`, `FormError`, `RequiredFieldIndicator`, `FormSection`, `FormActions`
- **Shared & Layouts**:
  - `src/components/shared/DataTable.tsx`: Typed columns, skeletons, empty/error states, horizontal scroll, search, sorting, pagination, row selection, row actions
  - `src/components/shared/ApplicationStates.tsx`: Initial/background loading, empty, network failure, unauthorized, forbidden, session expired, unsupported role, not found, validation, server failure
  - `src/components/shared/ThemeToggle.tsx`
  - `src/layouts/PortalShell.tsx` & `src/app/config/navigation.ts`: Desktop collapsible sidebar, mobile `Motion` drawer, header with `Breadcrumb`, `ThemeToggle`, user menu foundation, and role navigation configs (`Superadmin`, `admin`, `student` — operational items gated by `implemented`)
  - `src/layouts/AuthLayout.tsx`, `src/features/auth/LoginPage.tsx`, `src/features/auth/RoleSelectionDialog.tsx`
- **Learning Presentation (`src/components/learning/`)**:
  - `CatalogComponents.tsx`: `FolderCard`, `FolderListItem`, `FolderBreadcrumb`, `VideoCard`, `VideoListItem`, `DraftStatusBadge`, `PublishedStatusBadge` (URL-based video only)
  - `AssessmentAndTimetable.tsx`: `MCQCard`, `QuizOption`, `TimetableCell`, `TimetableGrid`
- **Dev-Only Showcase**: `src/features/dev/DesignSystemShowcase.tsx` (`/dev/design-system`, gated by `import.meta.env.DEV` and excluded from production builds).

---

## 4. Adaptive Student Portal Theme System (`STUDENT-UI-001`, `2026-12-16`)
- Added scoped class-based Student Portal theming in `src/features/student/themes/` (`StudentThemeProvider`, `studentThemeResolver`, `studentThemeTokens`, `StudentIllustrations`, `StudentDashboardLayout`, `StudentWelcomeBanner`, `StudentSubjectCard`, `StudentChapterCard`).
- Five class bands (`Little Explorers` 1–2, `Curiosity Club` 3–4, `Discovery Hub` 5–6, `Knowledge Studio` 7–8, `Academic Pro` 9–10) plus fail-safe `neutral` (`Student Workspace`) fallback; Superadmin and School Admin portals remain unchanged.
- Full specification: `docs/STUDENT_THEME_SYSTEM.md`.

## 5. Student Portal Visual Refinement (`STUDENT-UI-002`, `2026-12-16`)
- Refined all 5 class palettes (`Little Explorers` `#E85D75`/`#FF9F43`/`#FFD66B`/`#9B7EDE`/`#FFF8F0`, `Curiosity Club` `#087F8C`/`#FF7867`/`#FFB86B`/`#80CBC4`/`#F0FAFA`, `Discovery Hub` `#146C43`/`#36B37E`/`#F5C451`/`#5B9FE8`/`#F4FAF6`, `Knowledge Studio` `#243B80`/`#535ACF`/`#729CF5`/`#FFAB70`/`#F3F6FF`, `Academic Pro` `#101828`/`#1E293B`/`#8B7CF6`/`#60A5FA`/`#E2E8F0`).
- Extracted `studentThemeContext.ts` to eliminate the React Fast Refresh warning in `StudentThemeProvider.tsx`.
- Simplified Student UI copy (removed internal role/ID/status/URL clutter), refined Bento cards, redesigned `StudentProfilePage`, and added a single friendly empty state for unassigned timetables.

## 6. Global Light & Dark Theme Unification (`UI-THEME-003`, `2026-12-17`)
- Added `@custom-variant dark (&:where(.dark, .dark *));` in `src/styles/index.css` so Tailwind v4 `dark:` utilities follow `.dark` on `<html>` consistently with `ThemeProvider`.
- Refined Light (`#F5F7FB` bg, `#FFFFFF` surface, `#0F172A`/`#475569`/`#64748B` text, `#E2E8F0` border) and Dark (`#0B1120` bg, `#151E2E` surface, `#1A2436` elevated/popover, `#0F172A` input, `#334155` border, `#818CF8` accent, `#4F46E5` primary button) semantic tokens.
- Full audit & WCAG contrast details: `docs/UI_THEME_003_REPORT.md`.

---

## `TEACHER-UI-001` — Scoped Teacher Portal Tokens & Navy Layout (`2026-12-17`)
- Added `[data-teacher-portal='true']` and `.dark [data-teacher-portal='true']` semantic color tokens in `src/styles/index.css` (`#F1F5F9` / `#FFFFFF` / `#172B4D` sidebar in Light; `#0B1120` / `#151E2E` / `#101827` sidebar in Dark; `#4F46E5` / `#818CF8` accents).
- Isolated Teacher Portal navigation inside `src/features/teacher/components/TeacherPortalLayout.tsx` so Superadmin, School Admin, and Student portals remain unaffected.

## 7. Print Stylesheet Support (`LMS-COMPLETION-AUDIT-001`, `2026-12-18`)
- Added `@media print` rules in `src/styles/index.css` hiding portal navigation (`aside`, `header`, `.no-print`) and forcing clean white-paper contrast for `AdminTimetablePage` timetable printing.
