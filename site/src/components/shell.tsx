import * as React from 'react';
import { Outlet, useLocation } from 'react-router';

import { Dock } from '@/components/dock';
import { Toaster } from '@/components/ui/sonner';
import { pageAt } from '@/lib/page';

/** What every page shares: the dock, and nothing above the page itself. */
export function Shell() {
  const content = useNewPage();
  return (
    <>
      <main
        ref={content}
        tabIndex={-1}
        className="flex min-h-svh flex-col pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[calc(6.5rem+env(safe-area-inset-bottom))] pl-[env(safe-area-inset-left)] outline-none"
      >
        <Outlet />
      </main>
      <Dock />
      <Toaster position="top-center" />
    </>
  );
}

// What the browser does by itself when a link loads a page: a new title, the
// top of the page, and a screen reader that starts reading there.
function useNewPage() {
  const { pathname } = useLocation();
  const content = React.useRef<HTMLElement>(null);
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
