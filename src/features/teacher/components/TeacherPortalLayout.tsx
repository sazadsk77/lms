import {
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  LogOut,
  Menu,
  UserCircle,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useState, type ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { getOperationalNavItems } from '@/app/config/navigation';
import { useAuth } from '@/app/providers/AuthContext';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { Avatar } from '@/components/ui/DataDisplay';
import { DropdownMenu, DropdownMenuItem } from '@/components/ui/DropdownMenu';
import { cn } from '@/utils/cn';

interface TeacherPortalLayoutProps {
  children: ReactNode;
}

export function TeacherPortalLayout({ children }: TeacherPortalLayoutProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const prefersReducedMotion = useReducedMotion();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const resolvedName = user?.name ?? user?.username ?? 'Teacher';
  const navItems = getOperationalNavItems('teacher');

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const renderNavLinks = (isCollapsed: boolean) => (
    <nav aria-label="Teacher Portal navigation" className="flex flex-col gap-1 p-3">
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
                  ? 'bg-[#4F46E5] text-white shadow-sm'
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
    <div data-teacher-portal="true" className="flex min-h-screen bg-background text-foreground">
      <aside
        aria-label="Teacher Portal sidebar"
        className={cn(
          'hidden shrink-0 flex-col border-r border-slate-800/60 bg-[var(--teacher-sidebar)] text-slate-100 transition-[width] duration-200 md:flex',
          collapsed ? 'w-[68px]' : 'w-64',
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
          {!collapsed ? (
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#4F46E5] text-white shadow-sm">
                <GraduationCap className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="truncate text-sm font-semibold tracking-tight text-white">
                Teacher Portal
              </span>
            </div>
          ) : null}
          <button
            type="button"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={() => setCollapsed((prev) => !prev)}
            className={cn(
              'inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80',
              collapsed && 'mx-auto',
            )}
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

      <AnimatePresence>
        {mobileOpen ? (
          <div className="fixed inset-0 z-50 flex md:hidden">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
            <motion.aside
              aria-label="Mobile Teacher Portal navigation"
              initial={prefersReducedMotion ? false : { x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
              className="relative z-10 flex w-64 flex-col bg-[var(--teacher-sidebar)] text-slate-100 shadow-xl"
            >
              <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#4F46E5] text-white">
                    <GraduationCap className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-semibold text-white">Teacher Portal</span>
                </div>
                <button
                  type="button"
                  aria-label="Close navigation menu"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto">{renderNavLinks(false)}</div>
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-surface/95 px-4 backdrop-blur-sm sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-foreground hover:bg-surface-muted md:hidden"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="truncate text-sm font-semibold text-foreground md:hidden">
              Teacher Portal
            </span>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <DropdownMenu
              trigger={
                <button
                  type="button"
                  aria-label="Open user menu"
                  className="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-surface-muted"
                >
                  <Avatar name={resolvedName} size="sm" />
                  <span className="hidden max-w-[160px] truncate sm:inline">{resolvedName}</span>
                </button>
              }
            >
              <div className="border-b border-border px-3 py-2 text-xs">
                <div className="font-semibold text-foreground">{resolvedName}</div>
              </div>
              <DropdownMenuItem onClick={() => navigate('/teacher/profile')}>
                <UserCircle className="h-4 w-4" aria-hidden="true" />
                Profile
              </DropdownMenuItem>
              <DropdownMenuItem destructive onClick={handleLogout}>
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sign Out
              </DropdownMenuItem>
            </DropdownMenu>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
