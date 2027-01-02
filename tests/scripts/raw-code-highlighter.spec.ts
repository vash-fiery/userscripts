import { expect, test } from '@playwright/test';
import { installUserscript, runMenuCommand, serve } from './harness.ts';

// The script only auto-beautifies a file with a line over 500 characters.
const MINIFIED_CSS = Array.from(
  { length: 8 },
  (_, i) =>
    `.card-${i}{padding:1rem;border:1px solid #ddd;color:#111}@media (max-width:600px){.card-${i}{padding:.5rem}}`,
).join('');
const JSON_TEXT = '{"name":"demo","tags":["a","b"],"nested":{"ok":true}}';
const ARTICLE = `<!doctype html>
<html><head><meta name="viewport" content="width=device-width"><title>Post</title></head>
<body><h1>A post</h1><p>Some code:</p>
<pre><code class="language-javascript">function add(a, b) {
  return a + b;
}</code></pre></body></html>`;

// Code with no class, type or extension to say what it is, keyed by id.
// The value's language is the id up to the first dash.
const UNLABELLED: Record<string, string> = {
  javascript: 'function add(a, b) {\n  return a + b;\n}',
  css: '.card {\n  padding: 1rem;\n  color: #111;\n}',
  // CSS with words or symbols JavaScript also uses.
  'css-names': '.return-link { color: red; }\n.functions { margin: 0; }',
  'css-comment': '/* helper function for the grid */\n.grid { display: grid; }',
  'css-content': '.arrow::after { content: "=>"; color: red; }',
  'scss-mixin': '@mixin center {\n  display: grid;\n}',
  json: '{"name": "demo", "ok": true}',
  python: 'def add(a, b):\n    return a + b',
  go: 'func main() {\n\tfmt.Println("hi")\n}',
  rust: 'fn main() {\n    println!("hi");\n}',
};
// Code that a loose Go check would claim: a Makefile and Kotlin.
const NOT_GO: Record<string, string> = {
  makefile: 'CC := gcc\nall:\n\t$(CC) main.c',
  kotlin: 'package demo\n\nfun main() {\n  println("hi")\n}',
};
const escape = (s: string) =>
  s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!);
const SNIPPETS = `<!doctype html>
<html><head><meta name="viewport" content="width=device-width"><title>Snippets</title></head>
<body>${Object.entries({ ...UNLABELLED, ...NOT_GO })
  .map(([lang, code]) => `<pre><code id="${lang}">${escape(code)}</code></pre>`)
  .join('\n')}</body></html>`;

// Page blocks that must not lose anything, and one that a script updates.
const PAGE_BLOCKS = `<!doctype html>
<html><head><meta name="viewport" content="width=device-width"><title>Blocks</title>
<style>.hljs { background: rgb(0, 43, 54); }</style></head>
<body><h1>Blocks</h1>
<pre id="breaks">const a = 1;<br>const b = 2;</pre>
<pre id="lines"><code><div>const a = 1;</div><div>const b = 2;</div></code></pre>
<pre id="extras"><button>Copy</button>const a = 1; // <a href="/docs">docs</a></pre>
<pre><code id="none" class="language-none">select the file from the list</code></pre>
<pre><code id="site" class="hljs"><span class="hljs-keyword">const</span> a = 1;</code></pre>
<pre id="live"><code class="language-javascript"></code></pre>
<script>
  window.liveText = document.createTextNode('const npm = 1;');
  document.querySelector('#live code').append(liveText);
</script></body></html>`;
const PRE_PAGE = `<!doctype html>
<html><head><title>Notes</title></head>
<body><pre>Weather today, <a href="/more">more info</a></pre></body></html>`;

