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
      implemented: false,
    },
    {
      id: 'superadmin-schools',
      label: 'Schools',
      to: '/superadmin/schools',
      icon: Building2,
      implemented: false,
    },
    {
      id: 'superadmin-library',
      label: 'Master Library',
      to: '/superadmin/library',
      icon: Library,
      implemented: false,
    },
  ],
  admin: [
    {
      id: 'admin-dashboard',
      label: 'Dashboard',
      to: '/admin/dashboard',
      icon: LayoutDashboard,
      implemented: false,
    },
    {
      id: 'admin-students',
      label: 'Students',
      to: '/admin/students',
      icon: GraduationCap,
      implemented: false,
    },
    {
      id: 'admin-teachers',
      label: 'Teachers',
      to: '/admin/teachers',
      icon: Users,
      implemented: false,
    },
    {
      id: 'admin-classes',
      label: 'Classes',
      to: '/admin/classes',
      icon: Layers,
      implemented: false,
    },
    {
      id: 'admin-sections',
      label: 'Sections',
      to: '/admin/sections',
      icon: FolderKanban,
      implemented: false,
    },
    {
      id: 'admin-content',
      label: 'Content Library',
      to: '/admin/content',
      icon: Library,
      implemented: false,
    },
    {
      id: 'admin-enrollments',
      label: 'Enrollments',
      to: '/admin/enrollments',
      icon: UserCheck,
      implemented: false,
    },
    {
      id: 'admin-timetable',
      label: 'Timetable',
      to: '/admin/timetable',
      icon: CalendarDays,
      implemented: false,
    },
  ],
  student: [
    {
      id: 'student-dashboard',
      label: 'Dashboard',
      to: '/student/dashboard',
      icon: LayoutDashboard,
      implemented: false,
    },
    {
      id: 'student-courses',
      label: 'My Courses',
      to: '/student/courses',
      icon: BookOpen,
      implemented: false,
    },
    {
      id: 'student-timetable',
      label: 'Timetable',
      to: '/student/timetable',
      icon: CalendarDays,
      implemented: false,
    },
    {
      id: 'student-profile',
      label: 'Profile',
      to: '/student/profile',
      icon: UserCircle,
      implemented: false,
    },
  ],
};

export function getOperationalNavItems(role: SupportedPortalRole): readonly PortalNavItem[] {
  return PORTAL_NAVIGATION[role].filter((item) => item.implemented);
}
