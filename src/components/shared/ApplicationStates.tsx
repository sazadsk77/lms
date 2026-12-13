import { ShieldAlert, WifiOff } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Alert, EmptyState, ErrorState, Skeleton, Spinner } from '@/components/ui/Feedback';

export function InitialLoadingState({ label = 'Loading workspace...' }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="space-y-4 p-4">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Spinner size="sm" label={label} />
        <span>{label}</span>
      </div>
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-40 w-full" />
    </div>
  );
}

export function BackgroundLoadingIndicator({ label = 'Refreshing...' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="inline-flex items-center gap-2 text-xs text-muted-foreground"
    >
      <Spinner size="sm" label={label} />
      <span>{label}</span>
    </div>
  );
}

export function EmptyDataState({
  title = 'No items available',
  description = 'There are no records to display right now.',
}: {
  title?: string;
  description?: string;
}) {
  return <EmptyState title={title} description={description} />;
}

export function NetworkFailureState({ onRetry }: { onRetry?: () => void }) {
  return (
    <EmptyState
      icon={<WifiOff className="h-6 w-6 text-destructive" aria-hidden="true" />}
      title="Network connection unavailable"
      description="Unable to reach the LMS server. Check your connection and try again."
      action={
        onRetry ? (
          <Button variant="outline" size="sm" onClick={onRetry}>
            Retry
          </Button>
        ) : undefined
      }
    />
  );
}

export function UnauthorizedState({ onSignIn }: { onSignIn?: () => void }) {
  return (
    <ErrorState
      title="Authentication required"
      message="Please sign in with an authorized account to continue."
      {...(onSignIn ? { onRetry: onSignIn } : {})}
    />
  );
}

export function ForbiddenState() {
  return (
    <Alert variant="destructive" title="Permission denied">
      Your role does not have permission to view or modify this resource.
    </Alert>
  );
}

export function SessionExpiredState({ onReconnect }: { onReconnect?: () => void }) {
  return (
    <EmptyState
      icon={<ShieldAlert className="h-6 w-6 text-warning" aria-hidden="true" />}
      title="Session expired"
      description="Your session is no longer valid. Please sign in again."
      action={
        onReconnect ? (
          <Button size="sm" onClick={onReconnect}>
            Sign In Again
          </Button>
        ) : undefined
      }
    />
  );
}

export function UnsupportedRoleState() {
  return (
    <Alert variant="warning" title="Portal unavailable for this role">
      This account role is recognized by the backend but does not have an active portal in this
      release.
    </Alert>
  );
}

export function NotFoundState() {
  return (
    <EmptyState
      title="Resource not found"
      description="The requested page or item could not be located."
    />
  );
}

export function ValidationFailureState({ message }: { message: string }) {
  return (
    <Alert variant="destructive" title="Validation error">
      {message}
    </Alert>
  );
}

export function ServerFailureState({ onRetry }: { onRetry?: () => void }) {
  return (
    <ErrorState
      title="Server unavailable"
      message="The server could not complete your request right now. Please try again shortly."
      {...(onRetry ? { onRetry } : {})}
    />
  );
}
