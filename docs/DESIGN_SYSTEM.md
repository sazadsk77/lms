# Design System Specification — LMS v3

> **Lifecycle Status**: Design principles established in Phase 00. Concrete tokens, CSS variables, and shadcn/ui component inventory will be built in Phase 03.

## 1. Visual & UX Philosophy
- **Positioning**: Enterprise educational SaaS—clean, calm, high-contrast, structured, and purposeful. Not a generic marketing template.
- **Anti-Patterns**: Avoid gratuitous gradients, noisy glassmorphism, excessive animations, and decorative clutter that competes with academic content.

## 2. Core Foundations (To Be Implemented in Phase 03)
- **Typography**: Clean geometric/humanist sans-serif for UI (`Inter` or `Plus Jakarta Sans` + system fallbacks) and monospace for Admission IDs, codes, and programming resources. Clear scale hierarchy (`page-title`, `section-heading`, `card-title`, `body`, `caption`, `table-header`).
- **Color & Themes**:
  - Accessible **Light** and **Dark** themes via CSS variables and Tailwind semantic tokens (`background`, `surface`, `card`, `border`, `primary`, `secondary`, `muted`, `accent`, `destructive`, `success`, `warning`).
  - WCAG AA minimum contrast for all text, badges, form controls, and chart series.
- **Layout & Navigation**:
  - Responsive collapsible sidebar per portal with persistent desktop collapse state and drawer behavior on mobile.
  - Sticky top header with breadcrumbs, school-context indicator (where applicable), theme toggle, and user menu.
- **Standard Interactive Patterns**:
  - Enterprise data tables (sorting, search/filtering, pagination, row actions).
  - Dashboard KPI cards and Recharts visualizations with consistent tooltips and empty states.
  - Loading skeletons matching final layout geometry.
  - Clear empty states with contextual primary action.
  - Recoverable error states and non-blocking toast notifications.
  - Confirmation dialogs for destructive actions (delete, approve/reject deletion, promote/reassign).
  - Subtle Motion transitions respecting `prefers-reduced-motion`.
