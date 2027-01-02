import scripts from 'virtual:userscripts';

import { pagePath, sourcePath } from '@/lib/site';

/** A page of the site: its address, and what a tab or link preview shows. */
export interface Page {
  /** Under the base path, without a leading slash. */
  path: string;
  title: string;
  description: string;
  image?: string;
}

export const HOME: Page = {
  path: '',
  title: 'Userscripts for Safari on iPhone',
  description:
    'See what each script changes, with a switch that turns it on and off. For Tampermonkey in Safari on iPhone and iPad.',
};

export const CHECK: Page = {
  path: 'check',
  title: 'Check a page for userscripts',
  description: 'Paste a link to see which of these scripts run on that page.',
};

export const SETUP: Page = {
  path: 'setup',
  title: 'Get Safari ready for userscripts',
  description:
    'How to get Tampermonkey, turn it on in Safari on iPhone or iPad, and install a script.',
};

export const NOT_FOUND: Page = {
  path: '404',
  title: 'Page not found',
  description: 'There is no page at this address.',
};

/** Every page with an address of its own. */
export const PAGES: Page[] = [
  HOME,
  CHECK,
  SETUP,
  ...scripts.flatMap((script) => [
    {
      path: pagePath(script),
      title: `${script.name}, a userscript`,
      description: script.description,
      image: script.card ?? script.screenshots[0]?.src,
    },
    {
      path: sourcePath(script),
      title: `Source of ${script.name}`,
      description: `All ${script.lines} lines of ${script.slug}.user.js.`,
    },
  ]),
];

/** The page at a router path such as "/script/x". */
export const pageAt = (pathname: string) => {
  const path = pathname.replace(/^\/|\/$/g, '');
  return PAGES.find((page) => page.path === path) ?? NOT_FOUND;
};