test.beforeEach(async ({ context }) => {
  await installUserscript(context, 'raw-code-highlighter');
  await serve(context, {
    'https://example.com/app.min.css': {
      body: MINIFIED_CSS,
      contentType: 'text/css',
    },
    'https://example.com/data.json': {
      body: JSON_TEXT,
      contentType: 'application/json',
    },
    'https://example.com/post': { body: ARTICLE },
    'https://example.com/snippets': { body: SNIPPETS },
    'https://example.com/blocks': { body: PAGE_BLOCKS },
    'https://example.com/pre-page': { body: PRE_PAGE },
    'https://example.com/LICENSE': {
      body: 'GNU GENERAL PUBLIC LICENSE\n\nEveryone is permitted to copy.',
      contentType: 'text/plain',
    },
    'https://example.com/app.jsx': {
      body: "function A() {return <p>Don't {name}</p>}",
      contentType: 'text/javascript',
    },
    'https://example.com/paste/rust': {
      body: UNLABELLED.rust,
      contentType: 'text/plain',
    },
  });
});

test('highlights and beautifies a raw CSS file', async ({ page }) => {
  await page.goto('https://example.com/app.min.css');
  await expect(page.locator('#rch-bar')).toBeVisible();
  const code = page.locator('#rch-pre code');
  await expect(code).toHaveClass(/language-css/);
  await expect(code.locator('span[class^="hljs-"]').first()).toBeVisible();
  await expect(page.locator('.rch-lang')).toContainText('CSS');
  // Minified, so it is beautified onto several lines, with line numbers.
  await expect(
    page.locator('#rch-bar button', { hasText: 'Beautify' }),
  ).toHaveAttribute('aria-pressed', 'true');
  const lines = await page.locator('#rch-gutter').textContent();
  expect(lines!.trim().split('\n').length).toBeGreaterThan(5);
});

test('highlights a raw JSON file', async ({ page }) => {
  await page.goto('https://example.com/data.json');
  await expect(page.locator('#rch-pre code')).toHaveClass(/language-json/);
  await expect(page.locator('#rch-pre .hljs-attr').first()).toHaveText(
    '"name"',
  );
});

test('Wrap, Raw and Copy work by tapping', async ({ page }) => {
  await page.goto('https://example.com/app.min.css');
  const button = (name: string) =>
    page.locator('#rch-bar button', { hasText: name });
  await expect(page.locator('#rch-pre code span').first()).toBeVisible();

  await button('Wrap').tap();
  await expect(page.locator('#rch-view')).toHaveClass(/rch-wrap/);
  await expect(button('Wrap')).toHaveAttribute('aria-pressed', 'true');

  await button('Raw').tap();
  await expect(page.locator('#rch-view')).toBeHidden();
  await expect(page.locator('body > pre').first()).toHaveText(MINIFIED_CSS);
  await button('Raw').tap();
  await expect(page.locator('#rch-view')).toBeVisible();

  await button('Copy').tap();
  await expect(page.locator('#rch-bar')).toContainText(/Copied|Copy failed/);
});

test('remembers Wrap across reloads', async ({ page }) => {
  await page.goto('https://example.com/app.min.css');
  await page.locator('#rch-bar button', { hasText: 'Wrap' }).tap();
  await page.reload();
  await expect(page.locator('#rch-view')).toHaveClass(/rch-wrap/);
});

test('leaves ordinary pages alone until asked', async ({ page }) => {
  await page.goto('https://example.com/post');
  await expect(page.locator('#rch-bar')).toHaveCount(0);
  await expect(page.locator('pre code span')).toHaveCount(0);

  await runMenuCommand(page, 'Highlight code blocks on this page');
  await expect(page.locator('pre code .hljs-keyword').first()).toHaveText(
    'function',
  );
});

test('can auto-highlight code on a site', async ({ page }) => {
  await page.goto('https://example.com/post');
  await runMenuCommand(page, 'Always highlight code on example.com');
  await page.waitForLoadState('load');
  await expect(page.locator('pre code .hljs-keyword').first()).toHaveText(
    'function',
  );
});

