#!/usr/bin/env node
// Builds the project website into _site/ from the built userscripts.
//
// Every page comes from the scripts' metadata blocks and git history, so
// adding a script to src/ and running `npm run build` is enough for it to
// appear. The site is static and loads nothing from other origins: the
// source code is highlighted here at build time.
//
//   _site/index.html                    the collection, with filters
//   _site/scripts/<slug>/index.html     one page per script
//   _site/scripts/<slug>/source.html    highlighted source, for card previews
//   _site/assets/                       CSS, JS, favicon
//
// Screenshots are optional: put images in site/screenshots/<slug>/ and they
// appear on that script's page in file-name order. The file name, minus any
// leading number, becomes the caption: 01-settings-menu.png -> "Settings menu".
//
// Usage:
//   node tools/site.mjs             write _site/
//   node tools/site.mjs --out dir   write somewhere else

import {
  readdir,
  readFile,
  writeFile,
  mkdir,
  copyFile,
  rm,
} from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { META_RE, parseMeta } from './meta.mjs';
import { highlightLines } from './highlight.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPTS = path.join(ROOT, 'scripts');
const SITE = path.join(ROOT, 'site');
const SHOTS = path.join(SITE, 'screenshots');
const REPO = 'vash-fiery/userscripts';
const REPO_URL = `https://github.com/${REPO}`;
const RAW = `https://raw.githubusercontent.com/${REPO}/main/scripts`;

const outArg = process.argv.indexOf('--out');
const OUT = path.resolve(
  ROOT,
  outArg > -1 ? process.argv[outArg + 1] : '_site',
);

const DESCRIPTION =
  'Small, readable userscripts that fix the parts of the web I use every day.';
const IMAGE_RE = /\.(png|jpe?g|webp|gif|avif)$/i;
const CHANGELOG_LIMIT = 15;

const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        c
      ],
  );

