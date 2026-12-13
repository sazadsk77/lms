import { ChevronLeft, ChevronRight, LogOut, Menu, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useState, type ReactNode } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { getOperationalNavItems, type PortalNavItem } from '@/app/config/navigation';
import { useAuth } from '@/app/providers/AuthContext';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { IconButton } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/DataDisplay';
import { DropdownMenu, DropdownMenuItem } from '@/components/ui/DropdownMenu';
import { Breadcrumb, type BreadcrumbItem } from '@/components/ui/NavigationPrimitives';
import type { SupportedPortalRole } from '@/types/roles';
import { cn } from '@/utils/cn';

export interface PortalShellProps {
  portalName: string;
  role: SupportedPortalRole;
  breadcrumbs?: readonly BreadcrumbItem[];
  pageTitle?: string;
  navItemsOverride?: readonly PortalNavItem[];
  userName?: string;
  children?: ReactNode;
}

export function PortalShell({
  portalName,
  role,
  breadcrumbs,
  pageTitle,
  navItemsOverride,
  userName,
  children,
}: PortalShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const prefersReducedMotion = useReducedMotion();
  const navigate = useNavigate();
  const { user, role: authRole, logout } = useAuth();

  const resolvedName = userName ?? user?.name ?? user?.username ?? user?.admId ?? 'Signed-in User';
  const resolvedRole = authRole ?? role;

  const navItems = navItemsOverride ?? getOperationalNavItems(role);
  const activeBreadcrumbs: readonly BreadcrumbItem[] = breadcrumbs ?? [
    { label: portalName },
    ...(pageTitle ? [{ label: pageTitle }] : []),
  ];

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const renderNavLinks = (isCollapsed: boolean) => (
    <nav aria-label={`${portalName} navigation`} className="flex flex-col gap-1 p-2">
      {navItems.length === 0 ? (
        <p className="px-2 py-2 text-xs text-muted-foreground">
          {isCollapsed ? '—' : 'Modules will appear as phases are enabled.'}
        </p>
      ) : (
        navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.id}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-surface-muted hover:text-foreground',
                  isCollapsed && 'justify-center px-2',
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              {!isCollapsed ? <span className="truncate">{item.label}</span> : null}
            </NavLink>
          );
        })
      )}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside
        aria-label={`${portalName} sidebar`}
        className={cn(
          'hidden shrink-0 flex-col border-r border-border bg-surface transition-[width] duration-200 md:flex',
          collapsed ? 'w-16' : 'w-64',
        )}
      >
        <div className="flex h-14 items-center justify-between border-b border-border px-3">
          {!collapsed ? (
            <span className="truncate text-sm font-semibold text-foreground">{portalName}</span>
          ) : null}
          <IconButton
            size="sm"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={() => setCollapsed((prev) => !prev)}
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
          <div className="border-t border-border px-4 py-3 text-xs text-muted-foreground">
            Role: <span className="font-medium text-foreground">{resolvedRole}</span>
          </div>
        ) : null}
      </aside>

      <AnimatePresence>
        {mobileOpen ? (
          <div className="fixed inset-0 z-40 md:hidden" role="presentation">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.15 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-slate-950/50"
              aria-hidden="true"
            />
            <motion.aside
              aria-label={`${portalName} mobile navigation`}
              initial={prefersReducedMotion ? { opacity: 1 } : { x: '-100%' }}
              animate={{ x: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { x: '-100%' }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
              className="fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col border-r border-border bg-surface shadow-md"
            >
              <div className="flex h-14 items-center justify-between border-b border-border px-4">
                <span className="text-sm font-semibold text-foreground">{portalName}</span>
                <IconButton
                  aria-label="Close navigation menu"
                  onClick={() => setMobileOpen(false)}
                  icon={<X className="h-4 w-4" aria-hidden="true" />}
                />
              </div>
              <div className="flex-1 overflow-y-auto">{renderNavLinks(false)}</div>
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-border bg-surface px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <IconButton
              className="md:hidden"
              aria-label="Open navigation menu"
              onClick={() => setMobileOpen(true)}
              icon={<Menu className="h-5 w-5" aria-hidden="true" />}
            />
            <div className="min-w-0 truncate">
              <Breadcrumb items={activeBreadcrumbs} />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <DropdownMenu
              trigger={
                <button
                  type="button"
                  aria-label="Open user menu"
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full p-0.5 hover:bg-surface-muted"
                >
                  <Avatar name={resolvedName} size="sm" />
                </button>
              }
            >
              <div className="border-b border-border px-2.5 py-2 text-xs">
                <div className="font-semibold text-foreground">{resolvedName}</div>
                <div className="text-muted-foreground">{resolvedRole}</div>
              </div>
              <DropdownMenuItem destructive onClick={handleLogout}>
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Sign Out</span>
              </DropdownMenuItem>
            </DropdownMenu>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          {pageTitle ? (
            <div className="mb-5">
              <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                {pageTitle}
              </h1>
            </div>
          ) : null}
          {children ?? <Outlet />}
        </main>
      </div>
    </div>
  );
}
