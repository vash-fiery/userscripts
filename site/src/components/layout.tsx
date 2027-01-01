import type * as React from 'react';

import { Button } from '@/components/ui/button';
import { href, REPO } from '@/lib/site';

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-svh max-w-6xl flex-col pr-[max(1.25rem,env(safe-area-inset-right))] pl-[max(1.25rem,env(safe-area-inset-left))] sm:px-8">
      <header className="flex items-center justify-between py-4">
        <a
          href={href()}
          className="-mx-2 flex h-11 items-center gap-2.5 rounded-md px-2 font-mono font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <img src={href('favicon.svg')} alt="" width={24} height={24} />
          userscripts
        </a>
        <nav className="-mr-3 flex">
          <Button variant="ghost" size="lg" className="px-3" asChild>
            <a href={href('#setup')}>Set up</a>
          </Button>
          <Button variant="ghost" size="lg" className="px-3" asChild>
            <a href={REPO}>GitHub</a>
          </Button>
        </nav>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="mt-24 border-t pt-6 pb-[max(2rem,env(safe-area-inset-bottom))] text-sm text-pretty text-muted-foreground">
        Made by Vash Fiery. The repository is licensed under{' '}
        <a
          href={`${REPO}/blob/main/LICENSE`}
          className="text-foreground underline underline-offset-4"
        >
          GPL-3.0
        </a>
        , and each script names its own license.
      </footer>
    </div>
  );
}
