import { Copy, ExternalLink } from 'lucide-react';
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
          Source
          <span className="ml-2 font-mono text-xs font-normal text-muted-foreground max-sm:hidden">
            {script.lines.toLocaleString('en-US')} lines
          </span>
        </CardTitle>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => void copy(load(installUrl(script)), 'Source')}
          >
            <Copy />
            Copy
          </Button>
          <Button variant="outline" asChild>
            <a href={sourceUrl(script)}>
              <ExternalLink />
              Open
              <span className="sr-only"> on GitHub</span>
            </a>
          </Button>
        </div>
      </CardHeader>
      {/* Beside the preview it is as tall as the row, not as the code. */}
      <div className="relative h-96 well lg:h-auto lg:min-h-72 lg:flex-1">
        {html ? (
          <div
            tabIndex={0}
            role="region"
            aria-label="Source code"
            className="absolute inset-0 source-code overflow-auto overscroll-x-contain py-3 pr-4 font-mono text-xs leading-5 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset [&_code]:font-mono"
            // Our own file, highlighted and escaped by Shiki at build time.
            dangerouslySetInnerHTML={{ __html: html }}
          />
        ) : failed ? (
          <p className="p-4 text-muted-foreground">
            The source didn’t load. Open it on GitHub instead.
          </p>
        ) : (
          <div className="grid gap-3 p-4" role="status">
            <span className="sr-only">Loading the source</span>
            {['w-1/3', 'w-2/3', 'w-1/2', 'w-3/4', 'w-2/5'].map((w) => (
              <Skeleton key={w} className={`h-3 ${w}`} />
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
