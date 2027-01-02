import type * as React from 'react';

import { Masthead } from '@/components/masthead';

/** Two columns of cards on a wide screen, and one on a phone. */
export function Layout({
  home,
  columns,
  children,
}: {
  home?: boolean;
  columns: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-5xl pt-[max(0.5rem,env(safe-area-inset-top))] pr-[max(0.5rem,env(safe-area-inset-right))] pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(0.5rem,env(safe-area-inset-left))] lg:pt-4">
      <Masthead home={home} />
      <main
        className={`mt-2 grid items-start gap-2 *:grid *:min-w-0 *:gap-2 ${columns}`}
      >
        {children}
      </main>
    </div>
  );
}
