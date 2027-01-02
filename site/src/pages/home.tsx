import scripts from 'virtual:userscripts';
import * as React from 'react';
import { Link } from 'react-router';

import { InstallButton } from '@/components/install-button';
import { Phone } from '@/components/phone';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { pagePath } from '@/lib/site';

/** Every script on a phone of its own, and switches that turn them on. */
export function HomePage() {
  const [off, setOff] = React.useState<ReadonlySet<string>>(new Set());
  // Only the big switch moves the phones one after another.
  const [all, setAll] = React.useState(false);
  const anyOn = off.size < scripts.length;

  const flip = (slug: string, on: boolean) => {
    const next = new Set(off);
    if (on) next.delete(slug);
    else next.add(slug);
    setAll(false);
    setOff(next);
  };
  const flipAll = (on: boolean) => {
    setAll(true);
    setOff(new Set(on ? [] : scripts.map((s) => s.slug)));
  };

  return (
    <div className="my-auto flex flex-col gap-6 pt-6 md:gap-10 md:pt-10">
      <header className="flex items-center justify-between gap-5 px-5 md:justify-center md:gap-8">
        <h1 className="text-[2rem] leading-[1.02] font-semibold tracking-tighter text-balance md:text-6xl">
          Safari with scripts {/* As wide as “off”, so the switch stays put. */}
          <span className="inline-block w-[1.5em]">{anyOn ? 'on' : 'off'}</span>
        </h1>
        <Switch
          size="lg"
          checked={anyOn}
          onCheckedChange={flipAll}
          aria-label="All scripts"
        />
      </header>

      {/* `relative` keeps the hidden link text inside the scroller. */}
      <ul className="relative no-scrollbar flex snap-x snap-mandatory justify-center-safe gap-5 overflow-x-auto scroll-smooth px-[max(1.25rem,calc(50%-8.25rem))] py-1 md:gap-12 md:px-10">
        {scripts.map((script, i) => {
          const on = !off.has(script.slug);
          return (
            <li
              key={script.slug}
              className="flex w-[16.5rem] shrink-0 snap-center flex-col"
            >
              <Phone
                script={script}
                on={on}
                delay={all ? i * 120 : 0}
                className="h-[max(18rem,calc(100svh-22rem))] max-h-[30rem]"
              />
              <div className="mt-4 flex items-start justify-between gap-4">
                <h2 className="font-medium text-balance">{script.name}</h2>
                <Switch
                  className="mt-0.5"
                  checked={on}
                  onCheckedChange={(checked) => flip(script.slug, checked)}
                  aria-label={script.name}
                />
              </div>
              <div className="mt-auto grid grid-cols-2 gap-2 pt-4">
                <InstallButton script={script} size="lg" />
                <Button variant="outline" size="lg" asChild>
                  <Link to={`/${pagePath(script)}`}>
                    Look closer
                    <span className="sr-only"> at {script.name}</span>
                  </Link>
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
