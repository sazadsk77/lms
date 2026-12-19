import { Building2, ChevronLeft, ChevronRight, LogOut, Menu, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useMemo, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { getOperationalNavItems } from '@/app/config/navigation';
import { useAuth } from '@/app/providers/AuthContext';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { Avatar } from '@/components/ui/DataDisplay';
import { DropdownMenu, DropdownMenuItem } from '@/components/ui/DropdownMenu';
import { cn } from '@/utils/cn';

const PAGE_TITLES: readonly [string, string][] = [
  ['/admin/dashboard', 'Dashboard'],
  ['/admin/students', 'Students'],
  ['/admin/teachers', 'Teachers'],
  ['/admin/classes', 'Classes'],
  ['/admin/content', 'Content Library'],
  ['/admin/enrollments', 'Enrollments'],
  ['/admin/timetable', 'Timetable'],
];

export function AdminPortalLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const prefersReducedMotion = useReducedMotion();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();

  const resolvedName = user?.name ?? user?.username ?? 'Administrator';
  const schoolName =
    user?.raw && typeof user.raw.school_name === 'string' && user.raw.school_name.trim().length > 0
      ? user.raw.school_name.trim()
      : 'School Workspace';

  const navItems = getOperationalNavItems('admin');

  const pageTitle = useMemo(() => {
    const matched = PAGE_TITLES.find(([prefix]) => location.pathname.startsWith(prefix));
    return matched ? matched[1] : 'Dashboard';
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const renderNavLinks = (isCollapsed: boolean) => (
    <nav aria-label="School Admin navigation" className="flex flex-col gap-1 p-3">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.id}
            to={item.to}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80',
                isActive
                  ? 'bg-[var(--admin-sidebar-active)] text-white shadow-sm'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white',
                isCollapsed && 'justify-center px-2',
              )
            }
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!isCollapsed ? <span className="truncate">{item.label}</span> : null}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div data-admin-portal="true" className="flex min-h-screen bg-background text-foreground">
      {/* Desktop Navy/Indigo Sidebar */}
      <aside
        aria-label="School Admin sidebar"
        className={cn(
          'hidden shrink-0 flex-col border-r border-slate-800/70 bg-[var(--admin-sidebar)] text-slate-100 transition-[width] duration-200 md:flex',
          collapsed ? 'w-[72px]' : 'w-64',
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
          {!collapsed ? (
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--admin-sidebar-active)] text-white shadow-sm">
                <Building2 className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="truncate text-sm font-semibold tracking-tight text-white">
                {schoolName}
              </span>
            </div>
          ) : (
            <span className="mx-auto inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--admin-sidebar-active)] text-white shadow-sm">
              <Building2 className="h-4 w-4" aria-hidden="true" />
            </span>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden h-7 w-7 cursor-pointer items-center justify-center rounded-md text-slate-300 transition-colors hover:bg-white/10 hover:text-white md:inline-flex"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">{renderNavLinks(collapsed)}</div>

        <div className="border-t border-white/10 p-3">
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Sign out"
            className={cn(
              'flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80',
              collapsed && 'justify-center px-2',
            )}
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!collapsed ? <span>Sign Out</span> : null}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen ? (
          <div className="fixed inset-0 z-50 flex md:hidden">
            <motion.div
              aria-hidden="true"
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-950/60"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              aria-label="Mobile navigation"
              initial={prefersReducedMotion ? { x: 0 } : { x: -260 }}
              animate={{ x: 0 }}
              exit={prefersReducedMotion ? { x: 0 } : { x: -260 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
              className="relative z-10 flex w-64 flex-col bg-[var(--admin-sidebar)] text-slate-100 shadow-xl"
            >
              <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--admin-sidebar-active)] text-white">
                    <Building2 className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="truncate text-sm font-semibold text-white">{schoolName}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-slate-300 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto">{renderNavLinks(false)}</div>
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-3 border-b border-border bg-surface/95 px-4 py-2 backdrop-blur sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-border bg-surface text-foreground hover:bg-surface-muted md:hidden"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
            <h1 className="truncate text-base font-semibold tracking-tight text-foreground sm:text-lg">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle />

            <DropdownMenu
              align="right"
              trigger={
                <span
                  aria-label="Open user menu"
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-border bg-surface py-1 pr-2.5 pl-1 text-xs font-medium text-foreground transition-colors hover:bg-surface-muted"
                >
                  <Avatar name={resolvedName} size="sm" />
                  <span className="hidden max-w-[140px] truncate sm:inline">{resolvedName}</span>
                </span>
              }
            >
              <DropdownMenuItem
                destructive
                icon={<LogOut className="h-4 w-4" aria-hidden="true" />}
                onClick={handleLogout}
              >
                Sign out
              </DropdownMenuItem>
            </DropdownMenu>
          </div>
        </header>

        <main id="main-content" className="min-w-0 flex-1 p-4 sm:p-6">
          <div className="mx-auto w-full max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
