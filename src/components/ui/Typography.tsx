import type { HTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

export function PageTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h1
      className={cn('text-xl font-semibold tracking-tight text-foreground sm:text-2xl', className)}
      {...props}
    />
  );
}

export function SectionHeading({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h2
      className={cn('text-base font-semibold text-foreground sm:text-lg', className)}
      {...props}
    />
  );
}

export function CardTitleText({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn('text-sm font-semibold text-foreground', className)} {...props} />;
}

export function BodyText({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn('text-sm text-foreground leading-relaxed', className)} {...props} />;
}

export function CaptionText({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn('text-xs text-muted-foreground', className)} {...props} />;
}
