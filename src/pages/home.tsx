import scripts from 'virtual:userscripts';
import { Search, SearchX } from 'lucide-react';
import * as React from 'react';

import { ScriptCard } from '@/components/script-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { sites } from '@/lib/format';

const MANAGERS = [
  {
    name: 'Tampermonkey',
    href: 'https://www.tampermonkey.net/',
    note: 'Chrome, Edge, Firefox, Safari (incl. iPhone & iPad)',
  },
  {
    name: 'Violentmonkey',
    href: 'https://violentmonkey.github.io/',
    note: 'Chrome, Edge, Firefox — open source',
  },
];

export function HomePage() {
  const [query, setQuery] = React.useState('');
  const q = query.trim().toLowerCase();
  const results = scripts.filter((s) =>
    [s.name, s.description, ...sites(s)].join(' ').toLowerCase().includes(q),
  );

  return (
    <>
      <section className="flex flex-col items-center pt-20 pb-14 text-center sm:pt-28">
        <Badge variant="brand" className="mb-6 rounded-full px-3 py-1">
          {scripts.length} scripts · free & open source
        </Badge>
        <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
          Small scripts that make the web{' '}
          <span className="bg-gradient-to-br from-red-400 to-red-600 bg-clip-text text-transparent">
            behave
          </span>
          .
        </h1>
        <p className="mt-5 max-w-xl text-base text-balance text-muted-foreground sm:text-lg">
          A curated collection of userscripts for Tampermonkey and
          Violentmonkey. Install in one click; updates arrive automatically.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button size="lg" asChild>
            <a href="#scripts">Browse scripts</a>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <a href="#get-started">How to install</a>
          </Button>
        </div>
      </section>

      <section id="scripts" className="scroll-mt-20">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Scripts</h2>
            <p className="text-sm text-muted-foreground">
              {results.length === scripts.length
                ? `All ${scripts.length} scripts`
                : `${results.length} of ${scripts.length} scripts`}
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search scripts or sites…"
              aria-label="Search scripts"
              className="pl-9"
            />
          </div>
        </div>

        {results.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2">
            {results.map((s) => (
              <ScriptCard key={s.slug} script={s} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed py-16 text-center text-muted-foreground">
            <SearchX className="size-8" />
            <p>No scripts match “{query}”.</p>
            <Button variant="outline" size="sm" onClick={() => setQuery('')}>
              Clear search
            </Button>
          </div>
        )}
      </section>

      <section id="get-started" className="mt-24 scroll-mt-20">
        <h2 className="text-2xl font-semibold tracking-tight">Get started</h2>
        <ol className="mt-6 grid gap-4 md:grid-cols-3">
          <Step n={1} title="Install a userscript manager">
            <ul className="mt-2 space-y-2">
              {MANAGERS.map((m) => (
                <li key={m.name}>
                  <a
                    href={m.href}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
                  >
                    {m.name}
                  </a>
                  <span className="block text-xs">{m.note}</span>
                </li>
              ))}
            </ul>
          </Step>
          <Step n={2} title="Click Install">
            Your manager opens the script and shows what it can access. Review
            it and confirm.
          </Step>
          <Step n={3} title="Stay up to date">
            Managers check for new versions on their own, straight from this
            repository’s main branch.
          </Step>
        </ol>
      </section>
    </>
  );
}

function Step({
  n,
  title,
  children,
}: {
  n: number;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <li className="rounded-xl border bg-card p-6">
      <span className="grid size-8 place-items-center rounded-full border border-primary/40 bg-primary/10 font-mono text-sm text-red-300">
        {n}
      </span>
      <h3 className="mt-4 font-medium">{title}</h3>
      <div className="mt-1 text-sm text-muted-foreground">{children}</div>
    </li>
  );
}
