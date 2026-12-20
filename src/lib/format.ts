import { withBase } from '@/lib/router';
import type { Userscript } from '@/lib/userscript';

export const REPO = 'https://github.com/vash-fiery/userscripts';

export const installUrl = (s: Userscript) =>
  withBase(`/scripts/${s.slug}.user.js`);
// A route for <Link>, which adds the base path itself.
export const pageUrl = (s: Userscript) => `/script/${s.slug}`;
export const sourceUrl = (s: Userscript) =>
  `${REPO}/blob/main/scripts/${s.slug}.user.js`;
export const historyUrl = (s: Userscript) =>
  `${REPO}/commits/main/scripts/${s.slug}.user.js`;

export function formatBytes(bytes: number) {
  return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`;
}

export function formatDate(iso?: string) {
  if (!iso) return undefined;
  return new Date(iso).toLocaleDateString('en', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

// "https://www.greasyfork.org/*" -> "greasyfork.org"; "*://*/*" -> "All sites".
export function siteLabel(pattern: string) {
  if (/^\*:\/\/\*\/\*$|^<all_urls>$/.test(pattern)) return 'All sites';
  if (pattern.startsWith('file://')) return 'Local files';
  const host = pattern.match(/^[^:]+:\/\/([^/]+)/)?.[1] ?? pattern;
  return host.replace(/^(\*\.|www\.)/, '');
}

export function sites(s: Userscript) {
  return [...new Set(s.matches.map(siteLabel))];
}
