import type * as React from 'react';
import { cn } from 'cn';

// A small raised tag for a value. Its 11px text is used nowhere else.
function Badge({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      data-slot="badge"
      className={cn(
        'inline-flex h-4.5 w-fit shrink-0 items-center rounded-[4px] border bg-secondary raised px-1.5 font-mono text-2xs font-medium whitespace-nowrap',
        className,
      )}
      {...props}
    />
  );
}

export { Badge };
