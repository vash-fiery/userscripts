import scripts from 'virtual:userscripts';
import type * as React from 'react';
import { Route, Routes, useParams } from 'react-router';

import { Shell } from '@/components/shell';
import type { Userscript } from '@/lib/userscript';
import { CheckPage } from '@/pages/check';
import { HomePage } from '@/pages/home';
import { NotFoundPage } from '@/pages/not-found';
import { ScriptPage } from '@/pages/script';
import { SetupPage } from '@/pages/setup';
import { SourcePage } from '@/pages/source';

// The router around it is BrowserRouter in the browser (main.tsx) and
// StaticRouter at build time (prerender.tsx).
export function App() {
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route index element={<HomePage />} />
        <Route path="check" element={<CheckPage />} />
        <Route path="setup" element={<SetupPage />} />
        <Route path="script/:slug" element={<ForScript page={ScriptPage} />} />
        <Route path="source/:slug" element={<ForScript page={SourcePage} />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

function ForScript({
  page: ScriptsPage,
}: {
  page: React.ComponentType<{ script: Userscript }>;
}) {
  const { slug } = useParams();
  const script = scripts.find((s) => s.slug === slug);
  return script ? <ScriptsPage key={slug} script={script} /> : <NotFoundPage />;
}
