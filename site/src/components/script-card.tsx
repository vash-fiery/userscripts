import { Check } from 'lucide-react';
import { Link } from 'react-router';

import { InstallButton } from '@/components/install-button';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { sites } from '@/lib/match';
import { href, pagePath } from '@/lib/site';
import type { Userscript } from '@/lib/userscript';

export function ScriptCard({
  script,
  pattern,
}: {
  script: Userscript;
  /** The pattern that makes it run at the address someone entered. */
  pattern?: string;
}) {
  const page = `/${pagePath(script)}`;
  const shot = script.screenshots[0];
  return (
    <Card className="h-full pt-0">
      {shot && (
        // The title links there too.
        <Link to={page} tabIndex={-1} aria-hidden="true">
          <img
            src={href(shot.src)}
            alt=""
            width={shot.width}
            height={shot.height}
            className="aspect-[16/10] w-full border-b object-cover object-top"
          />
        </Link>
      )}
      <CardHeader className={shot ? undefined : 'pt-4'}>
        <CardTitle>
          <h3>
            <Link to={page} className="underline-offset-4 hover:underline">
              {script.name}
            </Link>
          </h3>
        </CardTitle>
        <CardAction>
          <Badge variant="outline">{script.version}</Badge>
        </CardAction>
        <CardDescription className="text-pretty">
          {script.description}
        </CardDescription>
      </CardHeader>
      <CardContent className="mt-auto flex flex-wrap items-center gap-1.5">
        {pattern ? (
          <>
            <Badge>
              <Check />
              Runs here
            </Badge>
            <code className="min-w-0 font-mono text-xs break-all text-muted-foreground">
              {pattern}
            </code>
          </>
        ) : (
          sites(script).map((site) => (
            <Badge key={site} variant="secondary">
              {site}
            </Badge>
          ))
        )}
      </CardContent>
      <CardFooter className="gap-2">
        <InstallButton script={script} className="flex-1" />
        <Button variant="outline" className="flex-1" asChild>
          <Link to={page}>
            Details<span className="sr-only"> of {script.name}</span>
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
