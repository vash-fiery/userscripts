import type * as React from 'react';

import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
} from '@/components/ui/table';
import { library, permissions } from '@/lib/site';
import type { Userscript } from '@/lib/userscript';

/** The script's metadata block, with what each line means. */
export function MetadataCard({ script }: { script: Userscript }) {
  const allowed = permissions(script.grants);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Where it runs and what it may do</CardTitle>
      </CardHeader>
      <Table tabIndex={0} aria-label="Metadata">
        <TableBody>
          {script.matches.map((pattern) => (
            <Row
              key={pattern}
              name={pattern.startsWith('/') ? '@include' : '@match'}
              className="text-sky"
            >
              {pattern}
            </Row>
          ))}
          {allowed.length === 0 && (
            <Row
              name="@grant"
              className="text-emerald"
              note="Changes only the page"
            >
              none
            </Row>
          )}
          {allowed.flatMap(([what, grants]) =>
            grants.map((grant) => (
              <Row
                key={grant}
                name="@grant"
                className="text-violet"
                note={what}
              >
                {grant}
              </Row>
            )),
          )}
          {script.requires.map((url) => {
            const { file, version } = library(url);
            return (
              <Row key={url} name="@require" note={version}>
                <a
                  href={url}
                  className="text-primary outline-none hover:underline focus-visible:underline"
                >
                  {file}
                </a>
              </Row>
            );
          })}
          <Row name="@license">{script.license}</Row>
        </TableBody>
      </Table>
    </Card>
  );
}

function Row({
  name,
  note,
  className,
  children,
}: {
  name: string;
  note?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <TableRow>
      <TableHead
        scope="row"
        className="w-px pr-0 font-mono text-xs text-muted-foreground"
      >
        {name}
      </TableHead>
      <TableCell className="font-mono text-xs">
        <span className={className}>{children}</span>
        {note && <span className="ml-2.5 text-muted-foreground">{note}</span>}
      </TableCell>
    </TableRow>
  );
}
