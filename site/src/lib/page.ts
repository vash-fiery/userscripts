import scripts from 'virtual:userscripts';

import { pagePath } from '@/lib/site';

/** A page of the site: its address, and what a tab or link preview shows. */
export interface Page {
  /** Under the base path, without a leading slash. */
  path: string;
  /** Short name, for the breadcrumb. */
  label: string;
  title: string;
  description: string;
  image?: string;
}

export const HOME: Page = {
  path: '',
  label: 'Scripts',
  title: 'Userscripts for Safari on iPhone',
  description:
    'Small scripts that change how a site works, for Tampermonkey in Safari on iPhone and iPad.',
};

export const SETUP: Page = {
  path: 'setup',
  label: 'Set up',
  title: 'Set up Tampermonkey in Safari',
  description:
    'How to get Tampermonkey, turn it on in Safari on iPhone or iPad, and install a script.',
};

export const NOT_FOUND: Page = {
  path: '404',
  label: 'Page not found',
  title: 'Page not found',
  description: 'There is no page at this address.',
};

/** Every page with an address of its own. */
export const PAGES: Page[] = [
  HOME,
  SETUP,
  ...scripts.map((script) => ({
    path: pagePath(script),
    label: script.name,
    title: `${script.name}, a userscript`,
    description: script.description,
    image: script.screenshots[0]?.src,
  })),
];

/** The page at a router path such as "/script/x". */
export const pageAt = (pathname: string) => {
  const path = pathname.replace(/^\/|\/$/g, '');
  return PAGES.find((page) => page.path === path) ?? NOT_FOUND;
};
