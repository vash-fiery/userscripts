import type { Userscript } from '@/lib/userscript';

export const REPO = 'https://github.com/vash-fiery/userscripts';
const ORIGIN = 'https://vash-fiery.github.io';

/** A path on the site ("script/x"), under the base path it is served from. */
export const href = (path = '') => import.meta.env.BASE_URL + path;
/** The same path at the site's public address, whichever host serves it. */
export const publicUrl = (path = '') => ORIGIN + href(path);

export const pagePath = (s: Userscript) => `script/${s.slug}`;
export const installUrl = (s: Userscript) => href(`scripts/${s.slug}.user.js`);
export const sourceUrl = (s: Userscript) =>
  `${REPO}/blob/main/scripts/${s.slug}.user.js`;

/** "Dec 22", and "Dec 22, 2025" in another year than `now`. */
export const formatDate = (iso: string, now: string) =>
  new Date(iso).toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: iso.slice(0, 4) === now.slice(0, 4) ? undefined : 'numeric',
    // So that the prerendered page and the browser write the same day.
    timeZone: 'UTC',
  });

const PERMISSIONS: Record<string, string> = {
  GM_addStyle: 'Add its own styles to the page',
  GM_deleteValue: 'Remember your settings',
  GM_getResourceText: 'Read the extra files listed in its metadata',
  GM_getValue: 'Remember your settings',
  GM_listValues: 'Remember your settings',
  GM_notification: 'Show notifications',
  GM_openInTab: 'Open new tabs',
  GM_registerMenuCommand: 'Add commands to Tampermonkey’s menu',
  GM_setClipboard: 'Copy to the clipboard',
  GM_setValue: 'Remember your settings',
  GM_xmlhttpRequest: 'Load data from other sites',
  unsafeWindow: 'Reach the page’s own JavaScript',
};

/** What a script's @grant lines let it do, with the functions behind each. */
export function permissions(grants: string[]) {
  const found = new Map<string, string[]>();
  for (const grant of grants) {
    const what = PERMISSIONS[grant.replace(/^GM\./, 'GM_')] ?? 'Use';
    found.set(what, [...(found.get(what) ?? []), grant]);
  }
  return [...found];
}

/** "…/ajax/libs/highlight.js/11.12.0/highlight.min.js" -> name and version. */
export function library(url: string) {
  const [, name, version] =
    url.match(/\/(?:libs|npm|gh)\/([^/@]+)[/@]([\d.]+)\//) ?? [];
  return { file: url.split('/').pop() ?? url, name, version };
}
