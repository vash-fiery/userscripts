#!/usr/bin/env node
// Builds the project website into _site/ from the built userscripts.
//
// Each card comes from a script's metadata block in scripts/, so adding a
// script to src/ and running `npm run build` is enough for it to appear.
// The page is one self-contained HTML file: CSS and JS from site/ are
// inlined, and nothing is fetched from other origins.
//
// Usage:
//   node tools/site.mjs             write _site/index.html
//   node tools/site.mjs --out dir   write somewhere else

import { readdir, readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { META_RE, parseMeta } from './meta.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPTS = path.join(ROOT, 'scripts');
const SITE = path.join(ROOT, 'site');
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

const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        c
      ],
  );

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
  if (everywhere) {
    // A script that runs everywhere doesn't need its site list repeated.
    return ['Every site', ...[...out].filter((s) => s === 'Local files')];
  }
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

// @require URLs -> "name version" (cdnjs, jsDelivr, unpkg), else the host.
function libraries(entries) {
  const out = new Map();
  for (const url of values(entries, 'require')) {
    let label;
    const cdnjs = url.match(/\/ajax\/libs\/([^/]+)\/([^/]+)\//);
    const npm = url.match(
      /(?:\/npm\/|unpkg\.com\/)(@?[^@/]+(?:\/[^@/]+)?)@([^/]+)/,
    );
    if (cdnjs) label = `${cdnjs[1]} ${cdnjs[2]}`;
    else if (npm) label = `${npm[1]} ${npm[2]}`;
    else label = new URL(url).hostname;
    out.set(label, url);
  }
  return [...out].map(([label, url]) => ({ label, url }));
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

function lastChanged(file) {
  try {
    const iso = execFileSync(
      'git',
      ['log', '-1', '--format=%cs', '--', `src/${file}`],
      { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
    ).trim();
    return iso || null;
  } catch {
    return null;
  }
}

const formatDate = (iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

const kb = (bytes) => `${Math.max(1, Math.round(bytes / 1024))} KB`;

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

const ICONS = {
  install:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0 4.5-4.5M12 15l-4.5-4.5M5 20h14"/></svg>',
  code: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 8-4 4 4 4m6-8 4 4-4 4"/></svg>',
  copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>',
};

const chip = (text, cls = '', title = '') =>
  `<span class="chip${cls ? ` ${cls}` : ''}"${title ? ` title="${esc(title)}"` : ''}>${esc(text)}</span>`;

function renderCard(s) {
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
      s.libraries.map((l) => chip(l.label, '', l.url)).join(''),
    ]);
  }
  if (s.timing) {
    rows.push(['Runs', `<span class="plain">${esc(s.timing)}</span>`]);
  }
  const facts = [
    s.license && esc(s.license),
    kb(s.bytes),
    s.updated && `updated ${esc(formatDate(s.updated))}`,
  ].filter(Boolean);
  rows.push(['About', `<span class="plain">${facts.join(' · ')}</span>`]);

  const search = [s.name, s.description, s.file, ...s.sites]
    .join(' ')
    .toLowerCase();

  return `          <li class="card" data-search="${esc(search)}">
            <div class="card-head">
              <span class="monogram" aria-hidden="true">${esc(monogram(s.name))}</span>
              <div class="card-title">
                <h3>${esc(s.name)}</h3>
                <p class="file">${esc(s.file)}</p>
              </div>
              <span class="version" title="Version">v${esc(s.version)}</span>
            </div>
            <p class="desc">${esc(s.description)}</p>
            <dl class="spec">
${rows.map(([dt, dd]) => `              <dt>${dt}</dt>\n              <dd>${dd}</dd>`).join('\n')}
            </dl>
            <div class="card-actions">
              <a class="btn btn-primary" href="${esc(s.installURL)}">${ICONS.install}Install</a>
              <a class="btn" href="${esc(s.sourceURL)}">${ICONS.code}Source</a>
              <span class="spacer"></span>
              <button class="btn btn-ghost" type="button" data-copy="${esc(s.installURL)}" hidden>${ICONS.copy}Copy URL</button>
            </div>
          </li>`;
}

async function readScript(file) {
  const full = path.join(SCRIPTS, file);
  const code = await readFile(full, 'utf8');
  const match = code.match(META_RE);
  if (!match) throw new Error(`scripts/${file}: no ==UserScript== block`);
  const entries = parseMeta(match[1]);
  const timing = first(entries, 'run-at');
  return {
    file,
    name: first(entries, 'name') || file,
    version: first(entries, 'version') || '0.0.0',
    description: first(entries, 'description'),
    license: first(entries, 'license'),
    sites: sites(entries),
    permissions: permissions(entries),
    libraries: libraries(entries),
    timing: TIMING[timing] ?? null,
    bytes: (await stat(full)).size,
    updated: lastChanged(file),
    installURL: first(entries, 'downloadURL') || `${RAW}/${file}`,
    sourceURL: `${REPO_URL}/blob/main/src/${file}`,
  };
}

const FAVICON =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#f5a524"/><text x="16" y="21.5" font-family="ui-monospace,Menlo,monospace" font-size="15" font-weight="800" text-anchor="middle" fill="#1a1203">{}</text></svg>',
  );

async function main() {
  const files = (await readdir(SCRIPTS))
    .filter((f) => f.endsWith('.user.js'))
    .sort();
  const scripts = await Promise.all(files.map(readScript));
  scripts.sort((a, b) => a.name.localeCompare(b.name));

  const [template, css, js] = await Promise.all(
    ['template.html', 'style.css', 'app.js'].map((f) =>
      readFile(path.join(SITE, f), 'utf8'),
    ),
  );

  const vars = {
    description: esc(DESCRIPTION),
    favicon: esc(FAVICON),
    repo: esc(REPO),
    repoURL: esc(REPO_URL),
    count: String(scripts.length),
    countNoun: scripts.length === 1 ? 'script' : 'scripts',
    builtOn: esc(formatDate(new Date().toISOString().slice(0, 10))),
    cards: scripts.map(renderCard).join('\n'),
    // Inlined from comments so Prettier leaves the template alone.
    style: `<style>\n${css.trimEnd()}\n    </style>`,
    script: `<script>\n${js.trimEnd()}\n    </script>`,
  };
  const html = template.replace(
    /<!-- \{\{(\w+)\}\} -->|\{\{(\w+)\}\}/g,
    (m, a, b) => {
      const k = a ?? b;
      if (!(k in vars)) throw new Error(`site/template.html: unknown {{${k}}}`);
      return vars[k];
    },
  );

  await mkdir(OUT, { recursive: true });
  await writeFile(path.join(OUT, 'index.html'), html);
  console.log(
    `wrote ${path.relative(ROOT, path.join(OUT, 'index.html'))} (${scripts.length} ${vars.countNoun})`,
  );
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
