import {
  ArrowLeft,
  Calendar,
  Download,
  FileCode,
  Globe,
  History,
  KeyRound,
  Package,
  Scale,
} from 'lucide-react';
import type * as React from 'react';

import { GithubIcon } from '@/components/github-icon';
import { ScriptIcon } from '@/components/script-card';
import { SourceView } from '@/components/source-view';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  formatBytes,
  formatDate,
  historyUrl,
  installUrl,
  siteLabel,
  sourceUrl,
} from '@/lib/format';
import { Link, withBase } from '@/lib/router';
import type { Userscript } from '@/lib/userscript';

export function ScriptPage({ script }: { script: Userscript }) {
  const updated = formatDate(script.updated);

  return (
    <article className="pt-8">
      <Button variant="ghost" size="sm" className="-ml-3" asChild>
        <Link href="/">
          <ArrowLeft />
          All scripts
        </Link>
      </Button>

      <header className="mt-6 flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
        <div className="flex gap-4">
          <ScriptIcon script={script} className="size-14" />
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">
              {script.name}
            </h1>
            <p className="mt-2 max-w-2xl text-muted-foreground">
              {script.description}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Badge variant="brand" className="font-mono">
                v{script.version}
              </Badge>
              {script.license && (
                <Badge variant="outline">
                  <Scale />
                  {script.license}
                </Badge>
              )}
              {updated && (
                <Badge variant="outline">
                  <Calendar />
                  Updated {updated}
                </Badge>
              )}
              <Badge variant="outline">
                <FileCode />
                {formatBytes(script.bytes)}
              </Badge>
            </div>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button size="lg" asChild>
            <a href={installUrl(script)}>
              <Download />
              Install
            </a>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <a href={sourceUrl(script)} target="_blank" rel="noreferrer">
              <GithubIcon />
              GitHub
            </a>
          </Button>
        </div>
      </header>

      <Separator className="my-8" />

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="source">Source</TabsTrigger>
          <TabsTrigger value="metadata">Metadata</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4">
          <div className="grid gap-8 lg:grid-cols-[1fr_300px]">
            <div className="min-w-0">
              {script.screenshots.length > 0 ? (
                <div className="grid gap-6">
                  {script.screenshots.map((shot) => (
                    <figure key={shot.src}>
                      <img
                        src={withBase(shot.src)}
                        alt={shot.caption}
                        loading="lazy"
                        className="w-full rounded-xl border"
                      />
                      <figcaption className="mt-2 text-sm text-muted-foreground">
                        {shot.caption}
                      </figcaption>
                    </figure>
                  ))}
                </div>
              ) : (
                <p className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
                  No screenshots yet.
                </p>
              )}
            </div>
            <aside className="space-y-6">
              <Facet icon={<Globe />} title="Runs on">
                {script.matches.map((m) => (
                  <li key={m} title={m}>
                    {siteLabel(m)}
                    <span className="block truncate font-mono text-xs text-muted-foreground/70">
                      {m}
                    </span>
                  </li>
                ))}
              </Facet>
              <Facet icon={<KeyRound />} title="Permissions">
                {script.grants.length === 0 ? (
                  <li>None — runs like page JavaScript.</li>
                ) : (
                  script.grants.map((g) => (
                    <li key={g} className="font-mono text-xs">
                      {g}
                    </li>
                  ))
                )}
              </Facet>
              {script.requires.length > 0 && (
                <Facet icon={<Package />} title="Loads">
                  {script.requires.map((r) => (
                    <li key={r} className="truncate font-mono text-xs">
                      <a
                        href={r}
                        target="_blank"
                        rel="noreferrer"
                        className="hover:text-primary"
                        title={r}
                      >
                        {r.split('/').pop()}
                      </a>
                    </li>
                  ))}
                </Facet>
              )}
              <Button variant="outline" className="w-full" asChild>
                <a href={historyUrl(script)} target="_blank" rel="noreferrer">
                  <History />
                  Version history
                </a>
              </Button>
            </aside>
          </div>
        </TabsContent>

        <TabsContent value="source" className="mt-4">
          <SourceView script={script} />
        </TabsContent>

        <TabsContent value="metadata" className="mt-4">
          <div className="overflow-hidden rounded-xl border">
            <table className="w-full text-sm">
              <tbody>
                {script.meta.map(([key, value], i) => (
                  <tr key={i} className="border-b last:border-0">
                    <th className="w-40 bg-muted/30 px-4 py-2 text-left align-top font-mono text-xs font-normal text-primary">
                      @{key}
                    </th>
                    <td className="px-4 py-2 font-mono text-xs break-all">
                      {value}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TabsContent>
      </Tabs>
    </article>
  );
}

function Facet({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h2 className="flex items-center gap-2 text-sm font-medium [&_svg]:size-4 [&_svg]:text-primary">
        {icon}
        {title}
      </h2>
      <ul className="mt-2 space-y-2 text-sm text-muted-foreground">
        {children}
      </ul>
    </section>
  );
}
