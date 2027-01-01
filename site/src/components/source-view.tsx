import { Check, Copy } from 'lucide-react';
import * as React from 'react';

import { Button } from '@/components/ui/button';
import { href, installUrl, sourceUrl } from '@/lib/site';
import type { Userscript } from '@/lib/userscript';

// Loaded when the tab opens, so a script's page doesn't carry its source.
export function SourceView({ script }: { script: Userscript }) {
  const [html, setHtml] = React.useState<string>();
  const [failed, setFailed] = React.useState(false);
  const [copy, setCopy] = React.useState<'idle' | 'copied' | 'failed'>('idle');

  React.useEffect(() => {
    const controller = new AbortController();
    fetch(href(`source/${script.slug}.txt`), { signal: controller.signal })
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(r.statusText))))
      .then(setHtml)
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [script]);

  async function copySource() {
    // Safari only allows a copy during the tap, so the clipboard gets a
    // promise of the text instead of waiting for the download first.
    const text = fetch(installUrl(script)).then((r) =>
      r.ok ? r.blob() : Promise.reject(new Error(r.statusText)),
    );
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/plain': text.then((b) => new Blob([b], { type: 'text/plain' })),
        }),
      ]);
      setCopy('copied');
    } catch {
      setCopy('failed');
    }
    setTimeout(() => setCopy('idle'), 2000);
  }

  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <div className="flex items-center justify-between gap-3 border-b py-1 pr-1 pl-4">
        <span className="min-w-0 truncate font-mono text-sm">
          {script.slug}.user.js
        </span>
        <Button variant="ghost" size="lg" className="px-3" onClick={copySource}>
          {copy === 'copied' ? <Check className="text-success" /> : <Copy />}
          <span aria-live="polite">
            {copy === 'copied'
              ? 'Copied'
              : copy === 'failed'
                ? 'Couldn’t copy'
                : 'Copy'}
          </span>
        </Button>
      </div>
      {html ? (
        <div
          tabIndex={0}
          role="region"
          aria-label="Source code"
          className="source-code max-h-[75svh] overflow-auto py-4 pr-4 font-mono text-[13px] leading-6 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset [&_code]:font-mono"
          // Our own file, highlighted and escaped by Shiki at build time.
          dangerouslySetInnerHTML={{ __html: html }}
        />
      ) : (
        <p className="p-4 text-muted-foreground" role="status">
          {failed ? (
            <>
              The source didn’t load.{' '}
              <a
                href={sourceUrl(script)}
                className="text-foreground underline underline-offset-4"
              >
                Read it on GitHub
              </a>
              .
            </>
          ) : (
            'Loading the source'
          )}
        </p>
      )}
    </div>
  );
}
