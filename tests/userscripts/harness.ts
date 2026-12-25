// Runs a userscript the way Tampermonkey does, so the tests can drive it in
// WebKit (Safari's engine) on an emulated iPhone: it reads the metadata
// block, downloads @require and @resource files, honours @match, @include,
// @exclude, @noframes and @run-at, and provides the GM_* functions the
// script grants. It doesn't reproduce Tampermonkey's sandbox; scripts run in
// the page's own context, as they do with @grant none.

import { readFile } from 'node:fs/promises';
import type { BrowserContext, Page, Route } from '@playwright/test';

const SCRIPTS_DIR = new URL('../../scripts/', import.meta.url);

export type Metadata = Map<string, string[]>;

export function parseMetadata(source: string): Metadata {
  const block = source.match(
    /\/\/\s*==UserScript==([\s\S]*?)\/\/\s*==\/UserScript==/,
  );
  if (!block) throw new Error('No ==UserScript== metadata block');
  const meta: Metadata = new Map();
  for (const line of block[1].split('\n')) {
    const m = line.match(/^\s*\/\/\s*@(\S+)(?:\s+(.*?))?\s*$/);
    if (!m) continue;
    const values = meta.get(m[1]) ?? [];
    values.push(m[2] ?? '');
    meta.set(m[1], values);
  }
  return meta;
}

const escapeRegExp = (s: string) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&');

// A @match pattern (scheme://host/path) as a regular expression.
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

// An @include or @exclude: a /regex/ or a glob where * matches anything.
export function includeToRegExp(pattern: string): RegExp {
  const regex = pattern.match(/^\/(.+)\/([a-z]*)$/);
  if (regex) return new RegExp(regex[1], regex[2]);
  return new RegExp(`^${pattern.split('*').map(escapeRegExp).join('.*')}$`);
}

// The CDN sometimes times out or answers 502, so try a few times.
async function fetchText(url: string, attempts = 3): Promise<string> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`${res.status} fetching ${url}`);
    return await res.text();
  } catch (error) {
    if (attempts <= 1) throw error;
    await new Promise((resolve) => setTimeout(resolve, 500));
    return fetchText(url, attempts - 1);
  }
}

const downloads = new Map<string, Promise<string>>();
function download(url: string) {
  let text = downloads.get(url);
  if (!text) {
    text = fetchText(url);
    downloads.set(url, text);
  }
  return text;
}

export interface InstallOptions {
  /** Starting GM_getValue storage. */
  values?: Record<string, unknown>;
}

/**
 * Installs scripts/<name>.user.js into every page of the context. Each run is
 * recorded in window.__userscripts, with its GM menu commands and clipboard.
 */
