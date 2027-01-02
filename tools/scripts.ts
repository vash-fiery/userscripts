// Reads scripts/*.user.js, their screenshots and their git history.

import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { imageSize } from 'image-size';
import type {
  Screenshot,
  Userscript,
  Version,
} from '../site/src/lib/userscript.ts';
import { all, first, parseMetadata } from './metadata.ts';

const ROOT = join(import.meta.dirname, '..');
export const SCRIPTS_DIR = join(ROOT, 'scripts');
export const SCREENSHOTS_DIR = join(ROOT, 'site/public/screenshots');

const git = (...args: string[]) =>
  execFileSync('git', args, {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }).trim();

// A shallow clone, such as Cloudflare's build, has only the newest commits.
// Dates read from it would be wrong, so the site leaves them out there.
function hasFullHistory() {
  try {
    return git('rev-parse', '--is-shallow-repository') === 'false';
  } catch {
    return false;
  }
}

/** Every version in the file's history, newest first. */
function versions(path: string): Version[] {
  const log = git('log', '--no-merges', '--format=%H%x09%cI%x09%s', '--', path);
  const found: Version[] = [];
  for (const line of log.split('\n').filter(Boolean)) {
    const [hash, date, ...subject] = line.split('\t');
    let source: string;
    try {
      source = git('show', `${hash}:${path}`);
    } catch {
      continue; // This commit deleted the file.
    }
    const version = first(parseMetadata(source), 'version');
    if (!version) continue;
    const change = { hash: hash.slice(0, 7), subject: subject.join('\t') };
    const last = found.at(-1);
    if (last?.version === version) {
      last.changes.push(change);
      last.date = date; // The first commit with a version is its release.
    } else {
      found.push({ version, date, changes: [change] });
    }
  }
  return found;
}

const IMAGE = /\.(png|jpe?g|webp|gif|avif)$/i;
const NAMED = /^(off|on|card)\.[^.]+$/;

function images(slug: string) {
  const dir = join(SCREENSHOTS_DIR, slug);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((file) => IMAGE.test(file))
    .sort();
}

// off.webp and on.webp: one iPhone screen without the script and with it.
function preview(slug: string): Userscript['preview'] {
  const find = (name: string) =>
    images(slug).find((file) => file.startsWith(`${name}.`));
  const [off, on] = [find('off'), find('on')];
  if (!off || !on) return undefined;
  return {
    off: `screenshots/${slug}/${off}`,
    on: `screenshots/${slug}/${on}`,
  };
}

// card.webp: the picture in link previews, if it isn't the first screenshot.
function card(slug: string) {
  const file = images(slug).find((name) => name.startsWith('card.'));
  return file && `screenshots/${slug}/${file}`;
}

// The other images in site/public/screenshots/<slug>/, in file-name order. The file
// name is the caption: 01-settings-menu.webp shows as "Settings menu".
function screenshots(slug: string): Screenshot[] {
  return images(slug)
    .filter((file) => !NAMED.test(file))
    .map((file) => {
      const words = file
        .replace(/\.[^.]+$/, '')
        .replace(/^\d+[-_ ]*/, '')
        .replace(/[-_]+/g, ' ')
        .trim();
      const { width, height } = imageSize(
        readFileSync(join(SCREENSHOTS_DIR, slug, file)),
      );
      return {
        src: `screenshots/${slug}/${file}`,
        caption: words.charAt(0).toUpperCase() + words.slice(1),
        width,
        height,
      };
    });
}

export const scriptFiles = () =>
  readdirSync(SCRIPTS_DIR)
    .filter((file) => file.endsWith('.user.js'))
    .sort();

export function readUserscripts({ history = true } = {}): Userscript[] {
  const withHistory = history && hasFullHistory();
  return scriptFiles().map((file) => {
    const source = readFileSync(join(SCRIPTS_DIR, file), 'utf8');
    const meta = parseMetadata(source);
    const name = first(meta, 'name');
    const version = first(meta, 'version');
    if (!name || !version) {
      throw new Error(`${file}: the metadata block needs @name and @version`);
    }
    const slug = file.replace(/\.user\.js$/, '');
    return {
      slug,
      name,
      version,
      description: first(meta, 'description') ?? '',
      license: first(meta, 'license') ?? '',
      matches: [...all(meta, 'match'), ...all(meta, 'include')],
      excludes: [...all(meta, 'exclude'), ...all(meta, 'exclude-match')],
      grants: all(meta, 'grant').filter((grant) => grant !== 'none'),
      requires: all(meta, 'require'),
      lines: source.trimEnd().split('\n').length,
      bytes: Buffer.byteLength(source),
      preview: preview(slug),
      card: card(slug),
      screenshots: screenshots(slug),
      versions: withHistory ? versions(`scripts/${file}`) : [],
    };
  });
}
