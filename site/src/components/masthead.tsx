import { ChevronLeft } from 'lucide-react';
import { Link } from 'react-router';

import { Button } from '@/components/ui/button';
import { REPO } from '@/lib/site';

/** The site's name at home, and the way back there from other pages. */
export function Masthead({ home = false }: { home?: boolean }) {
  return (
    <header className="flex h-7 items-center justify-between gap-2">
      {home ? (
        <div className="flex min-w-0 items-center gap-2">
          <svg
            viewBox="0 0 24 24"
            aria-hidden
            className="size-5 shrink-0 rounded-[5px] border border-border bg-secondary raised stroke-primary"
            fill="none"
            strokeWidth="2.5"
            strokeLinecap="round"
          >
            <path d="M9.5 6 5 18M15.5 6 11 18M15 18h4" />
          </svg>
          <h1 className="truncate font-semibold">
            Userscripts for Safari on iPhone
          </h1>
        </div>
      ) : (
        <Button asChild>
          <Link to="/">
            <ChevronLeft />
            All scripts
          </Link>
        </Button>
      )}
      <Button asChild>
        <a href={REPO}>GitHub</a>
      </Button>
    </header>
  );
}
