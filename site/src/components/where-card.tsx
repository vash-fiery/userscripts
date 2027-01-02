import { Check, X } from 'lucide-react';
import * as React from 'react';

import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { matchAddress, parseAddress, sites } from '@/lib/match';
import type { Userscript } from '@/lib/userscript';

/** The selected script's patterns, and a field that tries a link on them. */
export function WhereCard({ script }: { script: Userscript }) {
  const [text, setText] = React.useState('');
  const url = parseAddress(text);
  const pattern = url && matchAddress(script, url);
  const labels = sites(script);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Where it runs</CardTitle>
      </CardHeader>
      <div className="grid gap-2 p-4">
        <p>{labels.join(', ').replace(/^every/, 'Every')}</p>
        <ul className="grid gap-1 rounded-md border well px-3 py-2 font-mono text-xs leading-5 break-all">
          {script.matches.map((match) => (
            <li
              key={match}
              className={match === pattern ? 'text-success' : undefined}
            >
              {match}
            </li>
          ))}
        </ul>
      </div>
      <div className="grid gap-2 border-t p-4">
        <label htmlFor="address" className="font-medium">
          Try a link
        </label>
        <Input
          id="address"
          value={text}
          onChange={(event) => setText(event.target.value)}
          inputMode="url"
          autoCapitalize="none"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="done"
          placeholder="greasyfork.org/scripts"
          aria-describedby="answer"
          className="font-mono text-xs"
        />
        <p
          id="answer"
          aria-live="polite"
          className="flex min-h-5 items-center gap-1.5 text-muted-foreground"
        >
          {!text.trim() ? (
            'See if the script runs there.'
          ) : !url ? (
            'That isn’t a link yet.'
          ) : pattern ? (
            <span className="flex items-center gap-1.5 text-success">
              <Check className="size-4" aria-hidden />
              Runs on this page
            </span>
          ) : (
            <span className="flex items-center gap-1.5 text-destructive">
              <X className="size-4" aria-hidden />
              Doesn’t run on this page
            </span>
          )}
        </p>
      </div>
    </Card>
  );
}
