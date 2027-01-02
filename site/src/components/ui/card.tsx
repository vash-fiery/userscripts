import * as React from 'react';
import { cn } from 'cn';

// Cards have no padding of their own: the header, and the rows inside, do.
function Card({ className, ...props }: React.ComponentProps<'section'>) {
  return (
    <section
      data-slot="card"
      className={cn(
        'flex min-w-0 flex-col overflow-hidden rounded-lg border bg-card raised-card text-sm text-card-foreground',
        className,
      )}
      {...props}
    />
  );
}

function CardHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        'flex min-h-11 shrink-0 items-center justify-between gap-3 border-b bg-secondary raised px-4 py-1.5 pointer-coarse:min-h-13',
        className,
      )}
      {...props}
    />
  );
}

function CardTitle({
  className,
  as: Heading = 'h2',
  ...props
}: React.ComponentProps<'h2'> & { as?: 'h1' | 'h2' }) {
  return (
    <Heading
      data-slot="card-title"
      className={cn('min-w-0 leading-tight font-semibold', className)}
      {...props}
    />
  );
}

function CardContent({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div data-slot="card-content" className={cn('p-4', className)} {...props} />
  );
}

export { Card, CardHeader, CardTitle, CardContent };
