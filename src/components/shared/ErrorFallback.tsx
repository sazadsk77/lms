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
      className="mx-auto my-12 max-w-md rounded-lg border border-red-200 bg-white p-6 shadow-sm dark:border-red-900/50 dark:bg-slate-900"
    >
      <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{message}</p>
      {onRetry ? (
        <div className="mt-4">
          <Button onClick={onRetry}>Try Again</Button>
        </div>
      ) : null}
    </div>
  );
}
