import scripts from 'virtual:userscripts';
import * as React from 'react';
import { Route, Routes, useLocation, useParams } from 'react-router';

import { Toaster } from '@/components/ui/sonner';
import { pageAt } from '@/lib/page';
import { Home } from '@/pages/home';
import { NotFound } from '@/pages/not-found';
import { ScriptPage } from '@/pages/script';

// The router around it is BrowserRouter in the browser (main.tsx) and
// StaticRouter at build time (prerender.tsx).
export function App() {
  useNewPage();
  return (
    <>
      <Routes>
        <Route index element={<Home />} />
        <Route path="script/:slug" element={<ScriptRoute />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <Toaster position="top-center" />
    </>
  );
}

function ScriptRoute() {
  const { slug } = useParams();
  const script = scripts.find((s) => s.slug === slug);
  return script ? <ScriptPage key={slug} script={script} /> : <NotFound />;
}

// What the browser does by itself when a link loads a page: a new title, the
// top of the page, and a screen reader that starts reading there.
function useNewPage() {
  const { pathname } = useLocation();
  const shown = React.useRef(pathname);
  React.useEffect(() => {
    if (shown.current === pathname) return;
    shown.current = pathname;
    document.title = pageAt(pathname).title;
    window.scrollTo(0, 0);
    const title = document.querySelector('h1');
    title?.setAttribute('tabindex', '-1');
    title?.focus({ preventScroll: true });
  }, [pathname]);
}
