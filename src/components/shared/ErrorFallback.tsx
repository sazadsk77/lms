import { Button } from '@/components/ui/Button';

interface ErrorFallbackProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorFallback({
  title = 'Application Error',
  message,
  onRetry,
}: ErrorFallbackProps) {
  return (
    <div
      role="alert"
      className="mx-auto my-12 max-w-md rounded-lg border border-destructive/40 bg-surface p-6 shadow-sm"
    >
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      <p className="mt-2 text-sm text-foreground-secondary">{message}</p>
      {onRetry ? (
        <div className="mt-4">
          <Button onClick={onRetry}>Try Again</Button>
        </div>
      ) : null}
    </div>
  );
}
