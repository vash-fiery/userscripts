import { Copy } from 'lucide-react';

import { InstallButton } from '@/components/install-button';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { copy } from '@/lib/copy';
import { href, installUrl, publicUrl } from '@/lib/site';
import type { Userscript } from '@/lib/userscript';

/** What the selected script changes, and the button that installs it. */
export function PreviewCard({
  script,
  home,
}: {
  script: Userscript;
  home: boolean;
}) {
  const address = publicUrl(`scripts/${script.slug}.user.js`);
  return (
    <Card>
      <CardHeader>
        <CardTitle as={home ? 'h2' : 'h1'} className="text-lg">
          {script.name}
        </CardTitle>
        <InstallButton script={script} />
      </CardHeader>
      <CardContent className="border-b text-pretty">
        {script.description}
      </CardContent>
      {script.preview && (
        <div className="grid grid-cols-2 divide-x border-b">
          {(['off', 'on'] as const).map((state) => (
            <figure key={state} className="p-3">
              <figcaption
                className={`mb-2 text-xs font-medium ${state === 'on' ? 'text-success' : 'text-muted-foreground'}`}
              >
                {state === 'on' ? 'With the script' : 'Without it'}
              </figcaption>
              <div className="overflow-hidden rounded-md border well">
                <img
                  src={href(script.preview![state])}
                  alt={`An iPhone screen ${state === 'on' ? 'with' : 'without'} ${script.name}`}
                  width={780}
                  height={1120}
                  className="h-auto w-full"
                />
              </div>
            </figure>
          ))}
        </div>
      )}
      {script.screenshots.length > 0 && (
        <ul className="grid grid-cols-3 gap-3 border-b p-3">
          {script.screenshots.map(({ src, caption, width, height }) => (
            <li key={src}>
              <a
                href={href(src)}
                className="block rounded-md text-xs text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <img
                  src={href(src)}
                  alt=""
                  width={width}
                  height={height}
                  loading="lazy"
                  className="mb-1.5 aspect-[8/5] w-full rounded-md border object-cover object-top raised-edges"
                />
                {caption}
              </a>
            </li>
          ))}
        </ul>
      )}
      <div className="flex items-center gap-2 p-3">
        <code className="flex h-9 min-w-0 flex-1 items-center rounded-md border well px-3 font-mono text-xs pointer-coarse:h-11">
          <span className="truncate">
            {installUrl(script).split('/').pop()}
          </span>
        </code>
        <Button
          variant="outline"
          onClick={() => void copy(address, 'Install link')}
        >
          <Copy />
          Copy link
        </Button>
      </div>
    </Card>
  );
}
