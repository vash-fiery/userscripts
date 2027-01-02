// Runs at build time only: every page of the site as HTML, for
// tools/vite-prerender.ts to write out.

import scripts from 'virtual:userscripts';
import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';

import { App } from '@/app';
import type { Page } from '@/lib/page';
import { pagePath, publicUrl } from '@/lib/site';

const render = (path: string) =>
  renderToString(
    <StrictMode>
      <App path={path} />
    </StrictMode>,
  );

export function pages(): Page[] {
  return [
    {
      file: 'index.html',
      title: 'Userscripts for Safari on iPhone',
      description:
        'Small scripts that change how a site works, for Tampermonkey in Safari on iPhone and iPad.',
      url: publicUrl(),
      html: render(''),
    },
    ...scripts.map((script) => ({
      file: `${pagePath(script)}.html`,
      title: `${script.name}, a userscript`,
      description: script.description,
      url: publicUrl(pagePath(script)),
      image: script.screenshots[0] && publicUrl(script.screenshots[0].src),
      html: render(pagePath(script)),
    })),
    {
      file: '404.html',
      title: 'Page not found',
      description: 'There is no page at this address.',
      html: render('404'),
    },
  ];
}
