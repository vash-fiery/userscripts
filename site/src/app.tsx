import { Route, Routes } from 'react-router';

import { AppShell } from '@/components/app-shell';
import { HomePage } from '@/pages/home';
import { NotFoundPage } from '@/pages/not-found';
import { ScriptPage } from '@/pages/script';
import { SetupPage } from '@/pages/setup';

// The router around it is BrowserRouter in the browser (main.tsx) and
// StaticRouter at build time (prerender.tsx).
export function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<HomePage />} />
        <Route path="setup" element={<SetupPage />} />
        <Route path="script/:slug" element={<ScriptPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
