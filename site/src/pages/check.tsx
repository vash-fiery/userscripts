import scripts from 'virtual:userscripts';
import { Check, Minus } from 'lucide-react';
import * as React from 'react';
import { Link } from 'react-router';

import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { matchAddress, parseAddress, siteLabel } from '@/lib/match';
import { pagePath } from '@/lib/site';

/** Paste a link, and every script answers whether it runs there. */
export function CheckPage() {
  const [text, setText] = React.useState('');
  const url = parseAddress(text);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center gap-10 px-5 py-10">
      <div>
        <h1>
          <label
            htmlFor="address"
            className="text-lg text-muted-foreground md:text-xl"
          >
            Which scripts run on this page?
          </label>
        </h1>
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
          placeholder="Paste a link"
          aria-describedby="address-help"
          className="mt-2 h-20 rounded-none border-0 border-b-2 bg-transparent px-0 text-4xl font-semibold tracking-tighter focus-visible:border-foreground focus-visible:ring-0 md:h-28 md:text-7xl dark:bg-transparent"
        />
        <p id="address-help" className="mt-3 h-5 text-sm text-muted-foreground">
          {text.trim() && !url && 'A link looks like greasyfork.org/scripts'}
        </p>
      </div>

      <Table className="text-base">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="pl-0">Script</TableHead>
            <TableHead className="w-28 pr-0 text-right">
              {url ? 'On this page' : 'Made for'}
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody aria-live="polite">
          {scripts.map((script) => {
            const runs = url && matchAddress(script, url);
            return (
              <TableRow key={script.slug} className="hover:bg-transparent">
                <TableCell className="py-1 pl-0 whitespace-normal">
                  <Link
                    to={`/${pagePath(script)}`}
                    className="flex min-h-11 items-center underline-offset-4 hover:underline"
                  >
                    {script.name}
                  </Link>
                </TableCell>
                <TableCell className="pr-0 text-right">
                  {!url ? (
                    <span className="text-muted-foreground">
                      {siteLabel(script.matches[0])}
                    </span>
                  ) : runs ? (
                    <span className="inline-flex items-center gap-2 font-medium">
                      <Check className="size-4" aria-hidden />
                      Runs
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-2 text-muted-foreground">
                      <Minus className="size-4" aria-hidden />
                      Doesn’t run
                    </span>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
