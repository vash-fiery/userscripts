// Writes the README's list of scripts from their metadata blocks.
//
//   node tools/readme.ts           update README.md
//   node tools/readme.ts --check   fail if it is out of date

import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readUserscripts } from './scripts.ts';

const README = join(import.meta.dirname, '../README.md');
const SITE = 'https://vash-fiery.github.io/userscripts';
const START = '<!-- scripts:start -->';
const END = '<!-- scripts:end -->';

const list = readUserscripts({ history: false })
  .map(
    (s) =>
      `- **[${s.name}](${SITE}/script/${s.slug})** ([install](${SITE}/scripts/${s.slug}.user.js))\n  ${s.description}`,
  )
  .join('\n');

const before = readFileSync(README, 'utf8');
const [head, rest] = before.split(START);
const tail = rest?.split(END)[1];
if (tail === undefined) throw new Error(`README.md needs ${START} and ${END}`);
const after = `${head}${START}\n\n${list}\n\n${END}${tail}`;

if (after === before) {
  console.log("The README's list of scripts is up to date.");
} else if (process.argv.includes('--check')) {
  console.error(
    "The README's list of scripts is out of date. Run: pnpm run readme",
  );
  process.exit(1);
} else {
  writeFileSync(README, after);
  console.log("Updated the README's list of scripts.");
}