test('detects the language of unlabelled code blocks', async ({ page }) => {
  await page.goto('https://example.com/snippets');
  await runMenuCommand(page, 'Highlight code blocks on this page');
  for (const id of Object.keys(UNLABELLED)) {
    const lang = id.split('-')[0];
    await expect(page.locator(`#${id}`)).toHaveAttribute('data-rch', lang);
  }
  for (const id of Object.keys(NOT_GO)) {
    await expect(page.locator(`#${id}`)).toHaveAttribute('data-rch', /./);
    await expect(page.locator(`#${id}`)).not.toHaveAttribute('data-rch', 'go');
  }
});

test('detects the language of a raw file with no extension', async ({
  page,
}) => {
  await page.goto('https://example.com/paste/rust');
  await expect(page.locator('#rch-pre code')).toHaveClass(/language-rust/);
});

test('keeps line breaks, links and buttons in page code', async ({ page }) => {
  await page.goto('https://example.com/blocks');
  await runMenuCommand(page, 'Highlight code blocks on this page');
  const copy = page.locator('#breaks + pre');
  await expect(copy.locator('.hljs-keyword')).toHaveCount(2);
  expect(await copy.innerText()).toBe('const a = 1;\nconst b = 2;');
  await expect(page.locator('#lines div')).toHaveCount(2);
  await expect(page.locator('#lines')).toBeVisible();
  await expect(page.locator('#extras button')).toBeVisible();
  await expect(page.locator('#extras a')).toBeVisible();
  await expect(page.locator('#none')).toHaveAttribute('data-rch', 'plaintext');
});

test('leaves the colours of code the site highlights', async ({ page }) => {
  await page.goto('https://example.com/blocks');
  await runMenuCommand(page, 'Highlight code blocks on this page');
  await expect(page.locator('#site')).toHaveCSS(
    'background-color',
    'rgb(0, 43, 54)',
  );
});

test('follows a page that changes highlighted code', async ({ page }) => {
  await page.goto('https://example.com/blocks');
  await runMenuCommand(page, 'Highlight code blocks on this page');
  const copy = page.locator('#live + pre[data-rch-copy]');
  await expect(copy).toHaveText('const npm = 1;');
  // The page's block is hidden, and still holds its code once.
  await expect(page.locator('#live')).toBeHidden();
  expect(await page.locator('#live').textContent()).toBe('const npm = 1;');

  await page.evaluate(() => {
    (window as unknown as { liveText: Text }).liveText.data = 'const yarn = 2;';
  });
  await expect(copy).toHaveText('const yarn = 2;');
  await expect(copy.locator('.hljs-keyword')).toHaveText('const');

  await page.evaluate(() => document.querySelector('#live')!.remove());
  await expect(page.getByText('const yarn = 2;')).toHaveCount(0);
});

test('leaves a page that is one <pre> with links alone', async ({ page }) => {
  await page.goto('https://example.com/pre-page');
  await expect(page.locator('#rch-bar')).toHaveCount(0);
  await expect(page.locator('a')).toBeVisible();
});

test('shows prose files as plain text', async ({ page }) => {
  await page.goto('https://example.com/LICENSE');
  await expect(page.locator('.rch-lang')).toContainText('Plain text');
});

test('beautifies JSX without breaking its text', async ({ page }) => {
  await page.goto('https://example.com/app.jsx');
  await page.locator('#rch-bar button', { hasText: 'Beautify' }).tap();
  await expect(page.locator('#rch-pre code')).toContainText(
    "return <p>Don't {name}</p>",
  );
  await expect(page.locator('#rch-gutter')).toContainText('2');
});

test('has comfortable tap targets', async ({ page }) => {
  await page.goto('https://example.com/data.json');
  for (const button of await page.locator('#rch-bar button').all()) {
    const box = await button.boundingBox();
    expect(box!.width).toBeGreaterThanOrEqual(44);
    expect(box!.height).toBeGreaterThanOrEqual(44);
  }
});

test('screenshot', async ({ page }, testInfo) => {
  await page.goto('https://example.com/app.min.css');
  await expect(page.locator('#rch-pre code span').first()).toBeVisible();
  await testInfo.attach('iPhone', {
    body: await page.screenshot(),
    contentType: 'image/png',
  });
});
