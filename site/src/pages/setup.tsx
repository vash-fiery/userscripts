import scripts from 'virtual:userscripts';
import { cn } from 'cn';
import { ChevronRight, ExternalLink } from 'lucide-react';
import type * as React from 'react';
import { Link } from 'react-router';

import { InstallButton } from '@/components/install-button';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { useDone } from '@/hooks/use-done';
import { REPO } from '@/lib/site';

const STEPS: { id: string; title: string; body: React.ReactNode }[] = [
  {
    id: 'get',
    title: 'Get Tampermonkey',
    body: (
      <>
        <p>It’s the Safari extension that runs the scripts.</p>
        <Button variant="secondary" size="lg" className="w-fit" asChild>
          <a href="https://www.tampermonkey.net/?browser=safari">
            Open its page
            <ExternalLink />
          </a>
        </Button>
      </>
    ),
  },
  {
    id: 'allow',
    title: 'Allow it in Settings',
    body: (
      <>
        <p>Turn it on there, and allow it on all websites.</p>
        {/* The rows to tap, as they follow each other in Settings. */}
        <ol className="divide-y rounded-xl bg-background bevel-in text-foreground">
          {['Apps', 'Safari', 'Extensions', 'Tampermonkey'].map((row) => (
            <li
              key={row}
              className="flex h-11 items-center justify-between px-4"
            >
              {row}
              <ChevronRight
                className="size-4 text-muted-foreground"
                aria-hidden
              />
            </li>
          ))}
        </ol>
      </>
    ),
  },
  {
    id: 'install',
    title: 'Install a script',
    body: (
      <>
        <p>Tampermonkey opens, shows you the script and asks first.</p>
        <ul className="grid gap-3">
          {scripts.map((script) => (
            <li
              key={script.slug}
              className="flex items-center justify-between gap-4 text-foreground"
            >
              <span className="text-pretty">{script.name}</span>
              <InstallButton script={script} variant="outline" />
            </li>
          ))}
        </ul>
      </>
    ),
  },
];

const PROBLEMS: { title: string; fix: React.ReactNode }[] = [
  {
    title: 'You see code, not an install page',
    fix: 'Tampermonkey is off, or not allowed on this site. Turn it on in Settings, then tap Install again.',
  },
  {
    title: 'The script does nothing',
    fix: (
      <>
        <Link to="/check" className="text-foreground underline">
          Check that it runs on that page
        </Link>
        , then reload the page.
      </>
    ),
  },
  {
    title: 'You want the newest version',
    fix: 'Tampermonkey looks for updates and installs them by itself.',
  },
  {
    title: 'It’s something else',
    fix: (
      <>
        <a href={`${REPO}/issues`} className="text-foreground underline">
          Report it on GitHub
        </a>{' '}
        with the page’s address.
      </>
    ),
  },
];

/** A checklist to tick off, since it leads out of Safari and back. */
export function SetupPage() {
  const [done, setDone] = useDone();
  const count = STEPS.filter((step) => done.includes(step.id)).length;

  return (
    <div className="mx-auto w-full max-w-6xl px-5 pt-5 md:px-10 md:pt-10">
      <div className="panel px-5 py-4">
        <div className="flex items-baseline justify-between gap-6">
          <h1 className="font-semibold">Get Safari ready</h1>
          <p
            className="shrink-0 text-sm text-muted-foreground tabular-nums"
            aria-live="polite"
          >
            {count} of {STEPS.length} done
          </p>
        </div>
        <Progress
          value={(count / STEPS.length) * 100}
          aria-label="Steps done"
          className="mt-3 h-2"
        />
      </div>

      <ol className="mt-5 grid gap-5 lg:grid-cols-3">
        {STEPS.map(({ id, title, body }) => {
          const ticked = done.includes(id);
          return (
            <li key={id} className="panel p-5">
              <h2>
                <label className="flex cursor-pointer items-center gap-3 font-medium">
                  <Checkbox
                    checked={ticked}
                    onCheckedChange={(checked) => setDone(id, checked === true)}
                    className="size-6 rounded-full"
                  />
                  {title}
                </label>
              </h2>
              <div
                className={cn(
                  'mt-3 grid gap-4 text-sm text-pretty text-muted-foreground',
                  ticked && 'max-lg:hidden',
                )}
              >
                {body}
              </div>
            </li>
          );
        })}
      </ol>

      <section className="mt-5 panel p-5">
        <h2 className="font-semibold">Not working?</h2>
        <dl className="mt-4 grid gap-x-14 gap-y-5 text-sm sm:grid-cols-2">
          {PROBLEMS.map(({ title, fix }) => (
            <div key={title}>
              <dt className="font-medium">{title}</dt>
              <dd className="mt-1 max-w-[48ch] text-pretty text-muted-foreground [&_a]:underline-offset-4">
                {fix}
              </dd>
            </div>
          ))}
        </dl>
      </section>
      <p className="mt-6 px-5 text-xs text-pretty text-muted-foreground">
        Made by Vash Fiery. The repository is under{' '}
        <a
          href={`${REPO}/blob/main/LICENSE`}
          className="text-foreground underline underline-offset-4"
        >
          GPL-3.0
        </a>
        , and each script names its own license.
      </p>
    </div>
  );
}