export async function installUserscript(
  context: BrowserContext,
  name: string,
  options: InstallOptions = {},
) {
  const source = await readFile(
    new URL(`${name}.user.js`, SCRIPTS_DIR),
    'utf8',
  );
  const meta = parseMetadata(source);
  const all = (key: string) => meta.get(key) ?? [];

  const requires = await Promise.all(all('require').map(download));
  const resources: Record<string, string> = {};
  for (const line of all('resource')) {
    const [key, url] = line.split(/\s+/);
    resources[key] = await download(url);
  }

  const config = {
    name: all('name')[0] ?? name,
    include: [
      ...all('match').map((p) => matchPatternToRegExp(p).source),
      ...all('include').map((p) => includeToRegExp(p).source),
    ],
    exclude: all('exclude').map((p) => includeToRegExp(p).source),
    noframes: meta.has('noframes'),
    runAt: all('run-at')[0] ?? 'document-idle',
    resources,
    values: options.values ?? {},
  };

  // Tampermonkey puts the @require files and the script in one function, so
  // the libraries' top-level vars are in the script's scope.
  const body = [...requires, source].join('\n;\n');

  await context.addInitScript(`(() => {
const config = ${JSON.stringify(config)};
const href = location.href;
if (!config.include.some((re) => new RegExp(re).test(href))) return;
if (config.exclude.some((re) => new RegExp(re).test(href))) return;
if (config.noframes && window.top !== window) return;

const storeKey = '__gm_values:' + config.name;
let values;
try { values = JSON.parse(sessionStorage.getItem(storeKey)); } catch {}
values = values || config.values;
const record = { name: config.name, menu: [], clipboard: null };
(window.__userscripts = window.__userscripts || []).push(record);

const GM_getValue = (key, fallback) => (key in values ? values[key] : fallback);
const persist = () => {
  try { sessionStorage.setItem(storeKey, JSON.stringify(values)); } catch {}
};
const GM_setValue = (key, value) => { values[key] = value; persist(); };
const GM_deleteValue = (key) => { delete values[key]; persist(); };
const GM_listValues = () => Object.keys(values);
const GM_getResourceText = (key) => config.resources[key] ?? null;
const GM_addStyle = (css) => {
  const style = document.createElement('style');
  style.textContent = css;
  (document.head || document.documentElement).append(style);
  return style;
};
const GM_setClipboard = (text) => { record.clipboard = String(text); };
const GM_registerMenuCommand = (caption, fn) => {
  record.menu.push({ caption, fn });
  return caption;
};
const GM_info = { script: { name: config.name }, scriptHandler: 'Tampermonkey' };
const unsafeWindow = window;

const run = () => {
  try {
    (function () {
${body}
    }).call(window);
  } catch (error) {
    console.error('[' + config.name + ']', error);
    throw error;
  }
};
if (config.runAt === 'document-start') run();
else if (document.readyState === 'loading')
  document.addEventListener('DOMContentLoaded', run, { once: true });
else run();
})();`);
}

/** Names of the userscripts that ran in the page. */
export function scriptsRun(page: Page) {
  return page.evaluate(() =>
    ((window as UserscriptWindow).__userscripts ?? []).map((s) => s.name),
  );
}

/** Runs a script's GM menu command by its caption, as Tampermonkey's menu would. */
export function runMenuCommand(page: Page, caption: string | RegExp) {
  const pattern = typeof caption === 'string' ? caption : caption.source;
  return page.evaluate(
    ([p, isRegExp]) => {
      const scripts = (window as UserscriptWindow).__userscripts ?? [];
      const command = scripts
        .flatMap((s) => s.menu)
        .find((c) =>
          isRegExp ? new RegExp(p).test(c.caption) : c.caption === p,
        );
      if (!command) throw new Error(`No menu command ${p}`);
      command.fn();
    },
    [pattern, typeof caption !== 'string'] as const,
  );
}

interface UserscriptWindow extends Window {
  __userscripts?: {
    name: string;
    menu: { caption: string; fn: () => void }[];
    clipboard: string | null;
  }[];
}

export interface FakeResponse {
  body: string;
  contentType?: string;
}

/**
 * Serves fake pages for the given URLs (exact, or a prefix ending in *) and
 * blocks every other request, so the tests never reach the real sites.
 */
export async function serve(
  context: BrowserContext,
  pages: Record<string, FakeResponse | ((url: URL) => FakeResponse)>,
) {
  const requests: string[] = [];
  await context.route('**/*', (route: Route) => {
    const url = route.request().url();
    requests.push(url);
    const plain = url.split('#')[0];
    for (const [pattern, response] of Object.entries(pages)) {
      const hit = pattern.endsWith('*')
        ? plain.startsWith(pattern.slice(0, -1))
        : plain === pattern;
      if (!hit) continue;
      const r =
        typeof response === 'function' ? response(new URL(url)) : response;
      return route.fulfill({
        status: 200,
        contentType: r.contentType ?? 'text/html; charset=utf-8',
        body: r.body,
      });
    }
    return route.abort('blockedbyclient');
  });
  return requests;
}
