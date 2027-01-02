// Runs at build time only: every page of the site as HTML, for
// tools/vite-prerender.ts to write out.

import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router';

import { App } from '@/app';
import { NOT_FOUND, PAGES, type Page } from '@/lib/page';
import type { PageFile } from '@/lib/page-file';
import { href, publicUrl } from '@/lib/site';

const pageFile = (page: Page): PageFile => ({
  file: `${page.path || 'index'}.html`,
  title: page.title,
  description: page.description,
  url: page === NOT_FOUND ? undefined : publicUrl(page.path),
  image: page.image && publicUrl(page.image),
  html: renderToString(
    <StrictMode>
      <StaticRouter basename={href()} location={href(page.path)}>
        <App />
      </StaticRouter>
    </StrictMode>,
  ),
});

export const pages = (): PageFile[] => [...PAGES, NOT_FOUND].map(pageFile);
