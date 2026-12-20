import * as React from 'react';

// A small history-API router: the site only has a home page and one page
// per script, and the host serves index.html for unknown paths (the Worker's
// SPA fallback, or 404.html on GitHub Pages).
//
// Routes are written from the site root ("/script/x"). The site may live
// under a base path (GitHub Pages serves it at /userscripts/), so links and
// history entries add the base and usePathname() takes it off again.

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export function withBase(path: string) {
  return BASE + path;
}

function appPath() {
  const path = window.location.pathname;
  if (BASE && (path === BASE || path.startsWith(BASE + '/'))) {
    return path.slice(BASE.length) || '/';
  }
  return path;
}

function subscribe(onChange: () => void) {
  window.addEventListener('popstate', onChange);
  return () => window.removeEventListener('popstate', onChange);
}

export function usePathname() {
  return React.useSyncExternalStore(subscribe, appPath, () => '/');
}

export function navigate(to: string) {
  if (to === appPath()) return;
  window.history.pushState(null, '', withBase(to));
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo({ top: 0 });
}

export function Link({
  href,
  onClick,
  ...props
}: React.ComponentProps<'a'> & { href: string }) {
  return (
    <a
      href={withBase(href)}
      onClick={(event) => {
        onClick?.(event);
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        ) {
          return;
        }
        event.preventDefault();
        navigate(href);
      }}
      {...props}
    />
  );
}
