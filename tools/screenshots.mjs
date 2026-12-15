#!/usr/bin/env node
// Takes the website's screenshots: opens real pages in headless Chromium
// with a built userscript running, and saves the images the site shows on
// each script's page.
//
// What to capture lives in site/screenshots.json, keyed by script name
// (the file name without .user.js):
//
//   "my-script": [
//     { "file": "01-home.png", "url": "https://example.com/" },
//     { "file": "02-mobile.png", "url": "https://example.com/", "device": "mobile" }
//   ]
//
// Each shot can also set "colorScheme" ("dark" by default, or "light"),
// "viewport" ({ "width", "height" }), "wait" (milliseconds to let the
// script settle, 800 by default) and "waitFor" (a CSS selector).
//
// The script runs much as a userscript manager would run it: its @require
// libraries and @resource files are fetched, the GM_* APIs are stubbed,
// and it is injected at its @run-at time. Pages' Content Security Policy is
// bypassed so injection works on locked-down pages such as raw files.
//
// Usage:
//   npm run screenshots                     every script in the config
//   npm run screenshots -- my-script ...    only these scripts
//
// Needs a Chromium for Playwright, installed once with
//   npx playwright-core install chromium
// or point CHROMIUM_PATH at an existing Chromium or Chrome binary.

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { META_RE, parseMeta } from './meta.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONFIG = path.join(ROOT, 'site', 'screenshots.json');
const SHOTS = path.join(ROOT, 'site', 'screenshots');
const SCRIPTS = path.join(ROOT, 'scripts');

const DEVICES = {
  desktop: { viewport: { width: 1280, height: 800 } },
  mobile: {
    viewport: { width: 390, height: 780 },
    isMobile: true,
    hasTouch: true,
  },
};

const fetched = new Map();
function get(url) {
  if (!fetched.has(url)) {
    fetched.set(
      url,
      fetch(url).then((res) => {
        if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
        return res.text();
      }),
    );
  }
  return fetched.get(url);
}

// Minimal GM_* APIs: enough for a script to run and render, not to persist.
function gmStubs(resources, name) {
  return `
(() => {
  const resources = ${JSON.stringify(resources)};
  const store = {};
  const w = window;
  w.unsafeWindow = w;
  w.GM_info = { script: { name: ${JSON.stringify(name)} }, scriptHandler: 'screenshots' };
  w.GM_addStyle = (css) => {
    const s = document.createElement('style');
    s.textContent = css;
    (document.head || document.documentElement).append(s);
    return s;
  };
  w.GM_getValue = (k, d) => (k in store ? store[k] : d);
  w.GM_setValue = (k, v) => { store[k] = v; };
  w.GM_deleteValue = (k) => { delete store[k]; };
  w.GM_listValues = () => Object.keys(store);
  w.GM_getResourceText = (k) => resources[k] ?? '';
  w.GM_getResourceURL = (k) => 'data:text/plain,' + encodeURIComponent(resources[k] ?? '');
  w.GM_setClipboard = () => {};
  w.GM_registerMenuCommand = () => 0;
  w.GM_unregisterMenuCommand = () => {};
  w.GM_notification = () => {};
  w.GM_openInTab = () => {};
  w.GM_xmlhttpRequest = (d) => {
    fetch(d.url, { method: d.method, headers: d.headers, body: d.data })
      .then(async (r) => d.onload?.({ status: r.status, responseText: await r.text(), finalUrl: r.url }))
      .catch((e) => d.onerror?.(e));
  };
  w.GM = {
    info: w.GM_info,
    addStyle: async (c) => w.GM_addStyle(c),
    getValue: async (k, d) => w.GM_getValue(k, d),
    setValue: async (k, v) => w.GM_setValue(k, v),
    deleteValue: async (k) => w.GM_deleteValue(k),
    listValues: async () => w.GM_listValues(),
    getResourceUrl: async (k) => w.GM_getResourceURL(k),
    setClipboard: async () => {},
    notification: async () => {},
    openInTab: async () => {},
    registerMenuCommand: async () => 0,
    xmlHttpRequest: (d) => w.GM_xmlhttpRequest(d),
  };
})();`;
}

