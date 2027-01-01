// Which pages a script runs on, by Tampermonkey's rules for @match, @include
// and @exclude. The home page's address bar and the script tests both use it.

const escapeRegExp = (s: string) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&');

const isRegExp = (pattern: string) => /^\/.+\/[a-z]*$/.test(pattern);

/** A @match pattern (scheme://host/path) as a regular expression. */
export function matchPatternToRegExp(pattern: string): RegExp {
  if (pattern === '<all_urls>') return /^(?:https?|file):\/\//;
  const m = pattern.match(/^(\*|https?|file):\/\/([^/]*)(\/.*)$/);
  if (!m) throw new Error(`Invalid @match pattern: ${pattern}`);
  const [, scheme, host, path] = m;
  const schemeRe = scheme === '*' ? 'https?' : scheme;
  let hostRe: string;
  if (host === '*') hostRe = '[^/]*';
  else if (host.startsWith('*.'))
    hostRe = `(?:[^/]*\\.)?${escapeRegExp(host.slice(2))}`;
  else hostRe = escapeRegExp(host);
  const pathRe = path.split('*').map(escapeRegExp).join('.*');
  return new RegExp(`^${schemeRe}://${hostRe}${pathRe}$`);
}

/** An @include or @exclude: a /regex/, or a glob where * matches anything. */
export function includeToRegExp(pattern: string): RegExp {
  const regex = pattern.match(/^\/(.+)\/([a-z]*)$/);
  if (regex) return new RegExp(regex[1], regex[2]);
  return new RegExp(`^${pattern.split('*').map(escapeRegExp).join('.*')}$`);
}

// matches and excludes mix both kinds, so tell them apart by their form.
function toRegExp(pattern: string) {
  if (isRegExp(pattern)) return includeToRegExp(pattern);
  try {
    return matchPatternToRegExp(pattern);
  } catch {
    return includeToRegExp(pattern);
  }
}

interface Patterns {
  matches: string[];
  excludes: string[];
}

/**
 * The pattern that makes a script run at a typed address, if one does. People
 * leave out "www.", and sites such as google.com send them on to it, so that
 * form counts too.
 */
export function matchAddress(script: Patterns, url: string) {
  return (
    matchingPattern(script, url) ??
    matchingPattern(script, url.replace(/^(https?:\/\/)(?!www\.)/, '$1www.'))
  );
}

/** The pattern that makes a script run on a page, if one does. */
export function matchingPattern(
  script: Patterns,
  url: string,
): string | undefined {
  const page = url.split('#')[0];
  if (script.excludes.some((p) => toRegExp(p).test(page))) return undefined;
  return script.matches.find((p) => toRegExp(p).test(page));
}

/**
 * Reads typed text as an address, the way Safari's address bar does: the
 * scheme is optional. Anything else, such as a word to search for, is not one.
 */
export function parseAddress(text: string): string | undefined {
  const typed = text.trim();
  if (!typed || /\s/.test(typed)) return undefined;
  const scheme = /^(?:https?|file):\/\//i.test(typed);
  if (!scheme && !/^[^/?#:@]+\.[a-z]{2,}(?::\d+)?(?:[/?#]|$)/i.test(typed)) {
    return undefined;
  }
  try {
    return new URL(scheme ? typed : `https://${typed}`).href;
  } catch {
    return undefined;
  }
}

// "https://www.greasyfork.org/*" -> "greasyfork.org"; "*://*/*" -> "every site".
// A regex @include such as "/^https:\/\/www\.google\.(?:com?\.)?[a-z]{2,3}\//"
// becomes "google.*": its literal host prefix, then a wildcard.
export function siteLabel(pattern: string) {
  if (/^\*:\/\/\*\/\*$|^<all_urls>$/.test(pattern)) return 'every site';
  if (pattern.startsWith('file://')) return 'local files';
  if (isRegExp(pattern)) return regexSiteLabel(pattern);
  const host = pattern.match(/^[^:]+:\/\/([^/]+)/)?.[1] ?? pattern;
  return host.replace(/^(\*\.|www\.)/, '');
}

function regexSiteLabel(pattern: string) {
  // Drop the slashes and anchors, unescape "\/" and "\.", then read the
  // host up to the first path slash.
  const body = pattern
    .replace(/^\/\^?/, '')
    .replace(/\/[a-z]*$/, '')
    .replace(/\\([/.])/g, '$1');
  const host = body.match(/^[^:]*:\/\/([^/]+)/)?.[1] ?? body;
  // Keep the literal part before the first regex syntax character.
  const literal = host.split(/[()[\]{}?*+|\\^$]/)[0].replace(/^www\./, '');
  if (!literal) return 'a pattern';
  return literal === host ? literal : `${literal.replace(/\.$/, '')}.*`;
}

/** Short names of the sites a script runs on: "google.*" covers "google.com". */
export function sites(script: Pick<Patterns, 'matches'>) {
  const labels = [...new Set(script.matches.map(siteLabel))];
  const wildcards = labels
    .filter((label) => label.endsWith('.*'))
    .map((label) => label.slice(0, -1));
  return labels.filter(
    (label) =>
      label.endsWith('.*') || !wildcards.some((w) => label.startsWith(w)),
  );
}
