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

const searches = (requests: string[]) =>
  requests.filter((u) => new URL(u).pathname === '/search');

// Google answering a safe=off search by sending the browser elsewhere, as it
// does when SafeSearch is locked. (A script, since WebKit's request routing
// can't fake a 302 for a page load.)
const lockedGoogle = (to: (url: URL) => string) => ({
  'https://www.google.com/*': (url: URL) =>
    url.pathname === '/search' && url.searchParams.get('safe') === 'off'
      ? {
          body: `<script>location.replace(${JSON.stringify(to(url))})</script>`,
        }
      : google,
});

for (const [name, to] of [
  [
    'drops safe=off',
    (url: URL) => {
      url.searchParams.delete('safe');
      return url.href;
    },
  ],
  [
    'sets safe=active',
    (url: URL) => {
      url.searchParams.set('safe', 'active');
      return url.href;
    },
  ],
] as const) {
  test(`does not loop when Google ${name}`, async ({ context, page }) => {
    const requests = await serve(context, lockedGoogle(to));
    const warnings: string[] = [];
    page.on(
      'console',
      (m) => m.type() === 'warning' && warnings.push(m.text()),
    );
    await page.goto('https://www.google.com/search?q=test');
    await page.waitForTimeout(1500);
    // The search, the one redirect to safe=off, and Google's redirect back.
    expect(searches(requests)).toHaveLength(3);
    expect(new URL(page.url()).searchParams.get('q')).toBe('test');
    expect(warnings.join()).toContain('SafeSearch back on');
  });
}

test('does not loop when Google redirects on its server', async ({
  browser,
}, testInfo) => {
  // Real Google bounces with a 302, so the script never runs on the
  // safe=off page: only the note it made before redirecting stops the loop.
  // Here the safe=off page can't write that arrival note, and Google's
  // bounce goes through /bounce, which the script ignores. A context of its
  // own, so the storage block is in place before the userscript runs.
  const context = await browser.newContext(testInfo.project.use);
  await context.addInitScript(() => {
    if (new URL(location.href).searchParams.get('safe') === 'off')
      Storage.prototype.setItem = () => {};
  });
  await installUserscript(context, 'google-safesearch-off');
  const requests = await serve(context, {
    'https://www.google.com/bounce*': (url) => ({
      body: `<script>location.replace(${JSON.stringify(url.searchParams.get('to'))})</script>`,
    }),
    'https://www.google.com/*': (url) =>
      url.searchParams.get('safe') === 'off'
        ? {
            body: `<script>location.replace('/bounce?to=' + encodeURIComponent('/search?q=test'))</script>`,
          }
        : google,
  });
  const page = await context.newPage();
  await page.goto('https://www.google.com/search?q=test');
  await page.waitForTimeout(1500);
  expect(searches(requests)).toHaveLength(3);
  await context.close();
});

test('does not redirect when it cannot note the redirect', async ({
  browser,
}, testInfo) => {
  // A context of its own, so storage breaks before the userscript runs.
  const context = await browser.newContext(testInfo.project.use);
  await context.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    };
  });
  await installUserscript(context, 'google-safesearch-off');
  const requests = await serve(context, { 'https://www.google.com/*': google });
  const page = await context.newPage();
  await page.goto('https://www.google.com/search?q=test');
  await page.waitForTimeout(500);
  expect(searches(requests)).toHaveLength(1);
  await context.close();
});

test('treats another tab of the same search as a new search', async ({
  context,
  page,
}) => {
  await serve(
    context,
    lockedGoogle((url) => url.href.replace('safe=off', 'safe=active')),
  );
  await page.goto('https://www.google.com/search?q=test');
  await page.waitForTimeout(1000);
  await serve(context, { 'https://www.google.com/*': google });
  await page.goto('https://www.google.com/search?q=test&tbm=isch');
  await page.waitForURL(/safe=off/);
});

test('redirects the same search again later', async ({ context, page }) => {
  await serve(context, { 'https://www.google.com/*': google });
  await page.goto('https://www.google.com/search?q=test');
  await page.waitForURL(/safe=off/);
  // As if the redirect was 35 seconds ago. (Playwright's fake clock starts
  // after document-start scripts, so it can't stand in for this.)
  await page.evaluate(() => {
    const key = 'google-safesearch-off:redirect';
    const guard = JSON.parse(sessionStorage.getItem(key)!);
    guard.at -= 35_000;
    sessionStorage.setItem(key, JSON.stringify(guard));
  });
  await page.goto('https://www.google.com/search?q=test');
  await page.waitForURL(/safe=off/);
});

test('still redirects other searches after Google sent one back', async ({
  context,
  page,
}) => {
  await serve(
    context,
    lockedGoogle((url) => url.href.replace('safe=off', 'safe=active')),
  );
  await page.goto('https://www.google.com/search?q=locked');
  await page.waitForTimeout(1000);
  await serve(context, { 'https://www.google.com/*': google });
  await page.goto('https://www.google.com/search?q=other');
  await page.waitForURL(/safe=off/);
});

// The page-load redirect would add safe=off anyway, so these check that the
// first request for the search already has it.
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
