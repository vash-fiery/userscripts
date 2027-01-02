import scripts from 'virtual:userscripts';
import { cn } from 'cn';
import { Check, Search, X } from 'lucide-react';
import * as React from 'react';

import { InstallButton } from '@/components/install-button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group';
import { matchAddress, parseAddress, sites } from '@/lib/match';
import { href, pagePath } from '@/lib/site';
import type { Userscript } from '@/lib/userscript';

const EXAMPLES = [
  ['Google', 'www.google.com/search?q=cats'],
  ['Greasy Fork', 'greasyfork.org'],
  ['Raw file', 'example.com/data.json'],
];

export function HomePage() {
  const [text, setText] = React.useState('');
  const input = React.useRef<HTMLInputElement>(null);

  // An address picks the scripts that run there; other text searches them.
  const url = parseAddress(text);
  const words = text.trim().toLowerCase();
  const found = scripts.map((script) => {
    const pattern = url && matchAddress(script, url);
    const about = [script.name, script.description, ...sites(script)];
    const shown = url
      ? !!pattern
      : about.join(' ').toLowerCase().includes(words);
    return { script, pattern, shown };
  });
  const shown = found.filter((f) => f.shown);
  const rest = found.filter((f) => !f.shown);
  const place = url && (new URL(url).hostname || 'that file');

  return (
    <>
      <section className="pt-10 sm:pt-20">
        <h1 className="max-w-[14ch] text-[clamp(2.5rem,9vw,5rem)] leading-[1.02] font-extrabold tracking-[-0.03em]">
          Userscripts for Safari on iPhone
        </h1>
        <p className="mt-5 max-w-[46ch] text-lg text-pretty text-muted-foreground">
          Small scripts that change how a site works, run by Tampermonkey. Enter
          an address to see which ones run there.
        </p>

        <InputGroup className="mt-8 h-14 rounded-full sm:mt-10 sm:h-18">
          <InputGroupAddon className="pl-5 sm:pl-7">
            <Search className="size-5" />
          </InputGroupAddon>
          <InputGroupInput
            ref={input}
            value={text}
            onChange={(event) => setText(event.target.value)}
            aria-label="Address or search"
            placeholder="Search or enter an address"
            inputMode="url"
            enterKeyHint="search"
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            className="h-full text-base sm:text-xl md:text-xl"
          />
          {text && (
            <InputGroupAddon align="inline-end" className="pr-4">
              <InputGroupButton
                aria-label="Clear"
                className="size-11 rounded-full"
                onClick={() => {
                  setText('');
                  input.current?.focus();
                }}
              >
                <X className="size-5" />
              </InputGroupButton>
            </InputGroupAddon>
          )}
        </InputGroup>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">Try</span>
          {EXAMPLES.map(([label, address]) => (
            <Button
              key={address}
              variant="secondary"
              className="h-11 rounded-full"
              aria-pressed={text === address}
              onClick={() => setText(address)}
            >
              {label}
            </Button>
          ))}
        </div>
      </section>

      <section aria-labelledby="scripts" className="mt-14 sm:mt-20">
        <h2
          id="scripts"
          aria-live="polite"
          className="text-xl font-bold tracking-tight text-balance break-words"
        >
          {url
            ? `${count(shown.length)} on ${place}`
            : words
              ? `${shown.length} of ${scripts.length} scripts match “${text.trim()}”`
              : 'All scripts'}
        </h2>
        <ul className="mt-5">
          {shown.map(({ script, pattern }) => (
            <ScriptRow key={script.slug} script={script} pattern={pattern} />
          ))}
        </ul>
        {words && rest.length > 0 && (
          <div className="border-t pt-6">
            <h3 className="text-sm text-muted-foreground">
              {url ? 'These don’t run there' : 'Other scripts'}
            </h3>
            <ul className="mt-1">
              {rest.map(({ script }) => (
                <li key={script.slug}>
                  <a
                    href={href(pagePath(script))}
                    className="flex min-h-11 flex-wrap items-center gap-x-3 underline-offset-4 hover:underline"
                  >
                    <span className="font-medium">{script.name}</span>
                    <span className="text-sm text-muted-foreground">
                      {sites(script).join(', ')}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <Setup />
    </>
  );
}

const count = (n: number) =>
  n === 0 ? 'No scripts run' : n === 1 ? '1 script runs' : `${n} scripts run`;

function ScriptRow({
  script,
  pattern,
}: {
  script: Userscript;
  pattern?: string;
}) {
  const shot = script.screenshots[0];
  return (
    <li className="grid gap-6 border-t py-8 sm:py-10 md:grid-cols-2 md:gap-12">
      <div className="flex flex-col items-start">
        {pattern && (
          <p className="mb-3 flex max-w-full flex-wrap items-center gap-2">
            <Badge className="bg-success text-primary-foreground">
              <Check />
              Runs here
            </Badge>
            <code className="min-w-0 font-mono text-xs break-all text-muted-foreground">
              {pattern}
            </code>
          </p>
        )}
        <h3 className="text-2xl leading-tight font-bold tracking-tight text-balance sm:text-3xl">
          <a
            href={href(pagePath(script))}
            className="underline-offset-4 hover:underline"
          >
            {script.name}
          </a>
        </h3>
        <p className="mt-3 max-w-[60ch] text-pretty text-muted-foreground">
          {script.description}
        </p>
        <p className="mt-3 text-sm">Runs on {sites(script).join(', ')}</p>
        <div className="mt-6 flex gap-2">
          <InstallButton script={script} />
          <Button size="lg" variant="outline" asChild>
            <a href={href(pagePath(script))}>
              Details<span className="sr-only"> of {script.name}</span>
            </a>
          </Button>
        </div>
      </div>
      {shot && (
        <img
          src={href(shot.src)}
          alt=""
          width={shot.width}
          height={shot.height}
          loading="lazy"
          className={cn(
            'aspect-[16/10] h-auto w-full rounded-lg border object-cover object-top',
            // On a phone the picture leads, unless there's an answer to read.
            !pattern && 'max-md:order-first',
          )}
        />
      )}
    </li>
  );
}

function Setup() {
  return (
    <section
      id="setup"
      aria-labelledby="setup-title"
      className="mt-10 grid scroll-mt-6 gap-8 border-t pt-12 md:grid-cols-2 md:gap-12"
    >
      <h2
        id="setup-title"
        className="text-3xl leading-tight font-extrabold tracking-tight text-balance sm:text-4xl"
      >
        Set up Tampermonkey first
      </h2>
      <div>
        <ol className="list-decimal space-y-6 pl-6 marker:font-bold marker:text-primary">
          <Step title="Get Tampermonkey">
            Install{' '}
            <a
              href="https://www.tampermonkey.net/?browser=safari"
              className="text-foreground underline underline-offset-4"
            >
              Tampermonkey for Safari
            </a>{' '}
            from the App Store.
          </Step>
          <Step title="Turn it on">
            In Settings, open Apps, Safari, then Extensions. Turn on
            Tampermonkey and allow it on all websites.
          </Step>
          <Step title="Install a script">
            Tap Install. Tampermonkey shows the script and what it may do; check
            it and confirm. New versions install themselves.
          </Step>
        </ol>
        <Alert className="mt-8">
          <AlertTitle>Seeing code instead of an install page?</AlertTitle>
          <AlertDescription>
            Tampermonkey is off, or isn’t allowed on this site. Go back to step
            2, then tap Install again.
          </AlertDescription>
        </Alert>
      </div>
    </section>
  );
}

function Step({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <li className="pl-2">
      <h3 className="font-bold">{title}</h3>
      <p className="mt-1 text-pretty text-muted-foreground">{children}</p>
    </li>
  );
}
