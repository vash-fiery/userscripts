// Vite plugin that gives the website its scripts:
//
// - `virtual:userscripts` exports what the site shows about each one.
// - scripts/<slug>.user.js is the script itself, which Install links open.
// - source/<slug>.txt is its highlighted source, as HTML, which the page loads when
//   someone opens the Source tab.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { codeToHtml } from 'shiki';
import type { Plugin } from 'vite';
import { readUserscripts, scriptFiles, SCRIPTS_DIR } from './scripts.ts';

const VIRTUAL_ID = 'virtual:userscripts';
const RESOLVED_ID = '\0' + VIRTUAL_ID;

const read = (file: string) => readFileSync(join(SCRIPTS_DIR, file), 'utf8');

const highlight = (file: string) =>
  codeToHtml(read(file).trimEnd(), {
    lang: 'javascript',
    theme: 'rose-pine-moon',
    // The page has its own background, and two colors need more contrast on it.
    colorReplacements: {
      '#232136': 'transparent',
      '#6e6a86': '#aaa3c4',
      '#3e8fb0': '#6cb6d6',
    },
  });

export default function userscripts(): Plugin {
  return {
    name: 'userscripts',
    resolveId: (id) => (id === VIRTUAL_ID ? RESOLVED_ID : undefined),
    load(id) {
      if (id !== RESOLVED_ID) return;
      for (const file of scriptFiles())
        this.addWatchFile(join(SCRIPTS_DIR, file));
      return `export default ${JSON.stringify(readUserscripts())};`;
    },
    configureServer(server) {
      server.watcher.add(SCRIPTS_DIR);
      // Reload the data when a script is added, changed or removed.
      server.watcher.on('all', (_event, file) => {
        if (!file.startsWith(SCRIPTS_DIR)) return;
        const mod = server.moduleGraph.getModuleById(RESOLVED_ID);
        if (mod) server.reloadModule(mod);
      });
      server.middlewares.use(async (req, res, next) => {
        const path = req.url?.split('?')[0].replace(server.config.base, '/');
        const [, dir, slug] =
          path?.match(/^\/(scripts|source)\/([a-z0-9-]+)\.(?:user\.js|txt)$/) ??
          [];
        const file = `${slug}.user.js`;
        if (!dir || !scriptFiles().includes(file)) return next();
        const type = dir === 'scripts' ? 'text/javascript' : 'text/plain';
        res.setHeader('Content-Type', `${type}; charset=utf-8`);
        res.end(dir === 'scripts' ? read(file) : await highlight(file));
      });
    },
    async generateBundle() {
      if (this.environment.name !== 'client') return;
      for (const file of scriptFiles()) {
        const slug = file.replace(/\.user\.js$/, '');
        this.emitFile({
          type: 'asset',
          fileName: `scripts/${file}`,
          source: read(file),
        });
        this.emitFile({
          type: 'asset',
          fileName: `source/${slug}.txt`,
          source: await highlight(file),
        });
      }
    },
  };
}
