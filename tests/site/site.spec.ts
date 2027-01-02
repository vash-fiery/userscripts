import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { matchAddress } from '../../site/src/lib/match.ts';
import { readUserscripts } from '../../tools/scripts.ts';

const scripts = readUserscripts({ history: false });
const runOn = (url: string) =>
  scripts.filter((script) => matchAddress(script, url)).length;
const PAGES = ['', ...scripts.map((s) => `script/${s.slug}`)];

// A page that throws, breaks its Content-Security-Policy or doesn't match its
// prerendered HTML says so in the console.
const problems = new WeakMap<Page, string[]>();
test.beforeEach(({ page }) => {
  const found: string[] = [];
  problems.set(page, found);
  page.on('pageerror', (error) => found.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') found.push(message.text());
  });
});

for (const path of PAGES) {
  test(`/${path} works, fits and is accessible`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator('h1')).toBeVisible();
    await page.waitForLoadState('networkidle');

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0].html}`)).toEqual([]);
    expect(problems.get(page)).toEqual([]);
  });

  test(`/${path} is complete without JavaScript`, async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(new URL(path, test.info().project.use.baseURL).href);
    await expect(page.getByRole('link', { name: /^Install/ })).toHaveCount(
      path ? 1 : scripts.length,
    );
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
      'href',
      `https://vash-fiery.github.io/userscripts/${path}`,
    );
    await context.close();
  });
}

test('the address bar shows which scripts run there', async ({ page }) => {
  await page.goto('');
  const bar = page.getByRole('textbox', { name: 'Address or search' });
  const title = page.locator('#scripts');
  const runsHere = page.getByText('Runs here');

  await bar.fill('greasyfork.org/en/scripts');
  const count = runOn('https://greasyfork.org/en/scripts');
  await expect(title).toHaveText(`${count} scripts run on greasyfork.org`);
  await expect(runsHere).toHaveCount(count);
  await expect(page.getByText('These don’t run there')).toBeVisible();

  await bar.fill('safesearch');
  await expect(title).toHaveText(
    `1 of ${scripts.length} scripts match “safesearch”`,
  );
  await expect(runsHere).toHaveCount(0);

  await page.getByRole('button', { name: 'Clear' }).tap();
  await expect(title).toHaveText('All scripts');
  await expect(bar).toBeFocused();

  await page.getByRole('button', { name: 'Google' }).tap();
  await expect(title).toHaveText(
    `${runOn('https://www.google.com/search?q=cats')} scripts run on www.google.com`,
  );
});

test('a script page shows its highlighted source', async ({ page }) => {
  const [script] = scripts;
  await page.goto(`script/${script.slug}`);
  await page.getByRole('tab', { name: 'Source' }).tap();
  const source = page.getByRole('region', { name: 'Source code' });
  await expect(source.locator('.line').first()).toHaveText('// ==UserScript==');
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0].html}`)).toEqual([]);
});

test('Install serves the script as it is in the repository', async ({
  page,
  request,
}) => {
  const [script] = scripts;
  await page.goto(`script/${script.slug}`);
  const install = page.getByRole('link', { name: /^Install/ });
  const response = await request.get((await install.getAttribute('href'))!);
  expect(response.headers()['content-type']).toContain('text/javascript');
  expect((await response.body()).byteLength).toBe(script.bytes);
});

test('unknown addresses get the not-found page', async ({ page }) => {
  const response = await page.goto('script/nothing-here');
  expect(response?.status()).toBe(404);
  await page.getByRole('link', { name: 'See all scripts' }).tap();
  await expect(page.locator('h1')).toHaveText(/Userscripts for/);
});

test('the Worker sends the bare domain and old links on', async ({
  request,
}) => {
  const old = { '/': '/userscripts/' };
  for (const { slug } of scripts) {
    Object.assign(old, {
      [`/script/${slug}`]: `/userscripts/script/${slug}`,
      [`/scripts/${slug}.user.js`]: `/userscripts/scripts/${slug}.user.js`,
    });
  }
  for (const [from, to] of Object.entries(old)) {
    const response = await request.get(from);
    expect(response.status(), from).toBe(200);
    expect(new URL(response.url()).pathname).toBe(to);
  }
});
