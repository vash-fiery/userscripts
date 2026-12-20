import { defineConfig } from 'cf/config';

// An assets-only Worker: Vite's client build (the site, plus every
// scripts/*.user.js copied to /scripts/) is served as static assets.
export default defineConfig({
  worker: {
    name: 'userscripts',
    compatibilityDate: '2026-12-01',
    compatibilityFlags: [
			"nodejs_compat",
		],
    assets: {
      // Unknown paths fall back to index.html, so client-side routes such as
      // /script/raw-code-highlighter load the app.
      notFoundHandling: 'single-page-application',
    },
    observability: { enabled: true },
  },
});
