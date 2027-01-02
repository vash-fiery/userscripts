import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { matchAddress } from '../../site/src/lib/match.ts';
import { readUserscripts } from '../../tools/scripts.ts';

const scripts = readUserscripts({ history: false });
const PAGES = ['', ...scripts.map((s) => `script/${s.slug}`)];
// One in each row of the table, and one for the selected script.
const INSTALL_LINKS = scripts.length + 1;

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

// The size of every text and field: 14px, 12px for code, never over 15px.
async function expectTextSizes(page: Page) {
  const wrong = await page.evaluate(() =>
    [...document.body.querySelectorAll<HTMLElement>('*')]
      .filter(
        (el) =>
          el.matches('input') ||
          [...el.childNodes].some(
            (node) => node.nodeType === 3 && node.textContent?.trim(),
          ),
      )
      .map((el) => {
        const { fontSize, fontFamily } = getComputedStyle(el);
        return {
          el,
          size: parseFloat(fontSize),
          mono: /mono/i.test(fontFamily),
        };
      })
      .filter(({ size, mono }) => (mono ? size !== 12 : size > 15))
      .map(({ el, size }) => `${size}px: ${el.outerHTML.slice(0, 80)}`),
  );
  expect(wrong).toEqual([]);
  await expect(page.locator('body')).toHaveCSS('font-size', '14px');
}

for (const path of PAGES) {
  test(`/${path} works, fits and is accessible`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator('h1')).toBeVisible();
    await expect(
      page.getByRole('region', { name: 'Source code' }),
    ).toBeVisible();

    await expectToFit(page);
    await expectTextSizes(page);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0].html}`)).toEqual([]);
    expect(problems.get(page)).toEqual([]);
  });

  test(`/${path} is complete without JavaScript`, async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(new URL(path, test.info().project.use.baseURL).href);
    await expect(page.getByRole('link', { name: /^Install/ })).toHaveCount(
      INSTALL_LINKS,
    );
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
      'href',
      `https://vash-fiery.github.io/userscripts/${path}`,
    );
    await context.close();
  });
}

test('a tap in the table selects a script without loading the page', async ({
  page,
}) => {
  const last = scripts.at(-1)!;
  await page.goto('');
  await expect(page.locator('h1')).toHaveText(
    'Userscripts for Safari on iPhone',
  );
  await page.evaluate(() => Object.assign(window, { loadedOnce: true }));

  const selected = page.locator('tr a[aria-current]');
  await expect(selected).toContainText(scripts[0].name);
  await page
    .getByRole('row', { name: last.name })
    .getByRole('link')
    .first()
    .tap();
  await expect(selected).toContainText(last.name);
  await expect(page).toHaveURL(new RegExp(`/userscripts/script/${last.slug}$`));
  await expect(page).toHaveTitle(`${last.name}, a userscript`);
  await expect(page.locator('h1')).toHaveText(last.name);

  await page.goBack();
  await expect(
    page.getByRole('heading', { name: scripts[0].name }),
  ).toBeVisible();
  expect(await page.evaluate(() => 'loadedOnce' in window)).toBe(true);
  expect(problems.get(page)).toEqual([]);
});

test('a link can be tried on a script', async ({ page }) => {
  for (const script of scripts) {
    await page.goto(`script/${script.slug}`);
    const field = page.getByRole('textbox', { name: 'Try a link' });
    for (const url of [
      'https://greasyfork.org/en/scripts',
      'https://www.google.com/search?q=cats',
    ]) {
      await field.fill(url.replace('https://', ''));
      await expect(
        page.getByText(
          matchAddress(script, url)
            ? 'Runs on this page'
            : 'Doesn’t run on this page',
        ),
      ).toBeVisible();
    }
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0].html}`)).toEqual([]);
    await field.fill('cats');
    await expect(page.getByText('That isn’t a link yet.')).toBeVisible();
  }
});

test('the source is highlighted and scrolls by itself', async ({ page }) => {
  await page.goto('');
  const source = page.getByRole('region', { name: 'Source code' });
  await expect(source.locator('.line').first()).toHaveText('// ==UserScript==');
  await expect(source.locator('.line')).toHaveCount(scripts[0].lines);
  await expectToFit(page);
});

test('Install serves the script as it is in the repository', async ({
  page,
  request,
}) => {
  const [script] = scripts;
  await page.goto(`script/${script.slug}`);
  const install = page.getByRole('link', { name: /^Install/ }).first();
  const response = await request.get((await install.getAttribute('href'))!);
  expect(response.headers()['content-type']).toContain('text/javascript');
  expect((await response.body()).byteLength).toBe(script.bytes);
});

test('unknown addresses get the not-found page', async ({ page }) => {
  const response = await page.goto('script/nothing-here');
  expect(response?.status()).toBe(404);
  await page.getByRole('link', { name: 'See the scripts' }).tap();
  await expect(page.locator('h1')).toHaveText(
    'Userscripts for Safari on iPhone',
  );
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
