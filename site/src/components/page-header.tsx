import type * as React from 'react';

/** The title at the top of every page. */
export function PageHeader({
  title,
  badge,
  children,
}: {
  title: string;
  badge?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <header>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h1 className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
          {title}
        </h1>
        {badge}
      </div>
      <p className="mt-2 max-w-[65ch] text-pretty text-muted-foreground">
        {children}
      </p>
    </header>
  );
}
