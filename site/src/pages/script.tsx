import { ArrowLeft } from 'lucide-react';
import type * as React from 'react';

import { InstallButton } from '@/components/install-button';
import { SourceView } from '@/components/source-view';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { siteLabel } from '@/lib/match';
import {
  formatDate,
  href,
  library,
  permissions,
  REPO,
  sourceUrl,
} from '@/lib/site';
import type { Userscript } from '@/lib/userscript';

export function ScriptPage({ script }: { script: Userscript }) {
  const released = script.versions[0]?.date;
  return (
    <article className="pt-2 sm:pt-6">
      <Button variant="ghost" size="lg" className="-ml-3 px-3" asChild>
        <a href={href()}>
          <ArrowLeft />
          All scripts
        </a>
      </Button>

      <header className="mt-4">
        <h1 className="max-w-[18ch] text-[clamp(2.25rem,7vw,4rem)] leading-[1.05] font-extrabold tracking-[-0.03em] text-balance">
          {script.name}
        </h1>
        <p className="mt-4 max-w-[62ch] text-lg text-pretty text-muted-foreground">
          {script.description}
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <InstallButton script={script} />
          <Button size="lg" variant="outline" asChild>
            <a href={sourceUrl(script)}>View on GitHub</a>
          </Button>
        </div>
        <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-4">
          <Fact term="Version">{script.version}</Fact>
          {released && <Fact term="Released">{formatDate(released)}</Fact>}
          {script.license && <Fact term="License">{script.license}</Fact>}
          <Fact term="Size">
            {script.lines} lines, {Math.ceil(script.bytes / 1024)} KB
          </Fact>
        </dl>
      </header>

      <Tabs defaultValue="overview" className="mt-10 gap-6">
        <TabsList className="h-12! w-full max-w-md">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="source">Source</TabsTrigger>
          {script.versions.length > 0 && (
            <TabsTrigger value="versions">Versions</TabsTrigger>
          )}
        </TabsList>
        <TabsContent value="overview">
          <Overview script={script} />
        </TabsContent>
        <TabsContent value="source">
          <SourceView script={script} />
        </TabsContent>
        <TabsContent value="versions">
          <Versions script={script} />
        </TabsContent>
      </Tabs>
    </article>
  );
}

function Fact({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{term}</dt>
      <dd className="mt-0.5 font-medium">{children}</dd>
    </div>
  );
}

function Overview({ script }: { script: Userscript }) {
  const granted = permissions(script.grants);
  return (
    <>
      {script.screenshots.length > 0 && (
        // Swipe through the pictures: each keeps its own shape at one height.
        <div
          tabIndex={0}
          role="region"
          aria-label="Screenshots"
          className="-mx-5 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-3 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:mx-0 sm:scroll-px-0 sm:px-0"
        >
          {script.screenshots.map((shot) => (
            <figure key={shot.src} className="shrink-0 snap-start">
              <img
                src={href(shot.src)}
                alt={`${script.name}: ${shot.caption}`}
                width={shot.width}
                height={shot.height}
                className="h-[min(56vw,28rem)] w-auto rounded-lg border"
              />
              <figcaption className="mt-2 text-sm text-muted-foreground">
                {shot.caption}
              </figcaption>
            </figure>
          ))}
        </div>
      )}
      <div className="mt-10 grid gap-10 md:grid-flow-col md:grid-cols-2 md:grid-rows-[auto_1fr] md:gap-x-12">
        <section>
          <h2 className="text-xl font-bold tracking-tight">Where it runs</h2>
          <ul className="mt-3 divide-y">
            {script.matches.map((pattern) => (
              <li key={pattern} className="py-3">
                <span className="inline-block first-letter:uppercase">
                  {siteLabel(pattern)}
                </span>
                <Code>{pattern}</Code>
              </li>
            ))}
          </ul>
        </section>
        <section className="md:col-start-2 md:row-span-2">
          <h2 className="text-xl font-bold tracking-tight">What it may do</h2>
          {granted.length === 0 ? (
            <p className="mt-3 border-b py-3 text-pretty">
              Change the pages it runs on. It asks Tampermonkey for no extra
              permissions.
            </p>
          ) : (
            <ul className="mt-3 divide-y">
              {granted.map(([what, grants]) => (
                <li key={what} className="py-3">
                  {what}
                  <Code>{grants.join(', ')}</Code>
                </li>
              ))}
            </ul>
          )}
        </section>
        {script.requires.length > 0 && (
          <section>
            <h2 className="text-xl font-bold tracking-tight">
              Libraries it loads
            </h2>
            <ul className="mt-3 divide-y">
              {script.requires.map((url) => {
                const { file, name, version } = library(url);
                return (
                  <li key={url} className="py-3">
                    <a
                      href={url}
                      className="underline underline-offset-4 hover:text-primary"
                    >
                      {file}
                    </a>
                    {name && (
                      <Code>
                        {name} {version}
                      </Code>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}

function Code({ children }: { children: React.ReactNode }) {
  return (
    <code className="mt-1 block font-mono text-sm break-all text-muted-foreground">
      {children}
    </code>
  );
}

function Versions({ script }: { script: Userscript }) {
  return (
    <ol className="divide-y">
      {script.versions.map(({ version, date, changes }) => (
        <li
          key={version + date}
          className="grid gap-x-8 gap-y-1 py-5 first:pt-0 sm:grid-cols-[12rem_1fr]"
        >
          <div>
            <h2 className="text-lg font-bold">{version}</h2>
            <time dateTime={date} className="text-sm text-muted-foreground">
              {formatDate(date)}
            </time>
          </div>
          <ul className="space-y-1">
            {changes.map(({ hash, subject }) => (
              <li key={hash}>
                <a
                  href={`${REPO}/commit/${hash}`}
                  className="inline-block py-1 text-pretty break-words underline decoration-border underline-offset-4 hover:decoration-current"
                >
                  {subject}
                </a>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}
