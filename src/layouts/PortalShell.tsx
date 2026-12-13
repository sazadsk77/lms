import { Outlet } from 'react-router-dom';
import type { SupportedPortalRole } from '@/types/roles';

interface PortalShellProps {
  portalName: string;
  role: SupportedPortalRole;
}

/**
 * Minimal structural portal layout for Phase 02.
 * Establishes header, sidebar, and main content outlet boundaries.
 * Final visual design system will be implemented in Phase 03.
 */
export function PortalShell({ portalName, role }: PortalShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 md:flex-row dark:bg-slate-950 dark:text-slate-100">
      <aside
        aria-label={`${portalName} sidebar`}
        className="w-full border-b border-slate-200 bg-white p-4 md:w-64 md:border-r md:border-b-0 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="text-sm font-semibold">{portalName}</div>
        <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">Role: {role}</div>
      </aside>
      <div className="flex flex-1 flex-col">
        <header className="border-b border-slate-200 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
          <h1 className="text-base font-semibold">{portalName}</h1>
        </header>
        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
