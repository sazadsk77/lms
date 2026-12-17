import {
  BookOpen,
  Building2,
  CalendarDays,
  FolderKanban,
  GraduationCap,
  Layers,
  LayoutDashboard,
  Library,
  UserCheck,
  UserCircle,
  Users,
  Video,
  type LucideIcon,
} from 'lucide-react';
import type { SupportedPortalRole } from '@/types/roles';

export interface PortalNavItem {
  id: string;
  label: string;
  to: string;
  icon: LucideIcon;
  implemented: boolean;
}

export const PORTAL_NAVIGATION: Record<SupportedPortalRole, readonly PortalNavItem[]> = {
  Superadmin: [
    {
      id: 'superadmin-dashboard',
      label: 'Dashboard',
      to: '/superadmin/dashboard',
      icon: LayoutDashboard,
      implemented: true,
    },
    {
      id: 'superadmin-schools',
      label: 'Schools',
      to: '/superadmin/schools',
      icon: Building2,
      implemented: true,
    },
    {
      id: 'superadmin-library',
      label: 'Master Library',
      to: '/superadmin/library',
      icon: Library,
      implemented: true,
    },
  ],
  admin: [
    {
      id: 'admin-dashboard',
      label: 'Dashboard',
      to: '/admin/dashboard',
      icon: LayoutDashboard,
      implemented: true,
    },
    {
      id: 'admin-students',
      label: 'Students',
      to: '/admin/students',
      icon: GraduationCap,
      implemented: true,
    },
    {
      id: 'admin-teachers',
      label: 'Teachers',
      to: '/admin/teachers',
      icon: Users,
      implemented: true,
    },
    {
      id: 'admin-classes',
      label: 'Classes',
      to: '/admin/classes',
      icon: Layers,
      implemented: true,
    },
    {
      id: 'admin-sections',
      label: 'Sections',
      to: '/admin/sections',
      icon: FolderKanban,
      implemented: true,
    },
    {
      id: 'admin-content',
      label: 'Content Library',
      to: '/admin/content',
      icon: Library,
      implemented: true,
    },
    {
      id: 'admin-enrollments',
      label: 'Enrollments',
      to: '/admin/enrollments',
      icon: UserCheck,
      implemented: true,
    },
    {
      id: 'admin-timetable',
      label: 'Timetable',
      to: '/admin/timetable',
      icon: CalendarDays,
      implemented: true,
    },
  ],
  teacher: [
    {
      id: 'teacher-dashboard',
      label: 'Dashboard',
      to: '/teacher/dashboard',
      icon: LayoutDashboard,
      implemented: true,
    },
    {
      id: 'teacher-classes',
      label: 'My Classes',
      to: '/teacher/classes',
      icon: Layers,
      implemented: true,
    },
    {
      id: 'teacher-timetable',
      label: 'My Timetable',
      to: '/teacher/timetable',
      icon: CalendarDays,
      implemented: true,
    },
    {
      id: 'teacher-content',
      label: 'My Content',
      to: '/teacher/content',
      icon: Video,
      implemented: true,
    },
    {
      id: 'teacher-profile',
      label: 'Profile',
      to: '/teacher/profile',
      icon: UserCircle,
      implemented: true,
    },
  ],
  student: [
    {
      id: 'student-dashboard',
      label: 'Dashboard',
      to: '/student/dashboard',
      icon: LayoutDashboard,
      implemented: true,
    },
    {
      id: 'student-courses',
      label: 'My Learning',
      to: '/student/learning',
      icon: BookOpen,
      implemented: true,
    },
    {
      id: 'student-timetable',
      label: 'Timetable',
      to: '/student/timetable',
      icon: CalendarDays,
      implemented: true,
    },
    {
      id: 'student-profile',
      label: 'Profile',
      to: '/student/profile',
      icon: UserCircle,
      implemented: true,
    },
  ],
};

export function getOperationalNavItems(role: SupportedPortalRole): readonly PortalNavItem[] {
  return PORTAL_NAVIGATION[role].filter((item) => item.implemented);
}
