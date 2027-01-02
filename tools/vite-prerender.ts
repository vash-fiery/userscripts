// Vite plugin that writes every page as finished HTML, so each address answers
// with its own page, title and preview on any static host, before JavaScript
// loads. React then takes over the same markup (site/src/main.tsx).

import { createServer, type Plugin, type UserConfig } from 'vite';
import type { PageFile } from '../site/src/lib/page-file.ts';

const escapeHtml = (text: string) =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;');

/** `config` is what the pages need to load: the base, alias and plugins. */
export default function prerender(config: UserConfig): Plugin {
  return {
    name: 'prerender',
    apply: 'build',
    enforce: 'post',
    applyToEnvironment: (environment) => environment.name === 'client',
    generateBundle: {
      order: 'post',
      async handler(_options, bundle) {
        const template = bundle['index.html'];
        if (template?.type !== 'asset') {
          throw new Error('The build has no index.html to fill in');
        }
        const html = String(template.source);
        const font = Object.keys(bundle).find((file) =>
          /geist-latin-wght-normal-[^/]+\.woff2$/.test(file),
        );

        const server = await createServer({
          ...config,
          configFile: false,
          appType: 'custom',
          logLevel: 'warn',
          optimizeDeps: { noDiscovery: true },
          server: { middlewareMode: true, hmr: false, ws: false, watch: null },
        });
        try {
          const { pages } = (await server.ssrLoadModule(
            '/site/src/prerender.tsx',
          )) as { pages: () => PageFile[] };
          for (const page of pages()) {
            const tag = (attribute: string, name: string, content: string) =>
              `<meta ${attribute}="${name}" content="${escapeHtml(content)}" />`;
            const head = [
              `<title>${escapeHtml(page.title)}</title>`,
              tag('name', 'description', page.description),
              tag('property', 'og:title', page.title),
              tag('property', 'og:description', page.description),
              tag('property', 'og:type', 'website'),
              page.url && tag('property', 'og:url', page.url),
              page.image && tag('property', 'og:image', page.image),
              // The Worker serves a copy of the site. This address is the site.
              page.url && `<link rel="canonical" href="${page.url}" />`,
              font &&
                `<link rel="preload" href="${config.base}${font}" as="font" type="font/woff2" crossorigin />`,
            ];
            const source = html
              .replace('<!--head-->', () => head.filter(Boolean).join('\n    '))
              .replace('<!--app-->', () => page.html);
            if (page.file === 'index.html') template.source = source;
            else this.emitFile({ type: 'asset', fileName: page.file, source });
          }
        } finally {
          await server.close();
        }
      },
    },
  };
}
