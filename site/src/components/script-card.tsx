import { cn } from 'cn';
import { Download } from 'lucide-react';
import { Link } from 'react-router';

import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { demo } from '@/demos';
import { sites } from '@/lib/match';
import { installUrl, pagePath, permissions } from '@/lib/site';
import type { Userscript } from '@/lib/userscript';

/** A script in brief: its name, what it changes, and what it may do. */
export function ScriptCard({
  script,
  page = false,
}: {
  script: Userscript;
  /** On the script's own page the name is the heading, and no link. */
  page?: boolean;
}) {
  const { icon: Icon, color, before, after } = demo(script.slug);
  const allowed = permissions(script.grants).length;
  return (
    <Card>
      <CardHeader>
        <Icon className={cn('size-4 shrink-0', color)} aria-hidden />
        <CardTitle as={page ? 'h1' : 'h2'}>
          {page ? (
            script.name
          ) : (
            <Link
              to={`/${pagePath(script)}`}
              className="tap-area outline-none hover:underline focus-visible:text-primary"
            >
              {script.name}
            </Link>
          )}
        </CardTitle>
        <Button className="text-primary" asChild>
          <a href={installUrl(script)}>
            <Download />
            Install<span className="sr-only"> {script.name}</span>
          </a>
        </Button>
      </CardHeader>
      {before && after && (
        <div className="overflow-hidden border-b well font-mono text-xs whitespace-nowrap">
          <Line sign="−" label="Before" className="bg-rose/8 text-rose">
            {before}
          </Line>
          <Line sign="+" label="After" className="bg-emerald/8 text-emerald">
            {after}
          </Line>
        </div>
      )}
      <div className="px-2.5 py-1.5">
        <p className={cn('text-pretty', !page && 'line-clamp-2')}>
          {script.description}
        </p>
      </div>
      <ul className="mt-auto flex divide-x overflow-x-auto border-t bg-background/40 font-mono text-xs whitespace-nowrap *:px-2.5 *:py-1">
        <li className="text-primary">{script.version}</li>
        <li>{sites(script).join(', ')}</li>
        <li className={allowed ? 'text-violet' : 'text-emerald'}>
          {allowed
            ? `${allowed} permission${allowed === 1 ? '' : 's'}`
            : 'no permissions'}
        </li>
      </ul>
    </Card>
  );
}

function Line({
  sign,
  label,
  className,
  children,
}: {
  sign: string;
  label: string;
  className: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex">
      <span
        className={cn('w-6 shrink-0 py-1 text-center select-none', className)}
      >
        <span aria-hidden>{sign}</span>
        <span className="sr-only">{label}: </span>
      </span>
      <div className={cn('min-w-0 flex-1 py-1 pl-1', className)}>
        <div className="text-foreground">{children}</div>
      </div>
    </div>
  );
}
