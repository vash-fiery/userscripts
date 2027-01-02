import scripts from 'virtual:userscripts';
import { cn } from 'cn';
import { ChevronRight, FolderGit2 } from 'lucide-react';
import { Link } from 'react-router';

import { InstallButton } from '@/components/install-button';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { sites } from '@/lib/match';
import { formatDate, pagePath, permissions, REPO } from '@/lib/site';
import type { Userscript } from '@/lib/userscript';

// A build from a shallow clone has no dates.
const dated = scripts.some((script) => script.versions.length > 0);

/** Every script. Tapping a row selects it, and the other cards follow. */
export function ScriptsCard({
  selected,
  home,
}: {
  selected: Userscript;
  home: boolean;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle as={home ? 'h1' : 'h2'} className="text-lg">
          Userscripts for Safari on iPhone
        </CardTitle>
        <Button variant="outline" asChild>
          <a href={REPO}>
            <FolderGit2 />
            <span className="max-sm:sr-only">GitHub</span>
          </a>
        </Button>
      </CardHeader>
      <Table>
        <TableHeader>
          <TableRow className="bg-background/40 text-xs hover:bg-background/40">
            <Head className="pl-4">Script</Head>
            <Head className="max-sm:hidden">Runs on</Head>
            <Head className="max-md:hidden">Access</Head>
            <Head className="max-sm:hidden">Version</Head>
            {dated && <Head className="max-lg:hidden">Updated</Head>}
            <Head className="text-right max-lg:hidden">Lines</Head>
            <Head className="pr-4">
              <span className="sr-only">Install</span>
            </Head>
          </TableRow>
        </TableHeader>
        <TableBody>
          {scripts.map((script) => (
            <Row
              key={script.slug}
              script={script}
              selected={script === selected}
            />
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}

function Head({ className, ...props }: React.ComponentProps<typeof TableHead>) {
  return (
    <TableHead
      className={cn('h-8 px-3 font-medium text-muted-foreground', className)}
      {...props}
    />
  );
}

function Row({ script, selected }: { script: Userscript; selected: boolean }) {
  const count = permissions(script.grants).length;
  const runsOn = sites(script).join(', ');
  const mono = 'px-3 font-mono text-xs';
  return (
    <TableRow
      data-state={selected ? 'selected' : undefined}
      // The link in the first cell covers the row.
      className="relative data-[state=selected]:bg-primary/8 data-[state=selected]:shadow-[inset_3px_0_0_var(--primary)]"
    >
      <TableCell className="w-full py-2 pr-2 pl-4 whitespace-normal sm:w-auto sm:whitespace-nowrap">
        <Link
          to={`/${pagePath(script)}`}
          aria-current={selected || undefined}
          className={cn(
            'flex min-h-9 items-center gap-2 font-medium outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset',
            selected && 'text-primary',
          )}
        >
          <span>
            {script.name}
            <span className="block font-mono text-xs font-normal text-muted-foreground sm:hidden">
              {runsOn}
            </span>
          </span>
        </Link>
      </TableCell>
      <TableCell className={cn(mono, 'max-sm:hidden')}>{runsOn}</TableCell>
      <TableCell className="px-3 max-md:hidden">
        {count === 0 ? (
          <Badge variant="success">Page only</Badge>
        ) : (
          <Badge variant="accent">
            {count} {count === 1 ? 'permission' : 'permissions'}
          </Badge>
        )}
      </TableCell>
      <TableCell className={cn(mono, 'max-sm:hidden')}>
        {script.version}
      </TableCell>
      {dated && (
        <TableCell className={cn(mono, 'text-muted-foreground max-lg:hidden')}>
          {script.versions[0] && formatDate(script.versions[0].date)}
        </TableCell>
      )}
      <TableCell className={cn(mono, 'text-right max-lg:hidden')}>
        {script.lines.toLocaleString('en-US')}
      </TableCell>
      <TableCell className="py-2 pr-4 pl-2">
        <span className="flex items-center justify-end gap-2">
          <InstallButton
            script={script}
            variant="outline"
            className="relative z-10"
          />
          <ChevronRight
            aria-hidden
            className={cn(
              'size-4 max-sm:hidden',
              selected ? 'text-primary' : 'text-muted-foreground',
            )}
          />
        </span>
      </TableCell>
    </TableRow>
  );
}
