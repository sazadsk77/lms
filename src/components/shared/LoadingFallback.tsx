export function LoadingFallback({ label = 'Loading...' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[200px] items-center justify-center p-6 text-sm text-slate-600 dark:text-slate-300"
    >
      {label}
    </div>
  );
}
