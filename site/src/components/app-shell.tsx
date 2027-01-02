import * as React from 'react';
import { Outlet, useLocation } from 'react-router';

import { AppHeader } from '@/components/app-header';
import { AppSidebar } from '@/components/app-sidebar';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { pageAt } from '@/lib/page';
import { REPO } from '@/lib/site';

export function AppShell() {
  const content = useNewPage();
  return (
    <TooltipProvider>
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset className="min-w-0">
          <AppHeader />
          <div
            ref={content}
            tabIndex={-1}
            className="mx-auto flex w-full max-w-6xl flex-1 flex-col pt-6 pr-[max(1rem,env(safe-area-inset-right))] pb-12 pl-[max(1rem,env(safe-area-inset-left))] outline-none md:px-8 md:pt-8"
          >
            <Outlet />
          </div>
          <footer className="border-t px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-sm text-pretty text-muted-foreground md:px-8">
            Made by Vash Fiery. The repository is licensed under{' '}
            <a
              href={`${REPO}/blob/main/LICENSE`}
              className="text-foreground underline underline-offset-4"
            >
              GPL-3.0
            </a>
            , and each script names its own license.
          </footer>
        </SidebarInset>
      </SidebarProvider>
      <Toaster position="top-center" />
    </TooltipProvider>
  );
}

// What the browser does by itself when a link loads a page: a new title, the
// top of the page, and a screen reader that starts reading there.
function useNewPage() {
  const { pathname } = useLocation();
  const content = React.useRef<HTMLDivElement>(null);
  const shown = React.useRef(pathname);
  React.useEffect(() => {
    if (shown.current === pathname) return;
    shown.current = pathname;
    document.title = pageAt(pathname).title;
    window.scrollTo(0, 0);
    content.current?.focus({ preventScroll: true });
  }, [pathname]);
  return content;
}
