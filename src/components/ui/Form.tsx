import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

export function RequiredFieldIndicator() {
  return (
    <span aria-hidden="true" className="ml-0.5 text-destructive">
      *
    </span>
  );
}

export function FormLabel({
  htmlFor,
  required = false,
  children,
  className,
}: {
  htmlFor?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className={cn('block text-xs font-medium text-foreground sm:text-sm', className)}
    >
      {children}
      {required ? <RequiredFieldIndicator /> : null}
    </label>
  );
}

export function FormDescription({
  id,
  children,
  className,
}: {
  id?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <p id={id} className={cn('text-xs text-muted-foreground', className)}>
      {children}
    </p>
  );
}

export function FormError({
  id,
  message,
  className,
}: {
  id?: string;
  message?: string | undefined;
  className?: string;
}) {
  if (!message) {
    return null;
  }
  return (
    <p
      id={id}
      role="alert"
      aria-live="polite"
      className={cn('text-xs font-medium text-destructive', className)}
    >
      {message}
    </p>
  );
}

export function FormField({
  label,
  htmlFor,
  required = false,
  description,
  error,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  required?: boolean;
  description?: string;
  error?: string | undefined;
  children: ReactNode;
  className?: string;
}) {
  const errorId = htmlFor ? `${htmlFor}-error` : undefined;
  const descId = htmlFor ? `${htmlFor}-description` : undefined;

  return (
    <div className={cn('space-y-1.5', className)}>
      <FormLabel {...(htmlFor ? { htmlFor } : {})} required={required}>
        {label}
      </FormLabel>
      {children}
      {description ? (
        <FormDescription {...(descId ? { id: descId } : {})}>{description}</FormDescription>
      ) : null}
      <FormError {...(errorId ? { id: errorId } : {})} message={error} />
    </div>
  );
}

export function FormSection({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <fieldset
      className={cn('space-y-4 rounded-lg border border-border bg-surface p-4 sm:p-5', className)}
    >
      <legend className="px-1 text-sm font-semibold text-foreground">{title}</legend>
      {description ? <p className="text-xs text-muted-foreground">{description}</p> : null}
      <div className="space-y-4">{children}</div>
    </fieldset>
  );
}

export function FormActions({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-wrap items-center justify-end gap-2 pt-2', className)}>
      {children}
    </div>
  );
}
