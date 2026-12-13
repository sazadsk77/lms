import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminContentLibraryPage } from '@/features/admin/AdminContentLibraryPage';
import { AdminDashboardPage } from '@/features/admin/AdminDashboardPage';
import { AdminEnrollmentsPage } from '@/features/admin/AdminEnrollmentsPage';
import { ClassesManagementPage } from '@/features/admin/academics/ClassesManagementPage';
import { SectionsManagementPage } from '@/features/admin/academics/SectionsManagementPage';
import { StudentManagementPage } from '@/features/admin/students/StudentManagementPage';
import { TeacherManagementPage } from '@/features/admin/teachers/TeacherManagementPage';
import { PortalShell } from '@/layouts/PortalShell';

function AdminFutureSection({ title }: { title: string }) {
  return (
    <section>
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Route architecture initialized. Feature implementation is scheduled for later phases.
      </p>
    </section>
  );
}

export default function AdminRoutes() {
  return (
    <Routes>
      <Route element={<PortalShell portalName="School Admin Portal" role="admin" />}>
        <Route path="dashboard" element={<AdminDashboardPage />} />
        <Route path="students" element={<StudentManagementPage />} />
        <Route path="teachers" element={<TeacherManagementPage />} />
        <Route path="classes" element={<ClassesManagementPage />} />
        <Route path="sections" element={<SectionsManagementPage />} />
        <Route path="content" element={<AdminContentLibraryPage />} />
        <Route path="enrollments" element={<AdminEnrollmentsPage />} />
        <Route path="timetable" element={<AdminFutureSection title="Timetable" />} />
        <Route path="*" element={<Navigate to="dashboard" replace />} />
      </Route>
    </Routes>
  );
}
