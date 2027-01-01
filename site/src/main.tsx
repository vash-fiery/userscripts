import '@fontsource-variable/recursive/mono.css';
import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';

import { App } from '@/app';
import '@/index.css';

const root = document.getElementById('root')!;
const path = window.location.pathname.slice(import.meta.env.BASE_URL.length);
const app = (
  <StrictMode>
    <App path={path} />
  </StrictMode>
);

// Built pages arrive rendered (tools/vite-prerender.ts); in development the
// root is empty.
if (root.firstElementChild) hydrateRoot(root, app);
else createRoot(root).render(app);
