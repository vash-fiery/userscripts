import { cn } from 'cn';
import type * as React from 'react';

import { siteLabel } from '@/lib/match';
import { href } from '@/lib/site';
import type { Userscript } from '@/lib/userscript';

/** An iPhone showing a page with the script on, or off. */
export function Phone({
  script,
  on,
  delay = 0,
  className,
  ...props
}: {
  script: Userscript;
  on: boolean;
  /** Milliseconds before this phone follows a switch. */
  delay?: number;
} & React.ComponentProps<'div'>) {
  const { preview, screenshots, name } = script;
  const site = siteLabel(script.matches[0]);
  const still = screenshots[0]?.src;
  const image = 'absolute inset-0 size-full object-cover object-top';
  return (
    <div
      role="img"
      aria-label={`${site} in Safari with ${name} ${on ? 'on' : 'off'}`}
      className={cn(
        'rounded-[2.25rem] border bg-secondary bevel p-1.5',
        className,
      )}
      {...props}
    >
      <div className="relative size-full overflow-hidden rounded-[calc(2.25rem-7px)] bg-card">
        {preview ? (
          <>
            <img src={href(preview.off)} alt="" className={image} />
            {/* The page with the script wipes over the one without. */}
            <img
              src={href(preview.on)}
              alt=""
              style={{ transitionDelay: `${delay}ms` }}
              className={cn(
                image,
                'transition-[clip-path] duration-700 ease-in-out',
                on ? '[clip-path:inset(0)]' : '[clip-path:inset(0_0_100%_0)]',
              )}
            />
          </>
        ) : (
          still && <img src={href(still)} alt="" className={image} />
        )}
        <span className="absolute inset-x-3 bottom-3 truncate rounded-full border bg-background/85 bevel px-3 py-1.5 text-center text-xs text-foreground backdrop-blur-md">
          {site}
        </span>
      </div>
    </div>
  );
}
