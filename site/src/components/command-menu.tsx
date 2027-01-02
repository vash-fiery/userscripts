import {
  BookOpen,
  CodeXml,
  FileCode,
  LayoutGrid,
  Search,
  Zap,
} from 'lucide-react';
import * as React from 'react';
import { useNavigate } from 'react-router';

import { Button } from '@/components/ui/button';
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Kbd } from '@/components/ui/kbd';
import { countRunning, find } from '@/lib/find';
import { pagePath, REPO } from '@/lib/site';

const LINKS = [
  { label: 'All scripts', to: '/', icon: LayoutGrid },
  { label: 'Set up Tampermonkey', to: '/setup', icon: BookOpen },
  { label: 'Repository on GitHub', to: REPO, icon: CodeXml },
];

/** Search from any page, with a button or Command-K. */
export function CommandMenu() {
  const [open, setOpen] = React.useState(false);
  const [text, setText] = React.useState('');
  const navigate = useNavigate();

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'k' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const change = (open: boolean) => {
    setOpen(open);
    if (!open) setText('');
  };
  const go = (to: string) => {
    change(false);
    if (to.startsWith('/')) void navigate(to);
    else window.location.assign(to);
  };

  const { place, shown } = find(text);
  const links = LINKS.filter(
    ({ label }) =>
      !place && label.toLowerCase().includes(text.trim().toLowerCase()),
  );

  return (
    <>
      <Button
        variant="outline"
        onClick={() => setOpen(true)}
        aria-label="Search"
        className="text-muted-foreground max-md:size-8 max-md:px-0 md:w-56 md:justify-start pointer-coarse:max-md:size-11 pointer-coarse:max-md:px-0"
      >
        <Search />
        <span className="max-md:hidden">Search</span>
        <Kbd className="ml-auto max-md:hidden pointer-coarse:hidden">⌘K</Kbd>
      </Button>
      <CommandDialog
        open={open}
        onOpenChange={change}
        title="Search"
        description="Find a script, or enter an address to see what runs there."
        // At the top on a phone, clear of the keyboard.
        className="max-sm:top-4"
      >
        <Command shouldFilter={false}>
          <CommandInput
            value={text}
            onValueChange={setText}
            placeholder="Search or enter an address"
            aria-label="Search or enter an address"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
          />
          <CommandList>
            <CommandEmpty>
              {place ? `No scripts run on ${place}` : 'Nothing matches that'}
            </CommandEmpty>
            {shown.length > 0 && (
              <CommandGroup
                heading={
                  place
                    ? `${countRunning(shown.length)} on ${place}`
                    : 'Scripts'
                }
              >
                {shown.map(({ script }) => (
                  <CommandItem
                    key={script.slug}
                    value={script.slug}
                    onSelect={() => go(`/${pagePath(script)}`)}
                  >
                    {place ? <Zap /> : <FileCode />}
                    {script.name}
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            {links.length > 0 && (
              <CommandGroup heading="Go to">
                {links.map(({ label, to, icon: Icon }) => (
                  <CommandItem key={to} value={to} onSelect={() => go(to)}>
                    <Icon />
                    {label}
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  );
}
