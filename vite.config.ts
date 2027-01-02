import { cloudflare } from '@cloudflare/vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig, type UserConfig } from 'vite';
import prerender from './tools/vite-prerender.ts';
import userscripts from './tools/vite-userscripts.ts';

const path = (relative: string) =>
  fileURLToPath(new URL(relative, import.meta.url));

// One build for both hosts: GitHub Pages and the Cloudflare Worker serve the
// same files under the same path.
const pages = (): UserConfig => ({
  base: '/userscripts/',
  publicDir: path('site/public'),
  plugins: [react(), userscripts()],
  // React, the router and shadcn/ui's parts come to about 180 KB compressed.
  build: {
    chunkSizeWarningLimit: 700,
    // The Content-Security-Policy allows no data: fonts.
    assetsInlineLimit: (file) => (file.endsWith('.woff2') ? false : undefined),
  },
  resolve: { alias: { '@': path('site/src') } },
});

export default defineConfig(({ command, isPreview }) => {
  const config = pages();
  return {
    ...config,
    plugins: [
      ...config.plugins!,
      tailwindcss(),
      prerender(pages()),
      // Nothing in the site needs Cloudflare to develop, so `pnpm run dev` is
      // Vite alone. `pnpm run preview` runs the built Worker.
      (command === 'build' || isPreview) &&
        cloudflare({ types: { generate: false } }),
    ],
  };
});
