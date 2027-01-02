import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { matchAddress } from '../../site/src/lib/match.ts';
import { readUserscripts } from '../../tools/scripts.ts';

const scripts = readUserscripts({ history: false });
const runOn = (url: string) =>
  scripts.filter((script) => matchAddress(script, url)).length;
const PAGES = [
  '',
  'check',
  'setup',
  ...scripts.flatMap((s) => [`script/${s.slug}`, `source/${s.slug}`]),
];
const installLinks = (path: string) =>
  path === 'check' ? 0 : path.includes('/') ? 1 : scripts.length;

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

async function expectToFit(page: Page) {
  // Not innerWidth: on a phone it grows with a page that is too wide.
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

// Every text and field, at the size it's drawn: a field on a phone is a 16px
// one scaled down, so that Safari doesn't zoom in on it.
async function expectSmallText(page: Page) {
  const large = await page.evaluate(() =>
    [...document.body.querySelectorAll<HTMLElement>('*')]
      .filter(
        (el) =>
          el.matches('input') ||
          [...el.childNodes].some(
            (node) => node.nodeType === 3 && node.textContent?.trim(),
          ),
      )
      .map((el) => {
        const scale = parseFloat(getComputedStyle(el).scale) || 1;
        return [parseFloat(getComputedStyle(el).fontSize) * scale, el] as const;
      })
      .filter(([size]) => size > 15)
      .map(([size, el]) => `${size}px: ${el.outerHTML.slice(0, 80)}`),
  );
  expect(large).toEqual([]);
}

for (const path of PAGES) {
  test(`/${path} works, fits and is accessible`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator('h1')).toBeVisible();
    await page.waitForLoadState('networkidle');

    await expectToFit(page);
    await expectSmallText(page);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0].html}`)).toEqual([]);
    expect(problems.get(page)).toEqual([]);
  });

  test(`/${path} is complete without JavaScript`, async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(new URL(path, test.info().project.use.baseURL).href);
    await expect(page.getByRole('link', { name: /^Install/ })).toHaveCount(
      installLinks(path),
    );
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
      'href',
      `https://vash-fiery.github.io/userscripts/${path}`,
    );
    await context.close();
  });
}

test('switches turn the scripts on the phones on and off', async ({ page }) => {
  const [script] = scripts;
  await page.goto('');
  const title = page.locator('h1');
  const all = page.getByRole('switch', { name: 'All scripts' });
  const one = page.getByRole('switch', { name: script.name });
  const phone = (state: string) =>
    page.getByRole('img', { name: `with ${script.name} ${state}` });

  await expect(title).toHaveText('Safari with scripts on');
  await expect(phone('on')).toBeVisible();

  await one.tap();
  await expect(phone('off')).toBeVisible();
  await expect(title).toHaveText('Safari with scripts on');

  await all.tap();
  await expect(title).toHaveText('Safari with scripts off');
  await expect(page.getByRole('switch', { checked: true })).toHaveCount(0);

  await all.tap();
  await expect(phone('on')).toBeVisible();
  await expect(page.getByRole('switch', { checked: false })).toHaveCount(0);
});

test('Check shows which scripts run on a page', async ({ page }) => {
  await page.goto('check');
  const box = page.getByRole('textbox', {
    name: 'Which scripts run on this page?',
  });
  const runs = page.getByText('Runs', { exact: true });
  // Under 16px, Safari on iPhone zooms in on a field that gets focus.
  await expect(box).toHaveCSS('font-size', '16px');
  for (const url of [
    'https://greasyfork.org/en/scripts',
    'https://www.google.com/search?q=cats',
  ]) {
    await box.fill(url.replace('https://', ''));
    await expect(runs).toHaveCount(runOn(url));
    await expect(page.getByText('Doesn’t run')).toHaveCount(
      scripts.length - runOn(url),
    );
  }
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0].html}`)).toEqual([]);

  await box.fill('cats');
  await expect(page.getByText('A link looks like')).toBeVisible();
  await expect(runs).toHaveCount(0);
});

test('setup steps stay ticked when the page loads again', async ({ page }) => {
  await page.goto('setup');
  await page.getByRole('checkbox', { name: 'Get Tampermonkey' }).tap();
  await expect(page.getByText('1 of 3 done')).toBeVisible();
  await page.reload();
  await expect(page.getByText('1 of 3 done')).toBeVisible();
  expect(problems.get(page)).toEqual([]);
});

test('links change the page without loading it again', async ({ page }) => {
  const [script] = scripts;
  await page.goto('');
  await page.evaluate(() => Object.assign(window, { loadedOnce: true }));

  await page.getByRole('link', { name: `Look closer at ${script.name}` }).tap();
  await expect(page).toHaveURL(
    new RegExp(`/userscripts/script/${script.slug}$`),
  );
  await expect(page).toHaveTitle(`${script.name}, a userscript`);
  await expect(page.locator('h1')).toHaveText(script.name);

  const dock = page.getByRole('navigation', { name: 'Main' });
  await dock.getByRole('link', { name: 'Set up' }).tap();
  await expect(page.locator('h1')).toHaveText('Get Safari ready');

  await page.goBack();
  await expect(page.locator('h1')).toHaveText(script.name);
  expect(await page.evaluate(() => 'loadedOnce' in window)).toBe(true);
  expect(problems.get(page)).toEqual([]);
});

test('a script leads to its highlighted source', async ({ page }) => {
  const [script] = scripts;
  await page.goto(`script/${script.slug}`);
  await page.getByRole('link', { name: /^Read all/ }).tap();
  await expect(page).toHaveURL(new RegExp(`/source/${script.slug}$`));
  const source = page.getByRole('region', { name: 'Source code' });
  await expect(source.locator('.line').first()).toHaveText('// ==UserScript==');
  await expectToFit(page);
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
  await page.getByRole('link', { name: 'See the scripts' }).tap();
  await expect(page.locator('h1')).toHaveText(/^Safari with scripts/);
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
