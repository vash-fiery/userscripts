import { ArrowRight, Download, Globe } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { installUrl, pageUrl, sites } from '@/lib/format';
import { Link } from '@/lib/router';
import type { Userscript } from '@/lib/userscript';

export function ScriptIcon({
  script,
  className = 'size-10',
}: {
  script: Userscript;
  className?: string;
}) {
  return (
    <span
      className={`grid shrink-0 place-items-center overflow-hidden rounded-lg border bg-muted/50 ${className}`}
    >
      {script.icon ? (
        <img src={script.icon} alt="" className="size-1/2" loading="lazy" />
      ) : (
        <span className="font-mono text-sm font-semibold text-primary">
          {script.name.charAt(0)}
        </span>
      )}
    </span>
  );
}

export function ScriptCard({ script }: { script: Userscript }) {
  const targets = sites(script);
  return (
    <Card className="group relative gap-4 transition-colors hover:border-primary/40 hover:bg-card/80">
      <CardHeader className="grid-cols-[auto_1fr] gap-x-3">
        <ScriptIcon script={script} className="row-span-2 size-10" />
        <CardTitle className="text-base">
          <Link
            href={pageUrl(script)}
            className="after:absolute after:inset-0 focus-visible:outline-none"
          >
            {script.name}
          </Link>
        </CardTitle>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="font-mono">v{script.version}</span>
          {script.license && <span>· {script.license}</span>}
        </div>
      </CardHeader>
      <CardContent className="flex-1">
        <CardDescription className="line-clamp-3">
          {script.description}
        </CardDescription>
      </CardContent>
      <CardFooter className="flex-wrap justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {targets.slice(0, 2).map((site) => (
            <Badge
              key={site}
              variant="outline"
              className="text-muted-foreground"
            >
              <Globe />
              {site}
            </Badge>
          ))}
          {targets.length > 2 && (
            <Badge variant="outline" className="text-muted-foreground">
              +{targets.length - 2}
            </Badge>
          )}
        </div>
        <div className="relative z-10 flex gap-2">
          <Button size="sm" variant="ghost" asChild>
            <Link href={pageUrl(script)}>
              Details
              <ArrowRight />
            </Link>
          </Button>
          <Button size="sm" asChild>
            <a href={installUrl(script)}>
              <Download />
              Install
            </a>
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}
