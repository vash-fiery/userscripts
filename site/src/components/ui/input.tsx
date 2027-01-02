import * as React from 'react';
import { cn } from 'cn';

// Safari on iPhone zooms in on a field whose font is under 16px. There it gets
// one of 16px, drawn at 15/16 of its size, so it looks like the 15px elsewhere
// and people can still zoom the page themselves.
function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'h-9 w-full min-w-0 rounded-lg border border-input bg-transparent bevel-in px-2.5 py-1 text-base transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 pointer-coarse:h-12 pointer-coarse:w-[calc(100%*16/15)] pointer-coarse:origin-top-left pointer-coarse:scale-[calc(15/16)] pointer-coarse:text-[1rem]',
        className,
      )}
      {...props}
    />
  );
}

export { Input };