function git(...args) {
  try {
    return execFileSync('git', args, {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      maxBuffer: 64 * 1024 * 1024,
    });
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Turning metadata into something a reader can judge at a glance
// ---------------------------------------------------------------------------

const values = (entries, key) =>
  entries.filter(([k]) => k === key).map(([, v]) => v);
const first = (entries, key) => values(entries, key)[0] ?? '';

// @match/@include patterns -> the sites a script runs on.
function sites(entries) {
  const patterns = [...values(entries, 'match'), ...values(entries, 'include')];
  const out = new Set();
  let everywhere = false;
  for (const p of patterns) {
    if (/^file:/.test(p)) {
      out.add('Local files');
      continue;
    }
    const m = p.match(/^(?:\*|[a-z-]+):\/\/([^/]+)/i);
    const host = m ? m[1] : p;
    if (host === '*' || p === '*') everywhere = true;
    else out.add(host.replace(/^\*\./, '').replace(/^www\./, ''));
  }
  // A script that runs everywhere doesn't need its site list repeated.
  if (everywhere)
    return ['Every site', ...[...out].filter((s) => s === 'Local files')];
  return [...out];
}

const GRANTS = {
  GM_addStyle: 'Add styles',
  GM_getValue: 'Save settings',
  GM_setValue: 'Save settings',
  GM_deleteValue: 'Save settings',
  GM_listValues: 'Save settings',
  'GM.getValue': 'Save settings',
  'GM.setValue': 'Save settings',
  GM_setClipboard: 'Write to clipboard',
  GM_registerMenuCommand: 'Menu commands',
  GM_getResourceText: 'Bundled resources',
  GM_getResourceURL: 'Bundled resources',
  GM_notification: 'Notifications',
  GM_openInTab: 'Open tabs',
  GM_download: 'Downloads',
  unsafeWindow: 'Page JavaScript',
};
// Grants that reach past the page the script runs on.
const SENSITIVE = new Set([
  'GM_xmlhttpRequest',
  'GM.xmlHttpRequest',
  'GM_cookie',
  'unsafeWindow',
]);

function permissions(entries) {
  const grants = values(entries, 'grant').filter((g) => g && g !== 'none');
  const byLabel = new Map();
  for (const g of grants) {
    const label =
      GRANTS[g] ?? (/xmlhttprequest/i.test(g) ? 'Requests to other sites' : g);
    const item = byLabel.get(label) ?? { label, raw: [], warn: false };
    item.raw.push(g);
    item.warn ||= SENSITIVE.has(g);
    byLabel.set(label, item);
  }
  return [...byLabel.values()];
}

// Everything a script fetches from elsewhere: @require code and @resource
// files ("@resource NAME URL"). Grouped as "name version" (cdnjs, jsDelivr,
// unpkg), else by host, keeping every URL so the chip's title lists them all.
function libraries(entries) {
  const urls = [
    ...values(entries, 'require'),
    ...values(entries, 'resource').map((v) => v.split(/\s+/).pop()),
  ].filter(Boolean);
  const out = new Map();
  for (const url of urls) {
    let label;
    const cdnjs = url.match(/\/ajax\/libs\/([^/]+)\/([^/]+)\//);
    const npm = url.match(
      /(?:\/npm\/|unpkg\.com\/)(@?[^@/]+(?:\/[^@/]+)?)@([^/]+)/,
    );
    if (cdnjs) label = `${cdnjs[1]} ${cdnjs[2]}`;
    else if (npm) label = `${npm[1]} ${npm[2]}`;
    else {
      try {
        label = new URL(url).hostname;
      } catch {
        label = url;
      }
    }
    const list = out.get(label) ?? [];
    if (!list.includes(url)) list.push(url);
    out.set(label, list);
  }
  return [...out].map(([label, list]) => ({ label, urls: list }));
}

const TIMING = {
  'document-start': 'Before the page renders',
  'document-body': 'Once the body exists',
  'document-end': 'When the page has loaded',
  'document-idle': 'After the page settles',
  'context-menu': 'From the context menu',
};

function monogram(name) {
  const words = name
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);
  return (
    words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2)
  ).toUpperCase();
}

// The commits that touched a script's source, newest first, each with the
// @version the source had after that commit.
function history(file) {
  const log = git(
    'log',
    '--no-merges',
    '--follow',
    '--format=%H%x09%cs%x09%s',
    '--',
    `src/${file}`,
  );
  if (!log) return [];
  const commits = log
    .trim()
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const [sha, date, ...subject] = line.split('\t');
      return { sha, date, subject: subject.join('\t') };
    });
  for (const c of commits) {
    const names = git('show', '--format=', '--name-only', c.sha) ?? '';
    const pathAt =
      names.split('\n').find((n) => n.endsWith(`/${file}`)) ?? `src/${file}`;
    const source = git('show', `${c.sha}:${pathAt}`) ?? '';
    c.version = source.match(/^\s*\/\/\s*@version\s+(\S+)/m)?.[1] ?? null;
  }
  // Mark the commits where the version changed: those are releases.
  commits.forEach((c, i) => {
    const older = commits[i + 1];
    c.release = Boolean(c.version && (!older || older.version !== c.version));
  });
  return commits;
}

