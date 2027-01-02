import scripts from 'virtual:userscripts';

import { pagePath } from '@/lib/site';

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
    'What each script changes, where it runs, what it may do, and its source. For Tampermonkey in Safari on iPhone and iPad.',
};

export const NOT_FOUND: Page = {
  path: '404',
  title: 'Page not found',
  description: 'There is no page at this address.',
};

/** Every page with an address of its own. */
export const PAGES: Page[] = [
  HOME,
  ...scripts.map((script) => ({
    path: pagePath(script),
    title: `${script.name}, a userscript`,
    description: script.description,
    image: script.card ?? script.screenshots[0]?.src,
  })),
];

/** The page at a router path such as "/script/x". */
export const pageAt = (pathname: string) => {
  const path = pathname.replace(/^\/|\/$/g, '');
  return PAGES.find((page) => page.path === path) ?? NOT_FOUND;
};
