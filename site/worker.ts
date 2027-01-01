// Cloudflare serves the site's files itself, under /userscripts/, the same
// path as on GitHub Pages. This Worker only sees requests that match no file.

const BASE = '/userscripts';

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith(`${BASE}/`)) {
      return env.ASSETS.fetch(request); // The not-found page.
    }
    // The bare domain, and links from when the site was at the root. Not a
    // permanent redirect, so the path can still change.
    url.pathname = BASE + url.pathname;
    return Response.redirect(url.href, 302);
  },
};
