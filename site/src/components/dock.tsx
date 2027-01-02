import { cn } from 'cn';
import { GitFork, ListChecks, ScanSearch, Smartphone } from 'lucide-react';
import { NavLink } from 'react-router';

import { REPO } from '@/lib/site';

const LINKS = [
  { to: '/', label: 'Scripts', icon: Smartphone },
  { to: '/check', label: 'Check', icon: ScanSearch },
  { to: '/setup', label: 'Set up', icon: ListChecks },
];

const item =
  'flex h-13 w-[4.75rem] flex-col items-center justify-center gap-1 rounded-2xl text-xs font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 [&_svg]:size-5';

/** The site's navigation, in reach of a thumb. */
export function Dock() {
  return (
    <nav
      aria-label="Main"
      className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 z-40 flex -translate-x-1/2 gap-0.5 rounded-3xl border bg-popover/85 p-1.5 shadow-2xl shadow-black/60 backdrop-blur-xl"
    >
      {LINKS.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end
          className={({ isActive }) =>
            cn(item, isActive && 'bg-accent text-accent-foreground')
          }
        >
          <Icon aria-hidden />
          {label}
        </NavLink>
      ))}
      <a href={REPO} className={item}>
        <GitFork aria-hidden />
        GitHub
      </a>
    </nav>
  );
}
