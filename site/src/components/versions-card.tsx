import * as React from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDate, REPO } from '@/lib/site';
import type { Userscript } from '@/lib/userscript';

const RECENT = 6;

/** Every version in the script's git history, newest first. */
export function VersionsCard({ script }: { script: Userscript }) {
  const [all, setAll] = React.useState(false);
  const { versions } = script;
  if (versions.length === 0) return null;
  const older = versions.length - RECENT;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Versions</CardTitle>
        {older > 0 && (
          <Button
            variant="outline"
            aria-expanded={all}
            onClick={() => setAll(!all)}
          >
            {all ? 'Show fewer' : `Show ${older} older`}
          </Button>
        )}
      </CardHeader>
      <ol className="divide-y">
        {(all ? versions : versions.slice(0, RECENT)).map(
          ({ version, date, changes }, i) => (
            <li
              key={version + date}
              className="grid gap-x-4 gap-y-1 px-4 py-3 sm:grid-cols-[11rem_1fr]"
            >
              <p className="flex items-center gap-3 self-start font-mono text-xs text-muted-foreground">
                <Badge variant={i === 0 ? 'accent' : 'default'}>
                  {version}
                </Badge>
                <time dateTime={date}>{formatDate(date)}</time>
              </p>
              <ul className="min-w-0">
                {changes.map(({ hash, subject }) => (
                  <li key={hash}>
                    <a
                      href={`${REPO}/commit/${hash}`}
                      className="block text-pretty break-words underline-offset-4 hover:underline pointer-coarse:py-3"
                    >
                      {subject}
                    </a>
                  </li>
                ))}
              </ul>
            </li>
          ),
        )}
      </ol>
    </Card>
  );
}
