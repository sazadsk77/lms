import type { HTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

export function PageTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h1
      className={cn(
        'text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-[1.75rem]',
        className,
      )}
      {...props}
    />
  );
}

export function SectionHeading({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h2
      className={cn(
        'text-xl font-semibold tracking-tight text-foreground sm:text-[1.375rem]',
        className,
      )}
      {...props}
    />
  );
}

export function CardTitleText({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn('text-base font-semibold text-foreground sm:text-[1.0625rem]', className)}
      {...props}
    />
  );
}

export function BodyText({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn(
        'text-sm leading-relaxed text-foreground-secondary sm:text-[0.9375rem]',
        className,
      )}
      {...props}
    />
  );
}

export function CaptionText({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={cn('text-xs text-muted-foreground sm:text-[0.8125rem]', className)} {...props} />
  );
}
