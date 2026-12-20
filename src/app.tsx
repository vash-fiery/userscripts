import scripts from 'virtual:userscripts';
import * as React from 'react';

import { Layout } from '@/components/layout';
import { HomePage } from '@/pages/home';
import { NotFoundPage } from '@/pages/not-found';
import { ScriptPage } from '@/pages/script';
import { usePathname } from '@/lib/router';

export function App() {
  const pathname = usePathname().replace(/\/+$/, '') || '/';
  const slug = pathname.match(/^\/script\/([a-z0-9-]+)$/)?.[1];
  const script = slug ? scripts.find((s) => s.slug === slug) : undefined;

  React.useEffect(() => {
    document.title = script ? `${script.name} · userscripts` : 'userscripts';
  }, [script]);

  let page: React.ReactNode;
  if (pathname === '/') page = <HomePage />;
  else if (script) page = <ScriptPage key={script.slug} script={script} />;
  else page = <NotFoundPage />;

  return <Layout>{page}</Layout>;
}
