import { cloudflare } from '@cloudflare/vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import userscripts from './tools/userscripts.ts';

// GITHUB_PAGES=true builds a plain static site into dist/ for
// https://vash-fiery.github.io/userscripts/. Otherwise the build is the
// Cloudflare Worker served from the domain root.
const pages = process.env.GITHUB_PAGES === 'true';

// The Cloudflare plugin runs the dev server in workerd, which is only published
// for glibc and can't start on musl Linux such as Alpine. The Worker only
// serves static assets, so there Vite's own dev server is enough.
function isMusl() {
  if (process.platform !== 'linux') return false;
  const { header } = process.report.getReport() as {
    header: { glibcVersionRuntime?: string };
  };
  return !header.glibcVersionRuntime;
}

export default defineConfig(({ command, isPreview }) => ({
  base: pages ? '/userscripts/' : '/',
  plugins: [
    react(),
    tailwindcss(),
    userscripts(),
    ...(pages || (command === 'serve' && !isPreview && isMusl())
      ? []
      : [
          // There is no Worker code to type, and generating the types needs
          // workerd, which would stop builds on musl Linux too.
          cloudflare({ types: { generate: false } }),
        ]),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
}));
