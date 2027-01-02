import scripts from 'virtual:userscripts';
import { BookOpen, ChevronRight, Globe, SearchX, X } from 'lucide-react';
import * as React from 'react';
import { Link } from 'react-router';

import { PageHeader } from '@/components/page-header';
import { ScriptCard } from '@/components/script-card';
import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from '@/components/ui/item';
import { countRunning, find } from '@/lib/find';
import { sites } from '@/lib/match';
import { HOME } from '@/lib/page';
import { pagePath } from '@/lib/site';

const EXAMPLES = [
  ['Google', 'www.google.com/search?q=cats'],
  ['Greasy Fork', 'greasyfork.org'],
  ['A raw file', 'example.com/data.json'],
];

export function HomePage() {
  const [text, setText] = React.useState('');
  const input = React.useRef<HTMLInputElement>(null);
  const words = text.trim();
  const { place, shown, rest } = find(text);

  return (
    <>
      <PageHeader title={HOME.title}>
        Small scripts that change how a site works, run by Tampermonkey. Enter
        an address to see which ones run there.
      </PageHeader>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <InputGroup className="h-10 sm:max-w-md">
          <InputGroupAddon>
            <Globe />
          </InputGroupAddon>
          <InputGroupInput
            ref={input}
            value={text}
            onChange={(event) => setText(event.target.value)}
            aria-label="Address or search"
            placeholder="Enter an address or search"
            inputMode="url"
            enterKeyHint="search"
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            className="h-full"
          />
          {text && (
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                aria-label="Clear"
                size="icon-xs"
                onClick={() => {
                  setText('');
                  input.current?.focus();
                }}
              >
                <X />
              </InputGroupButton>
            </InputGroupAddon>
          )}
        </InputGroup>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground sm:ml-2">Try</span>
          {EXAMPLES.map(([label, address]) => (
            <Button
              key={address}
              variant={text === address ? 'secondary' : 'outline'}
              aria-pressed={text === address}
              onClick={() => setText(address)}
            >
              {label}
            </Button>
          ))}
        </div>
      </div>

      <section aria-labelledby="scripts" className="mt-8">
        <h2
          id="scripts"
          aria-live="polite"
          className="font-medium text-balance break-words"
        >
          {place
            ? `${countRunning(shown.length)} on ${place}`
            : words
              ? `${shown.length} of ${scripts.length} scripts match “${words}”`
              : 'All scripts'}
        </h2>
        {shown.length > 0 ? (
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {shown.map(({ script, pattern }) => (
              <li key={script.slug}>
                <ScriptCard script={script} pattern={pattern} />
              </li>
            ))}
          </ul>
        ) : (
          <Empty className="mt-4 border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <SearchX />
              </EmptyMedia>
              <EmptyTitle>Nothing to install</EmptyTitle>
              <EmptyDescription>
                Try another address, or a word from a script’s name.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </section>

      {words && rest.length > 0 && (
        <section className="mt-8">
          <h2 className="text-sm text-muted-foreground">
            {place ? 'These don’t run there' : 'Other scripts'}
          </h2>
          <ul className="mt-3 grid gap-2">
            {rest.map((script) => (
              <li key={script.slug}>
                <Item variant="outline" asChild>
                  <Link to={`/${pagePath(script)}`}>
                    <ItemContent>
                      <ItemTitle>{script.name}</ItemTitle>
                      <ItemDescription>
                        Runs on {sites(script).join(', ')}
                      </ItemDescription>
                    </ItemContent>
                    <ItemActions>
                      <ChevronRight className="size-4" />
                    </ItemActions>
                  </Link>
                </Item>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Older links point to #setup. */}
      <Item id="setup" variant="outline" className="mt-8" asChild>
        <Link to="/setup">
          <ItemMedia variant="icon">
            <BookOpen />
          </ItemMedia>
          <ItemContent>
            <ItemTitle>Set up Tampermonkey first</ItemTitle>
            <ItemDescription>
              Get it from the App Store, turn it on in Safari, then install a
              script.
            </ItemDescription>
          </ItemContent>
          <ItemActions>
            <ChevronRight className="size-4" />
          </ItemActions>
        </Link>
      </Item>
    </>
  );
}
