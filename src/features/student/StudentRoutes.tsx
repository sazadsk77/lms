import { Navigate, Route, Routes } from 'react-router-dom';
import { PortalShell } from '@/layouts/PortalShell';

function StudentSection({ title }: { title: string }) {
  return (
    <section>
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
        Route architecture initialized. Feature implementation is scheduled for later phases.
      </p>
    </section>
  );
}

export default function StudentRoutes() {
  return (
    <Routes>
      <Route element={<PortalShell portalName="Student Portal" role="student" />}>
        <Route path="dashboard" element={<StudentSection title="Student Dashboard" />} />
        <Route path="courses" element={<StudentSection title="Enrolled Courses" />} />
        <Route path="timetable" element={<StudentSection title="Personal Timetable" />} />
        <Route path="profile" element={<StudentSection title="Student Profile" />} />
        <Route path="*" element={<Navigate to="dashboard" replace />} />
      </Route>
    </Routes>
  );
}