// Everything a page needs to run one userscript, as a single snippet.
async function payload(slug) {
  const file = `${slug}.user.js`;
  const code = await readFile(path.join(SCRIPTS, file), 'utf8').catch(() => {
    throw new Error(`scripts/${file} not found: run \`npm run build\` first`);
  });
  const match = code.match(META_RE);
  if (!match) throw new Error(`scripts/${file}: no ==UserScript== block`);
  const meta = parseMeta(match[1]);
  const all = (k) => meta.filter(([key]) => key === k).map(([, v]) => v);

  const resources = {};
  for (const r of all('resource')) {
    const [name, url] = r.split(/\s+/);
    resources[name] = await get(url);
  }
  const requires = await Promise.all(all('require').map(get));
  const name = all('name')[0] ?? slug;
  return {
    runAt: all('run-at')[0] || 'document-idle',
    code: [gmStubs(resources, name), ...requires, code].join('\n;\n'),
  };
}

async function shoot(browser, slug, shot, script) {
  const device = DEVICES[shot.device ?? 'desktop'];
  if (!device)
    throw new Error(`${slug}/${shot.file}: unknown device "${shot.device}"`);
  const context = await browser.newContext({
    ...device,
    ...(shot.viewport ? { viewport: shot.viewport } : {}),
    colorScheme: shot.colorScheme ?? 'dark',
    deviceScaleFactor: 1,
    bypassCSP: true,
  });
  try {
    if (script.runAt === 'document-start')
      await context.addInitScript(script.code);
    const page = await context.newPage();
    page.on('pageerror', (err) =>
      console.warn(`  ${slug}/${shot.file}: page error: ${err.message}`),
    );
    await page.goto(shot.url, { waitUntil: 'load', timeout: 60_000 });
    if (script.runAt !== 'document-start') await page.evaluate(script.code);
    await page
      .waitForLoadState('networkidle', { timeout: 15_000 })
      .catch(() => {});
    if (shot.waitFor)
      await page.waitForSelector(shot.waitFor, { timeout: 15_000 });
    await page.waitForTimeout(shot.wait ?? 800);

    await mkdir(path.join(SHOTS, slug), { recursive: true });
    const out = path.join(SHOTS, slug, shot.file);
    await writeFile(out, await page.screenshot({ type: imageType(shot.file) }));
    console.log(`saved ${path.relative(ROOT, out)}`);
  } finally {
    await context.close();
  }
}

function imageType(file) {
  if (/\.png$/i.test(file)) return 'png';
  if (/\.jpe?g$/i.test(file)) return 'jpeg';
  throw new Error(`${file}: screenshots must be .png or .jpg`);
}

async function main() {
  const config = JSON.parse(await readFile(CONFIG, 'utf8'));
  const wanted = process.argv.slice(2);
  for (const slug of wanted) {
    if (!(slug in config))
      throw new Error(`no "${slug}" in site/screenshots.json`);
  }
  const slugs = wanted.length ? wanted : Object.keys(config);

  let browser;
  try {
    browser = await chromium.launch({
      executablePath: process.env.CHROMIUM_PATH,
    });
  } catch (err) {
    throw new Error(
      `Could not start Chromium (${err.message.split('\n')[0]}).\n` +
        'Install it once with `npx playwright-core install chromium`, ' +
        'or set CHROMIUM_PATH to a Chromium or Chrome binary.',
      { cause: err },
    );
  }
  let failed = 0;
  try {
    for (const slug of slugs) {
      const script = await payload(slug);
      for (const shot of config[slug]) {
        try {
          await shoot(browser, slug, shot, script);
        } catch (err) {
          failed++;
          console.error(
            `failed ${slug}/${shot.file}: ${err.message.split('\n')[0]}`,
          );
        }
      }
    }
  } finally {
    await browser.close();
  }
  if (failed) process.exit(1);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
