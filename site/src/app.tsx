import scripts from 'virtual:userscripts';

import { Layout } from '@/components/layout';
import { HomePage } from '@/pages/home';
import { NotFoundPage } from '@/pages/not-found';
import { ScriptPage } from '@/pages/script';

// Every page is its own HTML file and links are plain links, so there is no
// router: the address says which page this is. `path` has no base path.
export function App({ path }: { path: string }) {
  const slug = path.match(/^script\/([a-z0-9-]+)\/?$/)?.[1];
  const script = scripts.find((s) => s.slug === slug);
  return (
    <Layout>
      {path === '' ? (
        <HomePage />
      ) : script ? (
        <ScriptPage script={script} />
      ) : (
        <NotFoundPage />
      )}
    </Layout>
  );
}
