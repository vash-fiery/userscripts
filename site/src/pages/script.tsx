import { Link as LinkIcon } from 'lucide-react';
import * as React from 'react';
import { Link } from 'react-router';

import { InstallButton } from '@/components/install-button';
import { Phone } from '@/components/phone';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
} from '@/components/ui/table';
import { copy } from '@/lib/copy';
import { sites } from '@/lib/match';
import {
  formatDate,
  href,
  library,
  pagePath,
  permissions,
  publicUrl,
  REPO,
  sourcePath,
} from '@/lib/site';
import type { Userscript } from '@/lib/userscript';

const link =
  'underline decoration-muted-foreground/60 underline-offset-4 hover:decoration-foreground pointer-coarse:inline-block pointer-coarse:py-2';

/** One script: two phones to compare, its label, its pictures, its past. */
export function ScriptPage({ script }: { script: Userscript }) {
  return (
    <article className="mx-auto w-full max-w-6xl px-5 pt-5 md:px-10 md:pt-10">
      <div className="grid items-start gap-5 lg:grid-cols-[30rem_1fr] lg:grid-rows-[auto_1fr] lg:gap-8">
        <header className="panel p-5 lg:col-start-2">
          <h1 className="font-semibold text-balance">{script.name}</h1>
          <p className="mt-1.5 max-w-[60ch] text-sm text-pretty text-muted-foreground">
            {script.description}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <InstallButton script={script} size="lg" />
            <Button
              size="lg"
              variant="outline"
              onClick={() => void copy(publicUrl(pagePath(script)), 'Link')}
            >
              <LinkIcon />
              Copy link
            </Button>
          </div>
        </header>
        {script.preview && (
          <div className="grid grid-cols-2 gap-3 sm:mx-auto sm:w-[30rem] sm:gap-6 lg:sticky lg:top-10 lg:col-start-1 lg:row-span-2 lg:row-start-1">
            {[false, true].map((on) => (
              <figure key={String(on)}>
                <Phone
                  script={script}
                  on={on}
                  className="aspect-[4/7] w-full"
                />
                <figcaption className="mt-3 text-center text-xs text-muted-foreground">
                  {on ? 'Script on' : 'Script off'}
                </figcaption>
              </figure>
            ))}
          </div>
        )}
        <Label script={script} />
      </div>

      <Pictures script={script} />
      <Past script={script} />
    </article>
  );
}

// Everything to know before installing, in one table.
function Label({ script }: { script: Userscript }) {
  const allowed = permissions(script.grants);
  const rows: [string, React.ReactNode][] = [
    [
      'Runs on',
      <>
        {sites(script)
          .join(', ')
          .replace(/^every/, 'Every')}
        <Code>{script.matches.join('\n')}</Code>
      </>,
    ],
    [
      'Allowed to',
      allowed.length === 0 ? (
        'Change the pages it runs on, and nothing else'
      ) : (
        <ul className="grid gap-2">
          {allowed.map(([what, grants]) => (
            <li key={what}>
              {what}
              <Code>{grants.join(', ')}</Code>
            </li>
          ))}
        </ul>
      ),
    ],
  ];
  if (script.requires.length > 0) {
    rows.push([
      'Loads',
      <ul>
        {script.requires.map((url) => {
          const { file, name, version } = library(url);
          return (
            <li key={url} className="not-last:mb-2">
              <a href={url} className={link}>
                {file}
              </a>
              {name && <Code>{`${name} ${version}`}</Code>}
            </li>
          );
        })}
      </ul>,
    ]);
  }
  rows.push(
    [
      'Source',
      <Link to={`/${sourcePath(script)}`} className={link}>
        Read all {script.lines} lines
      </Link>,
    ],
    ['License', script.license],
  );
  return (
    <div className="panel px-5 py-1 lg:col-start-2">
      <Table>
        <TableBody>
          {rows.map(([term, value]) => (
            <TableRow key={term} className="hover:bg-transparent">
              <TableHead
                scope="row"
                className="w-24 py-3.5 pl-0 align-top font-normal text-muted-foreground md:w-32"
              >
                {term}
              </TableHead>
              <TableCell className="py-3.5 pr-0 align-top whitespace-normal">
                {value}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function Code({ children }: { children: string }) {
  return (
    <code className="mt-1 block font-mono text-xs leading-5 break-all whitespace-pre-line text-muted-foreground">
      {children}
    </code>
  );
}

function Pictures({ script }: { script: Userscript }) {
  const wide = script.screenshots.filter((s) => s.width > s.height);
  if (wide.length === 0) return null;
  return (
    <section
      aria-label="On a wider screen"
      className="mt-5 grid gap-5 md:grid-cols-2 lg:mt-8 lg:gap-8"
    >
      {wide.map(({ src, caption, width, height }) => (
        <figure key={src} className="panel p-2 md:only:col-span-2">
          <img
            src={href(src)}
            alt=""
            width={width}
            height={height}
            loading="lazy"
            className="w-full rounded-[0.6rem]"
          />
          <figcaption className="px-2 pt-2.5 pb-1 text-xs text-muted-foreground">
            {caption}
          </figcaption>
        </figure>
      ))}
    </section>
  );
}

const RECENT = 3;

function Past({ script }: { script: Userscript }) {
  const [all, setAll] = React.useState(false);
  const { versions } = script;
  if (versions.length === 0) return null;
  return (
    <section className="mt-5 panel p-5 lg:mt-8">
      <h2 className="font-semibold">What changed</h2>
      <ol className="mt-4 grid gap-5 text-sm">
        {(all ? versions : versions.slice(0, RECENT)).map(
          ({ version, date, changes }) => (
            <li
              key={version + date}
              className="grid gap-x-8 gap-y-1 md:grid-cols-[15rem_1fr]"
            >
              <p>
                <span className="font-medium">{version}</span>
                <time
                  dateTime={date}
                  className="ml-3 text-xs text-muted-foreground"
                >
                  {formatDate(date)}
                </time>
              </p>
              <ul>
                {changes.map(({ hash, subject }) => (
                  <li key={hash}>
                    <a
                      href={`${REPO}/commit/${hash}`}
                      className="inline-block text-pretty break-words text-muted-foreground underline-offset-4 hover:text-foreground hover:underline pointer-coarse:py-2.5"
                    >
                      {subject}
                    </a>
                  </li>
                ))}
              </ul>
            </li>
          ),
        )}
      </ol>
      {!all && versions.length > RECENT && (
        <Button
          variant="secondary"
          className="mt-5"
          onClick={() => setAll(true)}
        >
          Show {versions.length - RECENT} older
        </Button>
      )}
    </section>
  );
}
