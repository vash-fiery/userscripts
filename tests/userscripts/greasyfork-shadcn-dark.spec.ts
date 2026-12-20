import { expect, test, type Page } from '@playwright/test';
import { installUserscript, scriptsRun, serve } from './harness.ts';

// A cut-down Greasy Fork page: its light stylesheet and the markup the theme
// restyles.
const SITE_CSS = `body { background: #fff; color: #000; font-family: serif; }
#main-header { background: #670000; }`;

const PAGE = `<!doctype html>
<html><head>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Greasy Fork</title>
  <link rel="stylesheet" href="/site.css">
</head><body>
  <header id="main-header"><div class="width-constraint">
    <a id="site-name" href="/en">Greasy Fork</a>
  </div></header>
  <div class="width-constraint"><section class="text-content">
    <h2>Greasy Fork</h2>
    <p>Userscripts make the web better.</p>
    <a class="install-link" href="#">Install this script</a>
  </section></div>
</body></html>`;

const site = {
  'https://greasyfork.org/site.css': {
    body: SITE_CSS,
    contentType: 'text/css',
  },
  'https://greasyfork.org/*': { body: PAGE },
};

const luminance = (page: Page, selector: string) =>
  page.$eval(selector, (el) => {
    const [r, g, b] = getComputedStyle(el)
      .backgroundColor.match(/[\d.]+/g)!
      .map(Number);
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  });

test.beforeEach(async ({ context }) => {
  await installUserscript(context, 'greasyfork-shadcn-dark');
  await serve(context, site);
});

test('applies the dark theme', async ({ page }) => {
  await page.goto('https://greasyfork.org/en');
  await expect(page.locator('html')).toHaveClass(/gf-shadcn-dark/);
  expect(await luminance(page, 'body')).toBeLessThan(0.1);
  await expect(
    page.locator('meta[name="theme-color"]#gf-shadcn-meta'),
  ).toHaveAttribute('content', '#09090b');
});

test('keeps its styles after the site’s', async ({ page }) => {
  await page.goto('https://greasyfork.org/en');
  await page.evaluate(() => {
    const late = document.createElement('style');
    late.textContent = 'body { background: #fff !important; }';
    document.head.append(late);
  });
  await expect
    .poll(() => page.evaluate(() => document.head.lastElementChild?.id))
    .toBe('gf-shadcn-dark');
});

test('the toggle switches the theme off and remembers it', async ({ page }) => {
  await page.goto('https://greasyfork.org/en');
  const toggle = page.locator('#gf-shadcn-toggle');
  await expect(toggle).toHaveAttribute('aria-label', /default theme/);

  await toggle.tap();
  await expect(page.locator('html')).not.toHaveClass(/gf-shadcn-dark/);
  expect(await luminance(page, 'body')).toBeGreaterThan(0.9);
  await expect(toggle).toHaveAttribute('aria-label', /shadcn dark theme/);

  await page.reload();
  await expect(page.locator('html')).not.toHaveClass(/gf-shadcn-dark/);

  await page.locator('#gf-shadcn-toggle').tap();
  await expect(page.locator('html')).toHaveClass(/gf-shadcn-dark/);
});

test('the toggle is a comfortable tap target', async ({ page }) => {
  await page.goto('https://greasyfork.org/en');
  const box = await page.locator('#gf-shadcn-toggle').boundingBox();
  expect(box!.width).toBeGreaterThanOrEqual(44);
  expect(box!.height).toBeGreaterThanOrEqual(44);
});

test('only runs on greasyfork.org', async ({ context, page }) => {
  await serve(context, { 'https://example.com/*': { body: PAGE } });
  await page.goto('https://example.com/en');
  expect(await scriptsRun(page)).toEqual([]);
});

test('screenshot', async ({ page }, testInfo) => {
  await page.goto('https://greasyfork.org/en');
  await testInfo.attach('iPhone', {
    body: await page.screenshot(),
    contentType: 'image/png',
  });
});
