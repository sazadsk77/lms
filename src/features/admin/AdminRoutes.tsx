import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminContentLibraryPage } from '@/features/admin/AdminContentLibraryPage';
import { AdminDashboardPage } from '@/features/admin/AdminDashboardPage';
import { AdminEnrollmentsPage } from '@/features/admin/AdminEnrollmentsPage';
import { AdminTimetablePage } from '@/features/admin/AdminTimetablePage';
import { ClassesManagementPage } from '@/features/admin/academics/ClassesManagementPage';
import { SectionsManagementPage } from '@/features/admin/academics/SectionsManagementPage';
import { SubjectsPage } from '@/features/admin/academics/SubjectsPage';
import { StudentManagementPage } from '@/features/admin/students/StudentManagementPage';
import { TeacherManagementPage } from '@/features/admin/teachers/TeacherManagementPage';
import { PortalShell } from '@/layouts/PortalShell';

export default function AdminRoutes() {
  return (
    <Routes>
      <Route element={<PortalShell portalName="School Admin Portal" role="admin" />}>
        <Route path="dashboard" element={<AdminDashboardPage />} />
        <Route path="students" element={<StudentManagementPage />} />
        <Route path="teachers" element={<TeacherManagementPage />} />
        <Route path="classes" element={<ClassesManagementPage />} />
        <Route path="sections" element={<SectionsManagementPage />} />
        <Route path="subjects" element={<SubjectsPage />} />
        <Route path="content" element={<AdminContentLibraryPage />} />
        <Route path="enrollments" element={<AdminEnrollmentsPage />} />
        <Route path="timetable" element={<AdminTimetablePage />} />
        <Route path="*" element={<Navigate to="dashboard" replace />} />
      </Route>
    </Routes>
  );
}
