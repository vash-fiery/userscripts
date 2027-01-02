import { cn } from 'cn';

import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { library, permissions } from '@/lib/site';
import type { Userscript } from '@/lib/userscript';

/** What the script may do beyond its page, and the code it loads. */
export function AccessCard({ script }: { script: Userscript }) {
  const allowed = permissions(script.grants);
  return (
    <Card>
      <CardHeader>
        <CardTitle>What it can do</CardTitle>
      </CardHeader>
      <ul className="divide-y">
        <Item text="Change the pages it runs on" />
        {allowed.map(([what, grants]) => (
          <Item key={what} text={what} code={grants.join(' ')} />
        ))}
        {allowed.length === 0 && (
          <Item text="Nothing else. It asks for no permissions." muted />
        )}
      </ul>
      {script.requires.length > 0 && (
        <div className="border-t p-4">
          <h3 className="mb-2 font-medium">Code it loads</h3>
          <ul className="grid gap-1 rounded-md border well px-3 py-2 font-mono text-xs leading-5 pointer-coarse:gap-0">
            {script.requires.map((url) => {
              const { file, version } = library(url);
              return (
                <li key={url} className="flex justify-between gap-3">
                  <a
                    href={url}
                    className="min-w-0 truncate text-primary underline-offset-4 hover:underline pointer-coarse:py-3"
                  >
                    {file}
                  </a>
                  <span className="text-muted-foreground pointer-coarse:py-3">
                    {version}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      <p className="flex justify-between gap-3 border-t px-4 py-2.5">
        License
        <code className="font-mono text-xs leading-5">{script.license}</code>
      </p>
    </Card>
  );
}

function Item({
  text,
  code,
  muted,
}: {
  text: string;
  code?: string;
  muted?: boolean;
}) {
  return (
    <li
      className={cn(
        'px-4 py-2.5 sm:flex sm:justify-between sm:gap-4',
        muted && 'text-muted-foreground',
      )}
    >
      {text}
      {code && (
        <code className="block font-mono text-xs leading-5 break-words text-muted-foreground sm:text-right">
          {code}
        </code>
      )}
    </li>
  );
}
