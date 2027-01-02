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
    <article className="mx-auto w-full max-w-6xl px-5 pt-8 md:px-10 md:pt-14">
      <div className="grid items-center gap-10 lg:grid-cols-[1fr_auto] lg:gap-16">
        <header>
          <h1 className="text-4xl leading-[1.02] font-semibold tracking-tighter text-balance md:text-6xl">
            {script.name}
          </h1>
          <p className="mt-5 max-w-[46ch] text-pretty text-muted-foreground md:text-lg">
            {script.description}
          </p>
          <div className="mt-7 flex flex-wrap gap-2">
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
          <div className="grid grid-cols-2 gap-3 sm:mx-auto sm:w-[32rem] sm:gap-6">
            {[false, true].map((on) => (
              <figure key={String(on)}>
                <Phone
                  script={script}
                  on={on}
                  className="aspect-[4/7] w-full rounded-[1.75rem] sm:rounded-[2.25rem]"
                />
                <figcaption className="mt-3 text-center text-sm text-muted-foreground">
                  {on ? 'Script on' : 'Script off'}
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </div>

      <Label script={script} />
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
    <Table className="mt-16 text-base md:mt-24">
      <TableBody className="border-y">
        {rows.map(([term, value]) => (
          <TableRow key={term} className="hover:bg-transparent">
            <TableHead
              scope="row"
              className="w-28 py-4 pl-0 align-top font-normal text-muted-foreground md:w-64"
            >
              {term}
            </TableHead>
            <TableCell className="py-4 pr-0 align-top whitespace-normal">
              {value}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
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
      className="mt-16 grid gap-4 md:mt-24 md:grid-cols-2"
    >
      {wide.map(({ src, caption, width, height }) => (
        <figure key={src} className="md:only:col-span-2">
          <img
            src={href(src)}
            alt=""
            width={width}
            height={height}
            loading="lazy"
            className="w-full rounded-2xl ring-1 ring-foreground/10"
          />
          <figcaption className="mt-3 text-sm text-muted-foreground">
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
    <section className="mt-16 md:mt-24">
      <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
        What changed
      </h2>
      <ol className="mt-6 grid gap-8">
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
                  className="ml-3 text-sm text-muted-foreground"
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
          className="mt-8"
          onClick={() => setAll(true)}
        >
          Show {versions.length - RECENT} older
        </Button>
      )}
    </section>
  );
}
