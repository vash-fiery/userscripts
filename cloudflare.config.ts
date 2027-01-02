import { bindings, defineConfig } from 'cf/config';
import * as entrypoint from './site/worker.ts' with { type: 'cf-worker' };

// A copy of the site at https://vash-fiery.github.io/userscripts/, from the
// same build and under the same path. Cloudflare serves the files;
// site/worker.ts answers what matches none of them.
export default defineConfig({
  worker: {
    name: 'userscripts',
    entrypoint,
    compatibilityDate: '2026-12-01',
    assets: {
      basePath: '/userscripts',
      // script/<name>.html answers at /userscripts/script/<name>.
      htmlHandling: 'auto-trailing-slash',
      notFoundHandling: '404-page',
    },
    env: { ASSETS: bindings.assets() },
    observability: { enabled: true },
  },
});
