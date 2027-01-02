import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';

import { App } from '@/app';
import '@/index.css';

// GitHub Pages also serves every page under its file name.
const { pathname, search, hash } = window.location;
const path = pathname.replace(/(\/index)?\.html$/, '');
if (path !== pathname) {
  const base = import.meta.env.BASE_URL;
  history.replaceState(
    null,
    '',
    (path.length < base.length ? base : path) + search + hash,
  );
}

const root = document.getElementById('root')!;
const app = (
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <App />
    </BrowserRouter>
  </StrictMode>
);

// Built pages arrive rendered (tools/vite-prerender.ts); in development the
// root is empty.
if (root.firstElementChild) hydrateRoot(root, app);
else createRoot(root).render(app);
