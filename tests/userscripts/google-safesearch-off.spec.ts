import { expect, test } from '@playwright/test';
import { installUserscript, scriptsRun, serve } from './harness.ts';

const GOOGLE_PAGE = `<!doctype html>
<html><head><meta name="viewport" content="width=device-width"><title>Google</title></head>
<body>
  <form id="search" action="/search" method="get">
    <input name="q" value="cats" aria-label="Search">
    <button type="submit">Search</button>
  </form>
  <p><a id="result" href="/search?q=dogs">Dogs</a></p>
  <p><a id="maps" href="/maps?q=dogs">Maps</a></p>
  <button id="push" type="button" onclick="history.pushState({}, '', '/search?q=birds')">Birds</button>
</body></html>`;

const google = { body: GOOGLE_PAGE };
const safe = (url: string) => new URL(url).searchParams.getAll('safe');

test.beforeEach(async ({ context }) => {
  await installUserscript(context, 'google-safesearch-off');
});

test('adds safe=off to a search', async ({ context, page }) => {
  await serve(context, { 'https://www.google.com/*': google });
  await page.goto('https://www.google.com/search?q=test');
  await page.waitForURL(/safe=off/);
  expect(safe(page.url())).toEqual(['off']);
  expect(new URL(page.url()).searchParams.get('q')).toBe('test');
});

test('replaces another safe value', async ({ context, page }) => {
  await serve(context, { 'https://www.google.com/*': google });
  await page.goto('https://www.google.com/search?q=test&safe=active');
  await page.waitForURL(/safe=off/);
  expect(safe(page.url())).toEqual(['off']);
});

test('runs on country domains', async ({ context, page }) => {
  await serve(context, {
    'https://www.google.co.uk/*': google,
    'https://www.google.de/*': google,
  });
  for (const host of ['www.google.co.uk', 'www.google.de']) {
    await page.goto(`https://${host}/search?q=test`);
    await page.waitForURL(/safe=off/);
    expect(new URL(page.url()).host).toBe(host);
  }
});

test('does not reload a search that already has safe=off', async ({
  context,
  page,
}) => {
  const requests = await serve(context, { 'https://www.google.com/*': google });
  await page.goto('https://www.google.com/search?q=test&safe=off');
  await page.waitForLoadState('load');
  await page.waitForTimeout(300);
  expect(requests.filter((u) => u.includes('/search'))).toHaveLength(1);
});

// The page-load redirect would add safe=off anyway, so these check that the
// first request for the search already has it.
const searches = (requests: string[]) =>
  requests.filter((u) => new URL(u).pathname === '/search');

test('fixes a tapped search link', async ({ context, page }) => {
  const requests = await serve(context, { 'https://www.google.com/*': google });
  await page.goto('https://www.google.com/');
  await page.tap('#result');
  await page.waitForURL(/q=dogs/);
  expect(searches(requests).map(safe)).toEqual([['off']]);
});

test('leaves links outside /search alone', async ({ context, page }) => {
  await serve(context, { 'https://www.google.com/*': google });
  await page.goto('https://www.google.com/');
  await page.tap('#maps');
  await page.waitForURL(/\/maps/);
  expect(safe(page.url())).toEqual([]);
});

test('adds safe=off when the search box is submitted', async ({
  context,
  page,
}) => {
  const requests = await serve(context, { 'https://www.google.com/*': google });
  await page.goto('https://www.google.com/');
  await page.fill('input[name="q"]', 'otters');
  await page.tap('button[type="submit"]');
  await page.waitForURL(/q=otters/);
  expect(searches(requests).map(safe)).toEqual([['off']]);
});

test('adds safe=off to in-page navigation', async ({ context, page }) => {
  await serve(context, { 'https://www.google.com/*': google });
  await page.goto('https://www.google.com/');
  await page.tap('#push');
  const href = await page.evaluate(() => location.href);
  expect(new URL(href).searchParams.get('q')).toBe('birds');
  expect(safe(href)).toEqual(['off']);
});

test('only runs on Google', async ({ context, page }) => {
  await serve(context, {
    'https://www.example.com/*': google,
    'https://www.google.com.evil.example/*': google,
  });
  for (const url of [
    'https://www.example.com/search?q=test',
    'https://www.google.com.evil.example/search?q=test',
  ]) {
    await page.goto(url);
    expect(await scriptsRun(page)).toEqual([]);
    expect(safe(page.url())).toEqual([]);
  }
});

test('screenshot', async ({ context, page }, testInfo) => {
  await serve(context, { 'https://www.google.com/*': google });
  await page.goto('https://www.google.com/search?q=test');
  await page.waitForURL(/safe=off/);
  await testInfo.attach('iPhone', {
    body: await page.screenshot(),
    contentType: 'image/png',
  });
});
