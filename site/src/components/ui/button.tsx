import type * as React from 'react';
import { cn } from 'cn';
import { Slot } from 'radix-ui';

// One small size, 24px high. tap-area makes it easier to hit than it looks.
function Button({
  className,
  asChild = false,
  ...props
}: React.ComponentProps<'button'> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : 'button';

  return (
    <Comp
      data-slot="button"
      className={cn(
        'tap-area inline-flex h-6 shrink-0 items-center justify-center gap-1.5 rounded-[5px] border border-border bg-secondary raised px-2 text-sm font-medium whitespace-nowrap text-secondary-foreground outline-none select-none hover:brightness-120 focus-visible:ring-2 focus-visible:ring-ring active:translate-y-px active:well disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-3.5 [&_svg]:shrink-0',
        className,
      )}
      {...props}
    />
  );
}

export { Button };
