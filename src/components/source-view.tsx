import { Check, Copy, LoaderCircle } from 'lucide-react';
import * as React from 'react';

import { Button } from '@/components/ui/button';
import { installUrl } from '@/lib/format';
import type { Userscript } from '@/lib/userscript';

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; text: string };

// Loads the script file on demand, so the home page doesn't carry every
// script's source.
export function SourceView({ script }: { script: Userscript }) {
  const [state, setState] = React.useState<State>({ status: 'loading' });
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    const controller = new AbortController();
    fetch(installUrl(script), { signal: controller.signal })
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(r.statusText))))
      .then((text) => setState({ status: 'ready', text }))
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setState({ status: 'error' });
        return err;
      });
    return () => controller.abort();
  }, [script]);

  if (state.status === 'loading') {
    return (
      <div className="flex items-center gap-2 rounded-xl border p-6 text-sm text-muted-foreground">
        <LoaderCircle className="size-4 animate-spin" /> Loading source…
      </div>
    );
  }
  if (state.status === 'error') {
    return (
      <div className="rounded-xl border border-destructive/40 p-6 text-sm text-destructive">
        Couldn’t load the source.
      </div>
    );
  }

  const lines = state.text.replace(/\n$/, '').split('\n');
  const copy = async () => {
    await navigator.clipboard.writeText(state.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="overflow-hidden rounded-xl border bg-[oklch(0.12_0.004_286)]">
      <div className="flex items-center justify-between border-b px-4 py-2">
        <span className="font-mono text-xs text-muted-foreground">
          {script.slug}.user.js · {lines.length} lines
        </span>
        <Button size="sm" variant="ghost" onClick={copy}>
          {copied ? <Check className="text-primary" /> : <Copy />}
          {copied ? 'Copied' : 'Copy'}
        </Button>
      </div>
      <pre className="max-h-[70vh] overflow-auto py-3 font-mono text-[13px] leading-6 [font-variant-ligatures:none]">
        <code className="grid grid-cols-[auto_1fr]">
          {lines.map((line, i) => (
            <React.Fragment key={i}>
              <span className="pr-4 pl-4 text-right text-muted-foreground/50 select-none">
                {i + 1}
              </span>
              <span className="pr-4 whitespace-pre">{line || ' '}</span>
            </React.Fragment>
          ))}
        </code>
      </pre>
    </div>
  );
}
