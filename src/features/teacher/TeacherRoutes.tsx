import { Navigate, Route, Routes } from 'react-router-dom';
import { TeacherPortalLayout } from '@/features/teacher/components/TeacherPortalLayout';
import { TeacherClassDetailsPage } from '@/features/teacher/pages/TeacherClassDetailsPage';
import { TeacherClassesPage } from '@/features/teacher/pages/TeacherClassesPage';
import { TeacherContentPage } from '@/features/teacher/pages/TeacherContentPage';
import { TeacherDashboardPage } from '@/features/teacher/pages/TeacherDashboardPage';
import { TeacherProfilePage } from '@/features/teacher/pages/TeacherProfilePage';
import { TeacherStudentsUnavailablePage } from '@/features/teacher/pages/TeacherStudentsUnavailablePage';
import { TeacherTimetablePage } from '@/features/teacher/pages/TeacherTimetablePage';

export default function TeacherRoutes() {
  return (
    <TeacherPortalLayout>
      <Routes>
        <Route path="/dashboard" element={<TeacherDashboardPage />} />
        <Route path="/classes" element={<TeacherClassesPage />} />
        <Route path="/classes/:classId" element={<TeacherClassDetailsPage />} />
        <Route path="/students" element={<TeacherStudentsUnavailablePage />} />
        <Route path="/timetable" element={<TeacherTimetablePage />} />
        <Route path="/content" element={<TeacherContentPage />} />
        <Route path="/profile" element={<TeacherProfilePage />} />
        <Route path="*" element={<Navigate to="/teacher/dashboard" replace />} />
      </Routes>
    </TeacherPortalLayout>
  );
}
