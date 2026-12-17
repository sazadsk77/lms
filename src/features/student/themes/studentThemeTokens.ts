import type { StudentThemeId } from '@/features/student/themes/studentThemeResolver';

export interface StudentThemeTokens {
  id: StudentThemeId;
  name: string;
  classRangeLabel: string;
  tagline: string;
  prefersDarkFirst: boolean;
  pageBgClass: string;
  sidebarClass: string;
  sidebarBorderClass: string;
  sidebarBrandTextClass: string;
  sidebarNavItemClass: string;
  sidebarNavActiveClass: string;
  sidebarFooterClass: string;
  headerClass: string;
  bannerGradientClass: string;
  bannerBorderClass: string;
  bannerTitleClass: string;
  bannerSubtitleClass: string;
  cardRadiusClass: string;
  cardSurfaceClass: string;
  primaryButtonClass: string;
  touchTargetClass: string;
  headingScaleClass: string;
  badgeAccentClass: string;
  subjectPalette: readonly string[];
}

export const STUDENT_THEMES: Record<StudentThemeId, StudentThemeTokens> = {
  'little-explorers': {
    id: 'little-explorers',
    name: 'Little Explorers',
    classRangeLabel: 'Classes 1–2',
    tagline: 'Playful learning every day',
    prefersDarkFirst: false,
    pageBgClass: 'bg-[#FFF8F0] dark:bg-[#191424]',
    sidebarClass: 'bg-[#E85D75] text-white dark:bg-[#9D2E45]',
    sidebarBorderClass: 'border-white/20 dark:border-rose-900/60',
    sidebarBrandTextClass: 'text-white font-extrabold tracking-tight',
    sidebarNavItemClass: 'text-white/95 hover:bg-white/15 hover:text-white rounded-2xl',
    sidebarNavActiveClass: 'bg-[#FFD66B] text-slate-900 font-bold shadow-sm rounded-2xl',
    sidebarFooterClass: 'border-white/20 text-white/90',
    headerClass: 'bg-[#FFF8F0]/95 border-[#F5D6C6] dark:bg-[#211A30]/95 dark:border-violet-900/60',
    bannerGradientClass:
      'bg-gradient-to-r from-[#FFE5EA] via-[#FFF1DB] to-[#EFE8FF] dark:from-[#3D1D2C] dark:via-[#3B2A1E] dark:to-[#2B2245]',
    bannerBorderClass: 'border-[#F7C5B4] dark:border-violet-800/60',
    bannerTitleClass:
      'text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white',
    bannerSubtitleClass: 'text-sm sm:text-base text-slate-700 dark:text-slate-200',
    cardRadiusClass: 'rounded-3xl',
    cardSurfaceClass:
      'rounded-3xl border border-[#F3D8CC] bg-white shadow-sm dark:border-violet-900/50 dark:bg-[#231B33]',
    primaryButtonClass:
      'rounded-2xl bg-[#E85D75] text-white hover:bg-[#D44962] dark:bg-[#FF9F43] dark:text-slate-950 dark:hover:bg-[#FFB061]',
    touchTargetClass: 'min-h-11 px-4 py-2.5 text-base',
    headingScaleClass: 'text-2xl sm:text-3xl font-extrabold',
    badgeAccentClass:
      'bg-[#FFD66B] text-slate-900 border-[#F2C14E] font-semibold dark:bg-[#FFD66B] dark:text-slate-950',
    subjectPalette: [
      'from-[#E85D75] to-[#FF9F43]',
      'from-[#FF9F43] to-[#FFD66B]',
      'from-[#9B7EDE] to-[#E85D75]',
      'from-[#9B7EDE] to-[#7B61FF]',
    ],
  },
  'curiosity-club': {
    id: 'curiosity-club',
    name: 'Curiosity Club',
    classRangeLabel: 'Classes 3–4',
    tagline: 'Explore ideas and build skills',
    prefersDarkFirst: false,
    pageBgClass: 'bg-[#F0FAFA] dark:bg-[#0D1B1E]',
    sidebarClass: 'bg-[#087F8C] text-white dark:bg-[#065A64]',
    sidebarBorderClass: 'border-white/20 dark:border-teal-900/60',
    sidebarBrandTextClass: 'text-white font-bold tracking-tight',
    sidebarNavItemClass: 'text-teal-50 hover:bg-white/15 hover:text-white rounded-xl',
    sidebarNavActiveClass: 'bg-[#FFB86B] text-slate-900 font-semibold shadow-sm rounded-xl',
    sidebarFooterClass: 'border-white/20 text-teal-50',
    headerClass: 'bg-[#F0FAFA]/95 border-[#CDEAE8] dark:bg-[#112428]/95 dark:border-teal-900/60',
    bannerGradientClass:
      'bg-gradient-to-r from-[#DDF4F3] via-[#FFF0E6] to-[#E4F6F4] dark:from-[#103237] dark:via-[#36201D] dark:to-[#123135]',
    bannerBorderClass: 'border-[#B6E2DF] dark:border-teal-800/60',
    bannerTitleClass:
      'text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white',
    bannerSubtitleClass: 'text-sm sm:text-base text-slate-700 dark:text-slate-200',
    cardRadiusClass: 'rounded-2xl',
    cardSurfaceClass:
      'rounded-2xl border border-[#CDEAE8] bg-white shadow-sm dark:border-teal-900/50 dark:bg-[#122529]',
    primaryButtonClass:
      'rounded-xl bg-[#087F8C] text-white hover:bg-[#066772] dark:bg-[#80CBC4] dark:text-slate-950 dark:hover:bg-[#9AD8D2]',
    touchTargetClass: 'min-h-10 px-4 py-2 text-sm',
    headingScaleClass: 'text-2xl font-bold',
    badgeAccentClass:
      'bg-[#FFE8D1] text-[#8C3D10] border-[#FFB86B] font-semibold dark:bg-[#2B2018] dark:text-[#FFB86B] dark:border-[#9A5B25]',
    subjectPalette: [
      'from-[#087F8C] to-[#80CBC4]',
      'from-[#FF7867] to-[#FFB86B]',
      'from-[#087F8C] to-[#26A69A]',
      'from-[#FF7867] to-[#E85D75]',
    ],
  },
  'discovery-hub': {
    id: 'discovery-hub',
    name: 'Discovery Hub',
    classRangeLabel: 'Classes 5–6',
    tagline: 'Structured study & steady growth',
    prefersDarkFirst: false,
    pageBgClass: 'bg-[#F4FAF6] dark:bg-[#0B1812]',
    sidebarClass: 'bg-[#146C43] text-white dark:bg-[#0E4D30]',
    sidebarBorderClass: 'border-white/15 dark:border-emerald-900/60',
    sidebarBrandTextClass: 'text-white font-bold tracking-tight',
    sidebarNavItemClass: 'text-emerald-50 hover:bg-white/15 hover:text-white rounded-xl',
    sidebarNavActiveClass: 'bg-[#F5C451] text-slate-900 font-semibold shadow-sm rounded-xl',
    sidebarFooterClass: 'border-white/15 text-emerald-100',
    headerClass: 'bg-[#F4FAF6]/95 border-[#CDE6D6] dark:bg-[#102219]/95 dark:border-emerald-900/60',
    bannerGradientClass:
      'bg-gradient-to-r from-[#E2F5EA] via-[#FDF5DC] to-[#E6F1FC] dark:from-[#123021] dark:via-[#2C2612] dark:to-[#13283E]',
    bannerBorderClass: 'border-[#BFE3CD] dark:border-emerald-800/60',
    bannerTitleClass: 'text-2xl font-bold tracking-tight text-slate-900 dark:text-white',
    bannerSubtitleClass: 'text-sm text-slate-700 dark:text-slate-200',
    cardRadiusClass: 'rounded-2xl',
    cardSurfaceClass:
      'rounded-2xl border border-[#D4E9DC] bg-white shadow-sm dark:border-emerald-900/50 dark:bg-[#10231A]',
    primaryButtonClass:
      'rounded-xl bg-[#146C43] text-white hover:bg-[#105736] dark:bg-[#36B37E] dark:text-slate-950 dark:hover:bg-[#52C693]',
    touchTargetClass: 'min-h-10 px-4 py-2 text-sm',
    headingScaleClass: 'text-2xl font-bold',
    badgeAccentClass:
      'bg-[#E6F1FC] text-[#1D4E89] border-[#B6D4F5] font-semibold dark:bg-[#162942] dark:text-[#93C5FD] dark:border-[#2B4C7E]',
    subjectPalette: [
      'from-[#146C43] to-[#36B37E]',
      'from-[#5B9FE8] to-[#3B82F6]',
      'from-[#F5C451] to-[#E5A922]',
      'from-[#36B37E] to-[#5B9FE8]',
    ],
  },
  'knowledge-studio': {
    id: 'knowledge-studio',
    name: 'Knowledge Studio',
    classRangeLabel: 'Classes 7–8',
    tagline: 'Focused subjects & deeper concepts',
    prefersDarkFirst: false,
    pageBgClass: 'bg-[#F3F6FF] dark:bg-[#0A1022]',
    sidebarClass:
      'bg-gradient-to-b from-[#243B80] to-[#3E47A8] text-white dark:from-[#1A2B5E] dark:to-[#2C3482]',
    sidebarBorderClass: 'border-white/15 dark:border-indigo-900/60',
    sidebarBrandTextClass: 'text-white font-semibold tracking-tight',
    sidebarNavItemClass: 'text-indigo-100 hover:bg-white/15 hover:text-white rounded-xl',
    sidebarNavActiveClass: 'bg-[#FFAB70] text-slate-950 font-semibold shadow-sm rounded-xl',
    sidebarFooterClass: 'border-white/15 text-indigo-100',
    headerClass: 'bg-[#F3F6FF]/95 border-[#D6E0FA] dark:bg-[#0F1730]/95 dark:border-indigo-900/60',
    bannerGradientClass:
      'bg-gradient-to-r from-[#E4ECFF] via-[#EBEEFF] to-[#FFF0E5] dark:from-[#15224A] dark:via-[#1F2352] dark:to-[#332118]',
    bannerBorderClass: 'border-[#C9D6F8] dark:border-indigo-800/60',
    bannerTitleClass: 'text-2xl font-bold tracking-tight text-slate-900 dark:text-white',
    bannerSubtitleClass: 'text-sm text-slate-700 dark:text-slate-200',
    cardRadiusClass: 'rounded-xl',
    cardSurfaceClass:
      'rounded-xl border border-[#DCE4FA] bg-white shadow-sm dark:border-indigo-900/50 dark:bg-[#101933]',
    primaryButtonClass:
      'rounded-xl bg-[#243B80] text-white hover:bg-[#1B2D63] dark:bg-[#729CF5] dark:text-slate-950 dark:hover:bg-[#8FB1F8]',
    touchTargetClass: 'min-h-9 px-3.5 py-2 text-sm',
    headingScaleClass: 'text-xl sm:text-2xl font-bold',
    badgeAccentClass:
      'bg-[#FFF0E5] text-[#8A3B12] border-[#FFAB70] font-medium dark:bg-[#2F1E16] dark:text-[#FFAB70] dark:border-[#7A4426]',
    subjectPalette: [
      'from-[#243B80] to-[#535ACF]',
      'from-[#535ACF] to-[#729CF5]',
      'from-[#FFAB70] to-[#F97316]',
      'from-[#243B80] to-[#729CF5]',
    ],
  },
  'academic-pro': {
    id: 'academic-pro',
    name: 'Academic Pro',
    classRangeLabel: 'Classes 9–10',
    tagline: 'Focused senior academic workspace',
    prefersDarkFirst: true,
    pageBgClass: 'bg-[#F5F7FB] dark:bg-[#0B1120]',
    sidebarClass: 'bg-[#101828] text-[#E2E8F0] dark:bg-[#0B1120]',
    sidebarBorderClass: 'border-slate-800',
    sidebarBrandTextClass: 'text-white font-semibold tracking-tight',
    sidebarNavItemClass: 'text-slate-300 hover:bg-white/10 hover:text-white rounded-xl',
    sidebarNavActiveClass: 'bg-[#8B7CF6] text-white font-semibold shadow-sm rounded-xl',
    sidebarFooterClass: 'border-slate-800 text-slate-300',
    headerClass: 'bg-white/95 border-[#E2E8F0] dark:bg-[#151E2E]/95 dark:border-slate-700',
    bannerGradientClass:
      'bg-gradient-to-r from-[#EEF2FF] via-[#F1F5F9] to-[#E0E7FF] dark:from-[#101828] dark:via-[#1E293B] dark:to-[#272252]',
    bannerBorderClass: 'border-[#CBD5E1] dark:border-slate-700',
    bannerTitleClass:
      'text-xl sm:text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]',
    bannerSubtitleClass: 'text-sm text-[#475569] dark:text-[#CBD5E1]',
    cardRadiusClass: 'rounded-xl',
    cardSurfaceClass:
      'rounded-xl border border-[#E2E8F0] bg-white shadow-sm dark:border-[#334155] dark:bg-[#151E2E]',
    primaryButtonClass:
      'rounded-xl bg-[#101828] text-white hover:bg-[#1E293B] dark:bg-[#4F46E5] dark:text-white dark:hover:bg-[#4338CA]',
    touchTargetClass: 'min-h-9 px-3.5 py-2 text-sm',
    headingScaleClass: 'text-xl sm:text-2xl font-semibold',
    badgeAccentClass:
      'bg-[#EEF2FF] text-[#3730A3] border-[#C7D2FE] font-medium dark:bg-[#26204A] dark:text-[#C4B5FD] dark:border-[#4C3F91]',
    subjectPalette: [
      'from-[#101828] to-[#1E293B]',
      'from-[#8B7CF6] to-[#60A5FA]',
      'from-[#1E293B] to-[#8B7CF6]',
      'from-[#334155] to-[#60A5FA]',
    ],
  },
  neutral: {
    id: 'neutral',
    name: 'Student Workspace',
    classRangeLabel: 'Student Portal',
    tagline: 'Clean, accessible learning workspace',
    prefersDarkFirst: false,
    pageBgClass: 'bg-background',
    sidebarClass: 'bg-surface text-foreground border-r border-border',
    sidebarBorderClass: 'border-border',
    sidebarBrandTextClass: 'text-foreground font-semibold',
    sidebarNavItemClass:
      'text-muted-foreground hover:bg-surface-muted hover:text-foreground rounded-lg',
    sidebarNavActiveClass: 'bg-primary text-primary-foreground rounded-lg',
    sidebarFooterClass: 'border-border text-muted-foreground',
    headerClass: 'bg-surface border-border',
    bannerGradientClass:
      'bg-gradient-to-r from-indigo-50 via-slate-50 to-sky-50 dark:from-indigo-950/50 dark:via-slate-900 dark:to-slate-900',
    bannerBorderClass: 'border-border',
    bannerTitleClass: 'text-2xl font-bold tracking-tight text-foreground',
    bannerSubtitleClass: 'text-sm text-muted-foreground',
    cardRadiusClass: 'rounded-xl',
    cardSurfaceClass: 'rounded-xl border border-border bg-surface shadow-sm',
    primaryButtonClass: 'rounded-lg bg-primary text-primary-foreground hover:bg-primary-hover',
    touchTargetClass: 'min-h-9 px-3.5 py-2 text-sm',
    headingScaleClass: 'text-2xl font-bold',
    badgeAccentClass: 'bg-surface-muted text-foreground border-border',
    subjectPalette: ['from-indigo-600 to-blue-600', 'from-slate-600 to-indigo-600'],
  },
};
