import { cn } from 'cn';

import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';
import { demo } from '@/demos';
import { formatDate, REPO } from '@/lib/site';
import type { Userscript } from '@/lib/userscript';

/** The versions of one script or several, newest first. */
export function ChangesCard({
  title,
  scripts,
  limit,
}: {
  title: string;
  scripts: Userscript[];
  limit?: number;
}) {
  const changes = scripts
    .flatMap((script) =>
      script.versions.map((version) => ({ script, ...version })),
    )
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
    .slice(0, limit);
  // A build from a shallow clone has no history.
  if (changes.length === 0) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <Table tabIndex={0} aria-label={title}>
        <TableBody>
          {changes.map(({ script, version, date, changes: [change] }) => {
            const { icon: Icon, color } = demo(script.slug);
            return (
              <TableRow key={script.slug + version + date}>
                <TableCell className="w-px pr-0">
                  <span className="flex items-center gap-1.5">
                    {scripts.length > 1 && (
                      <>
                        <Icon className={cn('size-3.5', color)} aria-hidden />
                        <span className="sr-only">{script.name}</span>
                      </>
                    )}
                    <Badge className="text-primary">{version}</Badge>
                  </span>
                </TableCell>
                <TableCell className="w-px pr-0">
                  <Badge className="flex text-muted-foreground">
                    <time dateTime={date}>
                      {formatDate(date, changes[0].date)}
                    </time>
                  </Badge>
                </TableCell>
                <TableCell>
                  <a
                    href={`${REPO}/commit/${change.hash}`}
                    className="block outline-none hover:underline focus-visible:text-primary"
                  >
                    {change.subject}
                  </a>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Card>
  );
}
