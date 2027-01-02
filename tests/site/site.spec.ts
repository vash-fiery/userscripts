import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readUserscripts } from '../../tools/scripts.ts';

const scripts = readUserscripts({ history: false });
const PAGES = ['', ...scripts.map((s) => `script/${s.slug}`)];
const installLinks = (path: string) => (path ? 1 : scripts.length);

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

// Two sizes and no others: text is 14px and code is 12px, and nothing is
// scaled to look larger or smaller than that.
async function expectTextSizes(page: Page) {
  const wrong = await page.evaluate(() =>
    [...document.body.querySelectorAll<HTMLElement>('*')]
      .filter((el) => {
        const { fontSize, fontFamily, transform, scale, zoom } =
          getComputedStyle(el);
        if (transform !== 'none' || scale !== 'none' || Number(zoom) !== 1) {
          return true;
        }
        const hasText = [...el.childNodes].some(
          (node) => node.nodeType === 3 && node.textContent?.trim(),
        );
        return (
          hasText && fontSize !== (/mono/i.test(fontFamily) ? '12px' : '14px')
        );
      })
      .map(
        (el) =>
          `${getComputedStyle(el).fontSize}: ${el.outerHTML.slice(0, 80)}`,
      ),
  );
  expect(wrong).toEqual([]);
}

for (const path of PAGES) {
  test(`/${path} works, fits and is accessible`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator('h1')).toBeVisible();
    if (path) await expect(page.locator('.source-code')).toBeVisible();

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
      installLinks(path),
    );
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
      'href',
      `https://vash-fiery.github.io/userscripts/${path}`,
    );
    await context.close();
  });
}

test('buttons, rows and headers stay compact', async ({ page }) => {
  for (const path of PAGES) {
    await page.goto(path);
    for (const [part, height] of Object.entries({
      button: 24,
      'card-header': 32,
      'table-row': 26,
    })) {
      for (const box of await page.locator(`[data-slot=${part}]`).all()) {
        expect((await box.boundingBox())!.height).toBeLessThanOrEqual(height);
      }
    }
  }
});

test('links change the page without loading it again', async ({ page }) => {
  const [script] = scripts;
  await page.goto('');
  await page.evaluate(() => Object.assign(window, { loadedOnce: true }));

  await page.getByRole('link', { name: script.name, exact: true }).tap();
  await expect(page).toHaveURL(
    new RegExp(`/userscripts/script/${script.slug}$`),
  );
  await expect(page).toHaveTitle(`${script.name}, a userscript`);
  await expect(page.locator('h1')).toHaveText(script.name);
  await expect(page.locator('h1')).toBeFocused();

  await page.getByRole('link', { name: 'All scripts' }).tap();
  await expect(page.locator('h1')).toHaveText(
    'Userscripts for Safari on iPhone',
  );
  expect(await page.evaluate(() => 'loadedOnce' in window)).toBe(true);
  expect(problems.get(page)).toEqual([]);
});

test('the source is highlighted and scrolls by itself', async ({ page }) => {
  const [script] = scripts;
  await page.goto(`script/${script.slug}`);
  const source = page.getByRole('region', { name: 'Source code' });
  await expect(source.locator('.line').first()).toHaveText('// ==UserScript==');
  await expect(source.locator('.line')).toHaveCount(script.lines);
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
