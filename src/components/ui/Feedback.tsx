import { AlertCircle, CheckCircle2, Info, Loader2, TriangleAlert, X } from 'lucide-react';
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { Button, IconButton } from '@/components/ui/Button';
import { cn } from '@/utils/cn';

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulse rounded-md bg-surface-muted', className)}
    />
  );
}

export function Spinner({
  size = 'md',
  label = 'Loading',
}: {
  size?: 'sm' | 'md' | 'lg';
  label?: string;
}) {
  const sizeClass = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-7 w-7' : 'h-5 w-5';
  return (
    <span role="status" aria-label={label} className="inline-flex items-center gap-2">
      <Loader2 className={cn('animate-spin text-primary', sizeClass)} aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </span>
  );
}

export type AlertVariant = 'info' | 'success' | 'warning' | 'destructive';

const alertStyles: Record<AlertVariant, string> = {
  info: 'border-border bg-surface-muted text-foreground',
  success: 'border-success/40 bg-success-bg text-success-text',
  warning: 'border-warning/40 bg-warning-bg text-warning-text',
  destructive: 'border-destructive/40 bg-destructive-bg text-destructive',
};

export function Alert({
  variant = 'info',
  title,
  children,
  className,
}: {
  variant?: AlertVariant;
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  const Icon =
    variant === 'success'
      ? CheckCircle2
      : variant === 'warning'
        ? TriangleAlert
        : variant === 'destructive'
          ? AlertCircle
          : Info;

  return (
    <div
      role={variant === 'destructive' ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-3 rounded-lg border p-3.5 text-sm',
        alertStyles[variant],
        className,
      )}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="space-y-0.5">
        {title ? <div className="font-semibold">{title}</div> : null}
        <div>{children}</div>
      </div>
    </div>
  );
}

export interface EmptyStateProps {
  title: string;
  description: string;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ title, description, icon, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-surface p-8 text-center',
        className,
      )}
    >
      {icon ? <div className="mb-3 text-muted-foreground">{icon}</div> : null}
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      <p className="mt-1 max-w-sm text-xs text-muted-foreground sm:text-sm">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({
  title = 'Unable to load data',
  message,
  onRetry,
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center rounded-lg border border-destructive/30 bg-surface p-8 text-center',
        className,
      )}
    >
      <AlertCircle className="mb-2 h-6 w-6 text-destructive" aria-hidden="true" />
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      <p className="mt-1 max-w-md text-xs text-muted-foreground sm:text-sm">{message}</p>
      {onRetry ? (
        <div className="mt-4">
          <Button variant="outline" size="sm" onClick={onRetry}>
            Retry
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant?: AlertVariant;
}

interface ToastContextValue {
  addToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const addToast = useCallback(
    (toast: Omit<ToastItem, 'id'>) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { ...toast, id }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 4500);
    },
    [dismissToast],
  );

  return (
    <ToastContext.Provider value={{ addToast, dismissToast }}>
      {children}
      <div
        aria-live="polite"
        aria-label="Notifications"
        className="fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className={cn(
              'flex items-start justify-between gap-2 rounded-lg border p-3.5 text-sm shadow-md',
              alertStyles[toast.variant ?? 'info'],
            )}
          >
            <div>
              <div className="font-semibold">{toast.title}</div>
              {toast.description ? (
                <div className="mt-0.5 text-xs opacity-90">{toast.description}</div>
              ) : null}
            </div>
            <IconButton
              size="sm"
              aria-label="Dismiss notification"
              onClick={() => dismissToast(toast.id)}
              icon={<X className="h-3.5 w-3.5" aria-hidden="true" />}
            />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx;
}
