import { Copy } from 'lucide-react';
import * as React from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { copy } from '@/lib/copy';
import { href, installUrl, sourceUrl } from '@/lib/site';
import type { Userscript } from '@/lib/userscript';

const load = async (url: string, signal?: AbortSignal) => {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(response.statusText);
  return response.text();
};

/** All of the script's code, in a well that scrolls. */
export function SourceCard({ script }: { script: Userscript }) {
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
    <Card>
      <CardHeader>
        <CardTitle>
          Source{' '}
          <span className="ml-1 font-mono text-xs font-normal text-muted-foreground">
            {script.lines} lines
          </span>
        </CardTitle>
        <Button onClick={() => void copy(load(installUrl(script)), 'Source')}>
          <Copy />
          Copy
        </Button>
        <Button asChild>
          <a href={sourceUrl(script)}>
            Open<span className="sr-only"> on GitHub</span>
          </a>
        </Button>
      </CardHeader>
      <div className="relative h-80 well lg:h-[calc(100svh-7rem)]">
        {html ? (
          <div
            tabIndex={0}
            role="region"
            aria-label="Source code"
            className="absolute inset-0 source-code overflow-auto py-1.5 pr-2.5 font-mono text-xs outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset [&_code]:font-mono"
            // Our own file, highlighted and escaped by Shiki at build time.
            dangerouslySetInnerHTML={{ __html: html }}
          />
        ) : failed ? (
          <p className="p-2.5 text-muted-foreground">
            The source didn’t load. Open it on GitHub instead.
          </p>
        ) : (
          <div className="grid gap-2 p-2.5" role="status">
            <span className="sr-only">Loading the source</span>
            {['w-1/3', 'w-2/3', 'w-1/2', 'w-3/4', 'w-2/5'].map((w) => (
              <Skeleton key={w} className={`h-2 ${w}`} />
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
