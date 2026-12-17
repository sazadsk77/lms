import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '@/app/router/ProtectedRoute';
import { LoadingFallback } from '@/components/shared/LoadingFallback';
import { LoginPage } from '@/features/auth/LoginPage';
import { NotFoundPage } from '@/features/auth/NotFoundPage';
import { UnauthorizedPage } from '@/features/auth/UnauthorizedPage';
import { UnsupportedRolePage } from '@/features/auth/UnsupportedRolePage';

const SuperadminRoutes = lazy(() => import('@/features/superadmin/SuperadminRoutes'));
const AdminRoutes = lazy(() => import('@/features/admin/AdminRoutes'));
const TeacherRoutes = lazy(() => import('@/features/teacher/TeacherRoutes'));
const StudentRoutes = lazy(() => import('@/features/student/StudentRoutes'));
const DesignSystemShowcase = import.meta.env.DEV
  ? lazy(() => import('@/features/dev/DesignSystemShowcase'))
  : null;

export function AppRoutes() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />
        <Route path="/unsupported-role" element={<UnsupportedRolePage />} />

        {DesignSystemShowcase ? (
          <Route path="/dev/design-system" element={<DesignSystemShowcase />} />
        ) : null}

        <Route element={<ProtectedRoute allowedRoles={['Superadmin']} />}>
          <Route path="/superadmin/*" element={<SuperadminRoutes />} />
        </Route>

        <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
          <Route path="/admin/*" element={<AdminRoutes />} />
        </Route>

        <Route element={<ProtectedRoute allowedRoles={['teacher']} />}>
          <Route path="/teacher/*" element={<TeacherRoutes />} />
        </Route>

        <Route element={<ProtectedRoute allowedRoles={['student']} />}>
          <Route path="/student/*" element={<StudentRoutes />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
