import scripts from 'virtual:userscripts';
import {
  CircleAlert,
  CodeXml,
  Ellipsis,
  Link as LinkIcon,
  Share,
} from 'lucide-react';
import type * as React from 'react';
import { useParams } from 'react-router';

import { InstallButton } from '@/components/install-button';
import { PageHeader } from '@/components/page-header';
import { Screenshots } from '@/components/screenshots';
import { SourceView } from '@/components/source-view';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { copy } from '@/lib/copy';
import { siteLabel, sites } from '@/lib/match';
import {
  formatDate,
  installUrl,
  library,
  pagePath,
  permissions,
  publicUrl,
  REPO,
  sourceUrl,
} from '@/lib/site';
import type { Userscript } from '@/lib/userscript';
import { NotFoundPage } from '@/pages/not-found';

export function ScriptPage() {
  const { slug } = useParams();
  const script = scripts.find((s) => s.slug === slug);
  // The key starts each script's page over, on its first tab.
  return script ? (
    <ScriptDetails key={slug} script={script} />
  ) : (
    <NotFoundPage />
  );
}

function ScriptDetails({ script }: { script: Userscript }) {
  return (
    <article>
      <PageHeader
        title={script.name}
        badge={<Badge variant="outline">{script.version}</Badge>}
      >
        {script.description}
      </PageHeader>
      <div className="mt-4 flex gap-2">
        <InstallButton script={script} size="lg" />
        <MoreMenu script={script} />
      </div>

      <div className="mt-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <Tabs defaultValue="overview" className="gap-4">
          <TabsList className="w-full sm:w-fit">
            <TabsTrigger value="overview" className="sm:px-4">
              Overview
            </TabsTrigger>
            <TabsTrigger value="source" className="sm:px-4">
              Source
            </TabsTrigger>
            {script.versions.length > 0 && (
              <TabsTrigger value="versions" className="sm:px-4">
                Versions
              </TabsTrigger>
            )}
          </TabsList>
          <TabsContent value="overview" className="grid min-w-0 gap-4">
            <Overview script={script} />
          </TabsContent>
          <TabsContent value="source" className="min-w-0">
            <SourceView script={script} />
          </TabsContent>
          <TabsContent value="versions">
            <Versions script={script} />
          </TabsContent>
        </Tabs>
        <Facts script={script} />
      </div>
    </article>
  );
}

function MoreMenu({ script }: { script: Userscript }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon-lg" aria-label="More">
          <Ellipsis />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        <DropdownMenuItem
          onSelect={() => void copy(publicUrl(pagePath(script)), 'Link')}
        >
          <LinkIcon />
          Copy link to this page
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() =>
            void copy(
              new URL(installUrl(script), publicUrl()).href,
              'Install link',
            )
          }
        >
          <Share />
          Copy install link
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <a href={sourceUrl(script)}>
            <CodeXml />
            View on GitHub
          </a>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <a href={`${REPO}/issues`}>
            <CircleAlert />
            Report a problem
          </a>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Facts({ script }: { script: Userscript }) {
  const released = script.versions[0]?.date;
  const facts = [
    ['Runs on', sites(script).join(', ')],
    ['Version', script.version],
    ['Released', released && formatDate(released)],
    ['License', script.license],
    ['Size', `${script.lines} lines, ${Math.ceil(script.bytes / 1024)} KB`],
  ].filter(([, value]) => value);
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Details</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="grid gap-3">
          {facts.map(([term, value]) => (
            <div key={term} className="flex justify-between gap-4">
              <dt className="shrink-0 text-muted-foreground">{term}</dt>
              <dd className="min-w-0 text-right break-words">{value}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}

function Overview({ script }: { script: Userscript }) {
  const granted = permissions(script.grants);
  return (
    <>
      {script.screenshots.length > 0 && <Screenshots script={script} />}
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <div className="grid gap-4">
          <ListCard title="Where it runs">
            {script.matches.map((pattern) => (
              <Row key={pattern} code={pattern}>
                <span className="inline-block first-letter:uppercase">
                  {siteLabel(pattern)}
                </span>
              </Row>
            ))}
          </ListCard>
          {script.requires.length > 0 && (
            <ListCard title="Libraries it loads">
              {script.requires.map((url) => {
                const { file, name, version } = library(url);
                return (
                  <Row key={url} code={name && `${name} ${version}`}>
                    <a
                      href={url}
                      className="underline underline-offset-4 hover:text-muted-foreground"
                    >
                      {file}
                    </a>
                  </Row>
                );
              })}
            </ListCard>
          )}
        </div>
        <ListCard title="What it may do">
          {granted.length === 0 ? (
            <Row>
              Change the pages it runs on. It asks Tampermonkey for no extra
              permissions.
            </Row>
          ) : (
            granted.map(([what, grants]) => (
              <Row key={what} code={grants.join(', ')}>
                {what}
              </Row>
            ))
          )}
        </ListCard>
      </div>
    </>
  );
}

function ListCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{title}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="-my-3 divide-y">{children}</ul>
      </CardContent>
    </Card>
  );
}

function Row({ code, children }: { code?: string; children: React.ReactNode }) {
  return (
    <li className="py-3 text-pretty">
      {children}
      {code && (
        <code className="mt-1 block font-mono text-xs break-all text-muted-foreground">
          {code}
        </code>
      )}
    </li>
  );
}

function Versions({ script }: { script: Userscript }) {
  return (
    <Accordion
      type="multiple"
      defaultValue={script.versions.slice(0, 1).map((v) => v.version)}
    >
      {script.versions.map(({ version, date, changes }, i) => (
        <AccordionItem key={version + date} value={version}>
          <AccordionTrigger>
            <span className="flex flex-wrap items-center gap-2">
              {version}
              {i === 0 && <Badge variant="secondary">Latest</Badge>}
              <time
                dateTime={date}
                className="font-normal text-muted-foreground"
              >
                {formatDate(date)}
              </time>
            </span>
          </AccordionTrigger>
          <AccordionContent>
            <ul>
              {changes.map(({ hash, subject }) => (
                <li key={hash}>
                  <a
                    href={`${REPO}/commit/${hash}`}
                    className="inline-block py-1.5 text-pretty break-words pointer-coarse:py-3"
                  >
                    {subject}
                  </a>
                </li>
              ))}
            </ul>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
