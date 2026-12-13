import { Navigate, Route, Routes } from 'react-router-dom';
import { PortalShell } from '@/layouts/PortalShell';

function AdminSection({ title }: { title: string }) {
  return (
    <section>
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
        Route architecture initialized. Feature implementation is scheduled for later phases.
      </p>
    </section>
  );
}

export default function AdminRoutes() {
  return (
    <Routes>
      <Route element={<PortalShell portalName="School Admin Portal" role="admin" />}>
        <Route path="dashboard" element={<AdminSection title="School Admin Dashboard" />} />
        <Route path="students" element={<AdminSection title="Students" />} />
        <Route path="teachers" element={<AdminSection title="Teachers" />} />
        <Route path="classes" element={<AdminSection title="Classes" />} />
        <Route path="sections" element={<AdminSection title="Sections" />} />
        <Route path="content" element={<AdminSection title="Content Library" />} />
        <Route path="enrollments" element={<AdminSection title="Student Enrollments" />} />
        <Route path="timetable" element={<AdminSection title="Timetable" />} />
        <Route path="*" element={<Navigate to="dashboard" replace />} />
      </Route>
    </Routes>
  );
}
