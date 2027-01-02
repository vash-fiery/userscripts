import {
  Code2,
  FileCode,
  Palette,
  Search,
  type LucideIcon,
} from 'lucide-react';
import type * as React from 'react';

/** How a script looks on the site: its icon, and its change as a diff. */
interface Demo {
  icon: LucideIcon;
  /** One of the series colors. */
  color: string;
  before?: React.ReactNode;
  after?: React.ReactNode;
}

const DEMOS: Record<string, Demo> = {
  'google-safesearch-off': {
    icon: Search,
    color: 'text-sky',
    before: (
      <code>
        google.com/search?q=cats
        <span className="text-rose">&amp;safe=active</span>
      </code>
    ),
    after: (
      <code>
        google.com/search?q=cats
        <span className="text-emerald">&amp;safe=off</span>
      </code>
    ),
  },
  // A script in Greasy Fork's list, in the site's own colors and the theme's.
  'greasyfork-shadcn-dark': {
    icon: Palette,
    color: 'text-violet',
    before: (
      <span className="-my-1 -ml-1 block bg-white py-1 pl-2 font-sans text-sm text-black">
        <b className="text-[#670000] underline">Raw Code Highlighter</b>{' '}
        Syntax-highlights raw code
      </span>
    ),
    after: (
      <span className="-my-1 -ml-1 block bg-[#09090b] py-1 pl-2 font-sans text-sm text-[#a1a1aa]">
        <b className="font-semibold text-white">Raw Code Highlighter</b>{' '}
        Syntax-highlights raw code
      </span>
    ),
  },
  'raw-code-highlighter': {
    icon: Code2,
    color: 'text-emerald',
    before: <code>{'const scripts = await load("main", 3);'}</code>,
    after: (
      <code>
        <span className="text-rose">const</span> scripts ={' '}
        <span className="text-rose">await</span>{' '}
        <span className="text-violet">load</span>(
        <span className="text-sky">&quot;main&quot;</span>,{' '}
        <span className="text-primary">3</span>);
      </code>
    ),
  },
};

/** A script without an entry gets a plain icon and no diff. */
export const demo = (slug: string): Demo =>
  DEMOS[slug] ?? { icon: FileCode, color: 'text-muted-foreground' };
