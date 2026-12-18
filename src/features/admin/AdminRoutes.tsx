import { Navigate, Route, Routes, useSearchParams } from 'react-router-dom';
import { AdminContentLibraryPage } from '@/features/admin/AdminContentLibraryPage';
import { AdminDashboardPage } from '@/features/admin/AdminDashboardPage';
import { AdminEnrollmentsPage } from '@/features/admin/AdminEnrollmentsPage';
import { AdminTimetablePage } from '@/features/admin/AdminTimetablePage';
import { ClassDetailsPage } from '@/features/admin/academics/ClassDetailsPage';
import { ClassesManagementPage } from '@/features/admin/academics/ClassesManagementPage';
import { SectionDetailsPage } from '@/features/admin/academics/SectionDetailsPage';
import { StudentManagementPage } from '@/features/admin/students/StudentManagementPage';
import { TeacherManagementPage } from '@/features/admin/teachers/TeacherManagementPage';
import { PortalShell } from '@/layouts/PortalShell';

function AdminSectionsRedirect() {
  const [searchParams] = useSearchParams();
  const classId = Number(searchParams.get('class_id') ?? '');
  const target =
    Number.isInteger(classId) && classId > 0 ? `/admin/classes/${classId}` : '/admin/classes';
  return <Navigate to={target} replace />;
}

export default function AdminRoutes() {
  return (
    <Routes>
      <Route element={<PortalShell portalName="School Admin Portal" role="admin" />}>
        <Route path="dashboard" element={<AdminDashboardPage />} />
        <Route path="students" element={<StudentManagementPage />} />
        <Route path="teachers" element={<TeacherManagementPage />} />
        <Route path="classes" element={<ClassesManagementPage />} />
        <Route path="classes/:classId" element={<ClassDetailsPage />} />
        <Route path="classes/:classId/sections/:sectionId" element={<SectionDetailsPage />} />
        <Route path="sections" element={<AdminSectionsRedirect />} />
        <Route path="content" element={<AdminContentLibraryPage />} />
        <Route path="enrollments" element={<AdminEnrollmentsPage />} />
        <Route path="timetable" element={<AdminTimetablePage />} />
        <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
      </Route>
    </Routes>
  );
}
