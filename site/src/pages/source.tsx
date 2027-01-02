import { Copy } from 'lucide-react';
import * as React from 'react';
import { Link } from 'react-router';

import { InstallButton } from '@/components/install-button';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { copy } from '@/lib/copy';
import { href, installUrl, pagePath, sourceUrl } from '@/lib/site';
import type { Userscript } from '@/lib/userscript';

const load = async (url: string, signal?: AbortSignal) => {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(response.statusText);
  return response.text();
};

/** A script's code, edge to edge. */
export function SourcePage({ script }: { script: Userscript }) {
  const [html, setHtml] = React.useState<string>();
  const [failed, setFailed] = React.useState(false);

  React.useEffect(() => {
    const controller = new AbortController();
    load(href(`source/${script.slug}.txt`), controller.signal)
      .then(setHtml)
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [script]);

  return (
    <>
      <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b bg-card/90 bevel px-5 py-3 backdrop-blur-xl">
        <h1 className="min-w-0 truncate font-semibold">
          <Link
            to={`/${pagePath(script)}`}
            className="underline-offset-4 hover:underline pointer-coarse:py-2"
          >
            <span className="sr-only">Source of </span>
            {script.name}
          </Link>
        </h1>
        <div className="flex shrink-0 gap-2">
          <Button
            variant="outline"
            onClick={() => void copy(load(installUrl(script)), 'Source')}
          >
            <Copy />
            <span className="max-sm:sr-only">Copy</span>
          </Button>
          <InstallButton script={script} />
        </div>
      </header>
      {html ? (
        <div
          tabIndex={0}
          role="region"
          aria-label="Source code"
          className="source-code overflow-x-auto py-5 pr-5 font-mono text-[13px] leading-6 outline-none [&_code]:font-mono"
          // Our own file, highlighted and escaped by Shiki at build time.
          dangerouslySetInnerHTML={{ __html: html }}
        />
      ) : failed ? (
        <p className="m-auto p-5 text-center">
          The source didn’t load.{' '}
          <a
            href={sourceUrl(script)}
            className="underline underline-offset-4 pointer-coarse:py-3"
          >
            Read it on GitHub
          </a>
        </p>
      ) : (
        <div className="grid gap-3 p-5" role="status">
          <span className="sr-only">Loading the source</span>
          {['w-1/3', 'w-2/3', 'w-1/2', 'w-3/4', 'w-2/5', 'w-3/5'].map((w) => (
            <Skeleton key={w} className={`h-3 ${w}`} />
          ))}
        </div>
      )}
    </>
  );
}
