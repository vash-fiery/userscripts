import { Copy, FileX } from 'lucide-react';
import * as React from 'react';

import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyContent,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { Skeleton } from '@/components/ui/skeleton';
import { copy } from '@/lib/copy';
import { href, installUrl, sourceUrl } from '@/lib/site';
import type { Userscript } from '@/lib/userscript';

const load = async (url: string, signal?: AbortSignal) => {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(response.statusText);
  return response.text();
};

// Loaded when the tab opens, so a script's page doesn't carry its source.
export function SourceView({ script }: { script: Userscript }) {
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
    <div className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
      <div className="flex items-center justify-between gap-3 border-b py-1.5 pr-1.5 pl-4">
        <span className="min-w-0 truncate font-mono text-sm">
          {script.slug}.user.js
        </span>
        <Button
          variant="ghost"
          onClick={() => void copy(load(installUrl(script)), 'Source')}
        >
          <Copy />
          Copy
        </Button>
      </div>
      {html ? (
        <div
          tabIndex={0}
          role="region"
          aria-label="Source code"
          className="source-code max-h-[75svh] overflow-auto py-4 pr-4 font-mono text-[13px] leading-6 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset [&_code]:font-mono"
          // Our own file, highlighted and escaped by Shiki at build time.
          dangerouslySetInnerHTML={{ __html: html }}
        />
      ) : failed ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FileX />
            </EmptyMedia>
            <EmptyTitle>The source didn’t load</EmptyTitle>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" asChild>
              <a href={sourceUrl(script)}>Read it on GitHub</a>
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <div className="grid gap-3 p-4" role="status">
          <span className="sr-only">Loading the source</span>
          {['w-1/3', 'w-2/3', 'w-1/2', 'w-3/4', 'w-2/5', 'w-3/5'].map((w) => (
            <Skeleton key={w} className={`h-4 ${w}`} />
          ))}
        </div>
      )}
    </div>
  );
}
