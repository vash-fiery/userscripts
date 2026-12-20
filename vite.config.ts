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

export default defineConfig({
  base: pages ? '/userscripts/' : '/',
  plugins: [
    react(),
    tailwindcss(),
    userscripts(),
    ...(pages ? [] : [cloudflare()]),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
});
