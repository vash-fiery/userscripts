// Vite plugin that turns scripts/*.user.js into site data.
//
// - `virtual:userscripts` exports every script's parsed metadata block.
// - Each script is served (dev) and emitted (build) at /scripts/<slug>.user.js,
//   so the site's install buttons point at a URL userscript managers recognise.

import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Plugin } from 'vite';
import type { Userscript } from '../src/lib/userscript.ts';

const META_RE = /^\s*(\/\/\s*==UserScript==[\s\S]*?\/\/\s*==\/UserScript==)/;
const VIRTUAL_ID = 'virtual:userscripts';
const RESOLVED_ID = '\0' + VIRTUAL_ID;

export function parseMeta(source: string): [string, string][] {
  const block = source.match(META_RE)?.[1];
  if (!block) return [];
  const entries: [string, string][] = [];
  for (const line of block.split('\n')) {
    const m = line.match(/^\s*\/\/\s*@(\S+)(?:\s+(.*?))?\s*$/);
    if (m) entries.push([m[1], m[2] ?? '']);
  }
  return entries;
}

function lastCommitDate(file: string): string | undefined {
  try {
    const out = execFileSync('git', ['log', '-1', '--format=%cI', '--', file], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    return out || undefined;
  } catch {
    return undefined;
  }
}

// Images in public/screenshots/<slug>/, in file-name order. The file name is
// the caption: 01-settings-menu.png shows as "Settings menu".
function screenshots(publicDir: string, slug: string) {
  const dir = join(publicDir, 'screenshots', slug);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => /\.(png|jpe?g|webp|gif|avif)$/i.test(f))
    .sort()
    .map((f) => {
      const words = f
        .replace(/\.[^.]+$/, '')
        .replace(/^\d+[-_ ]*/, '')
        .replace(/[-_]+/g, ' ')
        .trim();
      return {
        src: `/screenshots/${slug}/${f}`,
        caption: words.charAt(0).toUpperCase() + words.slice(1),
      };
    });
}

export function readUserscripts(dir: string, publicDir: string): Userscript[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith('.user.js'))
    .sort()
    .map((file) => {
      const path = join(dir, file);
      const source = readFileSync(path, 'utf8');
      const meta = parseMeta(source);
      const all = (key: string) =>
        meta.filter(([k]) => k === key).map(([, v]) => v);
      const one = (key: string) => all(key)[0];
      const slug = file.replace(/\.user\.js$/, '');
      if (!one('name') || !one('version')) {
        throw new Error(`${file}: the metadata block needs @name and @version`);
      }
      return {
        slug,
        name: one('name'),
        description: one('description') ?? '',
        version: one('version'),
        author: one('author') ?? '',
        license: one('license') ?? '',
        namespace: one('namespace') ?? '',
        icon: one('icon'),
        runAt: one('run-at'),
        matches: [...all('match'), ...all('include')],
        grants: all('grant').filter((g) => g !== 'none'),
        requires: all('require'),
        updated: lastCommitDate(path),
        lines: source.split('\n').length,
        bytes: Buffer.byteLength(source),
        meta,
        screenshots: screenshots(publicDir, slug),
      };
    });
}

export default function userscripts(dir = 'scripts'): Plugin {
  let root = process.cwd();
  let publicDir = resolve(root, 'public');
  const scriptsDir = () => resolve(root, dir);

  return {
    name: 'userscripts',
    configResolved(config) {
      root = config.root;
      publicDir = config.publicDir;
    },
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : undefined;
    },
    load(id) {
      if (id !== RESOLVED_ID) return;
      const data = readUserscripts(scriptsDir(), publicDir);
      for (const s of data)
        this.addWatchFile(join(scriptsDir(), `${s.slug}.user.js`));
      return `export default ${JSON.stringify(data)};`;
    },
    configureServer(server) {
      server.watcher.add(scriptsDir());
      // Reload the data when a script is added, changed or removed.
      server.watcher.on('all', (_event, file) => {
        if (!file.startsWith(scriptsDir())) return;
        const mod = server.moduleGraph.getModuleById(RESOLVED_ID);
        if (mod) server.reloadModule(mod);
      });
      server.middlewares.use((req, res, next) => {
        const m = req.url?.match(
          /^\/scripts\/([a-z0-9-]+\.user\.js)(?:\?.*)?$/,
        );
        if (!m) return next();
        try {
          const body = readFileSync(join(scriptsDir(), m[1]));
          res.setHeader('Content-Type', 'text/javascript; charset=utf-8');
          res.end(body);
        } catch {
          next();
        }
      });
    },
    generateBundle() {
      for (const file of readdirSync(scriptsDir())) {
        if (!file.endsWith('.user.js')) continue;
        this.emitFile({
          type: 'asset',
          fileName: `scripts/${file}`,
          source: readFileSync(join(scriptsDir(), file)),
        });
      }
    },
  };
}
