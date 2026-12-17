import { ChevronLeft, ChevronRight, LogOut, Menu, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useState, type ReactNode } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { getOperationalNavItems } from '@/app/config/navigation';
import { useAuth } from '@/app/providers/AuthContext';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { IconButton } from '@/components/ui/Button';
import { Avatar, Badge } from '@/components/ui/DataDisplay';
import { DropdownMenu, DropdownMenuItem } from '@/components/ui/DropdownMenu';
import { useStudentTheme } from '@/features/student/themes/studentThemeContext';
import { cn } from '@/utils/cn';

export function StudentDashboardLayout({ children }: { children?: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const prefersReducedMotion = useReducedMotion();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { theme } = useStudentTheme();

  const resolvedName = user?.name ?? user?.username ?? user?.admId ?? 'Student';
  const navItems = getOperationalNavItems('student');

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const renderNavLinks = (isCollapsed: boolean) => (
    <nav aria-label="Student navigation" className="flex flex-col gap-1.5 p-3">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.id}
            to={item.to}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80',
                theme.id === 'little-explorers' && 'min-h-11 text-base',
                isActive ? theme.sidebarNavActiveClass : theme.sidebarNavItemClass,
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
    <div className={cn('flex min-h-screen text-foreground transition-colors', theme.pageBgClass)}>
      <aside
        aria-label="Student sidebar"
        className={cn(
          'hidden shrink-0 flex-col border-r transition-[width] duration-200 md:flex',
          theme.sidebarClass,
          theme.sidebarBorderClass,
          collapsed ? 'w-16' : 'w-64',
        )}
      >
        <div
          className={cn(
            'flex h-14 items-center justify-between border-b px-3.5',
            theme.sidebarBorderClass,
          )}
        >
          {!collapsed ? (
            <div className="min-w-0">
              <span className={cn('block truncate text-sm', theme.sidebarBrandTextClass)}>
                {theme.name}
              </span>
              <span className="block truncate text-[11px] opacity-80">{theme.classRangeLabel}</span>
            </div>
          ) : null}
          <IconButton
            size="sm"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={() => setCollapsed((prev) => !prev)}
            className="text-current hover:bg-white/15"
            icon={
              collapsed ? (
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              )
            }
          />
        </div>
        <div className="flex-1 overflow-y-auto">{renderNavLinks(collapsed)}</div>
        {!collapsed ? (
          <div className={cn('border-t px-4 py-3 text-xs', theme.sidebarFooterClass)}>
            <div className="font-medium">{theme.classRangeLabel}</div>
          </div>
        ) : null}
      </aside>

      <AnimatePresence>
        {mobileOpen ? (
          <div className="fixed inset-0 z-50 flex md:hidden">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
              className="fixed inset-0 bg-slate-950/60"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
            <motion.aside
              aria-label="Mobile navigation"
              initial={prefersReducedMotion ? false : { x: '-100%' }}
              animate={{ x: 0 }}
              exit={prefersReducedMotion ? { x: 0 } : { x: '-100%' }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
              className={cn(
                'relative z-10 flex w-72 max-w-[85vw] flex-col border-r shadow-xl',
                theme.sidebarClass,
                theme.sidebarBorderClass,
              )}
            >
              <div
                className={cn(
                  'flex h-14 items-center justify-between border-b px-4',
                  theme.sidebarBorderClass,
                )}
              >
                <div className="min-w-0">
                  <span className={cn('block truncate text-sm', theme.sidebarBrandTextClass)}>
                    {theme.name}
                  </span>
                  <span className="block truncate text-[11px] opacity-80">
                    {theme.classRangeLabel}
                  </span>
                </div>
                <IconButton
                  size="sm"
                  aria-label="Close navigation menu"
                  onClick={() => setMobileOpen(false)}
                  className="text-current hover:bg-white/15"
                  icon={<X className="h-4 w-4" aria-hidden="true" />}
                />
              </div>
              <div className="flex-1 overflow-y-auto">{renderNavLinks(false)}</div>
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className={cn(
            'sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b px-4 backdrop-blur-sm md:px-6',
            theme.headerClass,
          )}
        >
          <div className="flex min-w-0 items-center gap-3">
            <IconButton
              size="sm"
              className="md:hidden"
              aria-label="Open navigation menu"
              onClick={() => setMobileOpen(true)}
              icon={<Menu className="h-5 w-5" aria-hidden="true" />}
            />
            <Badge variant="outline" className={theme.badgeAccentClass}>
              {theme.name}
            </Badge>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <DropdownMenu
              trigger={
                <button
                  type="button"
                  aria-label="Open user menu"
                  className="flex items-center gap-2 rounded-md px-2 py-1 text-sm font-medium text-foreground hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <Avatar name={resolvedName} size="sm" />
                  <span className="hidden max-w-[140px] truncate sm:inline">{resolvedName}</span>
                </button>
              }
            >
              <div className="border-b border-border px-3 py-2 text-xs">
                <p className="font-semibold text-foreground">{resolvedName}</p>
                <p className="text-muted-foreground">{theme.classRangeLabel}</p>
              </div>
              <DropdownMenuItem onClick={handleLogout}>
                <span className="inline-flex items-center gap-2 text-destructive">
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  Sign out
                </span>
              </DropdownMenuItem>
            </DropdownMenu>
          </div>
        </header>

        <main id="main-content" className="flex-1 p-4 md:p-6">
          <div className="mx-auto max-w-7xl">{children ?? <Outlet />}</div>
        </main>
      </div>
    </div>
  );
}
