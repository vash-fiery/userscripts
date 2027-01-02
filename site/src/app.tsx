import scripts from 'virtual:userscripts';
import * as React from 'react';
import { Route, Routes, useLocation, useParams } from 'react-router';

import { Toaster } from '@/components/ui/sonner';
import { pageAt } from '@/lib/page';
import { Dashboard } from '@/pages/dashboard';
import { NotFound } from '@/pages/not-found';

// The router around it is BrowserRouter in the browser (main.tsx) and
// StaticRouter at build time (prerender.tsx).
export function App() {
  const { pathname } = useLocation();
  React.useEffect(() => {
    document.title = pageAt(pathname).title;
  }, [pathname]);

  return (
    <>
      <Routes>
        <Route index element={<ScriptRoute />} />
        <Route path="script/:slug" element={<ScriptRoute />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <Toaster position="top-center" />
    </>
  );
}

// The home page is the first script's. Both routes render this, so React keeps
// the table, and the focus in it, when a row is tapped.
function ScriptRoute() {
  const { slug } = useParams();
  const script = slug ? scripts.find((s) => s.slug === slug) : scripts[0];
  return script ? <Dashboard script={script} home={!slug} /> : <NotFound />;
}
