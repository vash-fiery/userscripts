import type * as React from 'react';

import { Badge } from '@/components/ui/badge';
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
            >
              <Badge className="text-sky">{pattern}</Badge>
            </Row>
          ))}
          {allowed.length === 0 && (
            <Row name="@grant" note="Changes only the page">
              <Badge className="text-emerald">none</Badge>
            </Row>
          )}
          {allowed.flatMap(([what, grants]) =>
            grants.map((grant) => (
              <Row key={grant} name="@grant" note={what}>
                <Badge className="text-violet">{grant}</Badge>
              </Row>
            )),
          )}
          {script.requires.map((url) => {
            const { file, version } = library(url);
            return (
              <Row
                key={url}
                name="@require"
                note={
                  version && <Badge className="text-primary">{version}</Badge>
                }
              >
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
  children,
}: {
  name: string;
  note?: React.ReactNode;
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
        {/* So that a badge sits in the middle of the row. */}
        <div className="flex items-center gap-2 text-muted-foreground">
          <span className="flex text-foreground">{children}</span>
          {note}
        </div>
      </TableCell>
    </TableRow>
  );
}
