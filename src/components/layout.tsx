import { GithubIcon } from '@/components/github-icon';
import type * as React from 'react';

import { Button } from '@/components/ui/button';
import { REPO } from '@/lib/format';
import { Link, withBase } from '@/lib/router';

export function Logo() {
  return (
    <Link
      href="/"
      className="group flex items-center gap-2.5 font-semibold tracking-tight"
    >
      <span className="grid size-7 place-items-center rounded-md bg-primary font-mono text-xs text-primary-foreground shadow-[0_0_24px_-4px] shadow-primary/60">
        {'{}'}
      </span>
      <span>
        userscripts
        <span className="text-muted-foreground group-hover:text-primary">
          .js
        </span>
      </span>
    </Link>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-svh flex-col">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[480px] bg-[radial-gradient(ellipse_60%_50%_at_50%_-10%,--theme(--color-primary/18%),transparent)]"
      />
      <header className="sticky top-0 z-40 border-b bg-background/70 backdrop-blur-lg">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <nav className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              className="hidden sm:inline-flex"
              asChild
            >
              <Link href="/">Scripts</Link>
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <a href={withBase('/#get-started')}>Get started</a>
            </Button>
            <Button variant="ghost" size="icon" asChild>
              <a href={REPO} target="_blank" rel="noreferrer">
                <GithubIcon />
                <span className="sr-only">GitHub repository</span>
              </a>
            </Button>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6">
        {children}
      </main>
      <footer className="mt-24 border-t">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            Open source under{' '}
            <a
              className="text-foreground underline-offset-4 hover:underline"
              href={`${REPO}/blob/main/LICENSE`}
            >
              GPL-3.0
            </a>
            ; each script states its own license.
          </p>
          <p>Served from Cloudflare Workers.</p>
        </div>
      </footer>
    </div>
  );
}
