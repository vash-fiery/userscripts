import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { href } from '@/lib/site';
import type { Userscript } from '@/lib/userscript';

/** Small pictures in a row. Each opens at its full size. */
export function ScreenshotsCard({ script }: { script: Userscript }) {
  if (script.screenshots.length === 0) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Screenshots</CardTitle>
      </CardHeader>
      <ul className="flex gap-2 overflow-x-auto p-2">
        {script.screenshots.map(({ src, caption, width, height }) => (
          <li key={src} className="shrink-0">
            <a
              href={href(src)}
              className="block rounded-[5px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <img
                src={href(src)}
                alt={caption}
                width={width}
                height={height}
                loading="lazy"
                className="h-18 w-auto rounded-[5px] border raised-edges"
              />
            </a>
          </li>
        ))}
      </ul>
    </Card>
  );
}
