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

// Greasy Fork's own rules that the theme has to work with.
const PARTS_CSS = `
#main-header h1 { font-size: 72px; margin: 0; }
#mobile-nav { display: none; }
@media (max-width: 920px) { #site-nav { display: none; } #mobile-nav { display: block; } }
.mobile-nav-opener { position: absolute; right: 0; top: 0; font-size: 8.3vw; }
#main-header .width-constraint { position: relative; }
.ace-tm { background: #fff; color: black; }
.ace-tm .ace_keyword { color: blue; }`;
const PARTS = `<!doctype html>
<html><head>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Greasy Fork</title><style>${PARTS_CSS}</style>
</head><body>
  <header id="main-header"><div class="width-constraint">
    <div id="site-name"><div id="site-name-text"><h1>Greasy Fork</h1></div></div>
    <div id="site-nav"><nav><li><a href="/en">Scripts</a></li></nav></div>
    <div id="mobile-nav"><div class="mobile-nav-opener">☰</div></div>
  </div></header>
  <main class="width-constraint">
    <input type="text" id="field">
    <div class="pagination"><a href="?page=2">2</a></div>
    <div id="ace-editor" class="ace_editor ace-tm"><span id="name">name</span>
      <span class="ace_keyword">const</span></div>
    <div class="code-container"><pre class="prettyprint linenums"><ol class="linenums">
      <li class="L0">code</li></ol></pre></div>
    <dialog open><footer class="modal__footer">
      <button class="modal__btn modal__cancel">Cancel</button>
      <button class="modal__btn modal__accept">Install</button>
    </footer></dialog>
    <div style="height: 1500px"></div>
    <div class="comment" id="comment-1">First</div>
    <div style="height: 1500px"></div>
  </main>
</body></html>`;

const site = {
  'https://greasyfork.org/parts': { body: PARTS },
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

// iPhone Pro Max in landscape: the width left between the safe areas, and the
// whole screen. Greasy Fork swaps its header at 920px.
for (const width of [832, 956]) {
  test(`fits a phone in landscape (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 400 });
    await page.goto('https://greasyfork.org/parts');
    await expect(page.locator('#field')).toHaveCSS('font-size', '16px');
    const link = await page.locator('.pagination a').boundingBox();
    expect(link!.height).toBeGreaterThanOrEqual(44);

    // Scrolled down, the header is small or gone.
    await page.evaluate(() => window.scrollTo(0, 1000));
    const header = await page.locator('#main-header').boundingBox();
    expect(header!.y + header!.height).toBeLessThanOrEqual(64);
  });
}

test('a linked comment starts below the header', async ({ page }) => {
  await page.goto('https://greasyfork.org/parts#comment-1');
  const header = await page.locator('#main-header').boundingBox();
  await expect
    .poll(async () => (await page.locator('#comment-1').boundingBox())!.y)
    .toBeGreaterThanOrEqual(header!.height);
  const comment = await page.locator('#comment-1').boundingBox();
  expect(comment!.y).toBeLessThan(150);
});

test('the script editor is readable in light mode', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('https://greasyfork.org/parts');
  expect(await luminance(page, '#ace-editor')).toBeLessThan(0.1);
  await expect(page.locator('#name')).toHaveCSS('color', 'rgb(212, 212, 216)');
  await expect(page.locator('.ace_keyword')).not.toHaveCSS(
    'color',
    'rgb(0, 0, 255)',
  );
});

test('leaves room for five-digit line numbers', async ({ page }) => {
  await page.goto('https://greasyfork.org/parts');
  const [padding, size] = await page.$eval('ol.linenums', (el) => {
    const style = getComputedStyle(el);
    return [parseFloat(style.paddingLeft), parseFloat(style.fontSize)];
  });
  // Monospace digits are about 0.6em wide; "10000." and a gap.
  expect(padding / size).toBeGreaterThanOrEqual(4.5);
});

test('the dialog’s Install button stands out from Cancel', async ({ page }) => {
  await page.goto('https://greasyfork.org/parts');
  const image = (name: string) =>
    page.$eval(name, (el) => getComputedStyle(el).backgroundImage);
  expect(await image('.modal__accept')).toContain('rgb(255, 255, 255)');
  expect(await image('.modal__cancel')).not.toContain('rgb(255, 255, 255)');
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