const formatDate = (iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

const kb = (bytes) => `${Math.max(1, Math.round(bytes / 1024))} KB`;
const slugOf = (file) => file.replace(/\.user\.js$/, '');

function caption(file) {
  const words = path
    .basename(file, path.extname(file))
    .replace(/^\d+[-_ ]*/, '')
    .replace(/[-_]+/g, ' ')
    .trim();
  return words ? words[0].toUpperCase() + words.slice(1) : 'Screenshot';
}

async function readScript(file) {
  const full = path.join(SCRIPTS, file);
  const code = await readFile(full, 'utf8');
  const match = code.match(META_RE);
  if (!match) throw new Error(`scripts/${file}: no ==UserScript== block`);
  const entries = parseMeta(match[1]);
  const slug = slugOf(file);
  const commits = history(file);
  const shotDir = path.join(SHOTS, slug);
  const screenshots = existsSync(shotDir)
    ? (await readdir(shotDir)).filter((f) => IMAGE_RE.test(f)).sort()
    : [];
  const s = {
    file,
    slug,
    code,
    name: first(entries, 'name') || file,
    version: first(entries, 'version') || '0.0.0',
    description: first(entries, 'description'),
    license: first(entries, 'license'),
    sites: sites(entries),
    permissions: permissions(entries),
    libraries: libraries(entries),
    timing: TIMING[first(entries, 'run-at')] ?? null,
    bytes: Buffer.byteLength(code),
    lines: code.split('\n').length - (code.endsWith('\n') ? 1 : 0),
    commits,
    updated: commits[0]?.date ?? null,
    screenshots,
    installURL: first(entries, 'downloadURL') || `${RAW}/${file}`,
    githubURL: `${REPO_URL}/blob/main/src/${file}`,
    historyURL: `${REPO_URL}/commits/main/src/${file}`,
  };
  s.tags = [
    ...(s.permissions.length ? [] : ['page-only']),
    ...(s.sites.includes('Every site') ? ['everywhere'] : []),
    ...s.sites.map((x) => `site:${x}`),
  ];
  return s;
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

const ICONS = {
  install:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0 4.5-4.5M12 15l-4.5-4.5M5 20h14"/></svg>',
  code: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 8-4 4 4 4m6-8 4 4-4 4"/></svg>',
  copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>',
  arrow:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-5-5 5 5-5 5"/></svg>',
};

const chip = (text, cls = '', title = '') =>
  `<span class="chip${cls ? ` ${cls}` : ''}"${title ? ` title="${esc(title)}"` : ''}>${esc(text)}</span>`;

function specRows(s, { full = false } = {}) {
  const rows = [];
  rows.push([
    'Runs on',
    s.sites.length
      ? s.sites
          .map((x) => chip(x, x === 'Every site' ? 'chip-warn' : ''))
          .join('')
      : '<span class="plain">Not specified</span>',
  ]);
  rows.push([
    'Access',
    s.permissions.length
      ? s.permissions
          .map((p) =>
            chip(p.label, p.warn ? 'chip-warn' : '', p.raw.join(', ')),
          )
          .join('')
      : chip('Page only, no extra permissions', 'chip-ok'),
  ]);
  if (s.libraries.length) {
    rows.push([
      'Loads',
      s.libraries
        .map((l) =>
          chip(
            l.urls.length > 1 ? `${l.label} · ${l.urls.length} files` : l.label,
            '',
            l.urls.join('\n'),
          ),
        )
        .join(''),
    ]);
  }
  if (s.timing)
    rows.push(['Runs', `<span class="plain">${esc(s.timing)}</span>`]);
  if (full) {
    if (s.license)
      rows.push(['License', `<span class="plain">${esc(s.license)}</span>`]);
    rows.push([
      'Size',
      `<span class="plain">${kb(s.bytes)} · ${s.lines} lines</span>`,
    ]);
    if (s.updated)
      rows.push([
        'Updated',
        `<span class="plain">${esc(formatDate(s.updated))}</span>`,
      ]);
  } else {
    const facts = [
      s.license && esc(s.license),
      kb(s.bytes),
      s.updated && `updated ${esc(formatDate(s.updated))}`,
    ].filter(Boolean);
    rows.push(['About', `<span class="plain">${facts.join(' · ')}</span>`]);
  }
  return rows.map(([dt, dd]) => `<dt>${dt}</dt>\n<dd>${dd}</dd>`).join('\n');
}

function renderCard(s) {
  const search = [s.name, s.description, s.file, ...s.sites]
    .join(' ')
    .toLowerCase();
  const page = `scripts/${s.slug}/`;
  return `<li class="card" data-search="${esc(search)}" data-tags="${esc(s.tags.join('|'))}" data-name="${esc(s.name.toLowerCase())}" data-updated="${esc(s.updated ?? '')}" data-size="${s.bytes}">
  <div class="card-head">
    <span class="monogram" aria-hidden="true">${esc(monogram(s.name))}</span>
    <div class="card-title">
      <h3><a class="card-link" href="${page}">${esc(s.name)}</a></h3>
      <p class="file">${esc(s.file)}</p>
    </div>
    <span class="version" title="Version">v${esc(s.version)}</span>
  </div>
  <p class="desc">${esc(s.description)}</p>
  <dl class="spec">
${specRows(s)}
  </dl>
  <details class="peek" data-src="${page}source.html">
    <summary>${ICONS.code}Preview source <span class="dim">· ${s.lines} lines</span></summary>
    <div class="peek-body"><p class="peek-msg"><a href="${page}#source-title">Read the source on its page</a></p></div>
  </details>
  <div class="card-actions">
    <a class="btn btn-primary" href="${esc(s.installURL)}">${ICONS.install}Install</a>
    <a class="btn" href="${page}">Details${ICONS.arrow}</a>
    <span class="spacer"></span>
    <button class="btn btn-ghost" type="button" data-copy="${esc(s.installURL)}" hidden>${ICONS.copy}Copy URL</button>
  </div>
</li>`;
}

function renderTags(scripts) {
  const count = (tag) => scripts.filter((s) => s.tags.includes(tag)).length;
  const tags = [
    ['', 'All', scripts.length],
    ['page-only', 'No extra permissions', count('page-only')],
    ['everywhere', 'Runs on every site', count('everywhere')],
  ];
  const sitesSeen = [
    ...new Set(
      scripts.flatMap((s) => s.sites).filter((x) => x !== 'Every site'),
    ),
  ].sort();
  for (const site of sitesSeen)
    tags.push([`site:${site}`, site, count(`site:${site}`)]);
  return tags
    .filter(([, , n]) => n > 0)
    .map(
      ([tag, label, n]) =>
        `<button class="tag" type="button" data-tag="${esc(tag)}" aria-pressed="${tag ? 'false' : 'true'}">${esc(label)} <span class="tag-n">${n}</span></button>`,
    )
    .join('\n');
}

function renderSource(s) {
  const lines = highlightLines(s.code);
  return `<pre class="code" tabindex="0"><code>${lines
    .map((l) => `<span class="ln">${l}</span>`)
    .join('')}</code></pre>`;
}

function renderChangelog(s) {
  if (!s.commits.length)
    return '<p class="plain">No history available in this build.</p>';
  const items = s.commits.slice(0, CHANGELOG_LIMIT).map(
    (c) => `<li class="${c.release ? 'release' : ''}">
  <div class="log-meta">
    ${c.release ? `<span class="version">v${esc(c.version)}</span>` : ''}
    <time datetime="${esc(c.date)}">${esc(formatDate(c.date))}</time>
  </div>
  <a class="log-msg" href="${REPO_URL}/commit/${esc(c.sha)}">${esc(c.subject)}</a>
</li>`,
  );
  const more =
    s.commits.length > CHANGELOG_LIMIT
      ? `<p class="plain">${s.commits.length - CHANGELOG_LIMIT} older changes on <a href="${esc(s.historyURL)}">GitHub</a>.</p>`
      : '';
  return `<ol class="log">\n${items.join('\n')}\n</ol>${more}`;
}

function renderScreenshots(s) {
  if (!s.screenshots.length) return '';
  const figs = s.screenshots.map(
    (f) => `<figure class="shot">
  <a href="screenshots/${esc(f)}"><img src="screenshots/${esc(f)}" alt="${esc(`${s.name}: ${caption(f)}`)}" loading="lazy" decoding="async" /></a>
  <figcaption>${esc(caption(f))}</figcaption>
</figure>`,
  );
  return `<section class="panel" aria-labelledby="shots-title">
  <h2 id="shots-title">Screenshots</h2>
  <div class="shots">
${figs.join('\n')}
  </div>
</section>`;
}

function fill(template, vars, where) {
  return template.replace(
    /<!-- \{\{(\w+)\}\} -->|\{\{(\w+)\}\}/g,
    (m, a, b) => {
      const k = a ?? b;
      if (!(k in vars)) throw new Error(`${where}: unknown {{${k}}}`);
      return vars[k];
    },
  );
}

const FAVICON =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#dc2626"/><text x="16" y="21.5" font-family="ui-monospace,Menlo,monospace" font-size="15" font-weight="800" text-anchor="middle" fill="#ffffff">{}</text></svg>\n';

async function main() {
  const files = (await readdir(SCRIPTS))
    .filter((f) => f.endsWith('.user.js'))
    .sort();
  const scripts = await Promise.all(files.map(readScript));
  scripts.sort((a, b) => a.name.localeCompare(b.name));

  const read = (f) => readFile(path.join(SITE, f), 'utf8');
  const [layout, home, scriptPage, css, js] = await Promise.all(
    ['layout.html', 'home.html', 'script.html', 'style.css', 'app.js'].map(
      read,
    ),
  );

  const common = {
    repo: esc(REPO),
    repoURL: esc(REPO_URL),
    builtOn: esc(formatDate(new Date().toISOString().slice(0, 10))),
  };
  const page = (vars) =>
    fill(layout, { ...common, ...vars }, 'site/layout.html');

  // Clear only what this build writes, so a stray --out can't wipe a folder.
  for (const owned of ['index.html', 'assets', 'scripts']) {
    await rm(path.join(OUT, owned), { recursive: true, force: true });
  }
  await mkdir(path.join(OUT, 'assets'), { recursive: true });
  await Promise.all([
    writeFile(path.join(OUT, 'assets', 'site.css'), css),
    writeFile(path.join(OUT, 'assets', 'site.js'), js),
    writeFile(path.join(OUT, 'assets', 'favicon.svg'), FAVICON),
  ]);

  const countNoun = scripts.length === 1 ? 'script' : 'scripts';
  await writeFile(
    path.join(OUT, 'index.html'),
    page({
      title: 'userscripts · Vash Fiery',
      description: esc(DESCRIPTION),
      base: '',
      bodyClass: 'home',
      main: fill(
        home,
        {
          ...common,
          description: esc(DESCRIPTION),
          count: String(scripts.length),
          countNoun,
          tags: renderTags(scripts),
          cards: scripts.map(renderCard).join('\n'),
        },
        'site/home.html',
      ),
    }),
  );

  for (const s of scripts) {
    const dir = path.join(OUT, 'scripts', s.slug);
    await mkdir(dir, { recursive: true });
    const source = renderSource(s);
    await writeFile(path.join(dir, 'source.html'), `${source}\n`);
    if (s.screenshots.length) {
      await mkdir(path.join(dir, 'screenshots'), { recursive: true });
      await Promise.all(
        s.screenshots.map((f) =>
          copyFile(
            path.join(SHOTS, s.slug, f),
            path.join(dir, 'screenshots', f),
          ),
        ),
      );
    }
    const base = '../../';
    await writeFile(
      path.join(dir, 'index.html'),
      page({
        title: `${esc(s.name)} · userscripts`,
        description: esc(s.description),
        base,
        bodyClass: 'detail',
        main: fill(
          scriptPage,
          {
            base,
            name: esc(s.name),
            file: esc(s.file),
            version: esc(s.version),
            monogram: esc(monogram(s.name)),
            scriptDescription: esc(s.description),
            installURL: esc(s.installURL),
            githubURL: esc(s.githubURL),
            historyURL: esc(s.historyURL),
            iconInstall: ICONS.install,
            iconCopy: ICONS.copy,
            iconCode: ICONS.code,
            lines: String(s.lines),
            screenshots: renderScreenshots(s),
            source,
            spec: specRows(s, { full: true }),
            changelog: renderChangelog(s),
          },
          'site/script.html',
        ),
      }),
    );
  }

  console.log(
    `wrote ${path.relative(ROOT, OUT)}/ (${scripts.length} ${countNoun})`,
  );
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
